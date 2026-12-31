import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { usePasskeys } from "../hooks/usePasskeys";
import { api } from "../api/Axios";
import { installMemoryStorage } from "./memoryStorage";
import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
vi.mock("@simplewebauthn/browser", () => ({
  startRegistration: vi.fn(),
  startAuthentication: vi.fn(),
  browserSupportsWebAuthn: vi.fn(() => true),
}));

const cancelled = () =>
  Object.assign(new Error("x"), { name: "NotAllowedError" });

describe("usePasskeys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMemoryStorage();
  });

  it("list returns the passkeys", async () => {
    (api.get as any).mockResolvedValue({
      data: { passkeys: [{ id: "1", name: "Mac" }] },
    });
    const { result } = renderHook(() => usePasskeys());
    let out: unknown;
    await act(async () => {
      out = await result.current.list();
    });
    expect(api.get).toHaveBeenCalledWith("/auth/passkeys");
    expect(out).toEqual([{ id: "1", name: "Mac" }]);
  });

  it("register runs start, browser ceremony, finish and returns codes", async () => {
    (api.post as any)
      .mockResolvedValueOnce({ data: { options: { challenge: "c" } } })
      .mockResolvedValueOnce({ data: { recovery_codes: ["A", "B"] } });
    (startRegistration as any).mockResolvedValue({ id: "cred" });
    const { result } = renderHook(() => usePasskeys());
    let codes: string[] = [];
    await act(async () => {
      codes = await result.current.register("Mac", "pw");
    });
    expect(api.post).toHaveBeenNthCalledWith(
      1,
      "/auth/passkey/register/start",
      {
        password: "pw",
      },
    );
    expect(startRegistration).toHaveBeenCalledWith({
      optionsJSON: { challenge: "c" },
    });
    expect(api.post).toHaveBeenNthCalledWith(
      2,
      "/auth/passkey/register/finish",
      {
        credential: { id: "cred" },
        name: "Mac",
      },
    );
    expect(codes).toEqual(["A", "B"]);
  });

  it("register returns [] silently when the dialog is cancelled", async () => {
    (api.post as any).mockResolvedValueOnce({ data: { options: {} } });
    (startRegistration as any).mockRejectedValue(cancelled());
    const { result } = renderHook(() => usePasskeys());
    let codes: string[] | undefined;
    await act(async () => {
      codes = await result.current.register("Mac", "pw");
    });
    expect(codes).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("remove sends the password in the DELETE body", async () => {
    (api.delete as any).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => usePasskeys());
    await act(async () => {
      await result.current.remove("abc", "pw");
    });
    expect(api.delete).toHaveBeenCalledWith("/auth/passkeys/abc", {
      data: { password: "pw" },
    });
  });

  it("loginWithPasskey is passwordless and verifyMfaWithPasskey sends the mfa token", async () => {
    (api.post as any).mockResolvedValue({
      data: { options: {}, challenge_id: "ch", access_token: "tok" },
    });
    (startAuthentication as any).mockResolvedValue({ id: "cred" });
    const { result } = renderHook(() => usePasskeys());
    await act(async () => {
      await result.current.loginWithPasskey();
    });
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/start", {});
    await act(async () => {
      await result.current.verifyMfaWithPasskey("mfa");
    });
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/start", {
      mfa_token: "mfa",
    });
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/finish", {
      challenge_id: "ch",
      credential: { id: "cred" },
    });
  });

  it("passkey login finish sends the stored device token and saves the returned one", async () => {
    localStorage.setItem("aegis_device_token", "old");
    (api.post as any).mockResolvedValue({
      data: {
        options: {},
        challenge_id: "ch",
        access_token: "tok",
        device_token: "fresh",
      },
    });
    (startAuthentication as any).mockResolvedValue({ id: "cred" });
    const { result } = renderHook(() => usePasskeys());
    await act(async () => {
      await result.current.loginWithPasskey();
    });
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/finish", {
      challenge_id: "ch",
      credential: { id: "cred" },
      device_token: "old",
    });
    expect(localStorage.getItem("aegis_device_token")).toBe("fresh");
  });

  it("passkey login finish omits device_token when none is stored", async () => {
    (api.post as any).mockResolvedValue({
      data: { options: {}, challenge_id: "ch", access_token: "tok" },
    });
    (startAuthentication as any).mockResolvedValue({ id: "cred" });
    const { result } = renderHook(() => usePasskeys());
    await act(async () => {
      await result.current.loginWithPasskey();
    });
    const call = (api.post as any).mock.calls.find(
      (c: unknown[]) => c[0] === "/auth/passkey/login/finish",
    );
    expect("device_token" in call[1]).toBe(false);
    expect(localStorage.getItem("aegis_device_token")).toBeNull();
  });

  it("login resolves to null without error when cancelled", async () => {
    (api.post as any).mockResolvedValueOnce({ data: { options: {} } });
    (startAuthentication as any).mockRejectedValue(
      Object.assign(new Error("x"), { name: "AbortError" }),
    );
    const { result } = renderHook(() => usePasskeys());
    let out: unknown = "unset";
    await act(async () => {
      out = await result.current.loginWithPasskey();
    });
    expect(out).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("surfaces API errors", async () => {
    (api.post as any).mockRejectedValue({
      response: { data: { error: "Mot de passe incorrect" } },
    });
    const { result } = renderHook(() => usePasskeys());
    await act(async () => {
      await expect(result.current.register("Mac", "bad")).rejects.toBeTruthy();
    });
    expect(result.current.error).toBe("Mot de passe incorrect");
  });
});

import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useTotp } from "../hooks/useTotp";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}));

describe("useTotp Hook", () => {
  beforeEach(() => vi.clearAllMocks());

  it("startEnrollment posts to /auth/totp/enroll/start and returns the payload", async () => {
    const payload = {
      secret: "JBSWY3DPEHPK3PXP",
      otpauth_uri: "otpauth://totp/Aegis:a@b.c?secret=JBSWY3DPEHPK3PXP",
    };
    (api.post as any).mockResolvedValue({ data: payload });
    const { result } = renderHook(() => useTotp());
    let returned: unknown;
    await act(async () => {
      returned = await result.current.startEnrollment();
    });
    expect(api.post).toHaveBeenCalledWith("/auth/totp/enroll/start");
    expect(returned).toEqual(payload);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("confirmEnrollment posts the code to /auth/totp/enroll/confirm", async () => {
    (api.post as any).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => useTotp());
    await act(async () => {
      await result.current.confirmEnrollment("123456");
    });
    expect(api.post).toHaveBeenCalledWith("/auth/totp/enroll/confirm", {
      code: "123456",
    });
  });

  it("disable posts password and code to /auth/totp/disable", async () => {
    (api.post as any).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => useTotp());
    await act(async () => {
      await result.current.disable("secret-pw", "654321");
    });
    expect(api.post).toHaveBeenCalledWith("/auth/totp/disable", {
      password: "secret-pw",
      code: "654321",
    });
  });

  it("surfaces the API error message on failure and rethrows", async () => {
    (api.post as any).mockRejectedValue({
      response: { data: { error: "Code invalide" } },
    });
    const { result } = renderHook(() => useTotp());
    await act(async () => {
      await expect(
        result.current.confirmEnrollment("000000"),
      ).rejects.toBeTruthy();
    });
    expect(result.current.error).toBe("Code invalide");
    expect(result.current.isLoading).toBe(false);
  });

  it("confirmEnrollment resolves with the recovery codes", async () => {
    (api.post as any).mockResolvedValue({
      data: { success: true, recovery_codes: ["AAAAA-BBBBB", "CCCCC-DDDDD"] },
    });
    const { result } = renderHook(() => useTotp());
    let codes: string[] = [];
    await act(async () => {
      codes = await result.current.confirmEnrollment("123456");
    });
    expect(codes).toEqual(["AAAAA-BBBBB", "CCCCC-DDDDD"]);
  });

  it("regenerateRecoveryCodes posts password and code and returns the codes", async () => {
    (api.post as any).mockResolvedValue({
      data: { recovery_codes: ["EEEEE-FFFFF"] },
    });
    const { result } = renderHook(() => useTotp());
    let codes: string[] = [];
    await act(async () => {
      codes = await result.current.regenerateRecoveryCodes("pw", "654321");
    });
    expect(api.post).toHaveBeenCalledWith("/auth/totp/recovery/regenerate", {
      password: "pw",
      code: "654321",
    });
    expect(codes).toEqual(["EEEEE-FFFFF"]);
  });
});

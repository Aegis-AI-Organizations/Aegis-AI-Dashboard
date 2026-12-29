import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { startRegistration } from "@simplewebauthn/browser";
import { PasskeysCard } from "../components/security/PasskeysCard";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
vi.mock("@simplewebauthn/browser", () => ({
  browserSupportsWebAuthn: vi.fn(() => true),
  startRegistration: vi.fn(),
  startAuthentication: vi.fn(),
}));
const mockSetAuth = vi.fn();
vi.mock("../store/AuthStore", () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: "1", email: "a@b.c", name: "A" },
    accessToken: "tok",
    setAuth: mockSetAuth,
  })),
}));

const withList = (passkeys: unknown[]) =>
  vi.mocked(api.get).mockImplementation((url: string) =>
    Promise.resolve({
      data: url === "/auth/passkeys" ? { passkeys } : { id: "1" },
    }),
  );

describe("PasskeysCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the empty state", async () => {
    withList([]);
    render(<PasskeysCard />);
    expect(
      await screen.findByText("Aucune passkey enregistrée."),
    ).toBeInTheDocument();
  });

  it("lists passkeys", async () => {
    withList([
      { id: "p1", name: "MacBook", created_at: "2026-12-01T10:00:00Z" },
    ]);
    render(<PasskeysCard />);
    expect(await screen.findByText("MacBook")).toBeInTheDocument();
  });

  it("add flow asks name and password, then shows recovery codes", async () => {
    withList([]);
    (startRegistration as any).mockResolvedValue({ id: "cred" });
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { options: { challenge: "c" } } })
      .mockResolvedValueOnce({
        data: { passkey: { id: "p1" }, recovery_codes: ["AAAAA-BBBBB"] },
      });
    render(<PasskeysCard />);
    await screen.findByText("Aucune passkey enregistrée.");
    fireEvent.click(
      screen.getByRole("button", { name: "Ajouter une passkey" }),
    );
    fireEvent.change(await screen.findByLabelText("Nom de la passkey"), {
      target: { value: "MacBook" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "pw" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(await screen.findByText("AAAAA-BBBBB")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/register/start", {
      password: "pw",
    });
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/register/finish", {
      credential: { id: "cred" },
      name: "MacBook",
    });
  });

  it("a cancelled dialog shows no error", async () => {
    withList([]);
    (startRegistration as any).mockRejectedValue(
      Object.assign(new Error("x"), { name: "NotAllowedError" }),
    );
    vi.mocked(api.post).mockResolvedValueOnce({ data: { options: {} } });
    render(<PasskeysCard />);
    await screen.findByText("Aucune passkey enregistrée.");
    fireEvent.click(
      screen.getByRole("button", { name: "Ajouter une passkey" }),
    );
    fireEvent.change(await screen.findByLabelText("Nom de la passkey"), {
      target: { value: "Mac" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "pw" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(/impossible/i)).not.toBeInTheDocument();
  });

  it("delete asks for the password", async () => {
    withList([{ id: "p1", name: "MacBook" }]);
    vi.mocked(api.delete).mockResolvedValue({ data: { success: true } });
    render(<PasskeysCard />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Supprimer la passkey MacBook",
      }),
    );
    fireEvent.change(await screen.findByLabelText("Mot de passe"), {
      target: { value: "pw" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    await waitFor(() =>
      expect(api.delete).toHaveBeenCalledWith("/auth/passkeys/p1", {
        data: { password: "pw" },
      }),
    );
  });
});

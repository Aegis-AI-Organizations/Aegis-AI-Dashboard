import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  browserSupportsWebAuthn,
  startAuthentication,
} from "@simplewebauthn/browser";
import { Login } from "../pages/Login";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({ api: { post: vi.fn(), get: vi.fn() } }));
vi.mock("@simplewebauthn/browser", () => ({
  browserSupportsWebAuthn: vi.fn(() => true),
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );

const submitPassword = async () => {
  fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
    target: { value: "a@aegis.ai" },
  });
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "AegisSecur1ty!" },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
  });
};

describe("Login with passkeys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (browserSupportsWebAuthn as any).mockReturnValue(true);
    useAuthStore.getState().clearAuth();
  });

  it("hides the passkey button when WebAuthn is unsupported", () => {
    (browserSupportsWebAuthn as any).mockReturnValue(false);
    renderLogin();
    expect(
      screen.queryByRole("button", { name: /Se connecter avec une passkey/ }),
    ).not.toBeInTheDocument();
  });

  it("passwordless login completes like a normal login", async () => {
    (startAuthentication as any).mockResolvedValue({ id: "cred" });
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { options: {}, challenge_id: "ch" } })
      .mockResolvedValueOnce({ data: { access_token: "jwt" } });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { id: "1", email: "a@aegis.ai", name: "A" },
    });
    renderLogin();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Se connecter avec une passkey/ }),
      );
    });
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/finish", {
      challenge_id: "ch",
      credential: { id: "cred" },
    });
    expect(api.get).toHaveBeenCalledWith("/auth/me", {
      headers: { Authorization: "Bearer jwt" },
    });
  });

  it("a cancelled dialog shows no error and no session", async () => {
    (startAuthentication as any).mockRejectedValue(
      Object.assign(new Error("x"), { name: "NotAllowedError" }),
    );
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { options: {}, challenge_id: "ch" },
    });
    renderLogin();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Se connecter avec une passkey/ }),
      );
    });
    expect(screen.queryByText(/erreur/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/non reconnue/i)).not.toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(
      screen.getByRole("button", { name: /Se connecter avec une passkey/ }),
    ).toBeEnabled();
  });

  it("shows both code field and passkey button when methods include both", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        requires_totp: true,
        mfa_methods: ["totp", "passkey"],
        mfa_token: "mfa",
      },
    });
    renderLogin();
    await submitPassword();
    expect(
      await screen.findByLabelText("Code à 6 chiffres"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Utiliser une passkey" }),
    ).toBeInTheDocument();
  });

  it("passkey-only account: no code field, passkey button, recovery link; passkey satisfies the mfa token", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { mfa_methods: ["passkey"], mfa_token: "mfa" },
    });
    renderLogin();
    await submitPassword();
    const btn = await screen.findByRole("button", {
      name: "Utiliser une passkey",
    });
    expect(
      screen.queryByLabelText("Code à 6 chiffres"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Utiliser un code de récupération" }),
    ).toBeInTheDocument();

    (startAuthentication as any).mockResolvedValue({ id: "cred" });
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { options: {}, challenge_id: "ch" } })
      .mockResolvedValueOnce({
        data: { access_token: "jwt", user: { id: "1", email: "a", name: "A" } },
      });
    await act(async () => {
      fireEvent.click(btn);
    });
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/passkey/login/start", {
      mfa_token: "mfa",
    });
  });

  it("passkey-only account can switch to a recovery code", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { mfa_methods: ["passkey"], mfa_token: "mfa" },
    });
    renderLogin();
    await submitPassword();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Utiliser un code de récupération",
      }),
    );
    expect(screen.getByLabelText("Code de récupération")).toBeInTheDocument();
  });
  it("shows the lost-second-factor link in every second-factor view", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        requires_totp: true,
        mfa_methods: ["totp", "passkey"],
        mfa_token: "mfa",
      },
    });
    renderLogin();
    await submitPassword();
    const name = "Je n'ai plus mon second facteur";
    // TOTP + passkey view
    expect(await screen.findByRole("link", { name })).toHaveAttribute(
      "href",
      "/recover-2fa",
    );
    // recovery-code view
    fireEvent.click(
      screen.getByRole("button", { name: "Utiliser un code de récupération" }),
    );
    expect(screen.getByRole("link", { name })).toBeInTheDocument();
  });

  it("shows the lost-second-factor link for passkey-only accounts", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { mfa_methods: ["passkey"], mfa_token: "mfa" },
    });
    renderLogin();
    await submitPassword();
    expect(
      await screen.findByRole("link", {
        name: "Je n'ai plus mon second facteur",
      }),
    ).toBeInTheDocument();
  });
});

import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Settings } from "../pages/Settings";
import { MemoryRouter } from "react-router-dom";
import { api } from "../api/Axios";

// Mock Axios API
vi.mock("../api/Axios", () => ({
  api: {
    put: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

// Mock AuthStore with selector support
const mockSetAuth = vi.fn();
let mockState = {
  user: {
    id: "1",
    name: "Enzo Gaggiotti",
    email: "enzo@aegis.ai",
    role: "admin",
    avatar_url: "",
  },
  accessToken: "fake-jwt",
  setAuth: mockSetAuth,
};

vi.mock("../store/AuthStore", () => ({
  useAuthStore: vi.fn((selector) =>
    selector ? selector(mockState) : mockState,
  ),
}));

describe("Settings Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(),
      },
    });
    mockState = {
      user: {
        id: "1",
        name: "Enzo Gaggiotti",
        email: "enzo@aegis.ai",
        role: "admin",
        avatar_url: "",
      },
      accessToken: "fake-jwt",
      setAuth: mockSetAuth,
    };
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") {
        return Promise.resolve({ data: { agents: [] } });
      }
      if (url === "/auth/sessions") {
        return Promise.resolve({ data: { sessions: [] } });
      }
      return Promise.reject(new Error("Not mocked"));
    });
  });

  const mockSessions = () =>
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") return Promise.resolve({ data: { agents: [] } });
      if (url === "/auth/sessions")
        return Promise.resolve({
          data: {
            sessions: [
              {
                id: "s1",
                device_name: "Mac",
                browser: "Chrome",
                os: "macOS",
                ip_address: "1.2.3.4",
                country: "France",
                city: "Paris",
                created_at: "2026-12-20T10:00:00Z",
                last_active_at: "2026-12-24T09:00:00Z",
                is_current: true,
              },
              {
                id: "s2",
                device_name: "iPhone",
                browser: "Safari",
                os: "iOS",
                ip_address: "5.6.7.8",
                country: "France",
                city: "Lyon",
                created_at: "2026-12-18T10:00:00Z",
                last_active_at: "2026-12-22T09:00:00Z",
                is_current: false,
              },
            ],
          },
        });
      return Promise.reject(new Error("Not mocked"));
    });

  it("lists active sessions and marks the current one", async () => {
    mockSessions();
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Sécurité"));
    await waitFor(() =>
      expect(screen.getByText(/cet appareil/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/iPhone/)).toBeInTheDocument();
    expect(screen.getAllByText("Déconnecter").length).toBe(1); // only the non-current session gets the button
  });

  it("does not render 'undefined' when browser/city/country are missing", async () => {
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") return Promise.resolve({ data: { agents: [] } });
      if (url === "/auth/sessions")
        return Promise.resolve({
          data: {
            sessions: [
              {
                id: "s1",
                device_name: "Mac",
                created_at: "2026-12-20T10:00:00Z",
                last_active_at: "2026-12-24T09:00:00Z",
                is_current: true,
              },
            ],
          },
        });
      return Promise.reject(new Error("Not mocked"));
    });
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Sécurité"));
    const row = await screen.findByText(/cet appareil/i);
    expect(row).toHaveTextContent("Mac (cet appareil)");
    expect(row.textContent).not.toMatch(/undefined/);
  });

  it("shows an error and disables revoke-others when sessions fail to load or no others exist", async () => {
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") return Promise.resolve({ data: { agents: [] } });
      if (url === "/auth/sessions")
        return Promise.reject({ response: { data: { error: "Sessions KO" } } });
      return Promise.reject(new Error("Not mocked"));
    });
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Sécurité"));
    expect(await screen.findByText("Sessions KO")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Déconnecter tous les autres appareils",
      }),
    ).toBeDisabled();
  });

  it("revokes a session when its Déconnecter button is clicked", async () => {
    mockSessions();
    vi.mocked(api.post).mockResolvedValue({ data: { success: true } });
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Sécurité"));
    const button = await screen.findByText("Déconnecter");
    fireEvent.click(button);
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/auth/sessions/s2/revoke"),
    );
  });

  it("revokes all other sessions with confirmation", async () => {
    mockSessions();
    vi.mocked(api.post).mockResolvedValue({ data: { revoked_count: 1 } });
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Sécurité"));
    fireEvent.click(
      await screen.findByText("Déconnecter tous les autres appareils"),
    );
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Confirmer" }));
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/auth/sessions/revoke-others"),
    );
  });

  describe("two-factor authentication", () => {
    const openSecurity = () => {
      render(
        <MemoryRouter>
          <Settings />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByText("Sécurité"));
    };

    it("shows 'Activer la 2FA' when totp is disabled", () => {
      openSecurity();
      expect(
        screen.getByRole("button", { name: "Activer la 2FA" }),
      ).toBeInTheDocument();
      expect(screen.queryByText("2FA activée")).not.toBeInTheDocument();
    });

    it("clicking 'Activer la 2FA' displays the QR code and secret", async () => {
      vi.mocked(api.post).mockResolvedValueOnce({
        data: {
          secret: "JBSWY3DPEHPK3PXP",
          otpauth_uri:
            "otpauth://totp/Aegis:enzo@aegis.ai?secret=JBSWY3DPEHPK3PXP",
        },
      });
      openSecurity();
      fireEvent.click(screen.getByRole("button", { name: "Activer la 2FA" }));
      expect(await screen.findByText("JBSWY3DPEHPK3PXP")).toBeInTheDocument();
      expect(api.post).toHaveBeenCalledWith("/auth/totp/enroll/start");
      expect(screen.getByRole("img", { name: /QR code/i })).toBeInTheDocument();
      expect(screen.getByLabelText("Code à 6 chiffres")).toBeInTheDocument();
    });

    it("confirming with the right code shows the enabled state", async () => {
      vi.mocked(api.post)
        .mockResolvedValueOnce({
          data: { secret: "JBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/x" },
        })
        .mockResolvedValueOnce({ data: { success: true } });
      openSecurity();
      fireEvent.click(screen.getByRole("button", { name: "Activer la 2FA" }));
      const codeInput = await screen.findByLabelText("Code à 6 chiffres");
      fireEvent.change(codeInput, { target: { value: "123456" } });
      fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
      expect(await screen.findByText("2FA activée")).toBeInTheDocument();
      expect(api.post).toHaveBeenCalledWith("/auth/totp/enroll/confirm", {
        code: "123456",
      });
      expect(mockSetAuth).toHaveBeenCalledWith(
        "fake-jwt",
        expect.objectContaining({ totp_enabled: true }),
      );
    });

    it("shows the API error when the confirmation code is wrong", async () => {
      vi.mocked(api.post)
        .mockResolvedValueOnce({
          data: { secret: "JBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/x" },
        })
        .mockRejectedValueOnce({
          response: { data: { error: "Code invalide" } },
        });
      openSecurity();
      fireEvent.click(screen.getByRole("button", { name: "Activer la 2FA" }));
      fireEvent.change(await screen.findByLabelText("Code à 6 chiffres"), {
        target: { value: "000000" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
      expect(await screen.findByText("Code invalide")).toBeInTheDocument();
      expect(screen.queryByText("2FA activée")).not.toBeInTheDocument();
    });

    it("disabling asks for password and code, then shows the disabled state", async () => {
      mockState.user = { ...mockState.user, totp_enabled: true } as any;
      vi.mocked(api.post).mockResolvedValueOnce({ data: { success: true } });
      openSecurity();
      expect(screen.getByText("2FA activée")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Désactiver" }));
      fireEvent.change(await screen.findByLabelText("Mot de passe"), {
        target: { value: "my-password" },
      });
      fireEvent.change(screen.getByLabelText("Code à 6 chiffres"), {
        target: { value: "654321" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Désactiver la 2FA" }),
      );
      await waitFor(() =>
        expect(api.post).toHaveBeenCalledWith("/auth/totp/disable", {
          password: "my-password",
          code: "654321",
        }),
      );
      expect(
        await screen.findByRole("button", { name: "Activer la 2FA" }),
      ).toBeInTheDocument();
      expect(mockSetAuth).toHaveBeenCalledWith(
        "fake-jwt",
        expect.objectContaining({ totp_enabled: false }),
      );
    });
  });

  describe("recovery codes", () => {
    const tenCodes = Array.from({ length: 10 }, (_, i) => `ABCDE-FGH${i}J`);
    const openSecurity = () => {
      render(
        <MemoryRouter>
          <Settings />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByText("Sécurité"));
    };

    it("shows the codes panel after enrollment, gated by the checkbox", async () => {
      vi.mocked(api.post)
        .mockResolvedValueOnce({
          data: { secret: "JBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/x" },
        })
        .mockResolvedValueOnce({
          data: { success: true, recovery_codes: tenCodes },
        });
      openSecurity();
      fireEvent.click(screen.getByRole("button", { name: "Activer la 2FA" }));
      fireEvent.change(await screen.findByLabelText("Code à 6 chiffres"), {
        target: { value: "123456" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
      expect(await screen.findAllByText(/^ABCDE-FGH\dJ$/)).toHaveLength(10);
      const close = screen.getByRole("button", { name: "Terminer" });
      expect(close).toBeDisabled();
      fireEvent.click(screen.getByLabelText("J'ai enregistré mes codes"));
      expect(close).toBeEnabled();
    });

    it("shows 'N codes restants' without warning above 2", () => {
      mockState.user = {
        ...mockState.user,
        totp_enabled: true,
        recovery_codes_generated: true,
        recovery_codes_remaining: 7,
      } as any;
      openSecurity();
      expect(screen.getByText("7 codes restants")).toBeInTheDocument();
      expect(screen.queryByText(/peu de codes/)).not.toBeInTheDocument();
    });

    it("warns when 2 or fewer codes remain", () => {
      mockState.user = {
        ...mockState.user,
        totp_enabled: true,
        recovery_codes_generated: true,
        recovery_codes_remaining: 2,
      } as any;
      openSecurity();
      expect(screen.getByText("2 codes restants")).toBeInTheDocument();
      expect(screen.getByText(/peu de codes/)).toBeInTheDocument();
    });

    it("warns about zero codes only when they were generated", () => {
      mockState.user = {
        ...mockState.user,
        totp_enabled: true,
        recovery_codes_generated: true,
      } as any;
      openSecurity();
      expect(screen.getByText("0 codes restants")).toBeInTheDocument();
      expect(screen.getByText(/Plus aucun code/)).toBeInTheDocument();
    });

    it("regenerate dialog needs password and code, then shows the new codes", async () => {
      mockState.user = {
        ...mockState.user,
        totp_enabled: true,
        recovery_codes_generated: true,
        recovery_codes_remaining: 1,
      } as any;
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { recovery_codes: tenCodes },
      });
      openSecurity();
      fireEvent.click(
        screen.getByRole("button", { name: "Régénérer les codes" }),
      );
      const submit = (
        await screen.findAllByRole("button", { name: "Régénérer les codes" })
      ).find((b) => b.getAttribute("type") === "submit")!;
      expect(submit).toBeDisabled();
      fireEvent.change(screen.getByLabelText("Mot de passe"), {
        target: { value: "pw" },
      });
      fireEvent.change(screen.getByLabelText("Code à 6 chiffres"), {
        target: { value: "654321" },
      });
      expect(submit).toBeEnabled();
      fireEvent.click(submit);
      expect(await screen.findAllByText(/^ABCDE-FGH\dJ$/)).toHaveLength(10);
      expect(api.post).toHaveBeenCalledWith("/auth/totp/recovery/regenerate", {
        password: "pw",
        code: "654321",
      });
    });

    it("shows the banner when 2FA is on and no codes were generated", () => {
      mockState.user = { ...mockState.user, totp_enabled: true } as any;
      openSecurity();
      expect(
        screen.getByText(/pas de codes de récupération/),
      ).toBeInTheDocument();
    });

    it("never shows banner nor counter when 2FA is off", () => {
      openSecurity();
      expect(
        screen.queryByText(/pas de codes de récupération/),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/codes? restants?/)).not.toBeInTheDocument();
    });
  });

  it("renders the profile tab by default", () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByText("Paramètres")).toBeInTheDocument();
    expect(screen.getByText("Enzo Gaggiotti")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nouveau nom/i)).toHaveValue("");
  });

  it("switches tabs correctly", () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    // Switch to Security
    fireEvent.click(screen.getByText("Sécurité"));
    expect(screen.getByText("Sécurité du Compte")).toBeInTheDocument();

    // No placeholder "coming soon" tab is exposed
    expect(screen.queryByText("Notifications")).not.toBeInTheDocument();

    // Billing now only lives on the dedicated /billing page, not as a tab here
    expect(screen.queryByText("Facturation")).not.toBeInTheDocument();
  });

  it("handles name update successfully", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: {} }); // Mock /auth/login for password
    vi.mocked(api.put).mockResolvedValueOnce({ data: {} });

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/Nouveau nom/i);
    fireEvent.change(nameInput, { target: { value: "New Name" } });

    fireEvent.click(screen.getByText("Enregistrer le nom"));

    // Modal appears, type password
    const pwdInput = await screen.findByPlaceholderText(
      "Votre mot de passe actuel",
    );
    fireEvent.change(pwdInput, { target: { value: "mypassword" } });
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/login", {
        email: "enzo@aegis.ai",
        password: "mypassword",
      });
      expect(api.put).toHaveBeenCalledWith("/users/me/profile", {
        name: "New Name",
        avatar_url: "",
      });
      expect(mockSetAuth).toHaveBeenCalledWith(
        "fake-jwt",
        expect.objectContaining({ name: "New Name", avatar_url: "" }),
      );
      expect(screen.getByText("Profil mis à jour")).toBeInTheDocument();
    });
  });

  it("handles email update successfully", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: {} }); // Mock /auth/login for password
    vi.mocked(api.put).mockResolvedValueOnce({ data: {} });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "1",
        name: "Enzo Gaggiotti",
        email: "new@aegis.ai",
        role: "admin",
      },
    });

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    const emailInput = screen.getByLabelText(/Nouvelle adresse email/i);
    fireEvent.change(emailInput, { target: { value: "new@aegis.ai" } });

    fireEvent.click(screen.getByText("Mettre à jour l'identifiant"));

    // Modal appears, type password
    const pwdInput = await screen.findByPlaceholderText(
      "Votre mot de passe actuel",
    );
    fireEvent.change(pwdInput, { target: { value: "mypassword" } });
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/login", {
        email: "enzo@aegis.ai",
        password: "mypassword",
      });
      expect(api.put).toHaveBeenCalledWith("/users/me/email", {
        email: "new@aegis.ai",
      });
      expect(api.get).toHaveBeenCalledWith("/auth/me");
      expect(mockSetAuth).toHaveBeenCalledWith(
        "fake-jwt",
        expect.objectContaining({ email: "new@aegis.ai" }),
      );
      expect(screen.getByText("Email mis à jour")).toBeInTheDocument();
    });
  });

  it("handles name update failure", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: {} });
    vi.mocked(api.put).mockRejectedValueOnce({
      response: { data: { error: "Update failed" } },
    });

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/Nouveau nom/i);
    fireEvent.change(nameInput, { target: { value: "New Name" } });

    fireEvent.click(screen.getByText("Enregistrer le nom"));

    // Modal appears
    const pwdInput = await screen.findByPlaceholderText(
      "Votre mot de passe actuel",
    );
    fireEvent.change(pwdInput, { target: { value: "mypassword" } });
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await waitFor(() => {
      expect(screen.getByText("Update failed")).toBeInTheDocument();
    });
  });

  it("updates password validation markers as user types", () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Sécurité"));

    const newPasswordInput = screen.getByLabelText(/Nouveau mot de passe/i);

    // Initially requirements are not met
    expect(screen.getByText("12+ symb.")).toHaveClass("c_muted");

    // Type a compliant password
    fireEvent.change(newPasswordInput, { target: { value: "Complex1234!" } });

    expect(screen.getByText("12+ symb.")).toHaveClass("c_successInk");
    expect(screen.getByText("Majuscule")).toHaveClass("c_successInk");
    expect(screen.getByText("Chiffre")).toHaveClass("c_successInk");
    expect(screen.getByText("Spécial")).toHaveClass("c_successInk");
  });

  it("handles photo deletion successfully", async () => {
    vi.mocked(api.delete).mockResolvedValueOnce({ data: {} });

    // Set an initial avatar to show the delete button
    mockState.user.avatar_url = "some-url";

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText(/Modifier la photo/i));
    fireEvent.click(screen.getByText(/Supprimer la photo/i));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/users/me/profile/avatar");
      expect(mockSetAuth).toHaveBeenCalledWith(
        "fake-jwt",
        expect.objectContaining({ avatar_url: "" }),
      );
    });
  });

  it("handles password update successfully", async () => {
    vi.mocked(api.put).mockResolvedValueOnce({ data: {} });

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Sécurité"));

    fireEvent.change(screen.getByLabelText(/Mot de passe actuel/i), {
      target: { value: "OldPass1!" },
    });
    fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), {
      target: { value: "NewPass1234!" },
    });
    fireEvent.change(screen.getByLabelText(/Confirmation/i), {
      target: { value: "NewPass1234!" },
    });

    fireEvent.click(screen.getByText("Mettre à jour la sécurité"));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/users/me/password", {
        old_password: "OldPass1!",
        new_password: "NewPass1234!",
      });
      expect(screen.getByText("Mot de passe modifié")).toBeInTheDocument();
    });
  });

  it("does not expose agent management tabs anymore", () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.queryByText("Agents & Token")).not.toBeInTheDocument();
    expect(screen.queryByText("Agents clients")).not.toBeInTheDocument();
  });

  it("shows error when passwords do not match", async () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    // Switch to Security tab via the nav button
    const securityTab = screen.getByRole("tab", { name: /sécurité/i });
    fireEvent.click(securityTab);

    // Fill all password fields
    fireEvent.change(screen.getByLabelText(/Mot de passe actuel/i), {
      target: { value: "OldPassword1!" },
    });
    fireEvent.change(screen.getByLabelText(/Nouveau mot de passe/i), {
      target: { value: "NewPass1234!" },
    });
    fireEvent.change(screen.getByLabelText(/Confirmation/i), {
      target: { value: "Mismatch1234!" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Mettre à jour la sécurité/i }),
    );

    expect(
      await screen.findByText("Mots de passe différents"),
    ).toBeInTheDocument();
  });

  it("generates correct initials from name", () => {
    const { unmount } = render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByText("EG")).toBeInTheDocument();

    unmount();

    mockState = {
      ...mockState,
      user: {
        id: "1",
        email: "enzo@aegis.ai",
        role: "admin",
        name: "John Doe",
        avatar_url: "",
      },
    };

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
  });
});

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Login } from "../pages/Login";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { installMemoryStorage } from "./memoryStorage";

// Mock api directly using spyOn instead of module mock to avoid hoisting issues
vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
  },
}));

describe("Login Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it("should render login form", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("Adresse e-mail")).toBeInTheDocument();
    expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Se connecter" }),
    ).toBeInTheDocument();
  });

  it("should show the Aegis AI brand and a single page heading", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    expect(screen.getByText("AEGIS AI")).toBeInTheDocument();
    expect(screen.getByAltText("Aegis AI Logo")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { name: "Accédez à votre console" }),
    ).toBeInTheDocument();
  });

  it("should handle successful login and redirect", async () => {
    const mockUser = { id: "1", email: "test@aegis.ai", name: "Test User" };
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", user: mockUser },
    });

    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/login", state: { from: { pathname: "/users" } } },
        ]}
      >
        <Login />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "test@aegis.ai" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "AegisSecur1ty!" },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    });

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "test@aegis.ai",
      password: "AegisSecur1ty!",
    });
  });

  it("should display error message on 401", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      response: { status: 401 },
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "test@aegis.ai" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "AegisSecur1ty!" },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    });

    await waitFor(() => {
      expect(
        screen.getByText("Identifiants incorrects. Veuillez réessayer."),
      ).toBeInTheDocument();
    });
  });

  it("should display generic error on other failures", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Network Error"));

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "test@aegis.ai" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "AegisSecur1ty!" },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    });

    await waitFor(() => {
      expect(
        screen.getByText("Une erreur est survenue lors de la connexion."),
      ).toBeInTheDocument();
    });
  });

  it("should handle mailing link click", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    const link = screen.getByText("contact@aegis-ai.fr");
    expect(link).toHaveAttribute("href", "mailto:contact@aegis-ai.fr");
  });
  it("should have a link to the forgot-password page", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    expect(screen.getByText("Mot de passe oublié ?")).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });
  it("should toggle password visibility", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText("Mot de passe");
    expect(passwordInput).toHaveAttribute("type", "password");

    // The first button in the DOM is the password toggle, the second is submit
    const toggleButton = screen.getAllByRole("button")[0];

    // Toggle to text
    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute("type", "text");

    // Toggle back to password
    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  describe("two-factor step", () => {
    const loginToCodeStep = async () => {
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { requires_totp: true, mfa_token: "mfa-jwt" },
      });
      render(
        <MemoryRouter>
          <Login />
        </MemoryRouter>,
      );
      fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
        target: { value: "test@aegis.ai" },
      });
      fireEvent.change(screen.getByLabelText("Mot de passe"), {
        target: { value: "AegisSecur1ty!" },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
      });
    };

    it("shows the code step when the login response requires_totp", async () => {
      await loginToCodeStep();
      expect(
        await screen.findByLabelText("Code à 6 chiffres"),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Mot de passe")).not.toBeInTheDocument();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("submitting the right code completes login and navigates", async () => {
      await loginToCodeStep();
      vi.mocked(api.post).mockResolvedValueOnce({
        data: {
          access_token: "jwt",
          user: { id: "1", email: "test@aegis.ai", name: "Test User" },
        },
      });
      fireEvent.change(await screen.findByLabelText("Code à 6 chiffres"), {
        target: { value: "123456" },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Valider" }));
      });
      await waitFor(() =>
        expect(useAuthStore.getState().isAuthenticated).toBe(true),
      );
      expect(api.post).toHaveBeenCalledWith("/auth/login/totp", {
        mfa_token: "mfa-jwt",
        code: "123456",
      });
    });

    it("toggles to a free-text recovery code input and posts it unchanged", async () => {
      await loginToCodeStep();
      fireEvent.click(
        await screen.findByRole("button", {
          name: "Utiliser un code de récupération",
        }),
      );
      const input = screen.getByLabelText("Code de récupération");
      fireEvent.change(input, { target: { value: "abcde-fgh2j" } });
      expect(input).toHaveValue("abcde-fgh2j");
      expect(input).not.toHaveAttribute("maxlength");
      vi.mocked(api.post).mockResolvedValueOnce({
        data: {
          access_token: "jwt",
          user: { id: "1", email: "test@aegis.ai", name: "Test User" },
        },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Valider" }));
      });
      expect(api.post).toHaveBeenCalledWith("/auth/login/totp", {
        mfa_token: "mfa-jwt",
        code: "abcde-fgh2j",
      });
    });

    it("submitting the wrong code shows an error and stays on the code step", async () => {
      await loginToCodeStep();
      vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 401 } });
      fireEvent.change(await screen.findByLabelText("Code à 6 chiffres"), {
        target: { value: "000000" },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Valider" }));
      });
      expect(
        await screen.findByText("Code incorrect. Veuillez réessayer."),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Code à 6 chiffres")).toBeInTheDocument();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });
  });
});

describe("Login device token", () => {
  const user = { id: "1", email: "test@aegis.ai", name: "Test User" };

  const fillAndSubmit = async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "test@aegis.ai" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "AegisSecur1ty!" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    installMemoryStorage();
    useAuthStore.getState().clearAuth();
  });

  it("sends the stored token with the password login and saves the new one", async () => {
    localStorage.setItem("aegis_device_token", "old");
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", user, device_token: "fresh" },
    });
    await fillAndSubmit();
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "test@aegis.ai",
      password: "AegisSecur1ty!",
      device_token: "old",
    });
    expect(localStorage.getItem("aegis_device_token")).toBe("fresh");
  });

  it("omits device_token when none is stored and keeps storage empty if none returned", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", user },
    });
    await fillAndSubmit();
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    const body = vi.mocked(api.post).mock.calls[0][1] as object;
    expect("device_token" in body).toBe(false);
    expect(localStorage.getItem("aegis_device_token")).toBeNull();
  });

  it("does not overwrite the token with an empty response value", async () => {
    localStorage.setItem("aegis_device_token", "old");
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", user, device_token: "" },
    });
    await fillAndSubmit();
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    expect(localStorage.getItem("aegis_device_token")).toBe("old");
  });

  it("sends and saves the token on the TOTP / recovery code step", async () => {
    localStorage.setItem("aegis_device_token", "old");
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { requires_totp: true, mfa_token: "mfa-jwt" },
    });
    await fillAndSubmit();
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", user, device_token: "fresh" },
    });
    fireEvent.change(await screen.findByLabelText("Code à 6 chiffres"), {
      target: { value: "123456" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    });
    await waitFor(() =>
      expect(useAuthStore.getState().isAuthenticated).toBe(true),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/login/totp", {
      mfa_token: "mfa-jwt",
      code: "123456",
      device_token: "old",
    });
    expect(localStorage.getItem("aegis_device_token")).toBe("fresh");
  });
});

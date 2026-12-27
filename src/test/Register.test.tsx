import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Register } from "../pages/Register";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe("Register Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it("should render the registration form", () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("Nom")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Créer mon compte" }),
    ).toBeInTheDocument();
  });

  it("rejects a weak password before calling the API", () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "weak" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    expect(
      screen.getByText("Le mot de passe doit faire au moins 12 caractères."),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("registers, hydrates the profile and navigates to the dashboard", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "new-access-token" },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "ada@example.com",
        name: "Ada Lovelace",
        workspace_id: "ws-1",
        role: "owner",
      },
    });

    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "Str0ng!Pass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/register", {
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "Str0ng!Pass123",
      });
    });

    await waitFor(() => {
      expect(useAuthStore.getState().accessToken).toBe("new-access-token");
    });
    expect(useAuthStore.getState().user?.workspace_id).toBe("ws-1");
    expect(mockNavigate).toHaveBeenCalledWith("/", {
      replace: true,
      state: { justRegistered: true },
    });
  });

  it("navigates back to the preserved invitation link instead of the dashboard", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "new-access-token" },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "ada@example.com",
        name: "Ada Lovelace",
        workspace_id: "ws-1",
        role: "viewer",
      },
    });

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/register",
            state: {
              from: {
                pathname: "/workspace-invitation",
                search: "?token=abc123",
              },
            },
          },
        ]}
      >
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "Str0ng!Pass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        "/workspace-invitation?token=abc123",
        { replace: true },
      );
    });
  });

  it("shows an error when the email is already registered", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 409 } });

    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "Str0ng!Pass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    expect(
      await screen.findByText("Cet email est déjà utilisé."),
    ).toBeInTheDocument();
  });
});

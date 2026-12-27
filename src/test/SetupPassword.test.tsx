import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SetupPassword } from "../pages/SetupPassword";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

describe("SetupPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it("shows a missing token message when the URL has no token", () => {
    render(
      <MemoryRouter initialEntries={["/setup-password"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Token d'invitation manquant dans l'URL."),
    ).toBeInTheDocument();
  });

  it("activates the account and displays the agent token once", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", agent_token: "ag_once" },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "owner@acme.test",
        name: "Owner",
        role: "owner",
        workspace_id: "c-1",
      },
    });

    render(
      <MemoryRouter initialEntries={["/setup-password?token=aegis_inv_valid"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));

    await waitFor(() => {
      expect(screen.getByText("ag_once")).toBeInTheDocument();
    });

    expect(api.post).toHaveBeenCalledWith("/auth/setup-password", {
      token: "aegis_inv_valid",
      password: "NewStrongPassword123!",
    });
    expect(api.get).toHaveBeenCalledWith("/auth/me", {
      headers: { Authorization: "Bearer jwt" },
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it("activates a collaborator account without displaying an agent token", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "jwt", agent_token: "" },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-2",
        email: "viewer@acme.test",
        name: "Viewer",
        role: "viewer",
        workspace_id: "c-1",
      },
    });

    render(
      <MemoryRouter initialEntries={["/setup-password?token=aegis_inv_valid"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));

    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    expect(
      screen.queryByText("Ce token agent ne sera affiché qu'une seule fois."),
    ).not.toBeInTheDocument();
  });

  it("shows an error when the invitation token is rejected", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 401 } });

    render(
      <MemoryRouter initialEntries={["/setup-password?token=bad-token"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));

    await waitFor(() => {
      expect(
        screen.getByText("Le lien d'activation est invalide ou a expiré."),
      ).toBeInTheDocument();
    });
  });

  it("shows a live countdown next to the owner's first agent token", async () => {
    // shouldAdvanceTime keeps testing-library's findBy*/waitFor polling alive.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-23T10:00:00Z"));
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        access_token: "jwt",
        agent_token: "ag_once",
        agent_token_expires_at: "2026-12-23T10:20:00Z",
      },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "owner@acme.test",
        name: "Owner",
        role: "owner",
        workspace_id: "c-1",
      },
    });

    render(
      <MemoryRouter initialEntries={["/setup-password?token=aegis_inv_valid"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));

    await screen.findByText("ag_once");
    // The hook fills in the label from an effect, one render after the token
    // appears, so wait for it rather than asserting synchronously.
    expect(await screen.findByText(/Expire dans 20:00/)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(20 * 60 * 1000);
    });
    expect(screen.getByText(/Token expiré/)).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("does not show a dangling countdown when the backend sends no expiry", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        access_token: "jwt",
        agent_token: "ag_once",
        agent_token_expires_at: "",
      },
    });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "owner@acme.test",
        name: "Owner",
        role: "owner",
        workspace_id: "c-1",
      },
    });

    render(
      <MemoryRouter initialEntries={["/setup-password?token=aegis_inv_valid"]}>
        <SetupPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Activer mon compte" }));

    await screen.findByText("ag_once");

    expect(screen.queryByText(/Expire dans/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Token expiré/)).not.toBeInTheDocument();
  });
});

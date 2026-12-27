import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AcceptWorkspaceInvitation } from "../pages/AcceptWorkspaceInvitation";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

vi.mock("../hooks/useWorkspaces", () => ({
  useWorkspaces: vi.fn(),
}));

const mockedUseWorkspaces = vi.mocked(useWorkspaces);

describe("AcceptWorkspaceInvitation", () => {
  const switchWorkspace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseWorkspaces.mockReturnValue({
      workspaces: [],
      isLoading: false,
      refetch: vi.fn(),
      createWorkspace: vi.fn(),
      switchWorkspace,
    } as any);
  });

  it("shows a missing token message when the URL has no token", () => {
    render(
      <MemoryRouter initialEntries={["/workspace-invitation"]}>
        <AcceptWorkspaceInvitation />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Lien d'invitation manquant dans l'URL."),
    ).toBeInTheDocument();
  });

  it("accepts the invitation and switches into the shared workspace", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        workspace: {
          id: "ws-shared",
          name: "Équipe",
          visibility: "shared",
          role: "viewer",
          active: false,
        },
      },
    });

    render(
      <MemoryRouter initialEntries={["/workspace-invitation?token=inv-123"]}>
        <AcceptWorkspaceInvitation />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Rejoindre l'espace" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/workspaces/invitations/accept", {
        invitation_token: "inv-123",
      });
    });

    await waitFor(() => {
      expect(switchWorkspace).toHaveBeenCalledWith("ws-shared");
    });
  });

  it("shows an explicit error when the invitation was sent to another email", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 403 } });

    render(
      <MemoryRouter initialEntries={["/workspace-invitation?token=inv-123"]}>
        <AcceptWorkspaceInvitation />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Rejoindre l'espace" }));

    expect(
      await screen.findByText("Cette invitation ne vous est pas destinée."),
    ).toBeInTheDocument();
  });

  it("shows an explicit error when the invitation is invalid or expired", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 400 } });

    render(
      <MemoryRouter initialEntries={["/workspace-invitation?token=inv-123"]}>
        <AcceptWorkspaceInvitation />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Rejoindre l'espace" }));

    expect(
      await screen.findByText("Le lien d'invitation est invalide ou a expiré."),
    ).toBeInTheDocument();
  });

  describe("by id", () => {
    const invitation = (state = "pending") => ({
      data: {
        id: "inv-1",
        workspace_id: "ws-1",
        workspace_name: "Équipe Alpha",
        role: "viewer",
        invited_by_email: "boss@example.com",
        state,
        expires_at: "2027-01-01T00:00:00Z",
      },
    });

    const renderById = () =>
      render(
        <MemoryRouter initialEntries={["/workspace-invitation?id=inv-1"]}>
          <Routes>
            <Route
              path="/workspace-invitation"
              element={<AcceptWorkspaceInvitation />}
            />
            <Route path="/" element={<div>dashboard-home</div>} />
          </Routes>
        </MemoryRouter>,
      );

    it("loads by id", async () => {
      vi.mocked(api.get).mockResolvedValueOnce(invitation());
      renderById();

      expect(await screen.findByText(/Équipe Alpha/)).toBeInTheDocument();
      expect(api.get).toHaveBeenCalledWith("/workspaces/invitations/inv-1");
      expect(screen.getByText(/boss@example.com/)).toBeInTheDocument();
      expect(screen.getByText(/Viewer \(Panel\)/)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Rejoindre l'espace" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Refuser" }),
      ).toBeInTheDocument();
    });

    it("accepts by id and switches workspace", async () => {
      vi.mocked(api.get).mockResolvedValueOnce(invitation());
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { workspace: { id: "ws-1" } },
      });
      renderById();

      fireEvent.click(
        await screen.findByRole("button", { name: "Rejoindre l'espace" }),
      );

      await waitFor(() =>
        expect(api.post).toHaveBeenCalledWith(
          "/workspaces/invitations/inv-1/accept",
        ),
      );
      await waitFor(() => expect(switchWorkspace).toHaveBeenCalledWith("ws-1"));
    });

    it("decline calls endpoint and redirects", async () => {
      vi.mocked(api.get).mockResolvedValueOnce(invitation());
      vi.mocked(api.post).mockResolvedValueOnce({ status: 204 });
      renderById();

      fireEvent.click(await screen.findByRole("button", { name: "Refuser" }));

      await waitFor(() =>
        expect(api.post).toHaveBeenCalledWith(
          "/workspaces/invitations/inv-1/decline",
        ),
      );
      expect(await screen.findByText("dashboard-home")).toBeInTheDocument();
    });

    it("expired state hides actions", async () => {
      vi.mocked(api.get).mockResolvedValueOnce(invitation("expired"));
      renderById();

      expect(
        await screen.findByText("Cette invitation a expiré"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Rejoindre l'espace" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Refuser" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /tableau de bord/i }),
      ).toBeInTheDocument();
    });

    it("shows plain messages for accepted and declined states", async () => {
      vi.mocked(api.get).mockResolvedValueOnce(invitation("accepted"));
      const first = renderById();
      expect(
        await screen.findByText("Vous avez déjà rejoint cet espace"),
      ).toBeInTheDocument();
      first.unmount();

      vi.mocked(api.get).mockResolvedValueOnce(invitation("declined"));
      renderById();
      expect(await screen.findByText("Invitation refusée")).toBeInTheDocument();
    });

    it("shows 403 and 404 messages", async () => {
      vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 403 } });
      const first = renderById();
      expect(
        await screen.findByText(
          "Cette invitation est destinée à un autre compte",
        ),
      ).toBeInTheDocument();
      first.unmount();

      vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 404 } });
      renderById();
      expect(
        await screen.findByText("Invitation introuvable"),
      ).toBeInTheDocument();
    });
  });
});

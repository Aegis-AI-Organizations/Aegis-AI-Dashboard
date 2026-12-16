import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AcceptWorkspaceInvitation } from "../pages/AcceptWorkspaceInvitation";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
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

    fireEvent.click(
      screen.getByRole("button", { name: "Rejoindre l'espace" }),
    );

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

    fireEvent.click(
      screen.getByRole("button", { name: "Rejoindre l'espace" }),
    );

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

    fireEvent.click(
      screen.getByRole("button", { name: "Rejoindre l'espace" }),
    );

    expect(
      await screen.findByText("Le lien d'invitation est invalide ou a expiré."),
    ).toBeInTheDocument();
  });
});

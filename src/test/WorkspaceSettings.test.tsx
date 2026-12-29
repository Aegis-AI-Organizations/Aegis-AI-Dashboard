import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WorkspaceSettings } from "../pages/WorkspaceSettings";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../hooks/useWorkspaces", () => ({
  useWorkspaces: vi.fn(),
}));

const mockedUseWorkspaces = vi.mocked(useWorkspaces);

const company = {
  id: "company-1",
  name: "Tenant Corp",
  owner_email: "owner@test.com",
  member_count: 4,
  org_size: "ORGANIZATION_SIZE_11_50",
  org_type: "ORGANIZATION_TYPE_SOFTWARE_DEVELOPMENT",
  token_balance: 42,
};

const privateWorkspace = {
  id: "ws-1",
  name: "Tenant Corp",
  visibility: "private" as const,
  role: "owner" as const,
  active: true,
};

const sharedWorkspace = { ...privateWorkspace, visibility: "shared" as const };

function mockWorkspaces(
  workspaces: (typeof privateWorkspace)[],
  overrides: Partial<ReturnType<typeof useWorkspaces>> = {},
) {
  mockedUseWorkspaces.mockReturnValue({
    workspaces,
    isLoading: false,
    refetch: vi.fn(),
    createWorkspace: vi.fn(),
    switchWorkspace: vi.fn(),
    ...overrides,
  } as any);
}

describe("WorkspaceSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/companies/me") return Promise.resolve({ data: company });
      if (url === "/workspaces/me/members")
        return Promise.resolve({ data: { members: [] } });
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    mockWorkspaces([privateWorkspace]);
  });

  it("loads the current workspace name and no longer shows company fields", async () => {
    render(<WorkspaceSettings />);

    expect(await screen.findByDisplayValue("Tenant Corp")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/companies/me");
    expect(screen.queryByLabelText("Taille")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Secteur")).not.toBeInTheDocument();
    expect(screen.queryByText("Synthèse")).not.toBeInTheDocument();
  });

  it("creates a workspace from the workspace page", async () => {
    const createWorkspace = vi.fn().mockResolvedValue({});
    mockWorkspaces([privateWorkspace], { createWorkspace });
    render(<WorkspaceSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Nouvel espace" }));
    fireEvent.change(screen.getByLabelText("Nom de l'espace"), {
      target: { value: " Équipe Produit " },
    });
    fireEvent.change(screen.getByLabelText("Visibilité"), {
      target: { value: "shared" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    await waitFor(() =>
      expect(createWorkspace).toHaveBeenCalledWith("Équipe Produit", "shared"),
    );
    await waitFor(() =>
      expect(
        screen.queryByLabelText("Nom de l'espace"),
      ).not.toBeInTheDocument(),
    );
  });

  it("saves the workspace name and keeps the stored company fields unchanged", async () => {
    vi.mocked(api.put).mockResolvedValueOnce({
      data: { ...company, name: "Tenant Updated" },
    });

    render(<WorkspaceSettings />);

    fireEvent.change(await screen.findByLabelText("Nom"), {
      target: { value: "Tenant Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sauvegarder/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/companies/me", {
        name: "Tenant Updated",
        org_size: "ORGANIZATION_SIZE_11_50",
        org_type: "ORGANIZATION_TYPE_SOFTWARE_DEVELOPMENT",
      });
      expect(screen.getByText("Espace mis à jour.")).toBeInTheDocument();
    });
  });

  it("requires a workspace name before saving", async () => {
    render(<WorkspaceSettings />);

    fireEvent.change(await screen.findByLabelText("Nom"), {
      target: { value: " " },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sauvegarder/i }));

    expect(
      await screen.findByText("Le nom est obligatoire."),
    ).toBeInTheDocument();
    expect(api.put).not.toHaveBeenCalled();
  });

  it("shows the private workspace and offers to convert it to shared", async () => {
    const refetch = vi.fn();
    mockWorkspaces([privateWorkspace], { refetch });
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: { workspace: sharedWorkspace },
    });

    render(<WorkspaceSettings />);

    expect(await screen.findByText("Privé")).toBeInTheDocument();
    const workspaceCard = screen
      .getByRole("heading", { name: "Visibilité et membres" })
      .closest("section");
    expect(workspaceCard).not.toBe(
      screen
        .getByRole("heading", { name: "Nom de l'espace" })
        .closest("section"),
    );
    expect(workspaceCard).toContainElement(
      screen.getByRole("button", { name: "Rendre l'espace partagé" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Rendre l'espace partagé" }),
    );

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/workspaces/me/visibility", {
        visibility: "shared",
      });
      expect(refetch).toHaveBeenCalled();
    });
  });

  it("lists members and lets the owner invite a new one in a shared workspace", async () => {
    mockWorkspaces([sharedWorkspace]);
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/companies/me") return Promise.resolve({ data: company });
      if (url === "/workspaces/me/members")
        return Promise.resolve({
          data: {
            members: [
              { user_id: "u-owner", email: "owner@test.com", role: "owner" },
              { user_id: "u-2", email: "member@test.com", role: "viewer" },
            ],
          },
        });
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { invitation_token: "aegis_ws_abc123" },
    });

    render(<WorkspaceSettings />);

    expect(await screen.findByText("member@test.com")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email à inviter"), {
      target: { value: "new@test.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Inviter" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/workspaces/me/invitations", {
        email: "new@test.com",
        role: "viewer",
      });
    });
    expect(await screen.findByText(/aegis_ws_abc123/)).toBeInTheDocument();
  });

  it("updates a member's role and removes a member", async () => {
    mockWorkspaces([sharedWorkspace]);
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/companies/me") return Promise.resolve({ data: company });
      if (url === "/workspaces/me/members")
        return Promise.resolve({
          data: {
            members: [
              { user_id: "u-owner", email: "owner@test.com", role: "owner" },
              { user_id: "u-2", email: "member@test.com", role: "viewer" },
            ],
          },
        });
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: { user_id: "u-2", role: "operateur" },
    });
    vi.mocked(api.delete).mockResolvedValueOnce({ data: { success: true } });

    render(<WorkspaceSettings />);

    await screen.findByText("member@test.com");

    fireEvent.change(screen.getByLabelText("Rôle de member@test.com"), {
      target: { value: "operateur" },
    });

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith("/workspaces/me/members/u-2", {
        role: "operateur",
      });
    });

    fireEvent.click(screen.getByLabelText("Retirer member@test.com"));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/workspaces/me/members/u-2");
    });
  });

  it("offers the security reset only for resettable members and confirms it", async () => {
    mockWorkspaces([sharedWorkspace]);
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/companies/me") return Promise.resolve({ data: company });
      if (url === "/workspaces/me/members")
        return Promise.resolve({
          data: {
            members: [
              {
                user_id: "u-owner",
                email: "owner@test.com",
                role: "owner",
                security_resettable: true,
              },
              {
                user_id: "u-2",
                email: "member@test.com",
                role: "viewer",
                security_resettable: true,
              },
              { user_id: "u-3", email: "other@test.com", role: "viewer" },
            ],
          },
        });
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    vi.mocked(api.post).mockResolvedValueOnce({ data: { success: true } });

    render(<WorkspaceSettings />);
    await screen.findByText("member@test.com");

    expect(
      screen.queryByLabelText("Réinitialiser la sécurité de owner@test.com"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Réinitialiser la sécurité de other@test.com"),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByLabelText("Réinitialiser la sécurité de member@test.com"),
    );
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Réinitialiser" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/workspaces/me/members/u-2/reset-security",
        { password: "secret" },
        expect.anything(),
      );
    });
    expect(
      await screen.findByText(/Sécurité de member@test.com réinitialisée/),
    ).toBeInTheDocument();
  });

  it("disables converting back to private while other members remain", async () => {
    mockWorkspaces([sharedWorkspace]);
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/companies/me") return Promise.resolve({ data: company });
      if (url === "/workspaces/me/members")
        return Promise.resolve({
          data: {
            members: [
              { user_id: "u-owner", email: "owner@test.com", role: "owner" },
              { user_id: "u-2", email: "member@test.com", role: "viewer" },
            ],
          },
        });
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });

    render(<WorkspaceSettings />);

    await screen.findByText("member@test.com");

    expect(
      screen.getByRole("button", { name: "Repasser en espace privé" }),
    ).toBeDisabled();
  });
});

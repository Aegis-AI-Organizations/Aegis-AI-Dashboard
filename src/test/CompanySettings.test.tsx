import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CompanySettings } from "../pages/CompanySettings";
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

describe("CompanySettings", () => {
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

  it("loads the current company", async () => {
    render(<CompanySettings />);

    expect(await screen.findByDisplayValue("Tenant Corp")).toBeInTheDocument();
    expect(screen.getByText("owner@test.com")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/companies/me");
  });

  it("creates a workspace from company settings", async () => {
    const createWorkspace = vi.fn().mockResolvedValue({});
    mockWorkspaces([privateWorkspace], { createWorkspace });
    render(<CompanySettings />);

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

  it("saves editable company fields", async () => {
    vi.mocked(api.put).mockResolvedValueOnce({
      data: {
        ...company,
        name: "Tenant Updated",
        org_size: "ORGANIZATION_SIZE_51_200",
        org_type: "ORGANIZATION_TYPE_FINANCIAL_SERVICES",
      },
    });

    render(<CompanySettings />);

    fireEvent.change(await screen.findByLabelText("Nom de l'entreprise"), {
      target: { value: "Tenant Updated" },
    });
    expect(screen.getByLabelText("Taille")).toHaveValue(
      "ORGANIZATION_SIZE_11_50",
    );
    expect(screen.getByLabelText("Secteur")).toHaveValue(
      "ORGANIZATION_TYPE_SOFTWARE_DEVELOPMENT",
    );
    fireEvent.change(screen.getByLabelText("Taille"), {
      target: { value: "ORGANIZATION_SIZE_51_200" },
    });
    fireEvent.change(screen.getByLabelText("Secteur"), {
      target: { value: "ORGANIZATION_TYPE_FINANCIAL_SERVICES" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sauvegarder/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/companies/me", {
        name: "Tenant Updated",
        org_size: "ORGANIZATION_SIZE_51_200",
        org_type: "ORGANIZATION_TYPE_FINANCIAL_SERVICES",
      });
      expect(screen.getByText("Entreprise mise à jour.")).toBeInTheDocument();
    });
  });

  it("requires a company name before saving", async () => {
    render(<CompanySettings />);

    fireEvent.change(await screen.findByLabelText("Nom de l'entreprise"), {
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

    render(<CompanySettings />);

    expect(await screen.findByText("Privé")).toBeInTheDocument();
    const workspaceCard = screen
      .getByRole("heading", { name: "Espace de travail" })
      .closest("section");
    expect(workspaceCard).not.toBe(
      screen.getByRole("heading", { name: "Informations" }).closest("section"),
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

    render(<CompanySettings />);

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

    render(<CompanySettings />);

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

    render(<CompanySettings />);

    await screen.findByText("member@test.com");

    expect(
      screen.getByRole("button", { name: "Repasser en espace privé" }),
    ).toBeDisabled();
  });
});

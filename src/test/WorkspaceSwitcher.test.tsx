import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { WorkspaceSwitcher } from "../components/layout/WorkspaceSwitcher";
import { useAuthStore } from "../store/AuthStore";
import { useWorkspaces } from "../hooks/useWorkspaces";

vi.mock("../hooks/useWorkspaces", () => ({
  useWorkspaces: vi.fn(),
}));

const mockedUseWorkspaces = vi.mocked(useWorkspaces);

const workspaces = [
  {
    id: "ws-a",
    name: "Perso",
    visibility: "private" as const,
    role: "owner" as const,
    active: true,
  },
  {
    id: "ws-b",
    name: "Équipe",
    visibility: "shared" as const,
    role: "viewer" as const,
    active: false,
  },
];

describe("WorkspaceSwitcher", () => {
  const switchWorkspace = vi.fn();
  const createWorkspace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().setAuth("token", {
      id: "u-1",
      email: "ada@example.com",
      name: "Ada",
      workspace_id: "ws-a",
      company_name: "Perso",
      role: "owner",
    } as any);
    mockedUseWorkspaces.mockReturnValue({
      workspaces,
      isLoading: false,
      refetch: vi.fn(),
      createWorkspace,
      switchWorkspace,
    } as any);
  });

  it("shows the active workspace name on the trigger button", () => {
    render(<WorkspaceSwitcher />);
    expect(screen.getByRole("button", { name: /Perso/ })).toBeInTheDocument();
  });

  it("opens a dropdown listing every workspace with its visibility and role", () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));

    expect(screen.getByText("Équipe")).toBeInTheDocument();
    expect(screen.getByText("Privé")).toBeInTheDocument();
    expect(screen.getByText("Partagé")).toBeInTheDocument();
  });

  it("switches workspace when a non-active entry is clicked", async () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));
    fireEvent.click(screen.getByText("Équipe"));

    await waitFor(() => {
      expect(switchWorkspace).toHaveBeenCalledWith("ws-b");
    });
  });

  it("opens the creation modal and submits a new workspace", async () => {
    createWorkspace.mockResolvedValueOnce({
      id: "ws-c",
      name: "Nouveau",
      visibility: "private",
      role: "owner",
      active: false,
    });

    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));
    fireEvent.click(screen.getByRole("button", { name: "Nouvel espace" }));

    fireEvent.change(screen.getByLabelText("Nom de l'espace"), {
      target: { value: "Nouveau" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    await waitFor(() => {
      expect(createWorkspace).toHaveBeenCalledWith("Nouveau", "private");
    });
  });
});

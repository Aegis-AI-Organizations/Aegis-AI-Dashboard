import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useNavigate } from "react-router-dom";
import { WorkspaceSwitcher } from "../components/layout/WorkspaceSwitcher";
import { useAuthStore } from "../store/AuthStore";
import { useWorkspaces } from "../hooks/useWorkspaces";

vi.mock("../hooks/useWorkspaces", () => ({
  useWorkspaces: vi.fn(),
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: vi.fn() };
});

const mockedUseWorkspaces = vi.mocked(useWorkspaces);
const mockedUseNavigate = vi.mocked(useNavigate);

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
  const navigate = vi.fn();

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
      switchWorkspace,
    } as any);
    mockedUseNavigate.mockReturnValue(navigate);
  });

  it("shows the active workspace name on the trigger button", () => {
    render(<WorkspaceSwitcher />);
    expect(screen.getByRole("button", { name: /Perso/ })).toBeInTheDocument();
  });

  it("opens a dropdown listing every workspace and marks the active one", () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));

    expect(screen.getByText("Équipe")).toBeInTheDocument();
    expect(
      within(screen.getByRole("menuitem", { name: /Perso/ })).getByLabelText(
        "Espace actif",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("menuitem", { name: /Équipe/ })).queryByLabelText(
        "Espace actif",
      ),
    ).not.toBeInTheDocument();
  });

  it("filters the workspace list with the search field", () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));

    fireEvent.change(screen.getByLabelText("Rechercher un espace"), {
      target: { value: "équ" },
    });

    expect(screen.getByText("Équipe")).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: /Perso/ }),
    ).not.toBeInTheDocument();
  });

  it("switches workspace when a non-active entry is clicked", async () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));
    fireEvent.click(screen.getByText("Équipe"));

    await waitFor(() => {
      expect(switchWorkspace).toHaveBeenCalledWith("ws-b");
    });
  });

  it("navigates to the workspace management page", () => {
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));
    fireEvent.click(screen.getByRole("button", { name: "Gérer les espaces" }));

    expect(navigate).toHaveBeenCalledWith("/company-settings");
  });

  it("does not offer workspace management to non-owners", () => {
    useAuthStore.getState().setAuth("token", {
      ...useAuthStore.getState().user!,
      role: "admin",
    });
    render(<WorkspaceSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /Perso/ }));

    expect(
      screen.queryByRole("button", { name: "Gérer les espaces" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Équipe/ }),
    ).toBeInTheDocument();
  });
});

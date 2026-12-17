import { renderHook, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useAuthStore } from "../store/AuthStore";
import { useWorkspaceStore } from "../store/WorkspaceStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("useWorkspaces", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useWorkspaceStore.getState().clear();
    useAuthStore.getState().setAuth("old-token", {
      id: "u-1",
      email: "ada@example.com",
      name: "Ada",
      workspace_id: "ws-a",
      role: "owner",
    } as any);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...window.location, assign: vi.fn() },
    });
  });

  it("fetches the workspace list for the authenticated user", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        workspaces: [
          {
            id: "ws-a",
            name: "Perso",
            visibility: "private",
            role: "owner",
            active: true,
          },
          {
            id: "ws-b",
            name: "Équipe",
            visibility: "shared",
            role: "viewer",
            active: false,
          },
        ],
      },
    });

    const { result } = renderHook(() => useWorkspaces());

    await waitFor(() => {
      expect(result.current.workspaces).toHaveLength(2);
    });

    expect(api.get).toHaveBeenCalledWith("/workspaces");
    expect(result.current.workspaces[0].name).toBe("Perso");
  });

  it("creates a new workspace and refreshes the list", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { workspaces: [] } });
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        workspace: {
          id: "ws-c",
          name: "Nouveau",
          visibility: "private",
          role: "owner",
          active: false,
        },
      },
    });

    const { result } = renderHook(() => useWorkspaces());
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    let created;
    await act(async () => {
      created = await result.current.createWorkspace("Nouveau", "private");
    });

    expect(api.post).toHaveBeenCalledWith("/workspaces", {
      name: "Nouveau",
      visibility: "private",
    });
    expect((created as any).id).toBe("ws-c");
  });

  it("switches workspace by replacing the token/profile and reloading", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { workspaces: [] } });
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { access_token: "new-token" },
    });
    vi.mocked(api.get).mockResolvedValueOnce({ data: { workspaces: [] } });
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        id: "u-1",
        email: "ada@example.com",
        name: "Ada",
        workspace_id: "ws-b",
        role: "viewer",
      },
    });

    const { result } = renderHook(() => useWorkspaces());
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await act(async () => {
      await result.current.switchWorkspace("ws-b");
    });

    expect(api.post).toHaveBeenCalledWith("/workspaces/ws-b/select");
    expect(useAuthStore.getState().accessToken).toBe("new-token");
    expect(useAuthStore.getState().user?.workspace_id).toBe("ws-b");
    expect(window.location.assign).toHaveBeenCalledWith("/");
  });
});

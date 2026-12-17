import { useCallback, useEffect } from "react";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import { useWorkspaceStore } from "../store/WorkspaceStore";
import type { User, Workspace, WorkspaceVisibility } from "../types/auth";

export const useWorkspaces = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const isLoading = useWorkspaceStore((s) => s.isLoading);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const setLoading = useWorkspaceStore((s) => s.setLoading);

  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ workspaces: Workspace[] }>(
        "/workspaces",
      );
      setWorkspaces(data.workspaces || []);
    } catch (err) {
      console.error("Failed to fetch workspaces", err);
    } finally {
      setLoading(false);
    }
  }, [setWorkspaces, setLoading]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchWorkspaces();
    }
  }, [isAuthenticated, fetchWorkspaces]);

  const createWorkspace = useCallback(
    async (name: string, visibility: WorkspaceVisibility) => {
      const { data } = await api.post<{ workspace: Workspace }>("/workspaces", {
        name,
        visibility,
      });
      await fetchWorkspaces();
      return data.workspace;
    },
    [fetchWorkspaces],
  );

  const switchWorkspace = useCallback(async (workspaceId: string) => {
    const { data } = await api.post<{ access_token: string }>(
      `/workspaces/${workspaceId}/select`,
    );
    const meResponse = await api.get<User>("/auth/me", {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    useAuthStore.getState().setAuth(data.access_token, meResponse.data);
    // Full reload discards every in-flight request, SSE connection and
    // component cache still scoped to the previous workspace's workspace_id.
    window.location.assign("/");
  }, []);

  return {
    workspaces,
    isLoading,
    refetch: fetchWorkspaces,
    createWorkspace,
    switchWorkspace,
  };
};

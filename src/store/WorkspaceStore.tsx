import { create } from "zustand";
import type { Workspace } from "../types/auth";

interface WorkspaceState {
  workspaces: Workspace[];
  isLoading: boolean;
  setWorkspaces: (workspaces: Workspace[]) => void;
  setLoading: (isLoading: boolean) => void;
  clear: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  workspaces: [],
  isLoading: false,
  setWorkspaces: (workspaces) => set({ workspaces }),
  setLoading: (isLoading) => set({ isLoading }),
  clear: () => set({ workspaces: [] }),
}));

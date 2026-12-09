import { createContext, useContext } from "react";
import type { WorkspaceSummary, WorkspaceType } from "../types/workspace";

export interface WorkspaceContextValue {
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  isLoading: boolean;
  error: string;
  refreshWorkspaces: () => Promise<void>;
  createWorkspace: (input: {
    name: string;
    type: WorkspaceType;
  }) => Promise<WorkspaceSummary>;
  selectWorkspace: (workspaceId: string) => void;
  clearActiveWorkspace: () => void;
}

export const WorkspaceContext = createContext<
  WorkspaceContextValue | undefined
>(undefined);

export const useWorkspaces = (): WorkspaceContextValue => {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspaces must be used within a WorkspaceProvider");
  }

  return context;
};

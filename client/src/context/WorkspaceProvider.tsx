import { useCallback, useEffect, useState, type ReactNode } from "react";

import { WorkspaceContext } from "./workspace-context";
import { useAuth } from "./auth-context";
import {
  createWorkspaceRequest,
  listWorkspacesRequest,
} from "../services/workspaces";
import { getErrorMessage } from "../utils/getErrorMessage";
import type { WorkspaceSummary, WorkspaceType } from "../types/workspace";

const ACTIVE_WORKSPACE_KEY = "activeWorkspaceId";

export const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshWorkspaces = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await listWorkspacesRequest();
      setWorkspaces(data.workspaces);

      const stored = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
      const isValid = stored
        ? data.workspaces.some((workspace) => workspace.id === stored)
        : false;

      if (!isValid) {
        localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
      }

      setActiveWorkspaceId(isValid ? stored : null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    let isActive = true;

    const run = async () => {
      await Promise.resolve();

      if (!isActive) {
        return;
      }

      if (!user) {
        setWorkspaces([]);
        setActiveWorkspaceId(null);
        localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await listWorkspacesRequest();

        if (!isActive) {
          return;
        }

        setWorkspaces(data.workspaces);

        const stored = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
        const isValid = stored
          ? data.workspaces.some((workspace) => workspace.id === stored)
          : false;

        if (!isValid) {
          localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
        }

        setActiveWorkspaceId(isValid ? stored : null);
      } catch (requestError) {
        if (isActive) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      isActive = false;
    };
  }, [user, isAuthLoading]);

  const createWorkspace = async (input: {
    name: string;
    type: WorkspaceType;
  }): Promise<WorkspaceSummary> => {
    const data = await createWorkspaceRequest(input);

    localStorage.setItem(ACTIVE_WORKSPACE_KEY, data.workspace.id);
    setActiveWorkspaceId(data.workspace.id);

    await refreshWorkspaces();

    return {
      id: data.workspace.id,
      name: data.workspace.name,
      type: data.workspace.type,
      role: data.workspace.role,
    };
  };

  const selectWorkspace = (workspaceId: string) => {
    const exists = workspaces.some(
      (workspace) => workspace.id === workspaceId,
    );

    if (!exists) {
      return;
    }

    localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
    setActiveWorkspaceId(workspaceId);
  };

  const clearActiveWorkspace = () => {
    localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
    setActiveWorkspaceId(null);
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspaceId,
        isLoading,
        error,
        refreshWorkspaces,
        createWorkspace,
        selectWorkspace,
        clearActiveWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

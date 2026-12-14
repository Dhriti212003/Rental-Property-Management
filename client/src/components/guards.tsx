import { useEffect, type ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";

import { usePermissions } from "../context/permission-context";
import { useWorkspaces } from "../context/workspace-context";
import type { Permission } from "../types/authorization";
import { FullPageLoader } from "./layout/FullPageLoader";

// Ensures the workspace in the URL belongs to the current user (ACTIVE
// membership) before rendering. If the workspace is not in the user's list, the
// request is rejected client-side; the backend also rejects it independently.
export const RequireWorkspaceMembership = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const {
    activeWorkspaceId,
    workspaces,
    isLoading: isWorkspaceLoading,
    selectWorkspace,
  } = useWorkspaces();
  const {
    membership,
    isLoading: isPermissionLoading,
  } = usePermissions();

  useEffect(() => {
    if (!workspaceId || workspaceId === activeWorkspaceId) {
      return;
    }

    if (workspaces.some((workspace) => workspace.id === workspaceId)) {
      selectWorkspace(workspaceId);
    }
  }, [workspaceId, activeWorkspaceId, workspaces, selectWorkspace]);

  const isKnownWorkspace = workspaces.some(
    (workspace) => workspace.id === workspaceId,
  );
  const isSyncing =
    Boolean(workspaceId) &&
    activeWorkspaceId !== workspaceId &&
    isKnownWorkspace;

  if (isWorkspaceLoading || isSyncing || isPermissionLoading) {
    return <FullPageLoader label="Loading workspace..." />;
  }

  if (!workspaceId || !isKnownWorkspace || !membership) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// Route-level permission guard. Use it to protect entire pages/panels.
export const RequirePermission = ({
  permission,
  mode = "all",
  redirectTo = "/unauthorized",
  children,
}: {
  permission: Permission | Permission[];
  mode?: "all" | "any";
  redirectTo?: string;
  children: ReactNode;
}) => {
  const { isLoading, hasAll, hasAny } = usePermissions();

  if (isLoading) {
    return <FullPageLoader label="Checking permissions..." />;
  }

  const required = Array.isArray(permission) ? permission : [permission];
  const allowed =
    required.length === 0
      ? false
      : mode === "any"
        ? hasAny(required)
        : hasAll(required);

  if (!allowed) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

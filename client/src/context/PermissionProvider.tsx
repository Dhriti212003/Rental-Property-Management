import { useCallback, useEffect, useState, type ReactNode } from "react";

import { PermissionContext } from "./permission-context";
import { useAuth } from "./auth-context";
import { useWorkspaces } from "./workspace-context";
import { getMyPermissionsRequest } from "../services/permissions";
import { getErrorMessage } from "../utils/getErrorMessage";
import type {
  EffectiveMembership,
  Permission,
} from "../types/authorization";

export const PermissionProvider = ({ children }: { children: ReactNode }) => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { activeWorkspaceId, isLoading: isWorkspaceLoading } = useWorkspaces();

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [membership, setMembership] = useState<EffectiveMembership | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [assignedPropertyIds, setAssignedPropertyIds] = useState<
    string[] | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const refresh = useCallback(async () => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (isAuthLoading || isWorkspaceLoading) {
      return;
    }

    let isActive = true;

    const run = async () => {
      // Defer state updates out of the synchronous effect body.
      await Promise.resolve();

      if (!isActive) {
        return;
      }

      // Unauthenticated or no workspace selected: clear any cached decisions.
      if (!user || !activeWorkspaceId) {
        setWorkspaceId(null);
        setMembership(null);
        setPermissions([]);
        setAssignedPropertyIds(null);
        setError("");
        setIsLoading(false);
        return;
      }

      // Drop decisions from the previous workspace before fetching the new one
      // so a permission from workspace A can never briefly authorize workspace B.
      setWorkspaceId(null);
      setMembership(null);
      setPermissions([]);
      setAssignedPropertyIds(null);
      setIsLoading(true);
      setError("");

      try {
        const data = await getMyPermissionsRequest(activeWorkspaceId);

        if (!isActive) {
          return;
        }

        setWorkspaceId(data.workspace.id);
        setMembership(data.membership);
        setPermissions(data.permissions);
        setAssignedPropertyIds(data.assignedPropertyIds);
      } catch (requestError) {
        if (isActive) {
          // A 404/403 here means the membership is not (or no longer) valid.
          // Fail closed: no permissions rather than stale ones.
          setWorkspaceId(null);
          setMembership(null);
          setPermissions([]);
          setAssignedPropertyIds(null);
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
  }, [user, isAuthLoading, activeWorkspaceId, isWorkspaceLoading, reloadToken]);

  // While a selected workspace has not been resolved yet (initial load or a
  // switch between two workspaces), consumers must treat permissions as
  // loading rather than as "denied".
  const isResolving =
    isLoading ||
    (Boolean(activeWorkspaceId) &&
      workspaceId !== activeWorkspaceId &&
      !error);

  const hasPermission = useCallback(
    (permission: Permission) => permissions.includes(permission),
    [permissions],
  );

  const hasAny = useCallback(
    (required: Permission[]) =>
      required.some((permission) => permissions.includes(permission)),
    [permissions],
  );

  const hasAll = useCallback(
    (required: Permission[]) =>
      required.every((permission) => permissions.includes(permission)),
    [permissions],
  );

  return (
    <PermissionContext.Provider
      value={{
        workspaceId,
        membership,
        permissions,
        assignedPropertyIds,
        isLoading: isResolving,
        error,
        hasPermission,
        hasAny,
        hasAll,
        refresh,
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
};

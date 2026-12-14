import { createContext, useContext } from "react";
import type {
  EffectiveMembership,
  Permission,
} from "../types/authorization";

export interface PermissionContextValue {
  workspaceId: string | null;
  membership: EffectiveMembership | null;
  permissions: Permission[];
  assignedPropertyIds: string[] | null;
  isLoading: boolean;
  error: string;
  hasPermission: (permission: Permission) => boolean;
  hasAny: (permissions: Permission[]) => boolean;
  hasAll: (permissions: Permission[]) => boolean;
  refresh: () => Promise<void>;
}

export const PermissionContext = createContext<
  PermissionContextValue | undefined
>(undefined);

export const usePermissions = (): PermissionContextValue => {
  const context = useContext(PermissionContext);

  if (!context) {
    throw new Error("usePermissions must be used within a PermissionProvider");
  }

  return context;
};

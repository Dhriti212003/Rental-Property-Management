import type { ReactNode } from "react";

import { usePermissions } from "../context/permission-context";
import type { Permission } from "../types/authorization";

type CanProps = {
  permission: Permission | Permission[];
  mode?: "all" | "any";
  fallback?: ReactNode;
  children: ReactNode;
};

// Permission-aware rendering for user experience only. Hiding a control here
// never replaces backend enforcement: every protected request is still checked
// server-side.
export const Can = ({
  permission,
  mode = "all",
  fallback = null,
  children,
}: CanProps) => {
  const { hasAny, hasAll } = usePermissions();

  const required = Array.isArray(permission) ? permission : [permission];
  const allowed =
    required.length === 0
      ? false
      : mode === "any"
        ? hasAny(required)
        : hasAll(required);

  return <>{allowed ? children : fallback}</>;
};

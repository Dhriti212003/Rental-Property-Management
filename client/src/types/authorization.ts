import type {
  MembershipStatus,
  WorkspaceRole,
  WorkspaceType,
} from "./workspace";

// Mirrors the backend permission catalog in
// server/src/modules/authorization/permissions.constants.js. Keeping the union
// in sync gives compile-time safety for <Can permission="..." /> usages while
// the backend remains the actual security boundary.
export type Permission =
  | "workspace:read"
  | "workspace:update"
  | "workspace:delete"
  | "workspace:manage_members"
  | "workspace:manage_roles"
  | "workspace:transfer_ownership"
  | "property:create"
  | "property:read"
  | "property:update"
  | "property:delete"
  | "property:publish"
  | "property:manage_assignments"
  | "unit:create"
  | "unit:read"
  | "unit:update"
  | "unit:delete"
  | "tenant:create"
  | "tenant:read"
  | "tenant:update"
  | "tenant:delete"
  | "application:read"
  | "application:review"
  | "application:approve"
  | "application:reject"
  | "lease:create"
  | "lease:read"
  | "lease:update"
  | "lease:terminate"
  | "payment:read"
  | "payment:record"
  | "payment:update"
  | "payment:manage"
  | "maintenance:create"
  | "maintenance:read"
  | "maintenance:assign"
  | "maintenance:update"
  | "maintenance:delete"
  | "report:read"
  | "report:export";

// WORKSPACE roles can act on every property in the workspace; assignment-scoped
// roles (PROPERTY_MANAGER / STAFF / PROPERTY_OWNER_VIEWER) only on properties
// explicitly assigned to them.
export type PermissionScope = "WORKSPACE" | "ASSIGNED_PROPERTIES";

export interface EffectiveMembership {
  status: MembershipStatus;
  role: WorkspaceRole;
  roleLabel: string;
  scope: PermissionScope;
  isAssignmentScoped: boolean;
}

export interface EffectivePermissionsResponse {
  success: boolean;
  workspace: {
    id: string;
    name: string;
    type: WorkspaceType;
  };
  membership: EffectiveMembership;
  permissions: Permission[];
  assignedPropertyIds: string[] | null;
}

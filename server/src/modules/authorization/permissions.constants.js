// Central catalog of every permission the backend understands.
//
// Permission identifiers follow a `resource:action` convention. They are the
// ONLY values the authorization layer accepts; a role, request body, or query
// parameter must never be able to introduce an arbitrary permission string.

const PERMISSIONS = Object.freeze({
  // Workspace
  WORKSPACE_READ: "workspace:read",
  WORKSPACE_UPDATE: "workspace:update",
  WORKSPACE_DELETE: "workspace:delete",
  WORKSPACE_MANAGE_MEMBERS: "workspace:manage_members",
  WORKSPACE_MANAGE_ROLES: "workspace:manage_roles",
  WORKSPACE_TRANSFER_OWNERSHIP: "workspace:transfer_ownership",

  // Properties
  PROPERTY_CREATE: "property:create",
  PROPERTY_READ: "property:read",
  PROPERTY_UPDATE: "property:update",
  PROPERTY_DELETE: "property:delete",
  PROPERTY_PUBLISH: "property:publish",
  PROPERTY_MANAGE_ASSIGNMENTS: "property:manage_assignments",

  // Units
  UNIT_CREATE: "unit:create",
  UNIT_READ: "unit:read",
  UNIT_UPDATE: "unit:update",
  UNIT_DELETE: "unit:delete",

  // Tenants (management-side)
  TENANT_CREATE: "tenant:create",
  TENANT_READ: "tenant:read",
  TENANT_UPDATE: "tenant:update",
  TENANT_DELETE: "tenant:delete",

  // Rental applications
  APPLICATION_READ: "application:read",
  APPLICATION_REVIEW: "application:review",
  APPLICATION_APPROVE: "application:approve",
  APPLICATION_REJECT: "application:reject",

  // Leases
  LEASE_CREATE: "lease:create",
  LEASE_READ: "lease:read",
  LEASE_UPDATE: "lease:update",
  LEASE_TERMINATE: "lease:terminate",

  // Payments
  PAYMENT_READ: "payment:read",
  PAYMENT_RECORD: "payment:record",
  PAYMENT_UPDATE: "payment:update",
  PAYMENT_MANAGE: "payment:manage",

  // Maintenance
  MAINTENANCE_CREATE: "maintenance:create",
  MAINTENANCE_READ: "maintenance:read",
  MAINTENANCE_ASSIGN: "maintenance:assign",
  MAINTENANCE_UPDATE: "maintenance:update",
  MAINTENANCE_DELETE: "maintenance:delete",

  // Reports
  REPORT_READ: "report:read",
  REPORT_EXPORT: "report:export",
});

// Complete list of workspace-scoped permissions. Derived from the catalog so it
// can never drift out of sync with the object above.
const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

// Tenant permissions are intentionally separate from workspace roles. A tenant
// is NOT a workspace member; access is derived from the Tenant <-> User link.
const TENANT_SELF_PERMISSIONS = Object.freeze([
  "tenant:self:read",
  "tenant:self:update",
  "lease:self:read",
  "payment:self:read",
  "maintenance:self:create",
  "maintenance:self:read",
]);

const isKnownPermission = (permission) =>
  ALL_PERMISSIONS.includes(permission);

module.exports = {
  PERMISSIONS,
  ALL_PERMISSIONS,
  TENANT_SELF_PERMISSIONS,
  isKnownPermission,
};

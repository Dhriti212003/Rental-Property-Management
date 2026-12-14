const { PERMISSIONS, ALL_PERMISSIONS } = require("./permissions.constants");

// The database stores the original Module 2 role values (OWNER, ADMIN, MANAGER,
// STAFF, VIEWER). Module 3 speaks in business concepts: MANAGER is a
// PROPERTY_MANAGER and VIEWER is a PROPERTY_OWNER_VIEWER. Keeping the stored
// values avoids a destructive migration while the alias layer below lets the
// rest of the code use explicit concept names.
const ROLE_ALIASES = Object.freeze({
  // Concept names -> stored values
  PROPERTY_MANAGER: "MANAGER",
  PROPERTY_OWNER_VIEWER: "VIEWER",
  // Stored values -> themselves (identity aliases)
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  STAFF: "STAFF",
  VIEWER: "VIEWER",
});

// Canonical concept label for API responses and documentation.
const ROLE_LABELS = Object.freeze({
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MANAGER: "PROPERTY_MANAGER",
  STAFF: "STAFF",
  VIEWER: "PROPERTY_OWNER_VIEWER",
});

// Two different scopes drive resource-level checks:
// - WORKSPACE: the role can act on every workspace property (OWNER/ADMIN).
// - ASSIGNED_PROPERTIES: access limited to active PropertyAssignment rows.
const ROLE_SCOPES = Object.freeze({
  OWNER: "WORKSPACE",
  ADMIN: "WORKSPACE",
  MANAGER: "ASSIGNED_PROPERTIES",
  STAFF: "ASSIGNED_PROPERTIES",
  VIEWER: "ASSIGNED_PROPERTIES",
});

const ADMIN_PERMISSIONS = ALL_PERMISSIONS.filter(
  (permission) =>
    permission !== PERMISSIONS.WORKSPACE_DELETE &&
    permission !== PERMISSIONS.WORKSPACE_TRANSFER_OWNERSHIP,
);

const PROPERTY_MANAGER_PERMISSIONS = Object.freeze([
  PERMISSIONS.WORKSPACE_READ,
  PERMISSIONS.PROPERTY_READ,
  PERMISSIONS.PROPERTY_UPDATE,
  PERMISSIONS.UNIT_CREATE,
  PERMISSIONS.UNIT_READ,
  PERMISSIONS.UNIT_UPDATE,
  PERMISSIONS.UNIT_DELETE,
  PERMISSIONS.TENANT_CREATE,
  PERMISSIONS.TENANT_READ,
  PERMISSIONS.TENANT_UPDATE,
  PERMISSIONS.TENANT_DELETE,
  PERMISSIONS.APPLICATION_READ,
  PERMISSIONS.APPLICATION_REVIEW,
  PERMISSIONS.APPLICATION_APPROVE,
  PERMISSIONS.APPLICATION_REJECT,
  PERMISSIONS.LEASE_CREATE,
  PERMISSIONS.LEASE_READ,
  PERMISSIONS.LEASE_UPDATE,
  PERMISSIONS.LEASE_TERMINATE,
  PERMISSIONS.PAYMENT_READ,
  PERMISSIONS.PAYMENT_RECORD,
  PERMISSIONS.PAYMENT_UPDATE,
  PERMISSIONS.MAINTENANCE_CREATE,
  PERMISSIONS.MAINTENANCE_READ,
  PERMISSIONS.MAINTENANCE_ASSIGN,
  PERMISSIONS.MAINTENANCE_UPDATE,
  PERMISSIONS.REPORT_READ,
]);

const STAFF_PERMISSIONS = Object.freeze([
  PERMISSIONS.WORKSPACE_READ,
  PERMISSIONS.PROPERTY_READ,
  PERMISSIONS.UNIT_READ,
  PERMISSIONS.TENANT_READ,
  PERMISSIONS.MAINTENANCE_CREATE,
  PERMISSIONS.MAINTENANCE_READ,
  PERMISSIONS.MAINTENANCE_UPDATE,
  PERMISSIONS.REPORT_READ,
]);

// PROPERTY_OWNER_VIEWER is monitoring-only: read access, never mutations and
// never workspace administration.
const PROPERTY_OWNER_VIEWER_PERMISSIONS = Object.freeze([
  PERMISSIONS.WORKSPACE_READ,
  PERMISSIONS.PROPERTY_READ,
  PERMISSIONS.UNIT_READ,
  PERMISSIONS.TENANT_READ,
  PERMISSIONS.LEASE_READ,
  PERMISSIONS.PAYMENT_READ,
  PERMISSIONS.MAINTENANCE_READ,
  PERMISSIONS.REPORT_READ,
]);

// Keyed by the stored (legacy) role value.
const ROLE_PERMISSIONS = Object.freeze({
  OWNER: ALL_PERMISSIONS,
  ADMIN: ADMIN_PERMISSIONS,
  MANAGER: PROPERTY_MANAGER_PERMISSIONS,
  STAFF: STAFF_PERMISSIONS,
  VIEWER: PROPERTY_OWNER_VIEWER_PERMISSIONS,
});

// Accepts either a stored value ("MANAGER") or a concept value
// ("PROPERTY_MANAGER") and returns the stored value, or null if unknown.
const normalizeRole = (role) => {
  if (!role) {
    return null;
  }

  const stored = ROLE_ALIASES[role];
  return stored || null;
};

const getCanonicalRoleLabel = (role) => {
  const stored = normalizeRole(role);
  return stored ? ROLE_LABELS[stored] : null;
};

const getRoleScope = (role) => {
  const stored = normalizeRole(role);
  return stored ? ROLE_SCOPES[stored] : null;
};

const isAssignmentScopedRole = (role) => getRoleScope(role) === "ASSIGNED_PROPERTIES";

const getRolePermissions = (role) => {
  const stored = normalizeRole(role);
  return stored ? ROLE_PERMISSIONS[stored] : [];
};

module.exports = {
  ROLE_ALIASES,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  normalizeRole,
  getCanonicalRoleLabel,
  getRoleScope,
  isAssignmentScopedRole,
  getRolePermissions,
};

const { isKnownPermission } = require("./permissions.constants");
const {
  getRolePermissions,
  getRoleScope,
  getCanonicalRoleLabel,
  normalizeRole,
  isAssignmentScopedRole,
} = require("./role-permissions");

// Resolve the effective permission list for a membership role. Unknown roles
// resolve to an empty list (deny-by-default) instead of throwing, so a corrupt
// or future role can never accidentally receive access.
const getEffectivePermissions = (role) => {
  const permissions = getRolePermissions(role);
  return Array.from(new Set(permissions)).sort();
};

// A single permission check. Unknown/empty permissions return false so callers
// cannot bypass a check by sending an empty or arbitrary string.
const hasPermission = (role, permission) => {
  if (!permission || !isKnownPermission(permission)) {
    return false;
  }

  return getEffectivePermissions(role).includes(permission);
};

// Every requested permission must be present.
const hasAllPermissions = (role, permissions = []) => {
  if (!Array.isArray(permissions) || permissions.length === 0) {
    return false;
  }

  const effective = getEffectivePermissions(role);
  return permissions.every(
    (permission) => isKnownPermission(permission) && effective.includes(permission),
  );
};

// At least one requested permission must be present.
const hasAnyPermission = (role, permissions = []) => {
  if (!Array.isArray(permissions) || permissions.length === 0) {
    return false;
  }

  const effective = getEffectivePermissions(role);
  return permissions.some(
    (permission) => isKnownPermission(permission) && effective.includes(permission),
  );
};

// Shape returned by GET /api/permissions/me. Never derived from client input.
const describeMembership = (membership) => {
  const storedRole = normalizeRole(membership.role);

  return {
    role: storedRole,
    roleLabel: getCanonicalRoleLabel(membership.role),
    scope: getRoleScope(membership.role),
    isAssignmentScoped: isAssignmentScopedRole(membership.role),
    permissions: getEffectivePermissions(membership.role),
  };
};

module.exports = {
  getEffectivePermissions,
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  describeMembership,
};

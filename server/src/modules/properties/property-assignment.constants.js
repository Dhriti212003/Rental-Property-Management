const ASSIGNMENT_STATUSES = ["ACTIVE", "REVOKED"];

// Only assignment-scoped roles need per-property grants. OWNER/ADMIN already
// have workspace-wide access and must not be represented as assignments.
const ASSIGNABLE_ROLES = ["MANAGER", "STAFF", "VIEWER"];

module.exports = {
  ASSIGNMENT_STATUSES,
  ASSIGNABLE_ROLES,
};

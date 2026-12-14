const WORKSPACE_ROLES = ["OWNER", "ADMIN", "MANAGER", "STAFF", "VIEWER"];
const MEMBERSHIP_STATUSES = ["ACTIVE", "INVITED", "SUSPENDED"];

// Roles an OWNER/ADMIN may assign through the role-change endpoint. OWNER is
// intentionally excluded: ownership transfer is a separate owner-only operation.
const CHANGEABLE_ROLES = ["ADMIN", "MANAGER", "STAFF", "VIEWER"];

module.exports = {
  WORKSPACE_ROLES,
  MEMBERSHIP_STATUSES,
  CHANGEABLE_ROLES,
};

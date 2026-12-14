const PropertyAssignment = require("../properties/property-assignment.model");
const {
  describeMembership,
} = require("../authorization/authorization.service");

// Builds the effective-authorization snapshot for the current workspace. This
// is computed entirely from the stored membership, never from client input.
const getMyPermissions = async ({ user, workspace, membership }) => {
  const summary = describeMembership(membership);

  let assignedPropertyIds = null;

  if (summary.isAssignmentScoped) {
    const assignments = await PropertyAssignment.find({
      workspaceId: workspace._id,
      userId: user._id,
      status: "ACTIVE",
    }).select("propertyId");

    assignedPropertyIds = assignments.map((assignment) =>
      assignment.propertyId.toString(),
    );
  }

  return {
    workspace: {
      id: workspace._id,
      name: workspace.name,
      type: workspace.type,
    },
    membership: {
      status: membership.status,
      role: summary.role,
      roleLabel: summary.roleLabel,
      scope: summary.scope,
      isAssignmentScoped: summary.isAssignmentScoped,
    },
    permissions: summary.permissions,
    assignedPropertyIds,
  };
};

module.exports = {
  getMyPermissions,
};

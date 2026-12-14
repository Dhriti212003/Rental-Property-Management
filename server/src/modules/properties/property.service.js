const Property = require("./property.model");
const PropertyAssignment = require("./property-assignment.model");
const { serializeProperty } = require("./property.serializer");
const {
  isAssignmentScopedRole,
} = require("../authorization/role-permissions");

// Read-only listing used by Module 3 to demonstrate scoping. Workspace-wide
// roles see every property; assignment-scoped roles see only their assignments.
const listVisibleProperties = async ({ user, workspace, membership }) => {
  if (!isAssignmentScopedRole(membership.role)) {
    const properties = await Property.find({
      workspaceId: workspace._id,
    }).sort({ createdAt: 1 });

    return properties.map(serializeProperty);
  }

  const assignments = await PropertyAssignment.find({
    workspaceId: workspace._id,
    userId: user._id,
    status: "ACTIVE",
  }).select("propertyId");

  const propertyIds = assignments.map((assignment) => assignment.propertyId);

  if (propertyIds.length === 0) {
    return [];
  }

  const properties = await Property.find({
    _id: { $in: propertyIds },
    workspaceId: workspace._id,
  }).sort({ createdAt: 1 });

  return properties.map(serializeProperty);
};

module.exports = {
  listVisibleProperties,
};

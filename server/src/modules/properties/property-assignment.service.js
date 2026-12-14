const PropertyAssignment = require("./property-assignment.model");
const WorkspaceMember = require("../workspace-members/workspace-member.model");
const { ASSIGNABLE_ROLES } = require("./property-assignment.constants");
const {
  normalizeRole,
  isAssignmentScopedRole,
  getCanonicalRoleLabel,
} = require("../authorization/role-permissions");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const serializeAssignment = (assignment) => ({
  id: assignment._id,
  workspaceId: assignment.workspaceId,
  propertyId: assignment.propertyId,
  userId: assignment.userId,
  assignedRole: assignment.assignedRole,
  assignedRoleLabel: getCanonicalRoleLabel(assignment.assignedRole),
  status: assignment.status,
  assignedBy: assignment.assignedBy,
  createdAt: assignment.createdAt,
  updatedAt: assignment.updatedAt,
});

const createAssignment = async ({
  workspace,
  property,
  targetUserId,
  assignedRole,
  actingUser,
}) => {
  const targetMembership = await WorkspaceMember.findOne({
    workspaceId: workspace._id,
    userId: targetUserId,
  });

  if (!targetMembership || targetMembership.status !== "ACTIVE") {
    throw httpError("Target user is not an active member of this workspace", 400);
  }

  const targetRole = normalizeRole(targetMembership.role);

  // OWNER/ADMIN already have workspace-wide access and should never be
  // represented as property assignments.
  if (!isAssignmentScopedRole(targetRole)) {
    throw httpError(
      "Only PROPERTY_MANAGER, STAFF, or PROPERTY_OWNER_VIEWER members can be assigned to properties",
      400,
    );
  }

  const normalizedAssignedRole = assignedRole
    ? normalizeRole(assignedRole)
    : targetRole;

  if (!ASSIGNABLE_ROLES.includes(normalizedAssignedRole)) {
    throw httpError("Invalid assigned role", 400);
  }

  // The assignment role is informational; effective permissions still come from
  // the workspace membership. Keep them consistent to avoid confusion.
  if (normalizedAssignedRole !== targetRole) {
    throw httpError(
      "Assigned role must match the member's current workspace role",
      400,
    );
  }

  const existing = await PropertyAssignment.findOne({
    workspaceId: workspace._id,
    propertyId: property._id,
    userId: targetUserId,
    status: "ACTIVE",
  });

  if (existing) {
    throw httpError("This member is already assigned to this property", 409);
  }

  try {
    const assignment = await PropertyAssignment.create({
      workspaceId: workspace._id,
      propertyId: property._id,
      userId: targetUserId,
      assignedRole: normalizedAssignedRole,
      assignedBy: actingUser._id,
      status: "ACTIVE",
    });

    return serializeAssignment(assignment);
  } catch (error) {
    // Unique partial index guards against races even if the pre-check passed.
    if (error.code === 11000) {
      throw httpError("This member is already assigned to this property", 409);
    }
    throw error;
  }
};

const listPropertyAssignments = async ({ workspace, property }) => {
  const assignments = await PropertyAssignment.find({
    workspaceId: workspace._id,
    propertyId: property._id,
    status: "ACTIVE",
  })
    .populate("userId", "name email status")
    .populate("assignedBy", "name")
    .sort({ createdAt: 1 });

  return assignments
    .filter((assignment) => assignment.userId)
    .map((assignment) => ({
      ...serializeAssignment(assignment),
      user: {
        id: assignment.userId._id,
        name: assignment.userId.name,
        email: assignment.userId.email,
        accountStatus: assignment.userId.status,
      },
      assignedByUser: assignment.assignedBy
        ? { id: assignment.assignedBy._id, name: assignment.assignedBy.name }
        : null,
    }));
};

const revokeAssignment = async ({ workspace, property, targetUserId }) => {
  const assignment = await PropertyAssignment.findOne({
    workspaceId: workspace._id,
    propertyId: property._id,
    userId: targetUserId,
    status: "ACTIVE",
  });

  if (!assignment) {
    throw httpError("Active assignment not found", 404);
  }

  assignment.status = "REVOKED";
  await assignment.save();

  return serializeAssignment(assignment);
};

const listAssignmentsForUser = async ({ workspace, targetUserId }) => {
  const assignments = await PropertyAssignment.find({
    workspaceId: workspace._id,
    userId: targetUserId,
    status: "ACTIVE",
  })
    .populate("propertyId", "name status")
    .sort({ createdAt: 1 });

  return assignments
    .filter((assignment) => assignment.propertyId)
    .map((assignment) => ({
      id: assignment._id,
      property: {
        id: assignment.propertyId._id,
        name: assignment.propertyId.name,
        status: assignment.propertyId.status,
      },
      assignedRole: assignment.assignedRole,
      assignedRoleLabel: getCanonicalRoleLabel(assignment.assignedRole),
      status: assignment.status,
      createdAt: assignment.createdAt,
    }));
};

module.exports = {
  createAssignment,
  listPropertyAssignments,
  revokeAssignment,
  listAssignmentsForUser,
};

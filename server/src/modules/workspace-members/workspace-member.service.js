const WorkspaceMember = require("./workspace-member.model");
const {
  normalizeRole,
  getCanonicalRoleLabel,
  getRolePermissions,
} = require("../authorization/role-permissions");
const {
  getEffectivePermissions,
} = require("../authorization/authorization.service");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const serializeMember = (member) => ({
  id: member._id,
  role: member.role,
  roleLabel: getCanonicalRoleLabel(member.role),
  status: member.status,
  joinedAt: member.joinedAt,
});

const listMembers = async (workspaceId) => {
  const members = await WorkspaceMember.find({ workspaceId })
    .populate("userId", "name email status")
    .sort({ createdAt: 1 });

  return members
    .filter((member) => member.userId)
    .map((member) => ({
      id: member._id,
      user: {
        id: member.userId._id,
        name: member.userId.name,
        email: member.userId.email,
        accountStatus: member.userId.status,
      },
      role: member.role,
      roleLabel: getCanonicalRoleLabel(member.role),
      status: member.status,
      joinedAt: member.joinedAt,
    }));
};

const updateMemberStatus = async ({
  workspaceId,
  memberId,
  status,
  actingMembership,
}) => {
  const member = await WorkspaceMember.findOne({
    _id: memberId,
    workspaceId,
  });

  if (!member) {
    throw httpError("Member not found", 404);
  }

  if (member.role === "OWNER") {
    throw httpError("The workspace owner cannot be modified", 403);
  }

  if (member._id.equals(actingMembership._id)) {
    throw httpError("You cannot change your own membership", 400);
  }

  member.status = status;

  if (status === "ACTIVE" && !member.joinedAt) {
    member.joinedAt = new Date();
  }

  await member.save();

  return serializeMember(member);
};

// Changes a member's workspace role. Owners can grant any non-OWNER role.
// Administrators can only grant roles whose permission set they already hold,
// which prevents privilege escalation beyond their own authority.
const changeMemberRole = async ({
  workspaceId,
  memberId,
  role,
  actingMembership,
}) => {
  const member = await WorkspaceMember.findOne({
    _id: memberId,
    workspaceId,
  });

  if (!member) {
    throw httpError("Member not found", 404);
  }

  if (member.role === "OWNER") {
    throw httpError("The workspace owner's role cannot be changed", 403);
  }

  if (member._id.equals(actingMembership._id)) {
    throw httpError("You cannot change your own role", 400);
  }

  const normalizedRole = normalizeRole(role);

  if (!normalizedRole) {
    throw httpError("Invalid role", 400);
  }

  if (normalizedRole === "OWNER") {
    throw httpError("Ownership transfer is not permitted here", 403);
  }

  const actingPermissions = new Set(
    getEffectivePermissions(actingMembership.role),
  );
  const targetPermissions = getRolePermissions(normalizedRole);

  if (targetPermissions.some((permission) => !actingPermissions.has(permission))) {
    throw httpError(
      "You cannot assign a role with permissions you do not hold",
      403,
    );
  }

  member.role = normalizedRole;
  await member.save();

  return serializeMember(member);
};

module.exports = {
  listMembers,
  updateMemberStatus,
  changeMemberRole,
};

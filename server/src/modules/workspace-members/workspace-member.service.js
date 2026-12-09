const WorkspaceMember = require("./workspace-member.model");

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
    const error = new Error("Member not found");
    error.statusCode = 404;
    throw error;
  }

  if (member.role === "OWNER") {
    const error = new Error("The workspace owner cannot be modified");
    error.statusCode = 403;
    throw error;
  }

  if (member._id.equals(actingMembership._id)) {
    const error = new Error("You cannot change your own membership");
    error.statusCode = 400;
    throw error;
  }

  member.status = status;

  if (status === "ACTIVE" && !member.joinedAt) {
    member.joinedAt = new Date();
  }

  await member.save();

  return {
    id: member._id,
    role: member.role,
    status: member.status,
    joinedAt: member.joinedAt,
  };
};

module.exports = {
  listMembers,
  updateMemberStatus,
};

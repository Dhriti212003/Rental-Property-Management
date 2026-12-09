const Workspace = require("./workspace.model");
const WorkspaceMember = require("../workspace-members/workspace-member.model");
const runAtomic = require("../../utils/transaction");

const createWorkspace = async ({ userId, name, type }) =>
  runAtomic(async (session) => {
    const options = session ? { session } : {};

    const [workspace] = await Workspace.create(
      [{ name, type, createdBy: userId }],
      options,
    );

    try {
      const [membership] = await WorkspaceMember.create(
        [
          {
            workspaceId: workspace._id,
            userId,
            role: "OWNER",
            status: "ACTIVE",
            joinedAt: new Date(),
          },
        ],
        options,
      );

      return { workspace, membership };
    } catch (error) {
      if (!session) {
        await Workspace.deleteOne({ _id: workspace._id });
      }
      throw error;
    }
  });

const listWorkspacesForUser = async (userId) => {
  const memberships = await WorkspaceMember.find({
    userId,
    status: "ACTIVE",
  })
    .populate("workspaceId", "name type status")
    .sort({ createdAt: 1 });

  return memberships
    .filter(
      (membership) =>
        membership.workspaceId && membership.workspaceId.status === "ACTIVE",
    )
    .map((membership) => ({
      id: membership.workspaceId._id,
      name: membership.workspaceId.name,
      type: membership.workspaceId.type,
      role: membership.role,
    }));
};

const getWorkspaceDetails = async (workspace, membership) => {
  const memberCount = await WorkspaceMember.countDocuments({
    workspaceId: workspace._id,
    status: "ACTIVE",
  });

  return {
    id: workspace._id,
    name: workspace.name,
    type: workspace.type,
    status: workspace.status,
    role: membership.role,
    memberCount,
    createdAt: workspace.createdAt,
  };
};

module.exports = {
  createWorkspace,
  listWorkspacesForUser,
  getWorkspaceDetails,
};

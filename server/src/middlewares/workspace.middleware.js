const Workspace = require("../modules/workspaces/workspace.model");
const WorkspaceMember = require("../modules/workspace-members/workspace-member.model");

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const requireWorkspaceMember = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    if (!OBJECT_ID_PATTERN.test(workspaceId)) {
      const error = new Error("Invalid workspace id");
      error.statusCode = 400;
      throw error;
    }

    const membership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
    });

    if (!membership) {
      const error = new Error("Workspace not found or access denied");
      error.statusCode = 404;
      throw error;
    }

    if (membership.status === "SUSPENDED") {
      const error = new Error("Your membership in this workspace is suspended");
      error.statusCode = 403;
      throw error;
    }

    if (membership.status !== "ACTIVE") {
      const error = new Error("Workspace access denied");
      error.statusCode = 403;
      throw error;
    }

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      const error = new Error("Workspace not found or access denied");
      error.statusCode = 404;
      throw error;
    }

    if (workspace.status !== "ACTIVE") {
      const error = new Error("Workspace is suspended");
      error.statusCode = 403;
      throw error;
    }

    req.workspace = workspace;
    req.membership = membership;

    next();
  } catch (error) {
    next(error);
  }
};

const requireWorkspaceRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.membership) {
      const error = new Error("Workspace access denied");
      error.statusCode = 403;
      return next(error);
    }

    if (!roles.includes(req.membership.role)) {
      const error = new Error(
        "You do not have permission to perform this action",
      );
      error.statusCode = 403;
      return next(error);
    }

    next();
  };

module.exports = { requireWorkspaceMember, requireWorkspaceRole };

const workspaceService = require("./workspace.service");

const create = async (req, res, next) => {
  try {
    const { workspace, membership } = await workspaceService.createWorkspace({
      userId: req.user._id,
      name: req.body.name,
      type: req.body.type,
    });

    return res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      workspace: {
        id: workspace._id,
        name: workspace.name,
        type: workspace.type,
        status: workspace.status,
        role: membership.role,
        createdAt: workspace.createdAt,
      },
      membership: {
        role: membership.role,
        status: membership.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const workspaces = await workspaceService.listWorkspacesForUser(
      req.user._id,
    );

    return res.status(200).json({
      success: true,
      workspaces,
    });
  } catch (error) {
    next(error);
  }
};

const getDetails = async (req, res, next) => {
  try {
    const workspace = await workspaceService.getWorkspaceDetails(
      req.workspace,
      req.membership,
    );

    return res.status(200).json({
      success: true,
      workspace,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  list,
  getDetails,
};

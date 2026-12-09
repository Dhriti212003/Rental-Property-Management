const workspaceInvitationService = require("./workspace-invitation.service");

const create = async (req, res, next) => {
  try {
    const { invitation, token } =
      await workspaceInvitationService.createInvitation({
        workspaceId: req.workspace._id,
        email: req.body.email,
        role: req.body.role,
        invitedBy: req.user._id,
      });

    const payload = {
      success: true,
      message: "Invitation created successfully",
      invitation: {
        id: invitation._id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
      },
    };

    if (process.env.NODE_ENV !== "production") {
      payload.invitationToken = token;
    }

    return res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
};

const accept = async (req, res, next) => {
  try {
    const result = await workspaceInvitationService.acceptInvitation({
      token: req.body.token,
      user: req.user,
    });

    return res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const revoke = async (req, res, next) => {
  try {
    const invitation = await workspaceInvitationService.revokeInvitation({
      workspaceId: req.workspace._id,
      invitationId: req.params.invitationId,
    });

    return res.status(200).json({
      success: true,
      message: "Invitation revoked successfully",
      invitation,
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req, res, next) => {
  try {
    const invitations = await workspaceInvitationService.listInvitations(
      req.workspace._id,
    );

    return res.status(200).json({
      success: true,
      invitations,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  accept,
  revoke,
  list,
};

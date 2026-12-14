const workspaceInvitationService = require("./workspace-invitation.service");

const serializeInvitation = (invitation) => ({
  id: invitation._id,
  email: invitation.email,
  role: invitation.role,
  status: invitation.status,
  expiresAt: invitation.expiresAt,
});

const create = async (req, res, next) => {
  try {
    const { invitation, token, emailSent } =
      await workspaceInvitationService.createInvitation({
        workspaceId: req.workspace._id,
        workspaceName: req.workspace.name,
        email: req.body.email,
        role: req.body.role,
        invitedBy: req.user,
        actingRole: req.membership.role,
      });

    const payload = {
      success: true,
      emailSent,
      message: emailSent
        ? "Invitation sent successfully"
        : "Invitation created, but the email could not be sent",
      invitation: serializeInvitation(invitation),
    };

    if (!emailSent) {
      payload.warning =
        "The invitation was saved in PENDING status. Use resend to try again.";
    }

    if (process.env.NODE_ENV !== "production") {
      payload.invitationToken = token;
    }

    return res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
};

const resend = async (req, res, next) => {
  try {
    const { invitation, token, emailSent } =
      await workspaceInvitationService.resendInvitation({
        workspaceId: req.workspace._id,
        workspaceName: req.workspace.name,
        invitationId: req.params.invitationId,
        actor: req.user,
      });

    const payload = {
      success: true,
      emailSent,
      message: emailSent
        ? "Invitation resent successfully"
        : "Invitation renewed, but the email could not be sent",
      invitation: serializeInvitation(invitation),
    };

    if (!emailSent) {
      payload.warning =
        "A new invitation token was issued, but the email could not be delivered. Try resending again.";
    }

    if (process.env.NODE_ENV !== "production") {
      payload.invitationToken = token;
    }

    return res.status(200).json(payload);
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
  resend,
  accept,
  revoke,
  list,
};

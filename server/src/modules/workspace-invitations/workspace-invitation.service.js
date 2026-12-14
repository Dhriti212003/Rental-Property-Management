const crypto = require("crypto");

const WorkspaceInvitation = require("./workspace-invitation.model");
const Workspace = require("../workspaces/workspace.model");
const WorkspaceMember = require("../workspace-members/workspace-member.model");
const User = require("../users/user.model");
const runAtomic = require("../../utils/transaction");
const {
  buildInvitationEmail,
} = require("../../templates/invitation.template");
const { sendEmail } = require("../../services/email.service");
const {
  getEffectivePermissions,
} = require("../authorization/authorization.service");
const { getRolePermissions } = require("../authorization/role-permissions");

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const deliverInvitationEmail = async ({
  invitation,
  workspaceName,
  inviterName,
  rawToken,
}) => {
  try {
    const { subject, html, text } = buildInvitationEmail({
      workspaceName,
      inviterName,
      recipientEmail: invitation.email,
      role: invitation.role,
      rawToken,
      expiresAt: invitation.expiresAt,
      appBaseUrl: process.env.APP_BASE_URL,
    });

    const result = await sendEmail({
      to: invitation.email,
      subject,
      html,
      text,
    });

    return { emailSent: true, messageId: result.messageId };
  } catch (error) {
    console.error("Invitation email not sent:", {
      invitationId: invitation._id?.toString(),
      reason: error.reason || error.code || "UNKNOWN",
    });

    return { emailSent: false };
  }
};

const createInvitation = async ({
  workspaceId,
  workspaceName,
  email,
  role,
  invitedBy,
  actingRole,
}) => {
  // An actor may only grant a role whose permission set they already hold. This
  // blocks an ADMIN from granting permissions beyond their own authority and
  // keeps OWNER (excluded from INVITABLE_ROLES) unreachable via invitations.
  const actorPermissions = new Set(getEffectivePermissions(actingRole));
  const grantedPermissions = getRolePermissions(role);

  if (grantedPermissions.some((permission) => !actorPermissions.has(permission))) {
    const error = new Error(
      "You cannot grant a role with permissions you do not hold",
    );
    error.statusCode = 403;
    throw error;
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    const existingMembership = await WorkspaceMember.findOne({
      workspaceId,
      userId: existingUser._id,
    });

    if (existingMembership) {
      const error = new Error(
        "This user is already a member of the workspace",
      );
      error.statusCode = 409;
      throw error;
    }
  }

  const existingInvitation = await WorkspaceInvitation.findOne({
    workspaceId,
    email,
    status: "PENDING",
  });

  if (
    existingInvitation &&
    existingInvitation.expiresAt.getTime() > Date.now()
  ) {
    const error = new Error(
      "An active invitation already exists for this email",
    );
    error.statusCode = 409;
    throw error;
  }

  if (existingInvitation) {
    existingInvitation.status = "REVOKED";
    await existingInvitation.save();
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

  const invitation = await WorkspaceInvitation.create({
    workspaceId,
    email,
    role,
    invitedBy: invitedBy._id,
    tokenHash: hashToken(token),
    expiresAt,
  });

  const delivery = await deliverInvitationEmail({
    invitation,
    workspaceName,
    inviterName: invitedBy.name,
    rawToken: token,
  });

  return { invitation, token, ...delivery };
};

const resendInvitation = async ({
  workspaceId,
  workspaceName,
  invitationId,
  actor,
}) => {
  const invitation = await WorkspaceInvitation.findOne({
    _id: invitationId,
    workspaceId,
  }).populate("invitedBy", "name");

  if (!invitation) {
    const error = new Error("Invitation not found");
    error.statusCode = 404;
    throw error;
  }

  if (invitation.status === "ACCEPTED") {
    const error = new Error("Invitation has already been accepted");
    error.statusCode = 400;
    throw error;
  }

  if (invitation.status === "REVOKED") {
    const error = new Error("Invitation has been revoked");
    error.statusCode = 400;
    throw error;
  }

  if (invitation.status !== "PENDING") {
    const error = new Error("Only pending invitations can be resent");
    error.statusCode = 400;
    throw error;
  }

  const token = crypto.randomBytes(32).toString("hex");

  invitation.tokenHash = hashToken(token);
  invitation.expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
  await invitation.save();

  const delivery = await deliverInvitationEmail({
    invitation,
    workspaceName,
    inviterName: invitation.invitedBy?.name || actor.name,
    rawToken: token,
  });

  return { invitation, token, ...delivery };
};

const acceptInvitation = async ({ token, user }) => {
  const invitation = await WorkspaceInvitation.findOne({
    tokenHash: hashToken(token),
    status: "PENDING",
  });

  const invalid = () => {
    const error = new Error("Invalid or expired invitation");
    error.statusCode = 400;
    return error;
  };

  if (!invitation) {
    throw invalid();
  }

  if (invitation.expiresAt.getTime() < Date.now()) {
    throw invalid();
  }

  if (invitation.email !== user.email) {
    const error = new Error(
      "This invitation was issued to a different email address",
    );
    error.statusCode = 403;
    throw error;
  }

  const workspace = await Workspace.findById(invitation.workspaceId);

  if (!workspace || workspace.status !== "ACTIVE") {
    const error = new Error("Workspace is not available");
    error.statusCode = 404;
    throw error;
  }

  return runAtomic(async (session) => {
    const options = session ? { session } : {};

    let membership = await WorkspaceMember.findOne({
      workspaceId: invitation.workspaceId,
      userId: user._id,
    });

    if (membership && membership.status === "ACTIVE") {
      const error = new Error("You are already a member of this workspace");
      error.statusCode = 409;
      throw error;
    }

    if (membership) {
      membership.role = invitation.role;
      membership.status = "ACTIVE";
      membership.joinedAt = new Date();
      await membership.save(options);
    } else {
      [membership] = await WorkspaceMember.create(
        [
          {
            workspaceId: invitation.workspaceId,
            userId: user._id,
            role: invitation.role,
            status: "ACTIVE",
            joinedAt: new Date(),
          },
        ],
        options,
      );
    }

    invitation.status = "ACCEPTED";
    await invitation.save(options);

    return {
      workspace: {
        id: workspace._id,
        name: workspace.name,
        type: workspace.type,
      },
      membership: {
        role: membership.role,
        status: membership.status,
      },
    };
  });
};

const revokeInvitation = async ({ workspaceId, invitationId }) => {
  const invitation = await WorkspaceInvitation.findOne({
    _id: invitationId,
    workspaceId,
  });

  if (!invitation) {
    const error = new Error("Invitation not found");
    error.statusCode = 404;
    throw error;
  }

  if (invitation.status !== "PENDING") {
    const error = new Error("Only pending invitations can be revoked");
    error.statusCode = 400;
    throw error;
  }

  invitation.status = "REVOKED";
  await invitation.save();

  return { id: invitation._id, status: invitation.status };
};

const listInvitations = async (workspaceId) => {
  const invitations = await WorkspaceInvitation.find({
    workspaceId,
    status: "PENDING",
  })
    .select("email role status expiresAt createdAt")
    .sort({ createdAt: -1 });

  return invitations.map((invitation) => ({
    id: invitation._id,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
  }));
};

module.exports = {
  createInvitation,
  resendInvitation,
  acceptInvitation,
  revokeInvitation,
  listInvitations,
};

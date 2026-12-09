const crypto = require("crypto");

const WorkspaceInvitation = require("./workspace-invitation.model");
const Workspace = require("../workspaces/workspace.model");
const WorkspaceMember = require("../workspace-members/workspace-member.model");
const User = require("../users/user.model");
const runAtomic = require("../../utils/transaction");

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createInvitation = async ({ workspaceId, email, role, invitedBy }) => {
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
    invitedBy,
    tokenHash: hashToken(token),
    expiresAt,
  });

  return { invitation, token };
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
  acceptInvitation,
  revokeInvitation,
  listInvitations,
};

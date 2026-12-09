const mongoose = require("mongoose");
const { INVITATION_STATUSES } = require("./workspace-invitation.constants");
const {
  WORKSPACE_ROLES,
} = require("../workspace-members/workspace-member.constants");

const workspaceInvitationSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: INVITATION_STATUSES,
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  },
);

workspaceInvitationSchema.index({ tokenHash: 1 }, { unique: true });
workspaceInvitationSchema.index(
  { workspaceId: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: "PENDING" } },
);
workspaceInvitationSchema.index({ workspaceId: 1, status: 1 });

const WorkspaceInvitation = mongoose.model(
  "WorkspaceInvitation",
  workspaceInvitationSchema,
);

module.exports = WorkspaceInvitation;

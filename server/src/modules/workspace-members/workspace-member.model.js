const mongoose = require("mongoose");
const {
  WORKSPACE_ROLES,
  MEMBERSHIP_STATUSES,
} = require("./workspace-member.constants");

const workspaceMemberSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      required: true,
    },
    status: {
      type: String,
      enum: MEMBERSHIP_STATUSES,
      default: "ACTIVE",
    },
    joinedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
workspaceMemberSchema.index({ userId: 1, status: 1 });

const WorkspaceMember = mongoose.model(
  "WorkspaceMember",
  workspaceMemberSchema,
);

module.exports = WorkspaceMember;

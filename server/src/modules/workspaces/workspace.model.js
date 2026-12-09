const mongoose = require("mongoose");
const {
  WORKSPACE_TYPES,
  WORKSPACE_STATUSES,
} = require("./workspace.constants");

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    type: {
      type: String,
      enum: WORKSPACE_TYPES,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: WORKSPACE_STATUSES,
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  },
);

const Workspace = mongoose.model("Workspace", workspaceSchema);

module.exports = Workspace;

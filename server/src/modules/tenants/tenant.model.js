const mongoose = require("mongoose");
const { TENANT_STATUSES } = require("./tenant.constants");

// Minimal Tenant scaffold for Module 3 tenant-resource authorization.
// A Tenant is NOT a workspace member. Access is derived from the `userId` link:
// a logged-in user can only reach the tenant record whose userId matches them.
// The full Tenant module (applications, leases, onboarding) is implemented later.
const tenantSchema = new mongoose.Schema(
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
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: TENANT_STATUSES,
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  },
);

// One tenant identity per user per workspace.
tenantSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
// Tenant self-service: "which tenant records belong to me?"
tenantSchema.index({ userId: 1, status: 1 });
// Management queries: tenants for a property / workspace.
tenantSchema.index({ workspaceId: 1, propertyId: 1, status: 1 });

const Tenant = mongoose.model("Tenant", tenantSchema);

module.exports = Tenant;

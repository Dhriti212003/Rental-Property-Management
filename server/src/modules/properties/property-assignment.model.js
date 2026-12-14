const mongoose = require("mongoose");
const {
  ASSIGNMENT_STATUSES,
  ASSIGNABLE_ROLES,
} = require("./property-assignment.constants");

// Grants an assignment-scoped member (PROPERTY_MANAGER / STAFF /
// PROPERTY_OWNER_VIEWER) access to a specific property within a workspace.
const propertyAssignmentSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedRole: {
      type: String,
      enum: ASSIGNABLE_ROLES,
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ASSIGNMENT_STATUSES,
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  },
);

// Prevents duplicate ACTIVE assignments while allowing history: a revoked row
// stays in the collection, and a new ACTIVE row for the same triple is allowed.
propertyAssignmentSchema.index(
  { workspaceId: 1, propertyId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { status: "ACTIVE" } },
);
// "which properties is this user assigned to in this workspace?"
propertyAssignmentSchema.index({ workspaceId: 1, userId: 1, status: 1 });
// "who is assigned to this property?"
propertyAssignmentSchema.index({ workspaceId: 1, propertyId: 1, status: 1 });

const PropertyAssignment = mongoose.model(
  "PropertyAssignment",
  propertyAssignmentSchema,
);

module.exports = PropertyAssignment;

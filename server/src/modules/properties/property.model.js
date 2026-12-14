const mongoose = require("mongoose");
const { PROPERTY_STATUSES } = require("./property.constants");

// Minimal Property scaffold for Module 3 authorization. The full Properties
// module (address, units, publishing, media) is implemented in Module 4.
//
// Important business distinction:
//   - `createdBy` is the workspace user who created the record.
//   - `ownerUserId` is the REAL-WORLD property owner (e.g. Priya), who may be a
//     different person from the workspace OWNER (e.g. the management company).
const propertySchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: PROPERTY_STATUSES,
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
  },
);

// Workspace-first queries (list properties in a workspace).
propertySchema.index({ workspaceId: 1, status: 1 });
// "properties owned by this user" (property-owner monitoring).
propertySchema.index({ ownerUserId: 1, workspaceId: 1 });

const Property = mongoose.model("Property", propertySchema);

module.exports = Property;

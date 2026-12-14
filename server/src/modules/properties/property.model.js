const mongoose = require("mongoose");
const {
  PROPERTY_STATUSES,
  PROPERTY_LISTING_STATUSES,
  PROPERTY_TYPES,
} = require("./property.constants");
const { imageSchema } = require("../../utils/embedded-schemas");

// Normalized address embedded in the property document. Fields are optional at
// the schema level so documents created before Module 4 remain valid; the API
// validation layer enforces the required address fields on create/update.
const propertyAddressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, maxlength: 200 },
    area: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 120 },
    state: { type: String, trim: true, maxlength: 120 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 120 },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
  },
  { _id: false },
);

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
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      default: "OTHER",
    },
    address: {
      type: propertyAddressSchema,
      default: null,
    },
    amenities: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    listingStatus: {
      type: String,
      enum: PROPERTY_LISTING_STATUSES,
      default: "UNLISTED",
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
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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
// Management listing: newest first within a workspace.
propertySchema.index({ workspaceId: 1, createdAt: -1 });
// Filter by type on the management listing.
propertySchema.index({ workspaceId: 1, propertyType: 1 });
// Filter by listing lifecycle on the management listing.
propertySchema.index({ workspaceId: 1, listingStatus: 1 });

const Property = mongoose.model("Property", propertySchema);

module.exports = Property;

const mongoose = require("mongoose");
const {
  UNIT_TYPES,
  UNIT_STATUSES,
  UNIT_AREA_UNITS,
} = require("./unit.constants");
const { imageSchema } = require("../../utils/embedded-schemas");

const unitAreaSchema = new mongoose.Schema(
  {
    value: { type: Number, min: 0 },
    unit: { type: String, enum: UNIT_AREA_UNITS, default: "SQFT" },
  },
  { _id: false },
);

// A Unit always belongs to exactly one Property and inherits that property's
// workspace. Both identifiers are copied from the verified parent route, never
// from the request body, so a unit can never be moved across tenants.
const unitSchema = new mongoose.Schema(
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
    unitNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    unitType: {
      type: String,
      enum: UNIT_TYPES,
      default: "OTHER",
    },
    floor: {
      type: Number,
      min: -10,
      max: 200,
      default: null,
    },
    bedrooms: {
      type: Number,
      min: 0,
      max: 50,
      default: 0,
    },
    bathrooms: {
      type: Number,
      min: 0,
      max: 50,
      default: 0,
    },
    area: {
      type: unitAreaSchema,
      default: null,
    },
    monthlyRent: {
      type: Number,
      min: 0,
      required: true,
    },
    securityDeposit: {
      type: Number,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      match: /^[A-Z]{3}$/,
      default: "INR",
    },
    amenities: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },
    status: {
      type: String,
      enum: UNIT_STATUSES,
      default: "AVAILABLE",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    // Soft deletion keeps historical references (future leases/payments)
    // intact while freeing the unit number for reuse.
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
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
  },
  {
    timestamps: true,
  },
);

// Management listing: units in a property, filtered by status, newest first.
unitSchema.index({
  workspaceId: 1,
  propertyId: 1,
  isArchived: 1,
  status: 1,
  createdAt: -1,
});
// Prevents duplicate unit numbers among live units. Archived units are
// excluded so a number can be reused after a soft delete while history remains.
unitSchema.index(
  { workspaceId: 1, propertyId: 1, unitNumber: 1 },
  { unique: true, partialFilterExpression: { isArchived: false } },
);

const Unit = mongoose.model("Unit", unitSchema);

module.exports = Unit;

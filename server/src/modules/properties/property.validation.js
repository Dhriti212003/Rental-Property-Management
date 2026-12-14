const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");
const {
  PROPERTY_STATUSES,
  PROPERTY_LISTING_STATUSES,
  PROPERTY_TYPES,
  CREATABLE_LISTING_STATUSES,
  CREATABLE_PROPERTY_STATUSES,
} = require("./property.constants");

const workspaceParamsSchema = z.object({
  workspaceId: objectId,
});

const propertyParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
});

const addressSchema = z.object({
  street: z.string().trim().min(1).max(200),
  area: z.string().trim().max(120).optional(),
  city: z.string().trim().min(1).max(120),
  state: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(2).max(120),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const imageSchema = z.object({
  url: z.string().trim().url("Image URL must be a valid URL"),
  publicId: z.string().trim().max(200).optional(),
  caption: z.string().trim().max(200).optional(),
});

const amenitiesSchema = z
  .array(z.string().trim().min(1).max(80))
  .max(50);

const imagesSchema = z.array(imageSchema).max(20);

const createPropertySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  propertyType: z.enum(PROPERTY_TYPES),
  address: addressSchema,
  amenities: amenitiesSchema.optional(),
  images: imagesSchema.optional(),
  ownerUserId: objectId.nullable().optional(),
  // A property can be created as a draft or kept private, but never published
  // or archived in the same request.
  listingStatus: z.enum(CREATABLE_LISTING_STATUSES).optional(),
  status: z.enum(CREATABLE_PROPERTY_STATUSES).optional(),
});

const updatePropertySchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  address: addressSchema.partial().optional(),
  amenities: amenitiesSchema.optional(),
  images: imagesSchema.optional(),
  ownerUserId: objectId.nullable().optional(),
});

const updatePropertyStatusSchema = z.object({
  status: z.enum(PROPERTY_STATUSES),
});

const updateListingStatusSchema = z.object({
  listingStatus: z.enum(PROPERTY_LISTING_STATUSES),
});

const propertyListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(PROPERTY_STATUSES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  listingStatus: z.enum(PROPERTY_LISTING_STATUSES).optional(),
  sort: z.enum(["createdAt", "updatedAt", "name"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

module.exports = {
  workspaceParamsSchema,
  propertyParamsSchema,
  createPropertySchema,
  updatePropertySchema,
  updatePropertyStatusSchema,
  updateListingStatusSchema,
  propertyListQuerySchema,
};

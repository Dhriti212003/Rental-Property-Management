const { z } = require("zod");
const { objectId } = require("../workspaces/workspace.validation");
const {
  UNIT_TYPES,
  UNIT_STATUSES,
  UNIT_AREA_UNITS,
  CREATABLE_UNIT_STATUSES,
  UNIT_SORT_FIELDS,
} = require("./unit.constants");

const unitCollectionParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
});

const unitParamsSchema = z.object({
  workspaceId: objectId,
  propertyId: objectId,
  unitId: objectId,
});

const areaSchema = z.object({
  value: z.number().min(0),
  unit: z.enum(UNIT_AREA_UNITS).optional(),
});

const imageSchema = z.object({
  url: z.string().trim().url("Image URL must be a valid URL"),
  publicId: z.string().trim().max(200).optional(),
  caption: z.string().trim().max(200).optional(),
});

const amenitiesSchema = z.array(z.string().trim().min(1).max(80)).max(50);
const imagesSchema = z.array(imageSchema).max(20);
const currencySchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, "Currency must be a 3-letter ISO code")
  .transform((value) => value.toUpperCase());

const createUnitSchema = z.object({
  unitNumber: z.string().trim().min(1).max(30),
  unitType: z.enum(UNIT_TYPES),
  floor: z.number().int().min(-10).max(200).nullable().optional(),
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().min(0).max(50).optional(),
  area: areaSchema.optional(),
  monthlyRent: z.number().min(0),
  securityDeposit: z.number().min(0).optional(),
  currency: currencySchema.optional(),
  amenities: amenitiesSchema.optional(),
  status: z.enum(CREATABLE_UNIT_STATUSES).optional(),
  description: z.string().trim().max(2000).optional(),
  images: imagesSchema.optional(),
});

const updateUnitSchema = z.object({
  unitNumber: z.string().trim().min(1).max(30).optional(),
  unitType: z.enum(UNIT_TYPES).optional(),
  floor: z.number().int().min(-10).max(200).nullable().optional(),
  bedrooms: z.number().int().min(0).max(50).optional(),
  bathrooms: z.number().min(0).max(50).optional(),
  area: areaSchema.optional(),
  monthlyRent: z.number().min(0).optional(),
  securityDeposit: z.number().min(0).optional(),
  currency: currencySchema.optional(),
  amenities: amenitiesSchema.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  images: imagesSchema.optional(),
});

const updateUnitStatusSchema = z.object({
  status: z.enum(UNIT_STATUSES),
});

const unitListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(UNIT_STATUSES).optional(),
  unitType: z.enum(UNIT_TYPES).optional(),
  sort: z.enum(UNIT_SORT_FIELDS).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

module.exports = {
  unitCollectionParamsSchema,
  unitParamsSchema,
  createUnitSchema,
  updateUnitSchema,
  updateUnitStatusSchema,
  unitListQuerySchema,
};

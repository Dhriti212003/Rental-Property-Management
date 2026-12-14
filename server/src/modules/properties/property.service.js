const Property = require("./property.model");
const PropertyAssignment = require("./property-assignment.model");
const Unit = require("../units/unit.model");
const User = require("../users/user.model");
const { UNIT_STATUSES } = require("../units/unit.constants");
const { serializeProperty } = require("./property.serializer");
const {
  isAssignmentScopedRole,
} = require("../authorization/role-permissions");
const {
  hasPermission,
} = require("../authorization/authorization.service");
const { PERMISSIONS } = require("../authorization/permissions.constants");
const {
  getPagination,
  buildPaginationMeta,
  escapeRegex,
} = require("../../utils/pagination");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const ALLOWED_PROPERTY_TRANSITIONS = Object.freeze({
  ACTIVE: ["INACTIVE", "ARCHIVED"],
  INACTIVE: ["ACTIVE", "ARCHIVED"],
  ARCHIVED: [],
});

const ALLOWED_LISTING_TRANSITIONS = Object.freeze({
  DRAFT: ["UNLISTED", "PUBLISHED", "ARCHIVED"],
  UNLISTED: ["DRAFT", "PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["DRAFT", "UNLISTED", "ARCHIVED"],
  ARCHIVED: [],
});

const getAssignedPropertyIds = async ({ user, workspace }) => {
  const assignments = await PropertyAssignment.find({
    workspaceId: workspace._id,
    userId: user._id,
    status: "ACTIVE",
  })
    .select("propertyId")
    .lean();

  return assignments.map((assignment) => assignment.propertyId);
};

// Builds the base workspace/assignment filter. Returns null when an
// assignment-scoped member has no active assignments (nothing is visible).
const buildScopeFilter = async ({ user, workspace, membership }) => {
  if (!isAssignmentScopedRole(membership.role)) {
    return { workspaceId: workspace._id };
  }

  const propertyIds = await getAssignedPropertyIds({ user, workspace });

  if (propertyIds.length === 0) {
    return null;
  }

  return { workspaceId: workspace._id, _id: { $in: propertyIds } };
};

const buildListFilter = (scopeFilter, query) => {
  const filter = { ...scopeFilter };

  // Archived properties are historical by default; they are only returned when
  // the caller explicitly asks for them.
  filter.status = query.status ? query.status : { $ne: "ARCHIVED" };

  if (query.propertyType) {
    filter.propertyType = query.propertyType;
  }

  if (query.listingStatus) {
    filter.listingStatus = query.listingStatus;
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { name: pattern },
      { "address.city": pattern },
      { "address.street": pattern },
    ];
  }

  return filter;
};

const getUnitCountsForProperties = async ({ workspace, propertyIds }) => {
  if (propertyIds.length === 0) {
    return new Map();
  }

  const rows = await Unit.aggregate([
    {
      $match: {
        workspaceId: workspace._id,
        propertyId: { $in: propertyIds },
        isArchived: false,
      },
    },
    { $group: { _id: "$propertyId", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [row._id.toString(), row.count]));
};

const listProperties = async ({ user, workspace, membership, query }) => {
  const { page, limit, skip } = getPagination(query);
  const scopeFilter = await buildScopeFilter({ user, workspace, membership });

  if (!scopeFilter) {
    return {
      properties: [],
      pagination: buildPaginationMeta({ page, limit, total: 0 }),
    };
  }

  const filter = buildListFilter(scopeFilter, query);
  const sortDirection = query.order === "asc" ? 1 : -1;

  const [total, documents] = await Promise.all([
    Property.countDocuments(filter),
    Property.find(filter)
      .sort({ [query.sort]: sortDirection, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const unitCounts = await getUnitCountsForProperties({
    workspace,
    propertyIds: documents.map((document) => document._id),
  });

  const properties = documents.map((document) =>
    serializeProperty(document, {
      unitCount: unitCounts.get(document._id.toString()) || 0,
    }),
  );

  return {
    properties,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
};

const getPropertySummary = async ({ workspace, property }) => {
  const rows = await Unit.aggregate([
    {
      $match: {
        workspaceId: workspace._id,
        propertyId: property._id,
        isArchived: false,
      },
    },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(
    UNIT_STATUSES.map((status) => [status, 0]),
  );

  for (const row of rows) {
    byStatus[row._id] = row.count;
  }

  const totalUnits = UNIT_STATUSES.reduce(
    (total, status) => total + byStatus[status],
    0,
  );
  const occupiedUnits = byStatus.OCCUPIED || 0;

  return {
    totalUnits,
    byStatus,
    occupancyRate:
      totalUnits > 0
        ? Math.round((occupiedUnits / totalUnits) * 10000) / 100
        : 0,
  };
};

const ensureOwnerUser = async (ownerUserId) => {
  if (ownerUserId === undefined || ownerUserId === null) {
    return null;
  }

  const user = await User.findById(ownerUserId);

  if (!user) {
    throw httpError("Owner user not found", 400);
  }

  if (user.status !== "ACTIVE") {
    throw httpError("Owner user account is not active", 400);
  }

  return user._id;
};

const mergeAddress = (existing, incoming) => {
  const base = existing
    ? typeof existing.toObject === "function"
      ? existing.toObject()
      : existing
    : {};

  return { ...base, ...incoming };
};

const createProperty = async ({ workspace, actingUser, payload }) => {
  const ownerUserId = await ensureOwnerUser(payload.ownerUserId);

  const property = await Property.create({
    workspaceId: workspace._id,
    name: payload.name,
    description: payload.description ?? null,
    propertyType: payload.propertyType,
    address: payload.address,
    amenities: payload.amenities || [],
    images: payload.images || [],
    listingStatus: payload.listingStatus || "UNLISTED",
    ownerUserId,
    createdBy: actingUser._id,
    updatedBy: actingUser._id,
    status: payload.status || "ACTIVE",
  });

  return serializeProperty(property);
};

const updateProperty = async ({ property, actingUser, payload }) => {
  if (payload.name !== undefined) {
    property.name = payload.name;
  }

  if (payload.description !== undefined) {
    property.description = payload.description;
  }

  if (payload.propertyType !== undefined) {
    property.propertyType = payload.propertyType;
  }

  if (payload.address !== undefined) {
    property.address = mergeAddress(property.address, payload.address);
  }

  if (payload.amenities !== undefined) {
    property.amenities = payload.amenities;
  }

  if (payload.images !== undefined) {
    property.images = payload.images;
  }

  if (payload.ownerUserId !== undefined) {
    property.ownerUserId = await ensureOwnerUser(payload.ownerUserId);
  }

  property.updatedBy = actingUser._id;
  await property.save();

  return serializeProperty(property);
};

const updatePropertyStatus = async ({
  workspace,
  property,
  actingUser,
  membership,
  status,
}) => {
  if (property.status === status) {
    return serializeProperty(property);
  }

  const allowed = ALLOWED_PROPERTY_TRANSITIONS[property.status] || [];

  if (!allowed.includes(status)) {
    throw httpError(
      `Property cannot transition from ${property.status} to ${status}`,
      409,
    );
  }

  if (status === "ARCHIVED") {
    // Operational archiving is a destructive-adjacent action. Managers can
    // deactivate a property but only owners/admins may archive it.
    if (!hasPermission(membership.role, PERMISSIONS.PROPERTY_DELETE)) {
      throw httpError(
        "You do not have permission to archive this property",
        403,
      );
    }

    const blockingUnits = await Unit.countDocuments({
      workspaceId: workspace._id,
      propertyId: property._id,
      isArchived: false,
      status: { $in: ["OCCUPIED", "RESERVED"] },
    });

    if (blockingUnits > 0) {
      throw httpError(
        "Property has occupied or reserved units and cannot be archived",
        409,
      );
    }
  }

  property.status = status;
  property.updatedBy = actingUser._id;
  await property.save();

  return serializeProperty(property);
};

const updateListingStatus = async ({
  property,
  actingUser,
  listingStatus,
}) => {
  if (property.listingStatus === listingStatus) {
    return serializeProperty(property);
  }

  if (property.status === "ARCHIVED" && listingStatus === "PUBLISHED") {
    throw httpError("An archived property cannot be published", 409);
  }

  const allowed = ALLOWED_LISTING_TRANSITIONS[property.listingStatus] || [];

  if (!allowed.includes(listingStatus)) {
    throw httpError(
      `Listing cannot transition from ${property.listingStatus} to ${listingStatus}`,
      409,
    );
  }

  property.listingStatus = listingStatus;
  property.updatedBy = actingUser._id;
  await property.save();

  return serializeProperty(property);
};

module.exports = {
  listProperties,
  getPropertySummary,
  createProperty,
  updateProperty,
  updatePropertyStatus,
  updateListingStatus,
};

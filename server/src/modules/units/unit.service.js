const Unit = require("./unit.model");
const { serializeUnit } = require("./unit.serializer");
const { UNIT_STATUS_TRANSITIONS } = require("./unit.constants");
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

const buildListFilter = ({ workspace, property, query }) => {
  const filter = {
    workspaceId: workspace._id,
    propertyId: property._id,
    isArchived: false,
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.unitType) {
    filter.unitType = query.unitType;
  }

  if (query.search) {
    filter.unitNumber = new RegExp(escapeRegex(query.search), "i");
  }

  return filter;
};

const listUnits = async ({ workspace, property, query }) => {
  const { page, limit, skip } = getPagination(query);
  const filter = buildListFilter({ workspace, property, query });
  const sortDirection = query.order === "asc" ? 1 : -1;

  const [total, documents] = await Promise.all([
    Unit.countDocuments(filter),
    Unit.find(filter)
      .sort({ [query.sort]: sortDirection, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return {
    units: documents.map(serializeUnit),
    pagination: buildPaginationMeta({ page, limit, total }),
  };
};

const ensurePropertyIsOperational = (property) => {
  if (property.status === "ARCHIVED") {
    throw httpError("Cannot manage units for an archived property", 409);
  }
};

const ensureUnitNumberAvailable = async ({
  workspace,
  property,
  unitNumber,
  excludeUnitId,
}) => {
  const query = {
    workspaceId: workspace._id,
    propertyId: property._id,
    unitNumber,
    isArchived: false,
  };

  if (excludeUnitId) {
    query._id = { $ne: excludeUnitId };
  }

  const existing = await Unit.findOne(query).select("_id").lean();

  if (existing) {
    throw httpError(
      "A unit with this number already exists in this property",
      409,
    );
  }
};

const createUnit = async ({ workspace, property, actingUser, payload }) => {
  ensurePropertyIsOperational(property);
  await ensureUnitNumberAvailable({
    workspace,
    property,
    unitNumber: payload.unitNumber,
  });

  try {
    const unit = await Unit.create({
      ...payload,
      workspaceId: workspace._id,
      propertyId: property._id,
      createdBy: actingUser._id,
      updatedBy: actingUser._id,
    });

    return serializeUnit(unit);
  } catch (error) {
    if (error.code === 11000) {
      throw httpError(
        "A unit with this number already exists in this property",
        409,
      );
    }
    throw error;
  }
};

const UPDATEABLE_FIELDS = [
  "unitNumber",
  "unitType",
  "floor",
  "bedrooms",
  "bathrooms",
  "area",
  "monthlyRent",
  "securityDeposit",
  "currency",
  "amenities",
  "description",
  "images",
];

const updateUnit = async ({ workspace, property, unit, actingUser, payload }) => {
  ensurePropertyIsOperational(property);

  if (
    payload.unitNumber !== undefined &&
    payload.unitNumber !== unit.unitNumber
  ) {
    await ensureUnitNumberAvailable({
      workspace,
      property,
      unitNumber: payload.unitNumber,
      excludeUnitId: unit._id,
    });
  }

  for (const field of UPDATEABLE_FIELDS) {
    if (payload[field] !== undefined) {
      unit[field] = payload[field];
    }
  }

  unit.updatedBy = actingUser._id;

  try {
    await unit.save();
  } catch (error) {
    if (error.code === 11000) {
      throw httpError(
        "A unit with this number already exists in this property",
        409,
      );
    }
    throw error;
  }

  return serializeUnit(unit);
};

const updateUnitStatus = async ({ property, unit, actingUser, status }) => {
  ensurePropertyIsOperational(property);

  if (unit.status === status) {
    return serializeUnit(unit);
  }

  const allowed = UNIT_STATUS_TRANSITIONS[unit.status] || [];

  if (!allowed.includes(status)) {
    throw httpError(
      `Unit cannot transition from ${unit.status} to ${status}`,
      409,
    );
  }

  unit.status = status;
  unit.updatedBy = actingUser._id;
  await unit.save();

  return serializeUnit(unit);
};

const archiveUnit = async ({ unit, actingUser }) => {
  if (unit.status === "OCCUPIED" || unit.status === "RESERVED") {
    throw httpError("Occupied or reserved units cannot be archived", 409);
  }

  unit.isArchived = true;
  unit.archivedAt = new Date();
  unit.updatedBy = actingUser._id;
  await unit.save();

  return serializeUnit(unit);
};

module.exports = {
  listUnits,
  createUnit,
  updateUnit,
  updateUnitStatus,
  archiveUnit,
};

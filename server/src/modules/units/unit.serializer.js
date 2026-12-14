const { serializeImage } = require("../properties/property.serializer");

const serializeArea = (area) => {
  if (!area) {
    return null;
  }

  return {
    value: area.value ?? null,
    unit: area.unit ?? null,
  };
};

const serializeUnit = (unit) => ({
  id: unit._id,
  workspaceId: unit.workspaceId,
  propertyId: unit.propertyId,
  unitNumber: unit.unitNumber,
  unitType: unit.unitType,
  floor: unit.floor ?? null,
  bedrooms: unit.bedrooms ?? 0,
  bathrooms: unit.bathrooms ?? 0,
  area: serializeArea(unit.area),
  monthlyRent: unit.monthlyRent,
  securityDeposit: unit.securityDeposit ?? 0,
  currency: unit.currency || "INR",
  amenities: unit.amenities || [],
  status: unit.status,
  description: unit.description ?? null,
  images: (unit.images || []).map(serializeImage),
  isArchived: Boolean(unit.isArchived),
  archivedAt: unit.archivedAt ?? null,
  createdBy: unit.createdBy ?? null,
  updatedBy: unit.updatedBy ?? null,
  createdAt: unit.createdAt,
  updatedAt: unit.updatedAt,
});

module.exports = { serializeUnit };

const serializeAddress = (address) => {
  if (!address) {
    return null;
  }

  return {
    street: address.street ?? null,
    area: address.area ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    postalCode: address.postalCode ?? null,
    country: address.country ?? null,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
  };
};

const serializeImage = (image) => ({
  url: image.url,
  publicId: image.publicId ?? null,
  caption: image.caption ?? null,
});

const serializeProperty = (property, extra = {}) => ({
  id: property._id,
  workspaceId: property.workspaceId,
  name: property.name,
  description: property.description ?? null,
  propertyType: property.propertyType ?? null,
  address: serializeAddress(property.address),
  amenities: property.amenities || [],
  images: (property.images || []).map(serializeImage),
  listingStatus: property.listingStatus || "UNLISTED",
  ownerUserId: property.ownerUserId ?? null,
  createdBy: property.createdBy ?? null,
  updatedBy: property.updatedBy ?? null,
  status: property.status,
  createdAt: property.createdAt,
  updatedAt: property.updatedAt,
  ...extra,
});

module.exports = { serializeProperty, serializeImage };

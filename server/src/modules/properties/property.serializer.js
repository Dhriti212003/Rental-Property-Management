const serializeProperty = (property) => ({
  id: property._id,
  workspaceId: property.workspaceId,
  name: property.name,
  ownerUserId: property.ownerUserId,
  status: property.status,
  createdAt: property.createdAt,
  updatedAt: property.updatedAt,
});

module.exports = { serializeProperty };

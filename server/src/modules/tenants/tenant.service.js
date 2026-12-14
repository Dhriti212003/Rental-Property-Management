const Tenant = require("./tenant.model");

const serializeTenant = (tenant) => ({
  id: tenant._id,
  workspaceId:
    tenant.workspaceId && tenant.workspaceId._id
      ? tenant.workspaceId._id
      : tenant.workspaceId,
  workspaceName:
    tenant.workspaceId && tenant.workspaceId.name
      ? tenant.workspaceId.name
      : undefined,
  propertyId:
    tenant.propertyId && tenant.propertyId._id
      ? tenant.propertyId._id
      : tenant.propertyId,
  propertyName:
    tenant.propertyId && tenant.propertyId.name
      ? tenant.propertyId.name
      : undefined,
  status: tenant.status,
  createdAt: tenant.createdAt,
});

// A tenant sees only the tenant records explicitly linked to their own user id.
// This is the tenant counterpart to workspace membership: access comes from the
// Tenant.userId link, never from a workspace role.
const listTenantsForUser = async (userId) => {
  const tenants = await Tenant.find({ userId })
    .populate("workspaceId", "name type")
    .populate("propertyId", "name status")
    .sort({ createdAt: 1 });

  return tenants
    .filter((tenant) => tenant.workspaceId && tenant.propertyId)
    .map(serializeTenant);
};

module.exports = {
  serializeTenant,
  listTenantsForUser,
};

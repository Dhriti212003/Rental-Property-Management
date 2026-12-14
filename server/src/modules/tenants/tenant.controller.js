const tenantService = require("./tenant.service");

const listMine = async (req, res, next) => {
  try {
    const tenants = await tenantService.listTenantsForUser(req.user._id);

    return res.status(200).json({
      success: true,
      tenants,
    });
  } catch (error) {
    next(error);
  }
};

const getMine = (req, res) => {
  return res.status(200).json({
    success: true,
    tenant: tenantService.serializeTenant(req.tenant),
  });
};

module.exports = {
  listMine,
  getMine,
};

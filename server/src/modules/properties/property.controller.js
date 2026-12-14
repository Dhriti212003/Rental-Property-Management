const propertyService = require("./property.service");
const { serializeProperty } = require("./property.serializer");

const list = async (req, res, next) => {
  try {
    const properties = await propertyService.listVisibleProperties({
      user: req.user,
      workspace: req.workspace,
      membership: req.membership,
    });

    return res.status(200).json({
      success: true,
      properties,
    });
  } catch (error) {
    next(error);
  }
};

const get = (req, res) => {
  return res.status(200).json({
    success: true,
    property: serializeProperty(req.property),
    access: {
      scope: req.propertyAssignment ? "ASSIGNED_PROPERTY" : "WORKSPACE",
    },
  });
};

module.exports = {
  list,
  get,
};

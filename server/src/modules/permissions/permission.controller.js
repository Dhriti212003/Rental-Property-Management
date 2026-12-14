const permissionService = require("./permission.service");

const me = async (req, res, next) => {
  try {
    const authorization = await permissionService.getMyPermissions({
      user: req.user,
      workspace: req.workspace,
      membership: req.membership,
    });

    return res.status(200).json({
      success: true,
      ...authorization,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  me,
};

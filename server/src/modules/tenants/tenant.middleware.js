const Tenant = require("./tenant.model");
const {
  OBJECT_ID_PATTERN,
} = require("../../middlewares/authorization.middleware");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Reusable tenant-resource guard for current and future tenant-scoped routes.
// The lookup ALWAYS includes userId, so guessing another tenant's id returns
// 404 instead of leaking that the record exists (IDOR defense).
const requireTenantAccess = async (req, res, next) => {
  try {
    const { tenantId } = req.params;

    if (!tenantId || !OBJECT_ID_PATTERN.test(tenantId)) {
      throw httpError("Invalid tenant id", 400);
    }

    const tenant = await Tenant.findOne({
      _id: tenantId,
      userId: req.user._id,
    });

    if (!tenant) {
      throw httpError("Tenant record not found", 404);
    }

    if (tenant.status !== "ACTIVE") {
      throw httpError("Tenant access is not active", 403);
    }

    req.tenant = tenant;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  requireTenantAccess,
};

const {
  resolveWorkspaceContext,
  loadWorkspaceMembership,
} = require("./authorization.middleware");

// Composes the shared primitives so Module 2 routes keep a single middleware
// while reuse stays centralized in authorization.middleware.js.
const requireWorkspaceMember = async (req, res, next) => {
  try {
    await resolveWorkspaceContext(req);
    await loadWorkspaceMembership(req);
    next();
  } catch (error) {
    next(error);
  }
};

const requireWorkspaceRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.membership) {
      const error = new Error("Workspace access denied");
      error.statusCode = 403;
      return next(error);
    }

    if (!roles.includes(req.membership.role)) {
      const error = new Error(
        "You do not have permission to perform this action",
      );
      error.statusCode = 403;
      return next(error);
    }

    next();
  };

module.exports = { requireWorkspaceMember, requireWorkspaceRole };

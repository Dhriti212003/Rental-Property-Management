const Workspace = require("../modules/workspaces/workspace.model");
const WorkspaceMember = require("../modules/workspace-members/workspace-member.model");
const Property = require("../modules/properties/property.model");
const PropertyAssignment = require("../modules/properties/property-assignment.model");
const Unit = require("../modules/units/unit.model");
const {
  hasAllPermissions,
} = require("../modules/authorization/authorization.service");
const {
  isAssignmentScopedRole,
} = require("../modules/authorization/role-permissions");

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Resolve which workspace the request targets. Accepts (in priority order) the
// route param, the query string, or the X-Workspace-Id header. The frontend can
// never dictate the workspace through a role or JWT claim.
const resolveWorkspaceContext = async (req) => {
  const workspaceId =
    req.params.workspaceId || req.query.workspaceId || req.get("x-workspace-id");

  if (!workspaceId) {
    throw httpError("Workspace id is required", 400);
  }

  if (!OBJECT_ID_PATTERN.test(workspaceId)) {
    throw httpError("Invalid workspace id", 400);
  }

  const workspace = await Workspace.findById(workspaceId);

  // A missing workspace and a non-member are indistinguishable to the client
  // (both 404) to prevent workspace enumeration (see decisions.md #15).
  if (!workspace) {
    throw httpError("Workspace not found or access denied", 404);
  }

  req.workspaceId = workspaceId;
  req.workspace = workspace;
};

// Load the caller's membership for the resolved workspace and enforce ACTIVE
// status. IMPORTANT: workspace.status is checked only AFTER membership is
// verified, so a suspended workspace is never revealed to a non-member.
const loadWorkspaceMembership = async (req) => {
  if (!req.workspace) {
    throw httpError("Workspace not found or access denied", 404);
  }

  const membership = await WorkspaceMember.findOne({
    workspaceId: req.workspace._id,
    userId: req.user._id,
  });

  if (!membership) {
    throw httpError("Workspace not found or access denied", 404);
  }

  if (membership.status === "SUSPENDED") {
    throw httpError("Your membership in this workspace is suspended", 403);
  }

  if (membership.status !== "ACTIVE") {
    throw httpError("Workspace access denied", 403);
  }

  if (req.workspace.status !== "ACTIVE") {
    throw httpError("Workspace is suspended", 403);
  }

  req.membership = membership;
};

const resolveWorkspace = async (req, res, next) => {
  try {
    await resolveWorkspaceContext(req);
    next();
  } catch (error) {
    next(error);
  }
};

const requireWorkspaceMembership = async (req, res, next) => {
  try {
    await loadWorkspaceMembership(req);
    next();
  } catch (error) {
    next(error);
  }
};

// Accepts one or more permission identifiers. All must be held. Permissions are
// always resolved server-side from the stored membership role; the request body
// can never supply them.
const requirePermission =
  (...permissions) =>
  (req, res, next) => {
    if (!req.membership) {
      return next(httpError("Workspace access denied", 403));
    }

    if (!hasAllPermissions(req.membership.role, permissions)) {
      return next(
        httpError("You do not have permission to perform this action", 403),
      );
    }

    next();
  };

// Ensures a property exists, belongs to the active workspace, and (for
// assignment-scoped roles) that the caller has an ACTIVE assignment. Cross-
// workspace / unauthorized lookups return 404 so existence is never leaked.
const verifyPropertyAccess = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    if (!propertyId) {
      throw httpError("Property id is required", 400);
    }

    if (!OBJECT_ID_PATTERN.test(propertyId)) {
      throw httpError("Invalid property id", 400);
    }

    const property = await Property.findOne({
      _id: propertyId,
      workspaceId: req.workspace._id,
    });

    if (!property) {
      throw httpError("Property not found", 404);
    }

    if (isAssignmentScopedRole(req.membership.role)) {
      const assignment = await PropertyAssignment.findOne({
        workspaceId: req.workspace._id,
        propertyId: property._id,
        userId: req.user._id,
        status: "ACTIVE",
      });

      if (!assignment) {
        throw httpError("Property not found", 404);
      }

      req.propertyAssignment = assignment;
    }

    req.property = property;
    next();
  } catch (error) {
    next(error);
  }
};

// Ensures a unit exists inside the already-verified parent property and the
// active workspace. Must run AFTER verifyPropertyAccess. Archived units are
// hidden from normal reads/writes.
const verifyUnitAccess = async (req, res, next) => {
  try {
    const { unitId } = req.params;

    if (!unitId) {
      throw httpError("Unit id is required", 400);
    }

    if (!OBJECT_ID_PATTERN.test(unitId)) {
      throw httpError("Invalid unit id", 400);
    }

    if (!req.property) {
      throw httpError("Property not found", 404);
    }

    const unit = await Unit.findOne({
      _id: unitId,
      workspaceId: req.workspace._id,
      propertyId: req.property._id,
      isArchived: false,
    });

    if (!unit) {
      throw httpError("Unit not found", 404);
    }

    req.unit = unit;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  OBJECT_ID_PATTERN,
  resolveWorkspaceContext,
  loadWorkspaceMembership,
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission,
  verifyPropertyAccess,
  verifyUnitAccess,
};

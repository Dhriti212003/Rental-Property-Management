const express = require("express");
const router = express.Router({ mergeParams: true });

const propertyController = require("./property.controller");
const propertyAssignmentRoutes = require("./property-assignment.routes");
const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission,
  verifyPropertyAccess,
} = require("../../middlewares/authorization.middleware");
const { PERMISSIONS } = require("../authorization/permissions.constants");
const validate = require("../../utils/validate");
const {
  workspaceParamsSchema,
  propertyParamsSchema,
} = require("./property.validation");

// Module 3 exposes read-only property routes to prove workspace + resource
// scoping. Full property CRUD arrives in Module 4.
router.get(
  "/",
  requireAuth,
  validate(workspaceParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_READ),
  propertyController.list,
);

router.get(
  "/:propertyId",
  requireAuth,
  validate(propertyParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_READ),
  verifyPropertyAccess,
  propertyController.get,
);

router.use("/:propertyId/assignments", propertyAssignmentRoutes);

module.exports = router;

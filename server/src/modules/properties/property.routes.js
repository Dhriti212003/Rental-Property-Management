const express = require("express");
const router = express.Router({ mergeParams: true });

const propertyController = require("./property.controller");
const propertyAssignmentRoutes = require("./property-assignment.routes");
const unitRoutes = require("../units/unit.routes");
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
  createPropertySchema,
  updatePropertySchema,
  updatePropertyStatusSchema,
  updateListingStatusSchema,
  propertyListQuerySchema,
} = require("./property.validation");

router.get(
  "/",
  requireAuth,
  validate(workspaceParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_READ),
  validate(propertyListQuerySchema, "query"),
  propertyController.list,
);

router.post(
  "/",
  requireAuth,
  validate(workspaceParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_CREATE),
  validate(createPropertySchema),
  propertyController.create,
);

router.get(
  "/:propertyId/summary",
  requireAuth,
  validate(propertyParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_READ),
  verifyPropertyAccess,
  propertyController.summary,
);

router.patch(
  "/:propertyId/status",
  requireAuth,
  validate(propertyParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_UPDATE),
  verifyPropertyAccess,
  validate(updatePropertyStatusSchema),
  propertyController.updateStatus,
);

router.patch(
  "/:propertyId/listing-status",
  requireAuth,
  validate(propertyParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_PUBLISH),
  verifyPropertyAccess,
  validate(updateListingStatusSchema),
  propertyController.updateListingStatus,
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

router.patch(
  "/:propertyId",
  requireAuth,
  validate(propertyParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_UPDATE),
  verifyPropertyAccess,
  validate(updatePropertySchema),
  propertyController.update,
);

router.use("/:propertyId/units", unitRoutes);

router.use("/:propertyId/assignments", propertyAssignmentRoutes);

module.exports = router;

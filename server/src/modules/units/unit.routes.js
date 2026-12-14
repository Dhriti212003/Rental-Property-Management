const express = require("express");
const router = express.Router({ mergeParams: true });

const unitController = require("./unit.controller");
const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission,
  verifyPropertyAccess,
  verifyUnitAccess,
} = require("../../middlewares/authorization.middleware");
const { PERMISSIONS } = require("../authorization/permissions.constants");
const validate = require("../../utils/validate");
const {
  unitCollectionParamsSchema,
  unitParamsSchema,
  createUnitSchema,
  updateUnitSchema,
  updateUnitStatusSchema,
  unitListQuerySchema,
} = require("./unit.validation");

router.post(
  "/",
  requireAuth,
  validate(unitCollectionParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_CREATE),
  verifyPropertyAccess,
  validate(createUnitSchema),
  unitController.create,
);

router.get(
  "/",
  requireAuth,
  validate(unitCollectionParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_READ),
  verifyPropertyAccess,
  validate(unitListQuerySchema, "query"),
  unitController.list,
);

router.get(
  "/:unitId",
  requireAuth,
  validate(unitParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_READ),
  verifyPropertyAccess,
  verifyUnitAccess,
  unitController.get,
);

router.patch(
  "/:unitId/status",
  requireAuth,
  validate(unitParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_UPDATE),
  verifyPropertyAccess,
  verifyUnitAccess,
  validate(updateUnitStatusSchema),
  unitController.updateStatus,
);

router.patch(
  "/:unitId",
  requireAuth,
  validate(unitParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_UPDATE),
  verifyPropertyAccess,
  verifyUnitAccess,
  validate(updateUnitSchema),
  unitController.update,
);

router.delete(
  "/:unitId",
  requireAuth,
  validate(unitParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.UNIT_DELETE),
  verifyPropertyAccess,
  verifyUnitAccess,
  unitController.archive,
);

module.exports = router;

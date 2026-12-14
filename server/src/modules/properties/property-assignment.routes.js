const express = require("express");
const router = express.Router({ mergeParams: true });

const propertyAssignmentController = require("./property-assignment.controller");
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
  propertyAssignmentParamsSchema,
  revokeAssignmentParamsSchema,
  createAssignmentSchema,
} = require("./property-assignment.validation");

router.post(
  "/",
  requireAuth,
  validate(propertyAssignmentParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_MANAGE_ASSIGNMENTS),
  verifyPropertyAccess,
  validate(createAssignmentSchema),
  propertyAssignmentController.create,
);

router.get(
  "/",
  requireAuth,
  validate(propertyAssignmentParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_MANAGE_ASSIGNMENTS),
  verifyPropertyAccess,
  propertyAssignmentController.list,
);

router.delete(
  "/:userId",
  requireAuth,
  validate(revokeAssignmentParamsSchema, "params"),
  resolveWorkspace,
  requireWorkspaceMembership,
  requirePermission(PERMISSIONS.PROPERTY_MANAGE_ASSIGNMENTS),
  verifyPropertyAccess,
  propertyAssignmentController.revoke,
);

module.exports = router;

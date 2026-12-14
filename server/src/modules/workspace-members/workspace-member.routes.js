const express = require("express");
const router = express.Router({ mergeParams: true });

const workspaceMemberController = require("./workspace-member.controller");
const propertyAssignmentController = require("../properties/property-assignment.controller");

const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  requireWorkspaceMember,
} = require("../../middlewares/workspace.middleware");
const {
  requirePermission,
} = require("../../middlewares/authorization.middleware");
const { PERMISSIONS } = require("../authorization/permissions.constants");
const validate = require("../../utils/validate");

const {
  workspaceParamSchema,
  memberParamSchema,
  userAssignmentsParamSchema,
  updateMemberStatusSchema,
  changeMemberRoleSchema,
} = require("./workspace-member.validation");

router.get(
  "/",
  requireAuth,
  validate(workspaceParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_READ),
  workspaceMemberController.list,
);

router.patch(
  "/:memberId",
  requireAuth,
  validate(memberParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_MEMBERS),
  validate(updateMemberStatusSchema),
  workspaceMemberController.updateStatus,
);

router.patch(
  "/:memberId/role",
  requireAuth,
  validate(memberParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_ROLES),
  validate(changeMemberRoleSchema),
  workspaceMemberController.changeRole,
);

router.get(
  "/:userId/assignments",
  requireAuth,
  validate(userAssignmentsParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.PROPERTY_MANAGE_ASSIGNMENTS),
  propertyAssignmentController.listForUser,
);

module.exports = router;

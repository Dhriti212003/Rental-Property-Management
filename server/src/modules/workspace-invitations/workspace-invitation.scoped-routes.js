const express = require("express");
const router = express.Router({ mergeParams: true });

const workspaceInvitationController = require("./workspace-invitation.controller");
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
  invitationLimiter,
} = require("../../middlewares/rate-limit.middleware");
const {
  workspaceParamSchema,
  invitationParamSchema,
  createInvitationSchema,
} = require("./workspace-invitation.validation");

router.post(
  "/",
  requireAuth,
  validate(workspaceParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_MEMBERS),
  invitationLimiter,
  validate(createInvitationSchema),
  workspaceInvitationController.create,
);

router.get(
  "/",
  requireAuth,
  validate(workspaceParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_MEMBERS),
  workspaceInvitationController.list,
);

router.delete(
  "/:invitationId",
  requireAuth,
  validate(invitationParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_MEMBERS),
  workspaceInvitationController.revoke,
);

router.post(
  "/:invitationId/resend",
  requireAuth,
  validate(invitationParamSchema, "params"),
  requireWorkspaceMember,
  requirePermission(PERMISSIONS.WORKSPACE_MANAGE_MEMBERS),
  invitationLimiter,
  workspaceInvitationController.resend,
);

module.exports = router;

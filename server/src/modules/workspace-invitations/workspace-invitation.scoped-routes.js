const express = require("express");
const router = express.Router({ mergeParams: true });

const workspaceInvitationController = require("./workspace-invitation.controller");
const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  requireWorkspaceMember,
  requireWorkspaceRole,
} = require("../../middlewares/workspace.middleware");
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
  requireWorkspaceRole("OWNER", "ADMIN"),
  invitationLimiter,
  validate(createInvitationSchema),
  workspaceInvitationController.create,
);

router.get(
  "/",
  requireAuth,
  validate(workspaceParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole("OWNER", "ADMIN"),
  workspaceInvitationController.list,
);

router.delete(
  "/:invitationId",
  requireAuth,
  validate(invitationParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole("OWNER", "ADMIN"),
  workspaceInvitationController.revoke,
);

router.post(
  "/:invitationId/resend",
  requireAuth,
  validate(invitationParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole("OWNER", "ADMIN"),
  invitationLimiter,
  workspaceInvitationController.resend,
);

module.exports = router;

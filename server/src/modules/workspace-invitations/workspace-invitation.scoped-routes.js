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

module.exports = router;

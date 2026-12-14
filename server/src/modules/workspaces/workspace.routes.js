const express = require("express");
const router = express.Router();

const workspaceController = require("./workspace.controller");
const workspaceMemberRoutes = require("../workspace-members/workspace-member.routes");
const workspaceInvitationRoutes = require("../workspace-invitations/workspace-invitation.scoped-routes");
const propertyRoutes = require("../properties/property.routes");

const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  requireWorkspaceMember,
} = require("../../middlewares/workspace.middleware");
const validate = require("../../utils/validate");

const {
  createWorkspaceSchema,
  workspaceIdParamSchema,
} = require("./workspace.validation");

router.post(
  "/",
  requireAuth,
  validate(createWorkspaceSchema),
  workspaceController.create,
);

router.get("/", requireAuth, workspaceController.list);

router.get(
  "/:workspaceId",
  requireAuth,
  validate(workspaceIdParamSchema, "params"),
  requireWorkspaceMember,
  workspaceController.getDetails,
);

router.use("/:workspaceId/members", workspaceMemberRoutes);

router.use("/:workspaceId/invitations", workspaceInvitationRoutes);

router.use("/:workspaceId/properties", propertyRoutes);

module.exports = router;

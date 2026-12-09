const express = require("express");
const router = express.Router({ mergeParams: true });

const workspaceMemberController = require("./workspace-member.controller");

const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  requireWorkspaceMember,
  requireWorkspaceRole,
} = require("../../middlewares/workspace.middleware");
const validate = require("../../utils/validate");

const {
  workspaceParamSchema,
  memberParamSchema,
  updateMemberStatusSchema,
} = require("./workspace-member.validation");

router.get(
  "/",
  requireAuth,
  validate(workspaceParamSchema, "params"),
  requireWorkspaceMember,
  workspaceMemberController.list,
);

router.patch(
  "/:memberId",
  requireAuth,
  validate(memberParamSchema, "params"),
  requireWorkspaceMember,
  requireWorkspaceRole("OWNER", "ADMIN"),
  validate(updateMemberStatusSchema),
  workspaceMemberController.updateStatus,
);

module.exports = router;

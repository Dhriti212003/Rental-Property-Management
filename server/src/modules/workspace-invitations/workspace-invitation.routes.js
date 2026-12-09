const express = require("express");
const router = express.Router();

const workspaceInvitationController = require("./workspace-invitation.controller");
const { requireAuth } = require("../../middlewares/auth.middleware");
const validate = require("../../utils/validate");
const {
  acceptInvitationSchema,
} = require("./workspace-invitation.validation");

router.post(
  "/accept",
  requireAuth,
  validate(acceptInvitationSchema),
  workspaceInvitationController.accept,
);

module.exports = router;

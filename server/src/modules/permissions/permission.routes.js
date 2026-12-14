const express = require("express");
const router = express.Router();

const permissionController = require("./permission.controller");
const { requireAuth } = require("../../middlewares/auth.middleware");
const {
  resolveWorkspace,
  requireWorkspaceMembership,
} = require("../../middlewares/authorization.middleware");

// GET /api/permissions/me?workspaceId=...
// workspaceId may also be supplied via the X-Workspace-Id header. The active
// workspace is always re-verified against the database.
router.get(
  "/me",
  requireAuth,
  resolveWorkspace,
  requireWorkspaceMembership,
  permissionController.me,
);

module.exports = router;

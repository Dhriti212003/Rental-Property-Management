const express = require("express");
const router = express.Router();

const authRoutes = require("../modules/auth/auth.routes");
const workspaceRoutes = require("../modules/workspaces/workspace.routes");
const workspaceInvitationRoutes = require("../modules/workspace-invitations/workspace-invitation.routes");
const permissionRoutes = require("../modules/permissions/permission.routes");
const tenantRoutes = require("../modules/tenants/tenant.routes");
const { requireAuth } = require("../middlewares/auth.middleware");

router.use("/auth", authRoutes);
router.use("/workspaces", workspaceRoutes);
router.use("/invitations", workspaceInvitationRoutes);
router.use("/permissions", permissionRoutes);
router.use("/tenant", tenantRoutes);

router.get("/test/protected", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You accessed a protected route",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
    },
  });
});

module.exports = router;

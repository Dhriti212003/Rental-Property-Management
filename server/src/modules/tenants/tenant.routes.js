const express = require("express");
const router = express.Router();

const tenantController = require("./tenant.controller");
const { requireTenantAccess } = require("./tenant.middleware");
const { requireAuth } = require("../../middlewares/auth.middleware");

// Tenant self-service routes. These deliberately do NOT use workspace
// resolution: tenants are not workspace members, and access is derived from the
// authenticated user's Tenant link.
router.get("/me", requireAuth, tenantController.listMine);

router.get(
  "/:tenantId",
  requireAuth,
  requireTenantAccess,
  tenantController.getMine,
);

module.exports = router;

const express = require("express");
const router = express.Router();

const authController = require("./auth.controller");

const { registerSchema, loginSchema, validate } = require("./auth.validation");
const { requireAuth } = require("../../middlewares/auth.middleware");

router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.get("/me", requireAuth, authController.getMe);
router.post("/logout", authController.logout);

module.exports = router;

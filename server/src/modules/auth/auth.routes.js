const express = require("express");
const router = express.Router();

const authController = require("./auth.controller");

const { registerSchema, validate } = require("./auth.validation");

router.post("/register", validate(registerSchema), authController.register);

module.exports = router;

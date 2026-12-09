const express = require("express");
const router = express.Router();

const authRoutes = require("../modules/auth/auth.routes");
const { requireAuth } = require("../middlewares/auth.middleware");

router.use("/auth", authRoutes);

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

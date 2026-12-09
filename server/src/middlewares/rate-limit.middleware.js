const { rateLimit } = require("express-rate-limit");

const invitationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many invitation requests. Please try again later.",
    });
  },
});

module.exports = { invitationLimiter };

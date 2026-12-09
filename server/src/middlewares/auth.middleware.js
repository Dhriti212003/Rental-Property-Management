const { verifyToken } = require("../utils/token");
const User = require("../modules/users/user.model");

const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies.rental_token;

    if (!token) {
      const error = new Error("Authentication required");
      error.statusCode = 401;
      throw error;
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      const error = new Error("Authentication required");
      error.statusCode = 401;
      throw error;
    }

    if (user.status !== "ACTIVE") {
      const error = new Error("Account is not active");
      error.statusCode = 403;
      throw error;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireAuth };

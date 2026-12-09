const authService = require("./auth.service");
const { generateToken } = require("../../utils/token");
const { setAuthCookie, clearAuthCookie } = require("../../utils/cookie");

const register = async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.body);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const user = await authService.loginUser(req.body);
    const token = generateToken(user._id);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      user: authService.toPublicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: authService.toPublicUser(req.user),
  });
};

const logout = (req, res) => {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

module.exports = {
  register,
  login,
  getMe,
  logout,
};

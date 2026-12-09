const bcrypt = require("bcrypt");
const User = require("../users/user.model");

const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  status: user.status,
  createdAt: user.createdAt,
});

const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    const error = new Error("Email is already registered");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    passwordHash,
  });

  return toPublicUser(user);
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");

  const invalidCredentials = () => {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    return error;
  };

  if (!user) {
    throw invalidCredentials();
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw invalidCredentials();
  }

  if (user.status !== "ACTIVE") {
    const error = new Error("Account is suspended");
    error.statusCode = 403;
    throw error;
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  toPublicUser,
};

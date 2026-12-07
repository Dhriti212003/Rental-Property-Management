const getCookieOptions = () => ({
  httpOnly: true,

  secure: process.env.NODE_ENV === "production",

  sameSite: "lax",

  path: "/",
});

const setAuthCookie = (res, token) => {
  res.cookie("rental_token", token, {
    ...getCookieOptions(),
    maxAge: 24 * 60 * 60 * 1000,
  });
};

const clearAuthCookie = (res) => {
  res.clearCookie("rental_token", getCookieOptions());
};

module.exports = {
  setAuthCookie,
  clearAuthCookie,
};

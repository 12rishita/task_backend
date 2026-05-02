const jwt = require("jsonwebtoken");

const COOKIE_NAME = "token";
const COOKIE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || process.env.SECRET_KEY || "dev-secret-change-me", {
    expiresIn: "7d",
  });
}

function attachTokenCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "1",
    maxAge: COOKIE_TTL_MS,
  });
}

function clearTokenCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

module.exports = {
  COOKIE_NAME,
  attachTokenCookie,
  clearTokenCookie,
  signToken,
};

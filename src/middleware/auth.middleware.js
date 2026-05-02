const jwt = require("jsonwebtoken");

const asyncHandler = require("../utils/asyncHandler");
const { COOKIE_NAME } = require("../utils/generateToken");
const User = require("../models/User");

function readToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return req.cookies[COOKIE_NAME] || req.cookies.session || null;
}

const loadUserFromRequest = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || process.env.SECRET_KEY || "dev-secret-change-me");
    const user = await User.findById(decoded.id).select("-password");
    req.user = user || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
});

const protect = asyncHandler(async (req, res, next) => {
  if (req.user === undefined) {
    const token = readToken(req);
    if (!token) {
      return res.status(401).json({ error: "Please log in first." });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || process.env.SECRET_KEY || "dev-secret-change-me");
      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        return res.status(401).json({ error: "Please log in first." });
      }
      req.user = user;
    } catch {
      return res.status(401).json({ error: "Please log in first." });
    }
  }

  if (!req.user) {
    return res.status(401).json({ error: "Please log in first." });
  }
  next();
});

module.exports = { loadUserFromRequest, protect };

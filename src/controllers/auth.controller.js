const bcrypt = require("bcryptjs");

const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { attachTokenCookie, clearTokenCookie, signToken } = require("../utils/generateToken");

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function validateRegistration(body) {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const role = String(body.role || "member").trim().toLowerCase();

  if (name.length < 2) throw new Error("Name must be at least 2 characters.");
  if (email.length < 5) throw new Error("Valid email is required.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (!["admin", "member"].includes(role)) throw new Error("Role must be admin or member.");

  return { name, email, password, role };
}

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = validateRegistration(req.body);

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(409);
    throw new Error("An account with this email already exists.");
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role,
  });

  const token = signToken(user._id.toString());
  attachTokenCookie(res, token);

  res.status(201).json({
    token,
    user: publicUser(user),
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required.");
  }

  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  const token = signToken(user._id.toString());
  attachTokenCookie(res, token);

  res.json({
    token,
    user: publicUser(user),
  });
});

const logoutUser = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ ok: true });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ name: 1 });
  res.json({
    users: users.map(publicUser),
  });
});

module.exports = {
  getCurrentUser,
  listUsers,
  loginUser,
  logoutUser,
  registerUser,
};

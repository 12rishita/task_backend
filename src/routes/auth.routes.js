const express = require("express");

const { getCurrentUser, listUsers, loginUser, logoutUser, registerUser } = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getCurrentUser);
router.post("/logout", protect, logoutUser);
router.get("/users", protect, listUsers);

module.exports = router;

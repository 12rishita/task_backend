const express = require("express");

const { addMember, createProject, getProjects } = require("../controllers/project.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");

const router = express.Router();

router.route("/").post(protect, requireRole("admin"), createProject).get(protect, getProjects);
router.post("/add-member", protect, requireRole("admin"), addMember);

module.exports = router;

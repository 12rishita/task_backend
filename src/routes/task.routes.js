const express = require("express");

const { createTask, deleteTask, getTasksByProject, getVisibleTasks, updateTask } = require("../controllers/task.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");

const router = express.Router();

router.route("/").post(protect, requireRole("admin"), createTask).get(protect, getVisibleTasks);
router.get("/:projectId", protect, getTasksByProject);
router.put("/:id", protect, updateTask);
router.patch("/:id", protect, updateTask);
router.delete("/:id", protect, requireRole("admin"), deleteTask);

module.exports = router;

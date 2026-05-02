const Project = require("../models/Project");
const Task = require("../models/Task");
const asyncHandler = require("../utils/asyncHandler");
const { formatProject } = require("./project.controller");
const { formatTask } = require("./task.controller");

const getDashboard = asyncHandler(async (req, res) => {
  const projects = await Project.find({ members: req.user._id }).populate("owner", "name email role").populate("members", "name email role");
  const projectIds = projects.map((project) => project._id);

  const query = { project: { $in: projectIds } };
  if (req.user.role !== "admin") {
    query.assignedTo = req.user._id;
  }

  const tasks = await Task.find(query)
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  const formattedTasks = tasks.map(formatTask);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const completed = formattedTasks.filter((task) => task.status === "done").length;
  const pending = formattedTasks.filter((task) => task.status !== "done").length;
  const overdue = formattedTasks.filter((task) => task.dueDate && new Date(task.dueDate) < today && task.status !== "done").length;
  const inProgress = formattedTasks.filter((task) => task.status === "in_progress").length;

  res.json({
    totalTasks: formattedTasks.length,
    completed,
    pending,
    overdue,
    summary: {
      total: formattedTasks.length,
      done: completed,
      overdue,
      inProgress,
    },
    tasks: formattedTasks.slice(0, 8),
    projects: projects.map((project) => formatProject(project, req.user._id)),
  });
});

module.exports = { getDashboard };

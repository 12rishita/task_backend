const mongoose = require("mongoose");

const Project = require("../models/Project");
const Task = require("../models/Task");
const asyncHandler = require("../utils/asyncHandler");

function toFrontendStatus(status) {
  return status === "in-progress" ? "in_progress" : status;
}

function toModelStatus(status) {
  return status === "in_progress" ? "in-progress" : status;
}

function formatTask(task) {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    status: toFrontendStatus(task.status),
    priority: task.priority || "medium",
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : null,
    project: task.project
      ? { id: task.project._id.toString(), name: task.project.name }
      : null,
    project_id: task.project ? task.project._id.toString() : null,
    project_name: task.project ? task.project.name : null,
    assignee: task.assignedTo
      ? { id: task.assignedTo._id.toString(), name: task.assignedTo.name, email: task.assignedTo.email, role: task.assignedTo.role }
      : null,
    assignee_id: task.assignedTo ? task.assignedTo._id.toString() : null,
    assignee_name: task.assignedTo ? task.assignedTo.name : null,
    createdBy: task.createdBy ? { id: task.createdBy._id.toString(), name: task.createdBy.name } : null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

async function visibleProjectIdsFor(user) {
  const projects = await Project.find({ members: user._id }).select("_id").lean();
  return projects.map((project) => project._id);
}

const createTask = asyncHandler(async (req, res) => {
  const title = String(req.body.title || "").trim();
  const description = String(req.body.description || "").trim();
  const projectId = String(req.body.projectId || "");
  const assignedToId = String(req.body.assigneeId || req.body.assignedTo || "").trim() || null;
  const dueDate = String(req.body.dueDate || "").trim();
  const status = toModelStatus(String(req.body.status || "todo"));

  if (title.length < 2) {
    res.status(400);
    throw new Error("Task title must be at least 2 characters.");
  }
  if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(400);
    throw new Error("Please select a valid project.");
  }
  if (!["todo", "in-progress", "done", "review"].includes(status)) {
    res.status(400);
    throw new Error("Invalid task status.");
  }

  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404);
    throw new Error("Project not found.");
  }
  if (String(project.owner) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the project admin can create tasks.");
  }
  if (assignedToId && !project.members.some((memberId) => String(memberId) === assignedToId)) {
    res.status(400);
    throw new Error("Assigned user must belong to the project.");
  }

  await Task.create({
    title,
    description,
    project: project._id,
    assignedTo: assignedToId || null,
    createdBy: req.user._id,
    dueDate: dueDate ? new Date(dueDate) : null,
    status: status === "review" ? "in-progress" : status,
    priority: String(req.body.priority || "medium"),
  });

  const visibleProjectIds = await visibleProjectIdsFor(req.user);
  const tasks = await Task.find({ project: { $in: visibleProjectIds } })
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  res.status(201).json({ tasks: tasks.map(formatTask) });
});

const getTasksByProject = asyncHandler(async (req, res) => {
  const projectId = String(req.params.projectId || "");
  if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(400);
    throw new Error("Invalid project id.");
  }
  const project = await Project.findById(projectId);
  if (!project || !project.members.some((memberId) => String(memberId) === String(req.user._id))) {
    res.status(404);
    throw new Error("Project not found.");
  }

  const query = { project: project._id };
  if (req.user.role !== "admin") {
    query.assignedTo = req.user._id;
  }

  const tasks = await Task.find(query)
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  res.json({ tasks: tasks.map(formatTask) });
});

const getVisibleTasks = asyncHandler(async (req, res) => {
  const visibleProjectIds = await visibleProjectIdsFor(req.user);
  const query = { project: { $in: visibleProjectIds } };
  if (req.query.projectId) {
    if (!mongoose.Types.ObjectId.isValid(String(req.query.projectId))) {
      res.status(400);
      throw new Error("Invalid project id.");
    }
    query.project = req.query.projectId;
  }
  if (req.user.role !== "admin") {
    query.assignedTo = req.user._id;
  }

  const tasks = await Task.find(query)
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  res.json({ tasks: tasks.map(formatTask) });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project");
  if (!task) {
    res.status(404);
    throw new Error("Task not found.");
  }

  const isAdmin = String(task.project.owner) === String(req.user._id);
  const isAssignee = task.assignedTo && String(task.assignedTo) === String(req.user._id);
  if (!isAdmin && !isAssignee) {
    res.status(403);
    throw new Error("You can only update assigned tasks.");
  }

  const nextStatus = toModelStatus(String(req.body.status || task.status));
  if (!["todo", "in-progress", "done", "review"].includes(nextStatus)) {
    res.status(400);
    throw new Error("Invalid task status.");
  }

  task.status = nextStatus === "review" ? "in-progress" : nextStatus;
  await task.save();

  const visibleProjectIds = await visibleProjectIdsFor(req.user);
  const tasks = await Task.find({ project: { $in: visibleProjectIds } })
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  res.json({ tasks: tasks.map(formatTask) });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate("project");
  if (!task) {
    res.status(404);
    throw new Error("Task not found.");
  }
  if (String(task.project.owner) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the project admin can delete tasks.");
  }

  await Task.findByIdAndDelete(task._id);

  const visibleProjectIds = await visibleProjectIdsFor(req.user);
  const tasks = await Task.find({ project: { $in: visibleProjectIds } })
    .sort({ dueDate: 1, createdAt: -1 })
    .populate("project", "name")
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email role");

  res.json({ tasks: tasks.map(formatTask) });
});

module.exports = {
  createTask,
  deleteTask,
  formatTask,
  getTasksByProject,
  getVisibleTasks,
  updateTask,
};

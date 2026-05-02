const Project = require("../models/Project");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

function formatProject(project, currentUserId) {
  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    ownerId: project.owner?._id ? project.owner._id.toString() : project.owner.toString(),
    memberRole:
      String(project.owner?._id || project.owner) === String(currentUserId) || String(project.owner) === String(currentUserId)
        ? "admin"
        : "member",
    members: (project.members || []).map((member) => ({
      id: member._id.toString(),
      name: member.name,
      email: member.email,
      role: member.role,
      memberRole:
        String(project.owner?._id || project.owner) === String(member._id) || String(project.owner) === String(member._id)
          ? "admin"
          : "member",
    })),
    createdAt: project.createdAt,
  };
}

const createProject = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();

  if (name.length < 2) {
    res.status(400);
    throw new Error("Project name must be at least 2 characters.");
  }

  const project = await Project.create({
    name,
    description,
    owner: req.user._id,
    members: [req.user._id],
  });

  if (req.user.role !== "admin") {
    req.user.role = "admin";
    await req.user.save();
  }

  const populated = await Project.findById(project._id).populate("owner", "name email role").populate("members", "name email role");

  res.status(201).json({ project: formatProject(populated, req.user._id), projects: [formatProject(populated, req.user._id)] });
});

const getProjects = asyncHandler(async (req, res) => {
  const query = req.user.role === "admin" ? { members: req.user._id } : { members: req.user._id };
  const projects = await Project.find(query).sort({ createdAt: -1 }).populate("owner", "name email role").populate("members", "name email role");

  res.json({
    projects: projects.map((project) => formatProject(project, req.user._id)),
  });
});

const addMember = asyncHandler(async (req, res) => {
  const projectId = String(req.body.projectId || "");
  const userId = String(req.body.userId || "");
  const memberRole = String(req.body.memberRole || "member").trim().toLowerCase();

  const [project, user] = await Promise.all([
    Project.findById(projectId),
    User.findById(userId),
  ]);

  if (!project) {
    res.status(404);
    throw new Error("Project not found.");
  }
  if (!user) {
    res.status(404);
    throw new Error("User not found.");
  }
  if (String(project.owner) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the project admin can add members.");
  }

  if (!project.members.some((memberId) => String(memberId) === userId)) {
    project.members.push(user._id);
    await project.save();
  }

  if (memberRole === "admin" && user.role !== "admin") {
    user.role = "admin";
    await user.save();
  }

  const projects = await Project.find({ members: req.user._id }).sort({ createdAt: -1 }).populate("owner", "name email role").populate("members", "name email role");

  res.json({
    projects: projects.map((entry) => formatProject(entry, req.user._id)),
  });
});

module.exports = {
  addMember,
  createProject,
  formatProject,
  getProjects,
};

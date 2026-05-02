const fs = require("fs");
const path = require("path");

const cookieParser = require("cookie-parser");
const cors = require("cors");
const dotenv = require("dotenv");
const express = require("express");

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const projectRoutes = require("./routes/project.routes");
const taskRoutes = require("./routes/task.routes");
const { loadUserFromRequest, protect } = require("./middleware/auth.middleware");
const { requireRole } = require("./middleware/role.middleware");
const { errorHandler, notFound } = require("./middleware/error.middleware");
const { getCurrentUser, listUsers, loginUser, logoutUser, registerUser } = require("./controllers/auth.controller");
const { addMember } = require("./controllers/project.controller");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const PORT = Number(process.env.PORT || 8000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/team-task-manager";
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(loadUserFromRequest);

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Compatibility routes for the existing frontend/auth flow.
app.post("/api/signup", registerUser);
app.post("/api/login", loginUser);
app.post("/api/logout", logoutUser);
app.get("/api/me", getCurrentUser);
app.get("/api/users", protect, listUsers);
app.post("/api/project-members", protect, requireRole("admin"), addMember);

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);

connectDB(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server", error);
    process.exit(1);
  });

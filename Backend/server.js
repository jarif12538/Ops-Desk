require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/DB.js");

// ── Register all models early ────
require("./modles/user.js");
require("./modles/Group/group.js");
require("./modles/Department/department.js");
require("./modles/Task/task.js");
require("./modles/Announcement/announcement.js");

const authRoutes = require("./routes/authRoutes.js");
const UserManagementRoutes = require("./routes/userRoutes.js");
const taskRoutes = require("./routes/Task/taskRoutes.js");
const groupRoutes = require("./routes/Group/groupRoutes.js");
const announcementRoutes = require("./routes/Announcement/announcementRoutes.js");
const departmentRoutes = require("./routes/Department/departmentRoutes.js");

const app = express();

const frontendOrigins = (process.env.FRONTEND_URL || "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const corsOrigin =
  frontendOrigins.length === 0
    ? "*"
    : frontendOrigins.length === 1
      ? frontendOrigins[0]
      : frontendOrigins;

app.use(
  cors({
    origin: corsOrigin,
  })
);
app.use(express.json());

// ── Connect DB before handling any request (serverless-safe) ────
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("DB connection failed:", err);
    res.status(500).json({ error: "Database connection failed" });
  }
});

// ── Routes ────
app.use("/api/auth", authRoutes);
app.use("/api/users", authRoutes);
app.use("/api/user-management", UserManagementRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/departments", departmentRoutes);

// ── Health check ────
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "API is running" });
});

// ── Only listen when running locally ────
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
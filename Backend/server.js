require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/DB.js");

// ── Register all models early to prevent population/missing schema errors ────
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

app.use(cors());
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/users", authRoutes);
app.use("/api/user-management", UserManagementRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/departments", departmentRoutes);


// ── Health check ──────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "API is running" });
});

connectDB();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "..", "data"));
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
  users: path.join(DATA_DIR, "users.json"),
  sessions: path.join(DATA_DIR, "sessions.json"),
  activity: path.join(DATA_DIR, "activity.json"),
  projects: path.join(DATA_DIR, "projects.json")
};

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf8");
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function ensureAdminSeed() {
  const users = readJson(FILES.users, []);
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@albumcraft.local").toLowerCase();
  const exists = users.find((u) => u.email === adminEmail);
  if (!exists) {
    const passwordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || "ChangeMe123!", 10);
    users.push({
      id: "usr_admin_1",
      name: "Studio Admin",
      email: adminEmail,
      passwordHash,
      role: "admin",
      status: "approved",
      createdAt: new Date().toISOString(),
      lastActiveAt: null
    });
    writeJson(FILES.users, users);
  }
}

function logActivity(userId, action, details = "") {
  const logs = readJson(FILES.activity, []);
  logs.unshift({
    id: "act_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    userId,
    action,
    details,
    timestamp: new Date().toISOString()
  });
  if (logs.length > 500) logs.length = 500;
  writeJson(FILES.activity, logs);
}

ensureAdminSeed();

module.exports = {
  getUsers: () => readJson(FILES.users, []),
  saveUsers: (u) => writeJson(FILES.users, u),
  getSessions: () => readJson(FILES.sessions, []),
  saveSessions: (s) => writeJson(FILES.sessions, s),
  getActivity: () => readJson(FILES.activity, []),
  getProjects: () => readJson(FILES.projects, []),
  saveProjects: (p) => writeJson(FILES.projects, p),
  logActivity
};

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || "dev_albumcraft_secret_change_me";

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

function sanitizeUser(u) {
  const { passwordHash, ...safe } = u;
  return safe;
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.getUsers().find((u) => u.id === payload.userId);
    if (!user) return res.status(401).json({ error: "User not found" });
    if (user.status !== "approved") {
      return res.status(403).json({ error: `Account is ${user.status}` });
    }
    req.user = user;
    req.sessionId = payload.sessionId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "AlbumCraft Studio Pro", time: new Date().toISOString() });
});

app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: "Name, valid email, and password (min 6 chars) are required." });
  }
  const normalized = String(email).trim().toLowerCase();
  const users = db.getUsers();
  if (users.find((u) => u.email === normalized)) {
    return res.status(409).json({ error: "Email is already registered." });
  }
  const user = {
    id: "usr_" + Date.now(),
    name: String(name).trim(),
    email: normalized,
    passwordHash: bcrypt.hashSync(password, 10),
    role: "user",
    status: "pending",
    createdAt: new Date().toISOString(),
    lastActiveAt: null
  };
  users.push(user);
  db.saveUsers(users);
  db.logActivity(user.id, "register", `Pending signup: ${user.email}`);
  res.status(201).json({ message: "Registration submitted. Awaiting admin approval.", user: sanitizeUser(user) });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const normalized = String(email || "").trim().toLowerCase();
  const users = db.getUsers();
  const user = users.find((u) => u.email === normalized);
  if (!user || !bcrypt.compareSync(String(password || ""), user.passwordHash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  if (user.status === "pending") {
    return res.status(403).json({ error: "Your account is pending admin approval." });
  }
  if (user.status === "suspended") {
    return res.status(403).json({ error: "Your account has been suspended by admin." });
  }

  const now = new Date().toISOString();
  user.lastActiveAt = now;
  db.saveUsers(users);

  const sessionId = "ses_" + Date.now();
  const sessions = db.getSessions();
  sessions.unshift({
    id: sessionId,
    userId: user.id,
    email: user.email,
    startedAt: now,
    lastPingAt: now,
    durationSec: 0,
    active: true
  });
  db.saveSessions(sessions);
  db.logActivity(user.id, "login", "Started studio session");

  const token = jwt.sign({ userId: user.id, sessionId, role: user.role }, JWT_SECRET, { expiresIn: "24h" });
  res.json({ token, user: sanitizeUser(user), sessionId });
});

app.post("/api/sessions/ping", requireAuth, (req, res) => {
  const sessions = db.getSessions();
  const session = sessions.find((s) => s.id === req.sessionId);
  const now = new Date();
  if (session) {
    session.lastPingAt = now.toISOString();
    session.durationSec = Math.max(0, Math.round((now.getTime() - new Date(session.startedAt).getTime()) / 1000));
    db.saveSessions(sessions);
  }
  const users = db.getUsers();
  const user = users.find((u) => u.id === req.user.id);
  if (user) {
    user.lastActiveAt = now.toISOString();
    db.saveUsers(users);
  }
  res.json({ ok: true, durationSec: session ? session.durationSec : 0 });
});

app.post("/api/auth/logout", requireAuth, (req, res) => {
  const sessions = db.getSessions();
  const session = sessions.find((s) => s.id === req.sessionId);
  if (session) {
    session.active = false;
    session.lastPingAt = new Date().toISOString();
    session.durationSec = Math.max(0, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000));
    db.saveSessions(sessions);
  }
  db.logActivity(req.user.id, "logout", "Ended studio session");
  res.json({ ok: true });
});

app.get("/api/admin/overview", requireAuth, requireAdmin, (_req, res) => {
  res.json({
    users: db.getUsers().map(sanitizeUser),
    sessions: db.getSessions().slice(0, 50),
    activity: db.getActivity().slice(0, 80)
  });
});

app.patch("/api/admin/users/:id/status", requireAuth, requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!["approved", "suspended", "pending"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  const users = db.getUsers();
  const target = users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: "User not found" });
  if (target.role === "admin" && status !== "approved") {
    return res.status(400).json({ error: "Cannot suspend primary admin." });
  }
  target.status = status;
  db.saveUsers(users);
  db.logActivity(req.user.id, "user_status", `${target.email} -> ${status}`);
  res.json({ user: sanitizeUser(target) });
});

app.delete("/api/admin/users/:id", requireAuth, requireAdmin, (req, res) => {
  const users = db.getUsers();
  const target = users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: "User not found" });
  if (target.role === "admin") {
    return res.status(400).json({ error: "Cannot delete admin user." });
  }
  db.saveUsers(users.filter((u) => u.id !== req.params.id));
  db.logActivity(req.user.id, "user_delete", `Removed ${target.email}`);
  res.json({ ok: true });
});

app.get("/api/projects", requireAuth, (req, res) => {
  const all = db.getProjects();
  res.json(all.filter((p) => p.ownerId === req.user.id || req.user.role === "admin"));
});

app.post("/api/projects", requireAuth, (req, res) => {
  const projects = db.getProjects();
  const proj = {
    id: req.body.id || "prj_" + Date.now(),
    ownerId: req.user.id,
    title: String(req.body.title || "Untitled Wedding Album"),
    widthIn: 36,
    heightIn: 12,
    dpi: 300,
    spreads: req.body.spreads || [],
    updatedAt: new Date().toISOString()
  };
  const idx = projects.findIndex((p) => p.id === proj.id);
  if (idx >= 0) projects[idx] = proj;
  else projects.unshift(proj);
  db.saveProjects(projects);
  db.logActivity(req.user.id, "save_project", proj.title);
  res.json(proj);
});

app.listen(PORT, () => {
  console.log(`AlbumCraft Studio Pro running at http://localhost:${PORT}`);
});

import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("disaster_platform.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT, -- 'admin', 'user', 'volunteer'
    latitude REAL,
    longitude REAL,
    verification_status TEXT DEFAULT 'pending', -- for volunteers
    id_document TEXT -- base64 or path
  );

  CREATE TABLE IF NOT EXISTS danger_zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    latitude REAL,
    longitude REAL,
    radius REAL,
    risk_level TEXT, -- 'low', 'medium', 'high'
    active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zone_id INTEGER,
    message TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(zone_id) REFERENCES danger_zones(id)
  );

  CREATE TABLE IF NOT EXISTS volunteer_status (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    volunteer_id INTEGER,
    is_available INTEGER DEFAULT 0,
    latitude REAL,
    longitude REAL,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(volunteer_id) REFERENCES users(id)
  );

  -- Initial Admin
  INSERT OR IGNORE INTO users (name, email, password, role, verification_status) 
  VALUES ('System Admin', 'admin@rescue.link', 'admin123', 'admin', 'verified');
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // --- API Routes ---

  // Auth (Simplified for prototype)
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role, id_document } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (name, email, password, role, id_document) VALUES (?, ?, ?, ?, ?)").run(name, email, password, role, id_document || null);
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      
      if (role === 'volunteer') {
        db.prepare("INSERT INTO volunteer_status (volunteer_id) VALUES (?)").run(user.id);
      }
      
      res.json(user);
    } catch (e) {
      res.status(400).json({ error: "Email already exists" });
    }
  });

  // Admin: Danger Zones
  app.get("/api/admin/zones", (req, res) => {
    const zones = db.prepare("SELECT * FROM danger_zones WHERE active = 1").all();
    res.json(zones);
  });

  app.post("/api/admin/zones", (req, res) => {
    const { name, latitude, longitude, radius, risk_level } = req.body;
    const info = db.prepare("INSERT INTO danger_zones (name, latitude, longitude, radius, risk_level) VALUES (?, ?, ?, ?, ?)").run(name, latitude, longitude, radius, risk_level);
    const zone = db.prepare("SELECT * FROM danger_zones WHERE id = ?").get(info.lastInsertRowid);
    
    // Auto-generate alert
    db.prepare("INSERT INTO alerts (zone_id, message) VALUES (?, ?)").run(zone.id, `EMERGENCY ALERT: ${risk_level.toUpperCase()} risk detected in ${name}. Please stay safe.`);
    
    res.json(zone);
  });

  app.delete("/api/admin/zones/:id", (req, res) => {
    db.prepare("UPDATE danger_zones SET active = 0 WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Admin: Volunteers
  app.get("/api/admin/volunteers", (req, res) => {
    const volunteers = db.prepare("SELECT * FROM users WHERE role = 'volunteer'").all();
    res.json(volunteers);
  });

  app.post("/api/admin/volunteers/verify", (req, res) => {
    const { id, status } = req.body;
    db.prepare("UPDATE users SET verification_status = ? WHERE id = ?").run(status, id);
    res.json({ success: true });
  });

  // User/Volunteer: Alerts
  app.get("/api/alerts", (req, res) => {
    const alerts = db.prepare(`
      SELECT a.*, z.name as zone_name, z.latitude, z.longitude, z.radius, z.risk_level 
      FROM alerts a 
      JOIN danger_zones z ON a.zone_id = z.id 
      WHERE z.active = 1
      ORDER BY a.timestamp DESC
    `).all();
    res.json(alerts);
  });

  // Volunteer: Status
  app.post("/api/volunteer/status", (req, res) => {
    const { volunteer_id, is_available, latitude, longitude } = req.body;
    db.prepare("UPDATE volunteer_status SET is_available = ?, latitude = ?, longitude = ?, last_updated = CURRENT_TIMESTAMP WHERE volunteer_id = ?")
      .run(is_available ? 1 : 0, latitude, longitude, volunteer_id);
    res.json({ success: true });
  });

  app.get("/api/volunteers/active", (req, res) => {
    const activeVolunteers = db.prepare(`
      SELECT u.name, vs.latitude, vs.longitude, vs.last_updated
      FROM volunteer_status vs
      JOIN users u ON vs.volunteer_id = u.id
      WHERE vs.is_available = 1
    `).all();
    res.json(activeVolunteers);
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

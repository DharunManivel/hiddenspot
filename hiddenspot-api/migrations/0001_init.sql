-- HiddenSpot — Complete schema (consolidated from 0001-0005)

-- Spots
CREATE TABLE IF NOT EXISTS spots (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  city TEXT,
  price_range TEXT,
  created_by_device TEXT,
  created_by_user TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT
);

-- Users (Google SSO)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_id TEXT UNIQUE,
  name TEXT,
  email TEXT,
  avatar TEXT,
  is_admin INTEGER DEFAULT 0,
  is_master INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Must-try dishes per spot
CREATE TABLE IF NOT EXISTS spot_dishes (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  dish_name TEXT NOT NULL,
  FOREIGN KEY (spot_id) REFERENCES spots(id)
);

-- Photos (stored in R2)
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  uploaded_by_device TEXT,
  uploaded_by_user TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (spot_id) REFERENCES spots(id)
);

-- Comments (requires auth)
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  comment TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (spot_id) REFERENCES spots(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Community reports
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  spot_id TEXT NOT NULL,
  user_id TEXT,
  device_id TEXT,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (spot_id) REFERENCES spots(id)
);

-- Food trails
CREATE TABLE IF NOT EXISTS trails (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  city TEXT,
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Trail stops (ordered)
CREATE TABLE IF NOT EXISTS trail_spots (
  trail_id TEXT NOT NULL,
  spot_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (trail_id, spot_id),
  FOREIGN KEY (trail_id) REFERENCES trails(id),
  FOREIGN KEY (spot_id) REFERENCES spots(id)
);

-- Rate limiting
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  action TEXT NOT NULL,
  date TEXT NOT NULL,
  count INTEGER DEFAULT 0,
  PRIMARY KEY (key, action, date)
);

-- Activity log (audit trail)
CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  detail TEXT,
  device_id TEXT,
  user_id TEXT,
  user_agent TEXT,
  ip_address TEXT,
  target_type TEXT,
  target_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_spots_lat_lng ON spots(lat, lng);
CREATE INDEX IF NOT EXISTS idx_spots_city ON spots(city);
CREATE INDEX IF NOT EXISTS idx_photos_spot ON photos(spot_id);
CREATE INDEX IF NOT EXISTS idx_comments_spot ON comments(spot_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_spot_dishes_spot ON spot_dishes(spot_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created ON activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_log_action ON activity_log(action);
CREATE INDEX IF NOT EXISTS idx_activity_log_device ON activity_log(device_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_user ON activity_log(user_id);

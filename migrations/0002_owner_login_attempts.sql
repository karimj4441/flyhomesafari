-- Apply once to the existing fly-home-safari-owner D1 database.
CREATE TABLE IF NOT EXISTS owner_login_attempts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 rate_key TEXT NOT NULL,
 attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_owner_login_attempts_rate_time ON owner_login_attempts(rate_key, attempted_at);

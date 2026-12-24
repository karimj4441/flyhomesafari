-- Private owner login sessions. Store only SHA-256 hashes of random session tokens.
CREATE TABLE IF NOT EXISTS owner_sessions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 token_hash TEXT NOT NULL UNIQUE,
 email TEXT NOT NULL,
 expires_at TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_owner_sessions_expiry ON owner_sessions(expires_at);

-- Failed login throttling; no raw email or IP address is stored.
CREATE TABLE IF NOT EXISTS owner_login_attempts_v2 (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 account_key TEXT NOT NULL,
 attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_owner_login_attempts_window ON owner_login_attempts_v2(account_key,attempted_at);

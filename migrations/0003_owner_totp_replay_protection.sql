-- Prevent reuse of an accepted authenticator time-step across Worker instances.
CREATE TABLE IF NOT EXISTS owner_totp_used_steps (
 step INTEGER PRIMARY KEY,
 used_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_owner_totp_used_steps_used_at ON owner_totp_used_steps(used_at);

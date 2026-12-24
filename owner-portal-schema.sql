CREATE TABLE IF NOT EXISTS bookings (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 booking_ref TEXT NOT NULL UNIQUE,
 supplier TEXT NOT NULL,
 service TEXT NOT NULL CHECK(service IN ('flight','hotel','other')),
 status TEXT NOT NULL CHECK(status IN ('pending','confirmed','cancelled','refunded','completed')),
 currency TEXT NOT NULL CHECK(currency IN ('USD','TZS','EUR','GBP')),
 gross_amount REAL NOT NULL DEFAULT 0 CHECK(gross_amount >= 0),
 commission_amount REAL NOT NULL DEFAULT 0 CHECK(commission_amount >= 0),
 travel_date TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at);

-- Imported affiliate actions. Keep these separate from manually entered bookings
-- so the same transaction is never counted twice.
CREATE TABLE IF NOT EXISTS affiliate_actions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source TEXT NOT NULL,
 action_id TEXT NOT NULL,
 campaign_id TEXT,
 action_state TEXT NOT NULL CHECK(action_state IN ('processing','paid','cancelled','other')),
 booking_value REAL NOT NULL DEFAULT 0,
 commission_amount REAL NOT NULL DEFAULT 0,
 currency TEXT NOT NULL CHECK(currency IN ('USD','TZS','EUR','GBP','RUB')),
 description TEXT,
 booked_at TEXT,
 updated_at TEXT,
 imported_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(source, action_id)
);
CREATE INDEX IF NOT EXISTS idx_affiliate_actions_state ON affiliate_actions(source, action_state);
CREATE INDEX IF NOT EXISTS idx_affiliate_actions_updated ON affiliate_actions(updated_at);

-- Actual transfers reported by the affiliate network, not estimated commissions.
CREATE TABLE IF NOT EXISTS affiliate_payouts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source TEXT NOT NULL,
 payment_uuid TEXT NOT NULL,
 amount REAL NOT NULL CHECK(amount >= 0),
 currency TEXT NOT NULL CHECK(currency IN ('USD','TZS','EUR','GBP','RUB')),
 paid_at TEXT NOT NULL,
 payment_info_id TEXT,
 comment TEXT,
 imported_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(source, payment_uuid)
);
CREATE INDEX IF NOT EXISTS idx_affiliate_payouts_paid_at ON affiliate_payouts(paid_at);

-- Links individual affiliate actions to the payout that included them.
CREATE TABLE IF NOT EXISTS affiliate_payout_actions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source TEXT NOT NULL,
 payment_uuid TEXT NOT NULL,
 action_id TEXT NOT NULL,
 finished_amount REAL NOT NULL,
 currency TEXT NOT NULL CHECK(currency IN ('USD','TZS','EUR','GBP','RUB')),
 booked_at TEXT,
 UNIQUE(source, payment_uuid, action_id)
);

-- Signed partner corrections, reversals or manual reconciliation entries.
CREATE TABLE IF NOT EXISTS commission_adjustments (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source TEXT NOT NULL,
 adjustment_ref TEXT NOT NULL,
 action_id TEXT,
 amount REAL NOT NULL CHECK(amount <> 0),
 currency TEXT NOT NULL CHECK(currency IN ('USD','TZS','EUR','GBP','RUB')),
 reason TEXT NOT NULL,
 adjusted_at TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(source, adjustment_ref)
);
CREATE INDEX IF NOT EXISTS idx_commission_adjustments_date ON commission_adjustments(adjusted_at);

-- Latest partner balance snapshots. These are account snapshots, not payout receipts.
CREATE TABLE IF NOT EXISTS affiliate_balance_snapshots (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source TEXT NOT NULL,
 currency TEXT NOT NULL CHECK(currency IN ('USD','EUR','RUB')),
 available_balance REAL NOT NULL,
 next_payout_amount REAL NOT NULL,
 fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(source, currency)
);

-- Persistent owner-login throttling; the network address is stored only as a keyed digest.
CREATE TABLE IF NOT EXISTS owner_login_attempts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 rate_key TEXT NOT NULL,
 attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_owner_login_attempts_rate_time ON owner_login_attempts(rate_key, attempted_at);

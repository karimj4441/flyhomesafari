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

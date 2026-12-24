const ORIGIN = "https://flyhomesafari.com";
const OK_STATUS = new Set(["pending", "confirmed", "cancelled", "refunded", "completed"]);
const OK_SERVICE = new Set(["flight", "hotel", "other"]);
const OK_CURRENCY = new Set(["USD", "TZS", "EUR", "GBP"]);
let jwksCache = { expiresAt: 0, keys: [] };

const TP_BASE = "https://api.travelpayouts.com/finance/v2";
async function tpGet(path, token) {
  const r = await fetch(TP_BASE + path, {
    headers: { "X-Access-Token": token, "Accept": "application/json" }
  });
  if (!r.ok) throw new Error("Travelpayouts API returned HTTP " + r.status);
  return r.json();
}
async function importTravelpayouts(env) {
  const token = String(env.TRAVELPAYOUTS_API_TOKEN || "").trim();
  if (!token) throw new Error("Travelpayouts API token is not configured as a Worker secret.");
  const db = env.DB;
  const summary = { actions: 0, payouts: 0, payout_actions: 0, currencies: ["usd","eur","rub"] };
  for (const currency of summary.currencies) {
    let offset = 0, total = Infinity, pages = 0;
    while (offset < total && pages < 100) {
      const data = await tpGet("/get_user_actions_affecting_balance?currency=" + currency + "&limit=300&offset=" + offset, token);
      const items = Array.isArray(data.actions) ? data.actions : [];
      total = Number(data.count || items.length);
      for (const a of items) {
        if (!a.action_id) continue;
        const state = ["paid","processing","cancelled"].includes(a.action_state) ? a.action_state : "other";
        await db.prepare(
          "INSERT INTO affiliate_actions (source,action_id,campaign_id,action_state,booking_value,commission_amount,currency,description,booked_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source,action_id) DO UPDATE SET campaign_id=excluded.campaign_id,action_state=excluded.action_state,booking_value=excluded.booking_value,commission_amount=excluded.commission_amount,currency=excluded.currency,description=excluded.description,booked_at=excluded.booked_at,updated_at=excluded.updated_at,imported_at=datetime('now')"
        ).bind("travelpayouts", String(a.action_id), a.campaign_id == null ? null : String(a.campaign_id), state, Number(a.price || 0), Number(a.profit || 0), currency.toUpperCase(), String(a.description || "").slice(0,500), a.booked_at || null, a.updated_at || null).run();
        summary.actions++;
      }
      if (!items.length) break;
      offset += items.length;
      pages++;
    }
    if (pages >= 100 && offset < total) throw new Error("Action import reached the safety pagination limit.");
  }
  const payments = await tpGet("/get_user_payments", token);
  if (!Array.isArray(payments)) throw new Error("Unexpected Travelpayouts payment response.");
  for (const p of payments) {
    if (!p.payment_uuid) continue;
    const currency = String(p.currency || "").toUpperCase();
    if (!["USD","EUR","RUB"].includes(currency)) continue;
    await db.prepare(
      "INSERT INTO affiliate_payouts (source,payment_uuid,amount,currency,paid_at,payment_info_id,comment) VALUES (?,?,?,?,?,?,?) ON CONFLICT(source,payment_uuid) DO UPDATE SET amount=excluded.amount,currency=excluded.currency,paid_at=excluded.paid_at,payment_info_id=excluded.payment_info_id,comment=excluded.comment"
    ).bind("travelpayouts", String(p.payment_uuid), Number(p.amount || 0), currency, String(p.paid_at || ""), p.payment_info_id == null ? null : String(p.payment_info_id), String(p.comment || "").slice(0,500)).run();
    summary.payouts++;
    let offset = 0, total = Infinity, pages = 0;
    while (offset < total && pages < 100) {
      const detail = await tpGet("/get_user_actions_affecting_payment?payment_uuid=" + encodeURIComponent(p.payment_uuid) + "&limit=300&offset=" + offset, token);
      const items = Array.isArray(detail.actions) ? detail.actions : [];
      total = Number(detail.count || items.length);
      const allocationCurrency = String(detail.currency || currency).toUpperCase();
      for (const a of items) {
        if (!a.action_id) continue;
        await db.prepare(
          "INSERT INTO affiliate_payout_actions (source,payment_uuid,action_id,finished_amount,currency,booked_at) VALUES (?,?,?,?,?,?) ON CONFLICT(source,payment_uuid,action_id) DO UPDATE SET finished_amount=excluded.finished_amount,currency=excluded.currency,booked_at=excluded.booked_at"
        ).bind("travelpayouts", String(p.payment_uuid), String(a.action_id), Number(a.finished_amount || 0), allocationCurrency, a.booked_at || null).run();
        summary.payout_actions++;
      }
      if (!items.length) break;
      offset += items.length;
      pages++;
    }
    if (pages >= 100 && offset < total) throw new Error("Payout allocation import reached the safety pagination limit.");
  }
  const [balanceData, nextPayoutData] = await Promise.all([
    tpGet("/get_user_balance", token),
    tpGet("/get_user_next_payout", token)
  ]);
  for (const currency of summary.currencies) {
    const available = Number(balanceData?.balance?.[currency] || 0);
    const nextAmount = Number(nextPayoutData?.next_payout?.[currency] || 0);
    await db.prepare(
      "INSERT INTO affiliate_balance_snapshots (source,currency,available_balance,next_payout_amount,fetched_at) VALUES (?,?,?,?,datetime('now')) ON CONFLICT(source,currency) DO UPDATE SET available_balance=excluded.available_balance,next_payout_amount=excluded.next_payout_amount,fetched_at=datetime('now')"
    ).bind("travelpayouts", currency.toUpperCase(), available, nextAmount).run();
  }
  summary.balance_snapshots = summary.currencies.length;
  return summary;
}



async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function cookieValue(request, name) {
  const header = request.headers.get("Cookie") || "";
  const part = header.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : "";
}
async function ownerSession(request, env) {
  const token = cookieValue(request, "fhs_owner_session");
  if (!token || !env.DB) return false;
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare("SELECT email FROM owner_sessions WHERE token_hash=? AND expires_at > datetime('now')").bind(hash).first();
  return row && String(row.email).toLowerCase() === String(env.OWNER_LOGIN_EMAIL || "").toLowerCase();
}
function sessionCookie(value, maxAge) {
  return "fhs_owner_session=" + encodeURIComponent(value) + "; Path=/api/owner; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge;
}

function response(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
  if (origin === ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ORIGIN;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

async function getAccessKeys(teamDomain) {
  const now = Date.now();
  if (jwksCache.expiresAt > now && jwksCache.keys.length) return jwksCache.keys;
  const response = await fetch("https://" + teamDomain + "/cdn-cgi/access/certs", {
    headers: { "Accept": "application/json" },
    cf: { cacheTtl: 300, cacheEverything: true }
  });
  if (!response.ok) throw new Error("Could not retrieve Access signing keys");
  const data = await response.json();
  if (!Array.isArray(data.keys) || !data.keys.length) throw new Error("Access signing keys unavailable");
  jwksCache = { keys: data.keys, expiresAt: now + 5 * 60 * 1000 };
  return jwksCache.keys;
}

async function verifyAccessJwt(token, env) {
  const teamDomain = String(env.CF_ACCESS_TEAM_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = String(env.CF_ACCESS_AUD || "").trim();
  if (!teamDomain || !audience || !env.OWNER_EMAIL) throw new Error("Owner authentication is not configured");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid Access token");
  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || !header.kid) throw new Error("Unsupported Access token");
  const issuer = "https://" + teamDomain;
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience) ||
      typeof claims.exp !== "number" || claims.exp <= now ||
      (typeof claims.nbf === "number" && claims.nbf > now + 30)) {
    throw new Error("Access token claims are invalid");
  }
  const keys = await getAccessKeys(teamDomain);
  const jwk = keys.find(key => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) {
    jwksCache.expiresAt = 0;
    throw new Error("Access signing key not found");
  }
  const publicKey = await crypto.subtle.importKey(
    "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
  );
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5", publicKey, decodeBase64Url(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1])
  );
  if (!valid) throw new Error("Access token signature is invalid");
  const email = String(claims.email || "").toLowerCase();
  if (!email || email !== String(env.OWNER_EMAIL).trim().toLowerCase()) {
    throw new Error("Owner access denied");
  }
  return email;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      if (origin !== ORIGIN) return response({ error: "Origin not allowed" }, 403);
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ORIGIN,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Vary": "Origin"
        }
      });
    }
    if (origin && origin !== ORIGIN) return response({ error: "Origin not allowed" }, 403);
    if (!env.DB) return response({ error: "Owner database is not configured." }, 503, origin);

    if (url.pathname === "/api/owner/login" && request.method === "POST") {
      if (!env.OWNER_LOGIN_EMAIL || !env.OWNER_LOGIN_PASSWORD) return response({ error: "Owner login is not configured." }, 503, origin);
      let body;
      try { body = await request.json(); } catch { return response({ error: "Invalid login request." }, 400, origin); }
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const expectedEmail = String(env.OWNER_LOGIN_EMAIL).trim().toLowerCase();
      const accountKey = await sha256Hex(email);
      const attempts = await env.DB.prepare("SELECT COUNT(*) AS n FROM owner_login_attempts_v2 WHERE account_key=? AND attempted_at > datetime('now','-15 minutes')").bind(accountKey).first();
      if (Number(attempts?.n || 0) >= 8) return response({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429, origin);
      if (!safeEqual(email, expectedEmail) || !safeEqual(password, env.OWNER_LOGIN_PASSWORD)) {
        await env.DB.prepare("INSERT INTO owner_login_attempts_v2 (account_key) VALUES (?)").bind(accountKey).run();
        return response({ error: "Email or password is incorrect." }, 401, origin);
      }
      await env.DB.prepare("DELETE FROM owner_login_attempts_v2 WHERE attempted_at <= datetime('now','-1 day')").run();
      const raw = crypto.getRandomValues(new Uint8Array(32));
      const session = Array.from(raw, b => b.toString(16).padStart(2, "0")).join("");
      const tokenHash = await sha256Hex(session);
      await env.DB.prepare("DELETE FROM owner_sessions WHERE expires_at <= datetime('now')").run();
      await env.DB.prepare("INSERT INTO owner_sessions (token_hash,email,expires_at) VALUES (?,?,datetime('now','+8 hours'))").bind(tokenHash, expectedEmail).run();
      const out = response({ authenticated: true, expires_in: 28800 }, 200, origin);
      out.headers.set("Set-Cookie", sessionCookie(session, 28800));
      return out;
    }
    if (url.pathname === "/api/owner/logout" && request.method === "POST") {
      const existing = cookieValue(request, "fhs_owner_session");
      if (existing) await env.DB.prepare("DELETE FROM owner_sessions WHERE token_hash=?").bind(await sha256Hex(existing)).run();
      const out = response({ logged_out: true }, 200, origin);
      out.headers.set("Set-Cookie", sessionCookie("", 0));
      return out;
    }
    let authenticated = await ownerSession(request, env);
    if (url.pathname === "/api/owner/session" && request.method === "GET") {
      return response({ authenticated }, authenticated ? 200 : 401, origin);
    }
    const accessToken = request.headers.get("Cf-Access-Jwt-Assertion") || "";
    if (!authenticated && accessToken) {
      try { await verifyAccessJwt(accessToken, env); authenticated = true; }
      catch (error) { console.error("Owner Access verification failed:", error?.message || "unknown"); }
    }
    if (!authenticated) return response({ error: "Owner sign-in required." }, 401, origin);

    if (url.pathname === "/api/owner/report" && request.method === "GET") {
      const days = Math.min(365, Math.max(1, Number(url.searchParams.get("days") || 30)));
      const totals = await env.DB.prepare(
        "SELECT currency,COUNT(*) bookings,SUM(CASE WHEN status IN ('confirmed','completed') THEN gross_amount ELSE 0 END) gross_sales,SUM(CASE WHEN status IN ('confirmed','completed') THEN commission_amount ELSE 0 END) commission,SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending,SUM(CASE WHEN status IN ('cancelled','refunded') THEN 1 ELSE 0 END) exceptions FROM bookings WHERE created_at >= datetime('now', ?) GROUP BY currency ORDER BY currency"
      ).bind("-" + days + " days").all();
      const recent = await env.DB.prepare(
        "SELECT booking_ref,supplier,service,status,currency,gross_amount,commission_amount,travel_date,created_at FROM bookings ORDER BY created_at DESC LIMIT 30"
      ).all();
      return response({
        period_days: days,
        generated_at: new Date().toISOString(),
        totals: totals.results || [],
        recent: recent.results || [],
        source: "Cloudflare D1 booking records"
      }, 200, origin);
    }

    if (url.pathname === "/api/owner/sync-travelpayouts" && request.method === "POST") {
      try {
        const imported = await importTravelpayouts(env);
        return response({ synced: true, imported, completed_at: new Date().toISOString() }, 200, origin);
      } catch (error) {
        console.error("Travelpayouts sync failed:", error?.message || "unknown");
        return response({ error: error?.message || "Travelpayouts import failed." }, 502, origin);
      }
    }

    if (url.pathname === "/api/owner/finance" && request.method === "GET") {
      try {
        const [actions, payouts, adjustments, balances] = await Promise.all([
          env.DB.prepare(
            "SELECT currency, SUM(CASE WHEN action_state='processing' THEN commission_amount ELSE 0 END) estimated_commission, SUM(CASE WHEN action_state='paid' THEN commission_amount ELSE 0 END) confirmed_commission, SUM(CASE WHEN action_state='cancelled' THEN commission_amount ELSE 0 END) cancelled_commission, COUNT(*) action_count FROM affiliate_actions GROUP BY currency ORDER BY currency"
          ).all(),
          env.DB.prepare(
            "SELECT currency, SUM(amount) payout_received, COUNT(*) payout_count, MAX(paid_at) last_payout_at FROM affiliate_payouts GROUP BY currency ORDER BY currency"
          ).all(),
          env.DB.prepare(
            "SELECT currency, SUM(amount) adjustment_total, COUNT(*) adjustment_count FROM commission_adjustments GROUP BY currency ORDER BY currency"
          ).all(),
          env.DB.prepare(
            "SELECT currency,available_balance,next_payout_amount,fetched_at FROM affiliate_balance_snapshots WHERE source='travelpayouts' ORDER BY currency"
          ).all()
        ]);
        return response({
          generated_at: new Date().toISOString(),
          source: "Cloudflare D1 affiliate ledger",
          actions: actions.results || [],
          payouts: payouts.results || [],
          adjustments: adjustments.results || [],
          balances: balances.results || []
        }, 200, origin);
      } catch (error) {
        console.error("Finance ledger unavailable:", error?.message || "unknown");
        return response({ error: "Finance ledger tables are not installed yet. Apply the latest owner-portal-schema.sql to Cloudflare D1 first." }, 503, origin);
      }
    }

    if (url.pathname === "/api/owner/bookings" && request.method === "POST") {
      let booking;
      try { booking = await request.json(); }
      catch { return response({ error: "Invalid JSON." }, 400, origin); }
      const ref = String(booking.booking_ref || "").trim().slice(0, 80);
      const supplier = String(booking.supplier || "").trim().slice(0, 100);
      const service = String(booking.service || "");
      const status = String(booking.status || "pending");
      const currency = String(booking.currency || "USD");
      const gross = Number(booking.gross_amount);
      const commission = Number(booking.commission_amount);
      const travel = booking.travel_date ? String(booking.travel_date).slice(0, 10) : null;
      if (!ref || !supplier || !OK_SERVICE.has(service) || !OK_STATUS.has(status) ||
          !OK_CURRENCY.has(currency) || !Number.isFinite(gross) ||
          !Number.isFinite(commission) || gross < 0 || commission < 0 || commission > gross ||
          (travel && !/^\d{4}-\d{2}-\d{2}$/.test(travel))) {
        return response({ error: "Check the reference, supplier, service, status, currency, date and amounts. Commission cannot exceed gross." }, 400, origin);
      }
      try {
        await env.DB.prepare(
          "INSERT INTO bookings (booking_ref,supplier,service,status,currency,gross_amount,commission_amount,travel_date) VALUES (?,?,?,?,?,?,?,?)"
        ).bind(ref, supplier, service, status, currency, gross, commission, travel).run();
        return response({ saved: true, booking_ref: ref }, 201, origin);
      } catch {
        return response({ error: "Could not save. The booking reference may already exist." }, 409, origin);
      }
    }
    return response({ error: "Not found." }, 404, origin);
  }
};

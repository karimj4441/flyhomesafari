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

function b64url(bytes) { let s=""; for (const b of bytes) s+=String.fromCharCode(b); return btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_"); }
function unb64url(s) { s=s.replace(/-/g,"+").replace(/_/g,"/"); s+="=".repeat((4-s.length%4)%4); return Uint8Array.from(atob(s),c=>c.charCodeAt(0)); }
async function hmac(keyText, data) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(keyText),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(data)));
}
function constantEqual(a,b) { if(a.length!==b.length)return false; let x=0; for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i); return x===0; }
function base32Bytes(value) {
  const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits=0,buffer=0,out=[];
  for(const ch of String(value).toUpperCase().replace(/=+$/,"").replace(/\s/g,"")) { const v=alphabet.indexOf(ch); if(v<0)throw new Error("Invalid authenticator secret"); buffer=(buffer<<5)|v;bits+=5;if(bits>=8){bits-=8;out.push((buffer>>bits)&255);} }
  return new Uint8Array(out);
}
async function verifyTotp(secret, supplied) {
  if(!/^\d{6}$/.test(String(supplied||"")))return false;
  const key=await crypto.subtle.importKey("raw",base32Bytes(secret),{name:"HMAC",hash:"SHA-1"},false,["sign"]);
  const counter=Math.floor(Date.now()/30000);
  for(let drift=-1;drift<=1;drift++){
    const n=counter+drift, msg=new Uint8Array(8); let x=n;
    for(let i=7;i>=0;i--){msg[i]=x&255;x=Math.floor(x/256);}
    const mac=new Uint8Array(await crypto.subtle.sign("HMAC",key,msg)),o=mac[mac.length-1]&15;
    const v=((mac[o]&127)<<24)|(mac[o+1]<<16)|(mac[o+2]<<8)|mac[o+3];
    if(constantEqual(String(v%1000000).padStart(6,"0"),String(supplied)))return n;
  }
  return null;
}
async function createSession(env) {
  const payload=b64url(new TextEncoder().encode(JSON.stringify({email:String(env.OWNER_EMAIL).toLowerCase(),exp:Math.floor(Date.now()/1000)+28800})));
  return payload+"."+b64url(await hmac(env.SESSION_SECRET,payload));
}
async function verifySession(request,env) {
  const raw=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("fhs_owner_session="))?.slice(18)||"";
  const parts=raw.split(".");
  if(parts.length!==2||!env.SESSION_SECRET||!env.OWNER_EMAIL)return false;
  const expected=b64url(await hmac(env.SESSION_SECRET,parts[0]));
  if(!constantEqual(expected,parts[1]))return false;
  try { const p=JSON.parse(new TextDecoder().decode(unb64url(parts[0]))); return p.email===String(env.OWNER_EMAIL).toLowerCase()&&p.exp>Math.floor(Date.now()/1000); } catch { return false; }
}
const loginAttempts=new Map();
async function login(request,env) {
  if(!env.DB||!env.OWNER_EMAIL||!env.OWNER_PASSWORD||!env.OWNER_TOTP_SECRET||!env.SESSION_SECRET)
    return response({error:"Owner login is not configured yet."},503);
  if(new TextEncoder().encode(String(env.SESSION_SECRET)).length<32)
    return response({error:"Owner session secret is too short. Configure at least 32 random bytes."},503);
  try {
    if(base32Bytes(env.OWNER_TOTP_SECRET).length<16)
      return response({error:"Authenticator secret is too short. Re-enroll with a stronger secret."},503);
  } catch {
    return response({error:"Authenticator secret is invalid. Check its Base32 format."},503);
  }
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  const rateKey=Array.from(await hmac(env.SESSION_SECRET,"login:"+ip)).map(x=>x.toString(16).padStart(2,"0")).join("");
  const recent=await env.DB.prepare("SELECT COUNT(*) AS attempts FROM owner_login_attempts WHERE rate_key=? AND attempted_at >= datetime('now','-10 minutes')").bind(rateKey).first();
  if(Number(recent?.attempts||0)>=8)return response({error:"Too many attempts. Wait ten minutes and try again."},429);
  let body;try{body=await request.json();}catch{return response({error:"Invalid login request."},400);}
  const password=String(body.password||"");
  const validPassword=constantEqual(password,String(env.OWNER_PASSWORD));
  let acceptedStep=null;try{acceptedStep=await verifyTotp(env.OWNER_TOTP_SECRET,body.code);}catch{}
  if(!validPassword||acceptedStep===null){
    await env.DB.prepare("INSERT INTO owner_login_attempts (rate_key) VALUES (?)").bind(rateKey).run();
    return response({error:"Email/password or authenticator code is incorrect."},401);
  }
  try {
    await env.DB.prepare("INSERT INTO owner_totp_used_steps (step) VALUES (?)").bind(acceptedStep).run();
  } catch {
    await env.DB.prepare("INSERT INTO owner_login_attempts (rate_key) VALUES (?)").bind(rateKey).run();
    return response({error:"That authenticator code has already been used. Wait for a new code."},401);
  }
  await env.DB.prepare("DELETE FROM owner_totp_used_steps WHERE used_at < datetime('now','-1 day')").run();
  await env.DB.prepare("DELETE FROM owner_login_attempts WHERE attempted_at < datetime('now','-1 day')").run();
  const session=await createSession(env);
  return new Response(JSON.stringify({authenticated:true}),{status:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Set-Cookie":"fhs_owner_session="+session+"; Path=/api/owner; HttpOnly; Secure; SameSite=Strict; Max-Age=28800"}});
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
    if (request.method === "POST" && url.pathname.startsWith("/api/owner/") && origin !== ORIGIN) {
      return response({ error: "Origin not allowed" }, 403);
    }
    if (url.pathname === "/api/owner/login" && request.method === "POST") return login(request,env);
    if (url.pathname === "/api/owner/logout" && request.method === "POST") return new Response(JSON.stringify({logged_out:true}),{status:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Set-Cookie":"fhs_owner_session=; Path=/api/owner; HttpOnly; Secure; SameSite=Strict; Max-Age=0"}});
    if (url.pathname === "/api/owner/session" && request.method === "GET") return response({authenticated:await verifySession(request,env)},200,origin);
    if (!env.DB) return response({ error: "Owner database is not configured." }, 503, origin);
    if (!(await verifySession(request,env))) return response({ error: "Owner sign-in required." }, 401, origin);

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

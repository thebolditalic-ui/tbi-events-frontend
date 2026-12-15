// Shared pieces of the ad store: keys, database, dates, checks on what people type, flood limits.
// deno-lint-ignore-file no-explicit-any
export const env = (k: string) => Deno.env.get(k) || "";

export const SB = env("SUPABASE_URL") || "https://scawgrjcjgcmvsimvash.supabase.co";
export const SVC = env("SERVICE_JWT") || env("SUPABASE_SERVICE_ROLE_KEY");
export const SITE = env("STORE_SITE") || "https://events.thebolditalic.com";
// Where people shop. SITE keeps the calendar and the private pages (receipts, approve buttons, offers).
export const SHOP = env("STORE_SHOP") || "https://www.thebolditalic.com/advertise/";
// Two calendars that share nothing: San Francisco's at the root, Los Angeles's under /la. An order's details.city says which one it's for.
export const isLA = (o: any) => o?.details?.city === "la";
export const calendar = (o: any) => `${SITE}/${isLA(o) ? "la/" : ""}`;
export const shop = (o: any) => isLA(o) ? env("STORE_SHOP_LA") || "https://www.thebolditalic.com/la-advertise/" : SHOP;       // the store page with that city's header
// A buyer's own pages: order, fix, ad, or a form to finish. city=la puts them under the Los Angeles header.
export const pageFor = (page: string, key: string, o: any) => `${SITE}/advertise/${page}?o=${key}${isLA(o) ? "&city=la" : ""}`;
export const ADMIN = env("STORE_ADMIN") || "https://admin.thebolditalic.com";
export const SAUL = "saul@thebolditalic.com";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
export const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors, ...extra } });

// An error the person on the page should read. `field` is the form field it belongs to.
export class Say extends Error {
  constructor(message: string, public status = 400, public field = "") { super(message); }
}

// ---------------------------------------------------------------- database
export async function db(path: string, method = "GET", body?: unknown, prefer = "return=representation"): Promise<any> {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    method,
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json", Prefer: prefer },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(data?.message || `database ${r.status}`);
  return data;
}
export const rows = (path: string): Promise<any[]> => db(path);
export const one = async (path: string): Promise<any> => (await db(path + (path.includes("limit=") ? "" : "&limit=1")))[0] ?? null;
export const patch = async (table: string, where: string, body: unknown): Promise<any> => (await db(`${table}?${where}`, "PATCH", body))[0] ?? null;
export const insert = async (table: string, body: unknown): Promise<any> => (await db(table, "POST", body))[0] ?? null;
export const rpc = (fn: string, args: unknown = {}): Promise<any> => db(`rpc/${fn}`, "POST", args);
export const q = encodeURIComponent;

export const settings = () => one("store_settings?id=eq.1");
export const order = (id: string) => /^[0-9a-f-]{36}$/.test(id) ? one(`store_orders?id=eq.${id}`) : Promise.resolve(null);
export const orderBy = (col: "buyer_key" | "saul_key", key: unknown) =>
  /^[\w-]{30,60}$/.test(String(key || "")) ? one(`store_orders?${col}=eq.${q(String(key))}`) : Promise.resolve(null);

// ---------------------------------------------------------------- who is asking
const bearer = (req: Request) => (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();

// Only the service key can read store_secrets, so a key that can read it is the service key.
export async function isCron(req: Request) {
  const t = bearer(req);
  if (!t) return false;
  if (t === SVC) return true;
  const r = await fetch(`${SB}/rest/v1/store_secrets?select=name&limit=1`, { headers: { apikey: t, Authorization: `Bearer ${t}` } });
  return r.ok;
}
// There is one admin account and sign-ups are closed, so any valid signed-in user is the owner.
export async function isOwner(req: Request) {
  const t = bearer(req);
  if (!t) return false;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: env("SUPABASE_ANON_KEY") || SVC, Authorization: `Bearer ${t}` } });
  if (!r.ok) return false;
  const u = await r.json().catch(() => null);
  return !!u?.id && u.role === "authenticated";
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function hmac(secret: string, text: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)));
}
// Allows `max` tries per hour from one address. The address itself is never stored, only a keyed scramble of it.
export async function limit(req: Request, what: string, max: number) {
  const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "none";
  const who = (await hmac(SVC, ip)).slice(0, 32);
  const since = q(new Date(Date.now() - 36e5).toISOString());
  const seen = await rows(`store_hits?select=id&what=eq.${what}&who=eq.${who}&at=gte.${since}&limit=${max}`);
  if (seen.length >= max) throw new Say(`That’s a lot of tries in an hour. Take a break, or email ${SAUL}.`, 429);
  await insert("store_hits", { what, who });
}

// ---------------------------------------------------------------- keys and codes
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const key = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const code = () => "TBI-" + [...crypto.getRandomValues(new Uint8Array(5))].map((x) => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[x % 31]).join("");
// "Café Señor’s Ice & Crème" to "cafe-senors-ice-and-creme". A long one ends on a whole word.
export const slugify = (s: string, max = 60) => {
  const all = s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’']/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (all.length <= max) return all || "ad";
  const cut = all.slice(0, max + 1).replace(/-[^-]*$/, "");
  return cut.length <= max ? cut : all.slice(0, max);
};

// ---------------------------------------------------------------- dates, always San Francisco's
const PT = "America/Los_Angeles";
const MON = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const noon = (d: string) => new Date(d + "T12:00:00Z");
export const today = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: PT, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const hourNow = () => Number(new Intl.DateTimeFormat("en-US", { timeZone: PT, hour: "numeric", hourCycle: "h23" }).format(new Date()));
export const addDays = (d: string, n: number) => { const x = noon(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const daysTo = (d: string) => Math.round((+noon(d) - +noon(today())) / 864e5);
export const short = (d: string) => { const x = noon(d); return `${MON[x.getUTCMonth()]} ${x.getUTCDate()}`; };
export const long = (d: string) => `${DAY[noon(d).getUTCDay()]}, ${short(d)}`;
// A date most of a year away says which year, so a mistyped one can't slip past anybody.
const year = (d: string) => daysTo(d) > 270 ? `, ${d.slice(0, 4)}` : "";
export const span = (a: string, b?: string | null) => {
  if (!b || b === a) return short(a) + year(a);
  const x = noon(a), y = noon(b);
  return (x.getUTCMonth() === y.getUTCMonth() && x.getUTCFullYear() === y.getUTCFullYear() ? `${short(a)} to ${y.getUTCDate()}` : `${short(a)} to ${short(b)}`) + year(b);
};
// "20:00" to "8 p.m."
export const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  if (h === 12 && !m) return "noon";
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "a.m." : "p.m."}`;
};
// "20:00" to "8:00 PM", the way the calendar writes it
export const clockCal = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
// A San Francisco wall-clock time as a real moment, daylight saving included.
export function moment(d: string, t: string) {
  const guess = new Date(`${d}T${t}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: PT, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
    .formatToParts(guess).map((x) => [x.type, Number(x.value)]));
  return new Date(+guess + (+guess - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)));
}
export const whenSaid = (iso: string) => {
  const d = new Date(iso);
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: PT, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${long(today(d))}, ${clock(t)}`;
};
export const usd = (cents: number) => "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });

// ---------------------------------------------------------------- checks on what people type
export function text(v: unknown, field: string, max: number, missing = "") {
  // deno-lint-ignore no-control-regex
  const s = String(v ?? "").replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();
  if (!s && missing) throw new Say(missing, 400, field);
  if (s.length > max) throw new Say(`That’s too long. Keep it under ${max} characters.`, 400, field);
  return s;
}
export function email(v: unknown, field = "email") {
  const s = text(v, field, 200, "We need an email address.").toLowerCase();
  if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/.test(s)) throw new Say("That email address doesn’t look right.", 400, field);
  return s;
}
export function link(v: unknown, field: string, missing = "") {
  let s = text(v, field, 600, missing);
  if (!s) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname) || u.username) throw 0;
    return u.href;
  } catch { throw new Say("That link doesn’t look right.", 400, field); }
}
export function day(v: unknown, field: string, missing = "") {
  const s = text(v, field, 10, missing);
  if (!s) return "";
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || isNaN(+noon(s)) || noon(s).toISOString().slice(0, 10) !== s) throw new Say("That date doesn’t look right.", 400, field);
  return s;
}
export function time(v: unknown, field: string, missing = "") {
  const s = text(v, field, 5, missing);
  if (s && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new Say("That time doesn’t look right.", 400, field);
  return s;
}
export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

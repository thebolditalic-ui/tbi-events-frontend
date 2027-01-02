import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// The header themes: the picture across the top of thebolditalic.com, the events site and the games site, and the colors that
// go with it. The admin's Headers page (events.thebolditalic.com/headers, under Site) reads and saves through this function.
// Saul asked for it on 2027-01-01.
//
//   get {}                                -> every theme, its dates, the default for each city, and the last save
//   save { defaults, runs, remove }       -> checks it, writes it down, then publishes it
//   publish {}                            -> publishes what is already written down, changes nothing
//
// Publishing puts one small file of dates and colors in two places:
//   1. thebolditalic.com: the code injection of the hidden Ghost tag #site-looks. The theme prints it at the top of every page
//      (partials/tbi/looks.hbs). Ghost only finds the tag while it is on a published page, so it lives on About.
//   2. the events and games sites: the public file site-assets/looks.json. Their pages look for a newer one every six hours.
// Pages work out the rest by themselves, clock included, so nothing has to run when a theme starts or ends.
//
// Tables: site_looks (the themes), site_look_runs (when they run), site_look_defaults, site_look_saves (every save, with how
// things stood before it). Nothing is ever deleted: a removed run keeps its row with removed_at filled in.
// "Verify JWT" is off on purpose: like ghost-admin, this asks Supabase who the caller is. Only a signed-in admin or the service key.

// deno-lint-ignore no-explicit-any
type Any = any;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...cors } });
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/";
const FILES = "https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/files/";
const CITY: Record<string, string> = { sf: "San Francisco", la: "Los Angeles" };
class Say extends Error {}   // a message for the person at the page

/* ---- who is asking ---- */
async function who(req: Request): Promise<string> {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return "";
  if (SERVICE && tok === SERVICE) return "service key";
  const r = await fetch(URL_ + "/auth/v1/user", { headers: { authorization: "Bearer " + tok, apikey: ANON } });
  const u = r.ok ? await r.json().catch(() => null) : null;
  return u?.id ? String(u.email || u.id) : "";
}

/* ---- the database, Ghost, and the public file ---- */
async function rest(method: string, path: string, body?: unknown) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: SERVICE, authorization: "Bearer " + SERVICE, "content-type": "application/json", prefer: "return=representation" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error("database: " + (d?.message ?? r.status));
  return d;
}
const b64url = (bytes: Uint8Array) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64json = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
async function token(): Promise<string> {
  const [id, secret] = (Deno.env.get("GHOST_ADMIN_KEY") ?? "").split(":");
  if (!id || !secret) throw new Error("GHOST_ADMIN_KEY is not set");
  const iat = Math.floor(Date.now() / 1000), data = b64json({ alg: "HS256", typ: "JWT", kid: id }) + "." + b64json({ iat, exp: iat + 300, aud: "/admin/" });
  const raw = new Uint8Array(secret.length / 2); for (let i = 0; i < raw.length; i++) raw[i] = parseInt(secret.substr(i * 2, 2), 16);
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return data + "." + b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))));
}
async function ghost(method: string, path: string, body?: unknown) {
  const r = await fetch(GHOST + path, { method, headers: { authorization: "Ghost " + (await token()), "accept-version": "v5.0", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("Ghost: " + (d?.errors?.[0]?.context || d?.errors?.[0]?.message || "HTTP " + r.status)) as Any; e.status = r.status; throw e; }
  return d;
}

/* ---- San Francisco days ---- */
const LA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const local = (ms: number) => { const p = Object.fromEntries(LA.formatToParts(ms).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };
export const today = () => local(Date.now()).slice(0, 10);
export const nextDay = (d: string) => new Date(Date.parse(d + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
/** 12:00 a.m. in San Francisco at the start of a date, in seconds. Seven hours behind London in summer, eight in winter. */
export function midnight(d: string): number {
  for (const h of [8, 7]) { const ms = Date.parse(d + "T00:00:00Z") + h * 36e5; if (local(ms) === d + " 00:00") return ms / 1000; }
  throw new Error("no midnight on " + d);
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;

/* ---- what is written down, and the file made from it ---- */
async function state() {
  const [looks, runs, defaults, last] = await Promise.all([
    rest("GET", "site_looks?select=key,name,kind,sf,la,sort&order=sort.asc"),
    rest("GET", "site_look_runs?select=id,look,starts_on,ends_on,cities,is_on&removed_at=is.null&order=starts_on.asc,id.asc&limit=500"),
    rest("GET", "site_look_defaults?select=city,look"),
    rest("GET", "site_look_saves?select=saved_at,published&order=id.desc&limit=1"),
  ]);
  const def: Record<string, string> = { sf: "", la: "" }; for (const d of defaults) def[d.city] = d.look ?? "";
  return { today: today(), files: FILES, looks, runs, defaults: def, last: last[0] ?? null };
}
export function build(s: Any, now = Date.now() / 1000): string {
  const look: Any = {};
  for (const l of s.looks) for (const c of ["sf", "la"]) { const v = l[c]; if (v) (look[l.key] ??= {})[c] = [v.stem, v.main, v.foot, v.line, v.btn, v.ring, v.bar, v.ico, v.cream, v.flags]; }
  const run = s.runs.filter((r: Any) => r.is_on).map((r: Any) => [midnight(r.starts_on), midnight(nextDay(r.ends_on)), r.look, r.cities]).filter((r: Any) => r[1] > now);
  run.sort((a: Any, b: Any) => a[0] - b[0]);
  return JSON.stringify({ v: Math.floor(now), base: FILES, def: s.defaults, run, look });
}
async function publish(file: string) {
  const out: Record<string, string> = {};
  try {
    let tag: Any = null;
    try { tag = (await ghost("GET", "tags/slug/hash-site-looks/?include=count.posts")).tags[0]; } catch (e) { if ((e as Any).status !== 404) throw e; }
    if (!tag) tag = (await ghost("POST", "tags/", { tags: [{ name: "#site-looks", slug: "hash-site-looks", visibility: "internal", description: "The header themes' dates and colors, in this tag's code injection. Written by the admin's Headers page. Keep this tag on a published page (About) or the site can't read it.", codeinjection_head: file }] })).tags[0];
    else tag = { ...(await ghost("PUT", `tags/${tag.id}/`, { tags: [{ codeinjection_head: file, updated_at: tag.updated_at }] })).tags[0], count: tag.count };
    if (tag.codeinjection_head !== file) throw new Error("Ghost kept something else");
    out.main = (tag.count?.posts ?? 0) > 0 ? "ok" : "the hidden tag #site-looks isn't on any page in Ghost, so thebolditalic.com can't read it";
  } catch (e) { out.main = (e as Error).message; }
  try {
    const r = await fetch(`${URL_}/storage/v1/object/site-assets/looks.json`, { method: "POST", headers: { authorization: "Bearer " + SERVICE, apikey: SERVICE, "content-type": "application/json", "cache-control": "max-age=300", "x-upsert": "true" }, body: file });
    if (!r.ok) throw new Error("storage: " + (await r.text()).slice(0, 200));
    out.sites = "ok";
  } catch (e) { out.sites = (e as Error).message; }
  return out;
}

/* ---- saving ---- */
const pick = (s: Any) => ({ defaults: s.defaults, runs: s.runs });
async function save(b: Any, by: string) {
  const s = await state(), looks = new Map<string, Any>(s.looks.map((l: Any) => [l.key, l])), old = new Map<number, Any>(s.runs.map((r: Any) => [r.id, r]));
  const defaults: Record<string, string | null> = {};
  for (const c of ["sf", "la"]) {
    if (!b.defaults || !(c in b.defaults)) continue;
    const k = b.defaults[c] || null;
    if (k && !looks.get(k)?.[c]) throw new Say(`There's no ${CITY[c]} picture called "${k}".`);
    if ((s.defaults[c] || null) !== k) defaults[c] = k;
  }
  const change: Any[] = [], add: Any[] = [];
  for (const r of Array.isArray(b.runs) ? b.runs.slice(0, 200) : []) {
    const l = looks.get(r.look); if (!l || l.kind === "once") throw new Say("One of the rows has no theme.");
    if (!isDay(r.starts_on) || !isDay(r.ends_on)) throw new Say(`${l.name} needs a first and a last day.`);
    if (r.ends_on < r.starts_on) throw new Say(`${l.name} ends before it starts.`);
    if (Date.parse(r.ends_on) - Date.parse(r.starts_on) > 366 * 864e5) throw new Say(`${l.name} runs for more than a year. To keep it up all the time, make it the default.`);
    const cities = Number(r.cities); if (![1, 2, 3].includes(cities)) throw new Say(`${l.name} needs a city.`);
    if (cities & 1 && !l.sf) throw new Say(`${l.name} has no San Francisco picture.`);
    if (cities & 2 && !l.la) throw new Say(`${l.name} has no Los Angeles picture, so it can only run in San Francisco.`);
    const row = { look: r.look, starts_on: r.starts_on, ends_on: r.ends_on, cities, is_on: r.is_on !== false };
    if (!r.id) { add.push(row); continue; }
    const was = old.get(Number(r.id)); if (!was) throw new Say("One of these rows was removed somewhere else. Reload the page and try again.");
    if (Object.entries(row).some(([k, v]) => was[k] !== v)) change.push({ id: was.id, ...row });
  }
  const gone = (Array.isArray(b.remove) ? b.remove : []).map(Number).filter((id: number) => old.has(id)), at = new Date().toISOString();
  for (const [city, look] of Object.entries(defaults)) await rest("PATCH", `site_look_defaults?city=eq.${city}`, { look, changed_at: at });
  for (const { id, ...row } of change) await rest("PATCH", `site_look_runs?id=eq.${id}`, { ...row, changed_at: at });
  if (add.length) await rest("POST", "site_look_runs", add);
  if (gone.length) await rest("PATCH", `site_look_runs?id=in.(${gone.join(",")})`, { removed_at: at, changed_at: at });
  return await done(s, by);
}
async function done(before: Any, by: string) {
  const s = await state(), published = await publish(build(s));
  await rest("POST", "site_look_saves", { who: by, before: pick(before), after: pick(s), published });
  return { ...s, last: { saved_at: new Date().toISOString(), published }, published };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const by = await who(req); if (!by) return json({ error: "Sign in first." }, 401);
    const b = await req.json().catch(() => ({}));
    if (b.action === "get") return json(await state());
    if (b.action === "save") return json(await save(b, by));
    if (b.action === "publish") return json(await done(await state(), by));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, e instanceof Say ? 400 : 500);
  }
});

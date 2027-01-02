import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Turns the Featured switch off on stories in Ghost, on the day each one is due. It does nothing else.
// Saul asked on 2026-12-31: the eleven 2026 rewinds come off at 12:05 a.m. on January 2, 2027, and 'Golden Girls Live'
// at the end of January.
//
// The list is the table featured_until: one row per story. off_on is the first San Francisco date the story is NOT featured.
// A job in the database (cron "featured-until") calls {action: "run"} at 12:05 a.m. Pacific, and only when a row is due. If
// something fails it tries again an hour later, up to three times that night, and again the next night.
// Service key only, and the caller can't name a story: only rows in the table count.
//
// It uses the same call as "Unfeature" in Ghost's own list of stories. That call leaves the update date alone, so nobody sees
// a new "Updated" line because of this. If Ghost ever refuses it, each story gets a normal save instead, which does move the
// update date; the row says "plain save" when that happened.
//
// Since Jan. 2027 the roundups are "this week: January 11 to 14" and "this weekend: January 15 to 17". The function "roundups" adds
// their rows itself when it loads them; the search below is the safety net for one made by hand, and its words match both.
// San Francisco's weekly roundups get their row by themselves (Saul's yes, 2026-12-31): every run first looks for roundups
// with the switch on and no row, and gives each one the day after its week ends, read from the headline. So whoever writes the
// roundups has nothing to add here. The job also calls {action: "run"} every Friday at 12:05 a.m. for this, due rows or not.
//
//   run {}     -> gives new roundups their row, switches off what is due, reads every story back, writes the answer on its row
//   status {}  -> every row next to what Ghost says right now. Changes nothing

// deno-lint-ignore no-explicit-any
type Any = any;
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/";
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function isService(req: Request): boolean {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return false;
  if (tok === (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "-")) return true;
  // Supabase has already checked the signature ("Verify JWT" is on for this function), so the role can be read as it is
  try { let b = tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)).role === "service_role"; } catch { return false; }
}
const b64url = (bytes: Uint8Array) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64json = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
async function token(): Promise<string> {
  const [id, secret] = (Deno.env.get("GHOST_ADMIN_KEY") ?? "").split(":");
  if (!id || !secret) throw new Error("GHOST_ADMIN_KEY is not set");
  const iat = Math.floor(Date.now() / 1000);
  const data = b64json({ alg: "HS256", typ: "JWT", kid: id }) + "." + b64json({ iat, exp: iat + 300, aud: "/admin/" });
  const raw = new Uint8Array(secret.length / 2); for (let i = 0; i < raw.length; i++) raw[i] = parseInt(secret.substr(i * 2, 2), 16);
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return data + "." + b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))));
}
async function ghost(method: string, path: string, body?: unknown) {
  const r = await fetch(GHOST + path, { method, headers: { authorization: "Ghost " + (await token()), "accept-version": "v5.0", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("ghost: " + (d?.errors?.[0]?.context || d?.errors?.[0]?.message || "HTTP " + r.status));
  return d;
}
async function rest(method: string, path: string, row?: unknown) {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/${path}`, { method, headers: { apikey: k, authorization: "Bearer " + k, "content-type": "application/json", prefer: "return=representation" }, body: row ? JSON.stringify(row) : undefined });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error("database: " + (d?.message ?? r.status));
  return d;
}

const idList = (ids: string[]) => encodeURIComponent("id:[" + ids.join(",") + "]");
async function look(ids: string[]): Promise<Map<string, Any>> {
  const out = new Map<string, Any>();
  for (let i = 0; i < ids.length; i += 50) {
    const d = await ghost("GET", `posts/?filter=${idList(ids.slice(i, i + 50))}&limit=50&fields=id,slug,title,status,featured,updated_at,published_at`);
    for (const p of d.posts ?? []) out.set(p.id, p);
  }
  return out;
}
// a story counts as deleted only when Ghost says so for that one story; an empty answer isn't enough
const deleted = async (id: string) => { try { await ghost("GET", `posts/${id}/?fields=id`); return false; } catch (e) { return /not found|404/i.test((e as Error).message); } };
// switches a group of stories off, the way Ghost's own list does it
const together = (ids: string[]) => ghost("PUT", `posts/bulk/?filter=${idList(ids)}`, { bulk: { action: "unfeature", meta: {} } });

// The last day in a roundup's headline, as YYYY-MM-DD. The reading is copied from roundupIsOver in the theme
// (partials/home-blocks/grid-posts-featured.hbs), so the homepage and this function always agree on when a week ends.
const laDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export function lastDay(title: string, published: string): string {
  const t = String(title || "").toLowerCase(), week = /\bthis week/.test(t), todo = /^\s*what to do\b/.test(t);
  if (!week && !todo) return "";
  const mon = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?\\s+";
  const m = new RegExp("\\b" + mon + "(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*20\\d\\d)?\\s*(?:to|through|thru|and|&|-|\\u2013|\\u2014)\\s*" +
    "(?:[a-z]+day,?\\s+)?(?:" + mon + ")?(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?(?:,?\\s*(20\\d\\d))?").exec(t);
  const pub = new Date(published || NaN), pubDay = isNaN(+pub) ? "" : laDay(pub); let last = "";
  if (m) {
    const mm = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf((m[3] || m[1]).slice(0, 3)) / 3 + 1;
    const tail = "-" + ("0" + mm).slice(-2) + "-" + ("0" + m[4]).slice(-2), y = m[5] || pubDay.slice(0, 4);
    if (!y) return "";
    last = y + tail;
    if (!m[5] && last < pubDay) last = (+y + 1) + tail;
  } else if (week && todo && pubDay) last = laDay(new Date(+pub + 6 * 864e5));
  return last;
}
const dayAfter = (day: string) => new Date(Date.parse(day + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
async function newRoundups(): Promise<string[]> {
  const found: Any[] = [];
  for (let page = 1; page && page < 9;) {
    const d = await ghost("GET", `posts/?filter=${encodeURIComponent("title:~^'What to do in San Francisco this week'+featured:true+status:[scheduled,published]")}&limit=100&page=${page}&fields=id,slug,title,featured,published_at`);
    found.push(...(d.posts ?? [])); page = d.meta?.pagination?.next ?? 0;
  }
  const have = new Set((await rest("GET", "featured_until?slug=like.what-to-do-in-san-francisco*&select=post_id")).map((r: Any) => r.post_id));
  const add = found.filter((p) => p.featured === true && !have.has(p.id)).map((p) => ({ p, last: lastDay(p.title, p.published_at) })).filter((x) => x.last)
    .map(({ p, last }) => ({ post_id: p.id, slug: p.slug, title: p.title, off_on: dayAfter(last), why: "weekly roundup, added by itself: off when its week ends (Saul's yes, 2026-12-31)" }));
  if (add.length) await rest("POST", "featured_until", add);
  return add.map((a) => a.slug + " off " + a.off_on);
}

async function run() {
  // a hiccup while looking for new roundups must never hold up what is due tonight
  let roundups_added: string[] = [], roundups_problem = ""; try { roundups_added = await newRoundups(); } catch (e) { roundups_problem = (e as Error).message; }
  const more = { ...(roundups_added.length ? { roundups_added } : {}), ...(roundups_problem ? { roundups_problem } : {}) };
  const rows: Any[] = await rest("GET", `featured_until?done_at=is.null&off_on=lte.${today()}&select=*&order=id.asc`);
  if (!rows.length) return { ok: !roundups_problem, off: 0, note: "nothing is due", ...more };
  const ids = [...new Set(rows.map((r) => r.post_id as string))].filter((x) => /^[a-f0-9]{24}$/.test(x));
  const before = await look(ids);
  const on = ids.filter((id) => before.get(id)?.featured === true);
  let now = before, problem = ""; const plain = new Set<string>();
  if (on.length) {
    for (let n = 0; n < 3; n++) {
      try { await together(on); problem = ""; break; } catch (e) { problem = (e as Error).message; await wait(3000 * (n + 1)); }
    }
    now = await look(ids);
    for (const id of on.filter((x) => now.get(x)?.featured === true)) { // the group call didn't take: a normal save for each one left
      try { await ghost("PUT", `posts/${id}/`, { posts: [{ featured: false, updated_at: now.get(id).updated_at }] }); plain.add(id); } catch (e) { problem = (e as Error).message; }
    }
    if (plain.size) now = await look(ids);
  }
  const out: Any[] = [];
  for (const r of rows) {
    const was = before.get(r.post_id), is = now.get(r.post_id);
    const gone = !is && await deleted(r.post_id), off = gone || is?.featured === false;
    const result = gone ? "the story isn't in Ghost anymore" : !is ? "Ghost didn't return the story" : !off ? "still featured: " + (problem || "no reason given") : was?.featured === false ? "it was already off" : plain.has(r.post_id) ? "off (plain save, so its update date moved)" : is.updated_at === was?.updated_at ? "off" : "off, but its update date moved";
    await rest("PATCH", `featured_until?id=eq.${r.id}`, { tries: (r.tries ?? 0) + 1, result, ...(off ? { done_at: new Date().toISOString() } : {}) });
    out.push({ slug: r.slug, off, result });
  }
  return { ok: out.every((x) => x.off), off: out.filter((x) => x.off).length, of: out.length, stories: out, ...more };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!isService(req)) return json({ error: "service key required" }, 401);
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "run") return json(await run());
    if (b.action === "status") {
      const rows: Any[] = await rest("GET", "featured_until?select=*&order=off_on.asc,id.asc");
      const live = await look([...new Set(rows.map((r) => r.post_id as string))]);
      return json({ ok: true, today: today(), stories: rows.map((r) => ({ slug: r.slug, off_on: r.off_on, done_at: r.done_at, result: r.result, title_matches: live.get(r.post_id)?.title === r.title, slug_matches: live.get(r.post_id)?.slug === r.slug, status: live.get(r.post_id)?.status ?? "not in Ghost", featured_now: live.get(r.post_id)?.featured ?? null, updated_at: live.get(r.post_id)?.updated_at ?? null })) });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 400);
  }
});

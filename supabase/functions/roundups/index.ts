import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { City, CITY, Part, picks, plain, problems, slugOf, tagsOf, titleOf, toHtml, without, words } from "./render.ts";
// deno-lint-ignore-file no-explicit-any

// The event roundups, San Francisco and Los Angeles: a weekday story (Monday to Thursday) and a weekend story (Friday to
// Sunday) for each city, every week. Built Jan. 1, 2027, for Saul. Service key only.
//
// The stories live in the private table roundups, as parts, not as HTML (render.ts turns them into a story). That table is the
// master copy. Every hour a timer calls "tick", which does three things:
//   1. Loads. Every story marked ready that starts in the next two weeks goes into Ghost, scheduled for its time. That is eight
//      stories at most. San Francisco: 12:05 a.m. on its first day. Los Angeles: 1:05 a.m.
//   2. Keeps up. If a story changed in the table after it went into Ghost, the change is sent, published or not, until its last day
//      is over. A pick whose listing has been marked canceled or sold out leaves the story by itself, and the counts follow.
//   3. Warns. If a story can't go out, or the finished ones are about to run out, Saul gets one email.
// These are ordinary stories (Saul, Jan. 1, 2027: "as though I am a human sitting here and publishing a story, with the intention that
// it reaches as much audience as I can"). They are in the feeds, Google's news list, The latest and, for San Francisco, Featured. Nothing
// holds them back, and nothing may be added that does. They are never emailed: no newsletter is ever named here.
// A story that somebody edited by hand in Ghost is left the way they left it. One set back to a draft or deleted there stays down.
// roundup_settings has the switches: is_on, days_ahead, times, days_early, last_day.
//
// POST {action, ...}; a story is named by id, or by city + part + starts.
//   tick {now?, dry?}        -> all of the above. dry: says what it would do.
//   status {days?}           -> every story in the coming days (50): stage, picks, what's wrong, where it is in Ghost; and the dates with no finished story.
//   check {id | from, to}    -> what would stop a story, and what to look at.
//   render {id}              -> title, address, tags, HTML.
//   write {id, ...}          -> writes or changes a story; only what is sent changes. intro, excerpt, lead, free, museums, days, runs, photo, tags,
//                               social, notes, stage, end, free_line, museums_line replace that piece. A pick is either a listing's slug (keep the words this
//                               listing already has here, or in another story) or {slug, name, meta, text, photo} with only what should change.
//                               days and runs are [["Friday", [picks]], ...]. Small fixes: picks: [{slug, text}] edits picks where they are,
//                               drop: ["slug"] takes them out, add: [{to: "Friday" | "free" | "museums" | another heading, pick}] puts one in.
//                               Answers with what would stop the story and what to look at. It turns ready by itself once nothing stops it
//                               (send stage: "base" or "hold" to prevent that). The timer carries changes to Ghost within the hour.
//   upload_image {url, name} -> fetches a picture from the web, stores it in Ghost and answers with its address.
//   load {id, dry?}          -> puts one story into Ghost now, on its schedule.
//   sync {id, dry?, force?}  -> sends one story's changes. force: even over an edit made by hand in Ghost.
//   weekly {do: save | check | off | delete, page?, limit?, dry?} -> the old weekly roundups: copy them into roundup_weekly, compare, take
//                               off the schedule, delete the drafts (a trial run unless dry is false; only ones whose copy still matches).

const env = (k: string) => Deno.env.get(k) ?? "";
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/", TBI = "67f5081700fe6e000149f08d";   // The Bold Italic
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const msg = (e: unknown) => String((e as Error)?.message ?? e).slice(0, 400), q = encodeURIComponent, wait = (ms: number) => new Promise((f) => setTimeout(f, ms));
const sha = async (o: unknown) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(o))))].map((b) => b.toString(16).padStart(2, "0")).join("");

function isService(req: Request): boolean {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return false;
  if (tok === (env("SUPABASE_SERVICE_ROLE_KEY") || "-")) return true;
  try { let b = tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)).role === "service_role"; } catch { return false; }
}

// ---------- Ghost and the database ----------
const b64url = (bytes: Uint8Array) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64json = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
async function token(): Promise<string> {
  const [id, secret] = env("GHOST_ADMIN_KEY").split(":");
  if (!id || !secret) throw new Error("GHOST_ADMIN_KEY is not set");
  const iat = Math.floor(Date.now() / 1000), data = b64json({ alg: "HS256", typ: "JWT", kid: id }) + "." + b64json({ iat, exp: iat + 300, aud: "/admin/" });
  const raw = new Uint8Array(secret.length / 2); for (let i = 0; i < raw.length; i++) raw[i] = parseInt(secret.substr(i * 2, 2), 16);
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return data + "." + b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))));
}
async function ghost(method: string, path: string, body?: unknown): Promise<any> {
  const r = await fetch(GHOST + path, { method, headers: { authorization: "Ghost " + (await token()), "accept-version": "v5.0", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(40000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("Ghost: " + (d?.errors?.[0]?.context || d?.errors?.[0]?.message || "HTTP " + r.status)), { status: r.status });
  return d;
}
async function db(method: string, path: string, body?: unknown, prefer = "return=minimal"): Promise<any> {
  const k = env("SUPABASE_SERVICE_ROLE_KEY"), r = await fetch(`${env("SUPABASE_URL")}/rest/v1/${path}`, { method, headers: { apikey: k, authorization: "Bearer " + k, "content-type": "application/json", prefer }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let d: any = null; try { d = t ? JSON.parse(t) : null; } catch { /* not json */ }
  if (!r.ok) throw Object.assign(new Error("database: " + (d?.message ?? r.status)), { code: d?.code });
  return d;
}
const log = (what: string, detail?: unknown) => db("POST", "roundup_log", { what, detail: detail ?? null }).catch(() => null);
/** One email per problem, through the site's outbox, which sends within ten minutes and retries by itself. */
async function tell(cfg: any, tag: string, subject: string, text: string) {
  try { await db("POST", "store_mail", { tag: "roundups:" + tag, to_email: cfg.notify, subject, plain: text, html: `<p style="font:16px/1.5 Georgia,serif">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`, reply_to: cfg.notify }); }
  catch (e) { if ((e as any).code !== "23505") await log("email not queued", { tag, why: msg(e) }); }   // 23505: already told him
}

// ---------- days and hours. San Francisco and Los Angeles share a clock ----------
const PT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const clock = (t: Date) => { const p = Object.fromEntries(PT.formatToParts(t).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, min: +p.minute }; };
const plus = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const dow = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();
/** The moment it is hh:mm on that day in Pacific time, whichever side of daylight saving it falls. */
function at(day: string, hhmm: string): Date {
  for (const off of [8, 7]) { const t = new Date(Date.parse(`${day}T${hhmm}:00Z`) + off * 36e5), c = clock(t); if (c.day === day && `${String(c.hour).padStart(2, "0")}:${String(c.min).padStart(2, "0")}` === hhmm) return t; }
  return new Date(Date.parse(`${day}T${hhmm}:00Z`) + 8 * 36e5);
}
const settings = async () => (await db("GET", "roundup_settings?id=eq.1&select=*"))[0];
const dueOf = (cfg: any, r: any) => r.publish_at ? new Date(r.publish_at) : at(plus(r.starts, -(cfg.days_early?.[r.part] ?? 0)), cfg.times[r.city][r.part]);
const name = (r: any) => `${CITY[r.city as City].name} ${r.part} story, ${r.starts}`;
const patch = (r: any, change: Record<string, unknown>) => { Object.assign(r, change); return db("PATCH", `roundups?id=eq.${r.id}`, change); };
async function find(b: any): Promise<any> {
  const w = b.id ? `id=eq.${Number(b.id)}` : `city=eq.${q(b.city)}&part=eq.${q(b.part)}&starts=eq.${q(b.starts)}`;
  const r = (await db("GET", `roundups?${w}&select=*`))[0]; if (!r) throw new Error("no such story"); return r;
}

// ---------- the listings behind the picks ----------
async function listings(rows: any[]): Promise<Record<City, Map<string, any>>> {
  const out = { sf: new Map<string, any>(), la: new Map<string, any>() };
  for (const city of ["sf", "la"] as City[]) {
    const slugs = [...new Set(rows.filter((r) => r.city === city).flatMap((r) => picks(r.content).map((x) => x.q.slug)))].filter((s) => /^[a-z0-9][a-z0-9-]*$/.test(s ?? ""));
    for (let i = 0; i < slugs.length; i += 40) for (const L of await db("GET", `${city === "sf" ? "events" : "la_events"}?slug=in.(${slugs.slice(i, i + 40).join(",")})&select=slug,title,event_date,end_date,hidden_reason,sold_out,image_url,venue,address,ticket_url`)) out[city].set(L.slug, L);
  }
  return out;
}
const lost = (L: any) => !L || L.sold_out === true || /^(canceled|cancelled|postponed)$/.test(L.hidden_reason ?? "");
/** The story as it should read right now: without what's canceled or sold out. The lead pick can't be dropped by a program. */
async function story(r: any, L: Map<string, any>) {
  const gone = new Set(picks(r.content).filter((x) => x.where !== "lead" && lost(L.get(x.q.slug))).map((x) => x.q.slug as string)), c = gone.size ? without(r.content, gone) : r.content;
  const html = toHtml(r, c), s = { title: titleOf(r), custom_excerpt: r.excerpt, feature_image: r.photo?.url ?? null, feature_image_alt: r.photo?.alt ?? null, feature_image_caption: r.photo?.caption ?? null, tags: tagsOf(r) };
  const named = [...gone].filter((g) => { const n = plain(picks(r.content).find((x) => x.q.slug === g)?.q.name).replace(/[“”]/g, "").toLowerCase(); return n.length > 5 && plain([r.excerpt, r.content.intro].flat().join(" ")).replace(/[“”]/g, "").toLowerCase().includes(n); });
  return { html, s, gone: [...gone], named, lead_lost: !!r.content.lead && lost(L.get(r.content.lead.slug)), view: { ...r, content: c }, mark: await sha([s, html]) };
}
/** What Ghost has, boiled down, so an edit made there by hand shows. */
const ghostMark = (p: any) => sha([p.title, p.lexical, p.custom_excerpt ?? null, p.feature_image ?? null, p.feature_image_alt ?? null, p.feature_image_caption ?? null, (p.tags ?? []).map((t: any) => t.slug), p.featured]);
const FULL = "formats=lexical&include=tags,authors,newsletter,email";

// ---------- into Ghost ----------
/** Saul's rule: no two stories publish in the same minute. */
async function freeMinute(want: Date, slug: string): Promise<Date> {
  const iso = (t: number) => new Date(t).toISOString().slice(0, 19).replace("T", " "), a = want.getTime();
  const near = (await ghost("GET", `posts/?filter=${q(`status:scheduled+published_at:>='${iso(a - 6e4)}'+published_at:<='${iso(a + 18e5)}'`)}&fields=id,slug,published_at&limit=50`)).posts.filter((p: any) => p.slug !== slug);
  const taken = new Set(near.map((p: any) => Math.floor(Date.parse(p.published_at) / 6e4)));
  for (let t = a; t < a + 18e5; t += 3 * 6e4) if (!taken.has(Math.floor(t / 6e4))) return new Date(t);
  return want;
}
async function load(cfg: any, r: any, L: Map<string, any>, now: Date, dry: boolean): Promise<any> {
  const slug = slugOf(r), x = await story(r, L), bad = problems(x.view, L).hard; if (x.lead_lost) bad.push("its lead pick is canceled, sold out or gone");
  if (bad.length) { if (!dry) await patch(r, { last_error: "not loaded: " + bad.join("; ").slice(0, 900) }); throw new Error(bad.join("; ")); }
  const due = dueOf(cfg, r), late = due.getTime() < now.getTime() + 3 * 6e4;
  const there = (await ghost("GET", `posts/?filter=${q("slug:" + slug)}&${FULL}`)).posts[0];
  if (there) {
    if (there.title !== x.s.title) throw new Error(`something else already uses the address /${slug}/ (${there.title})`);
    if (!dry) await patch(r, { ghost_id: there.id, ghost_uuid: there.uuid, ghost_status: there.status === "draft" ? "pulled" : there.status, publish_at: there.published_at, ghost_mark: await ghostMark(there), sent_mark: null, last_error: null });
    return { story: name(r), did: "already in Ghost", status: there.status };
  }
  const when = late ? null : await freeMinute(due, slug);
  if (dry) return { story: name(r), did: "would go into Ghost", title: x.s.title, slug, when: when?.toISOString() ?? "at once", picks: picks(x.view.content).length, left_out: x.gone };
  // No newsletter is ever named here, and Ghost only emails readers when one is.
  const made = (await ghost("POST", "posts/?source=html&include=tags,authors,newsletter,email", { posts: [{ ...x.s, slug, html: x.html, authors: [{ id: TBI }], featured: r.city === "sf", visibility: "public", email_only: false, ...(when ? { status: "scheduled", published_at: when.toISOString() } : { status: "published" }) }] })).posts[0];
  await patch(r, { ghost_id: made.id, ghost_uuid: made.uuid, ghost_status: made.status, sent_mark: x.mark, sent_at: new Date().toISOString(), dropped: x.gone.length ? x.gone : null, last_error: null });
  const p = (await ghost("GET", `posts/${made.id}/?${FULL}`)).posts[0];
  await patch(r, { ghost_mark: await ghostMark(p) });
  const wrong = [p.slug !== slug && "its address is /" + p.slug + "/", p.status !== (when ? "scheduled" : "published") && "it is " + p.status, p.newsletter && "it has an email list", p.email && "it was emailed", p.canonical_url && "it points Google somewhere else", p.visibility !== "public" && "it isn't public", p.tags?.at(-1)?.slug !== "hash-no-byline" && "its last tag is " + p.tags?.at(-1)?.slug, p.authors?.length !== 1 && "it has " + p.authors?.length + " authors"].filter(Boolean);
  if (r.city === "sf") await db("POST", "featured_until", { post_id: p.id, slug, title: p.title, off_on: plus(r.ends, 1), why: `event roundup, added when it was loaded: off when its ${r.part === "weekend" ? "weekend" : "week"} ends` }).catch((e) => log("no end date for Featured", { slug, why: msg(e) }));
  await social(r).catch((e) => log("social posts not pointed", { slug, why: msg(e) }));
  await log("loaded into Ghost", { id: r.id, slug, when: p.published_at, status: p.status, picks: picks(x.view.content).length, left_out: x.gone, wrong });
  if (wrong.length) throw new Error("check this one in Ghost: " + wrong.join("; "));
  return { story: name(r), did: "loaded into Ghost", status: p.status, when: p.published_at, slug };
}
/** The San Francisco link posts that go out the Friday a weekend story is published (table post_queue, plan roundups-2027). */
async function social(r: any) {
  if (r.city !== "sf" || r.part !== "weekend") return;
  const slug = slugOf(r), key = slug.replace("what-to-do-in-san-francisco-this-weekend-", "");
  for (const p of await db("GET", `post_queue?options->>plan=eq.roundups-2027&options->>roundup=eq.${q(key)}&status=in.(queued,draft)&select=id,text,link,options`)) {
    const o = p.options ?? {}, text = o.text_note ? p.text : o.track === "facebook" ? r.excerpt : r.social || r.excerpt, url = `https://www.thebolditalic.com/${slug}/`;
    if (p.link !== url || p.text !== text) await db("PATCH", `post_queue?id=eq.${p.id}`, { link: url, text, options: { ...o, ...(p.text !== text ? { prev_text: p.text } : {}) }, updated_at: new Date().toISOString() });
  }
}
async function sync(r: any, L: Map<string, any>, dry: boolean, force = false): Promise<any> {
  const x = await story(r, L);
  if (x.mark === r.sent_mark) return null;
  if (x.lead_lost) throw new Error("its lead pick is canceled, sold out or gone, so it needs a new one");
  const bad = problems(x.view, L).hard; if (bad.length) { if (!dry) await patch(r, { last_error: "changes not sent: " + bad.join("; ").slice(0, 900) }); throw new Error(bad.join("; ")); }
  const p = (await ghost("GET", `posts/${r.ghost_id}/?${FULL}`)).posts[0];
  if (!force && r.ghost_mark && await ghostMark(p) !== r.ghost_mark) {
    if (!dry && !/by hand/.test(r.last_error ?? "")) { await patch(r, { last_error: "edited by hand in Ghost, so changes here are not sent" }); await log("left alone: edited by hand", { id: r.id, slug: p.slug }); }
    return { story: name(r), did: "left alone, somebody edited it in Ghost" };
  }
  if (dry) return { story: name(r), did: "would send changes", left_out: x.gone };
  await ghost("PUT", `posts/${p.id}/?source=html&include=tags`, { posts: [{ ...x.s, html: x.html, updated_at: p.updated_at }] });
  const a = (await ghost("GET", `posts/${p.id}/?${FULL}`)).posts[0];
  await patch(r, { sent_mark: x.mark, sent_at: new Date().toISOString(), ghost_mark: await ghostMark(a), ghost_status: a.status, dropped: x.gone.length ? x.gone : null, last_error: null });
  await social(r).catch(() => null);
  await log("changes sent", { id: r.id, slug: a.slug, status: a.status, when: a.published_at, left_out: x.gone });
  if (a.status !== p.status || a.published_at !== p.published_at || a.newsletter) throw new Error("check this one in Ghost: its status, time or email list moved");
  return { story: name(r), did: "changes sent", status: a.status, left_out: x.gone, named: x.named };
}

// ---------- the hourly round ----------
const starts = (from: string, days: number) => { const out: { part: Part; day: string }[] = []; for (let i = 0; i <= days; i++) { const d = plus(from, i); if (dow(d) === 1) out.push({ part: "weekday", day: d }); if (dow(d) === 5) out.push({ part: "weekend", day: d }); } return out; };
async function tick(now: Date, dry: boolean) {
  const cfg = await settings(), today = clock(now).day, did: any[] = [], trouble: { tag: string; subject: string; text: string }[] = [];
  if (!cfg.is_on && !dry) return { ok: true, note: "switched off" };
  const end = plus(today, cfg.days_ahead), rows = (await db("GET", `roundups?stage=eq.ready&ends=gte.${today}&starts=lte.${cfg.last_day && cfg.last_day < end ? cfg.last_day : end}&order=starts.asc,city.desc&select=*`));
  const ids = rows.filter((r: any) => r.ghost_id).map((r: any) => r.ghost_id), live: Record<string, any> = ids.length ? Object.fromEntries((await ghost("GET", `posts/?filter=${q(`id:[${ids.join(",")}]`)}&fields=id,status,published_at&limit=50`)).posts.map((p: any) => [p.id, p])) : {};
  const L = await listings(rows);
  for (const r of rows) {
    try {
      if (r.ghost_id) {
        const p = live[r.ghost_id], status = !p || p.status === "draft" ? "pulled" : p.status;
        if (status !== r.ghost_status) {
          if (status === "pulled") trouble.push({ tag: `${r.id}:pulled`, subject: `The ${CITY[r.city as City].name} ${r.part} events story was taken down`, text: `Somebody ${p ? "set it back to a draft" : "deleted it"} in Ghost: “${titleOf(r)}.” It won't be put back by itself. If that was on purpose, there's nothing to do. If not, ${p ? "schedule it again in Ghost" : "ask Claude to load it again"}.` });
          did.push({ story: name(r), did: status === "published" ? "is up" : "is " + status }); if (!dry) await patch(r, { ghost_status: status });
        }
        if (status === "pulled") continue;
        if (status === "scheduled" && Date.parse(p.published_at) < now.getTime() - 20 * 6e4) trouble.push({ tag: `${r.id}:stuck`, subject: "An events story is stuck in Ghost", text: `“${titleOf(r)}” was due and Ghost still has it waiting. Opening it in Ghost and pressing Publish will fix it.` });
        const s = await sync(r, L[r.city as City], dry); if (s) { did.push(s); if (s.named?.length) trouble.push({ tag: `${r.id}:named:${s.named.join(",").slice(0, 60)}`, subject: "An events story mentions something that's off", text: `A canceled or sold-out event came out of “${titleOf(r)},” but its opening or summary line still names it. Ask Claude to fix the line.` }); }
      } else did.push(await load(cfg, r, L[r.city as City], now, dry));
    } catch (e) {
      did.push({ story: name(r), did: "problem", why: msg(e) }); if (!dry && !r.last_error) await patch(r, { last_error: msg(e) }).catch(() => null);
      if (dueOf(cfg, r).getTime() - now.getTime() < 3 * 864e5) trouble.push({ tag: `${r.id}:${today}:problem`, subject: `The ${CITY[r.city as City].name} ${r.part} events story has a problem`, text: `“${titleOf(r)}”: ${msg(e)}. It will be tried again every hour. Ask Claude to look at it if it's still like this tomorrow.` });
    }
  }
  // Is there a finished story for every weekday and weekend in the days ahead?
  const ready = new Set((await db("GET", `roundups?stage=in.(ready,hold)&starts=gte.${today}&starts=lte.${plus(today, cfg.low_stock_days)}&select=city,part,starts`)).map((r: any) => `${r.city}:${r.part}:${r.starts}`));
  const missing = starts(today, cfg.low_stock_days).filter((x) => !cfg.last_day || x.day <= cfg.last_day).flatMap((x) => (["sf", "la"] as City[]).map((c) => ({ c, ...x }))).filter((x) => x.day >= (cfg.first_day?.[x.c] ?? "") && !ready.has(`${x.c}:${x.part}:${x.day}`));
  if (missing.length) trouble.push({ tag: `${missing[0].day}:unfinished`, subject: "The events stories are running out", text: `These aren't finished yet: ${missing.slice(0, 6).map((m) => `${CITY[m.c].name} ${m.part}, ${m.day}`).join("; ")}${missing.length > 6 ? `, and ${missing.length - 6} more` : ""}. The check on the 15th normally keeps these ready. Ask Claude to finish them.` });
  if (!dry) { for (const t of trouble) await tell(cfg, t.tag, t.subject, t.text); if (did.length || trouble.length) await log("tick", { did, trouble }); }
  return { ok: !trouble.length, today, looked_at: rows.length, did, missing: missing.map((m) => `${m.c} ${m.part} ${m.day}`), trouble };
}

// ---------- for whoever writes and checks the stories ----------
async function report(rows: any[]) {
  const L = await listings(rows), prev: Record<string, Set<string>> = {}, out: any[] = [];
  for (const r of rows) {
    const before = prev[r.city] ?? new Set<string>(), p = problems(r, L[r.city as City], before), all = picks(r.content); prev[r.city] = new Set(all.filter((x) => x.where !== "museums").map((x) => x.q.slug));
    const html = toHtml(r);
    out.push({ id: r.id, city: r.city, part: r.part, starts: r.starts, stage: r.stage, picks: all.length, words: words(html), stops_it: p.hard, look_at: p.soft, checked_on: r.checked_on, in_ghost: r.ghost_id ? { id: r.ghost_id, status: r.ghost_status, preview: `https://www.thebolditalic.com/p/${r.ghost_uuid}/` } : null, left_out: r.dropped, last_error: r.last_error });
  }
  return out;
}

/** What a write asks for, laid over what the story has. Nothing is saved here. */
async function laid(r: any, b: any): Promise<any> {
  const c = structuredClone(r.content ?? {}), book = new Map<string, any>(picks(c).map((x) => [x.q.slug, x.q])), A = (x: any): any[] => x == null ? [] : Array.isArray(x) ? x : [x], list = (x: any) => typeof x === "string" ? { slug: x } : x;
  const secs = (x: any): any[] => A(x).map((z) => Array.isArray(z) ? { heading: z[0], picks: A(z[1]), ...(z[2] ? { note: z[2] } : {}) } : z);
  const named = [b.lead, ...A(b.free), ...A(b.museums), ...secs(b.days).flatMap((z) => z.picks), ...secs(b.runs).flatMap((z) => z.picks), ...A(b.add).map((x) => x.pick)].filter(Boolean).map(list);
  const far = named.filter((x) => !book.has(x.slug) && !(x.name && x.text)).map((x) => x.slug);
  if (far.length) { const near = (await db("GET", `roundups?city=eq.${r.city}&id=neq.${r.id}&select=starts,content`)).sort((p: any, q: any) => Math.abs(Date.parse(p.starts) - Date.parse(r.starts)) - Math.abs(Date.parse(q.starts) - Date.parse(r.starts))); for (const f of far) for (const o of near) { const hit = picks(o.content).find((x) => x.q.slug === f); if (hit) { const { photo: _p, ...w } = hit.q; book.set(f, w); break; } } }
  const one = (x: any, kind: string) => { const w = list(x), old = book.get(w.slug) ?? {}, n: any = { ...old, ...w }; if (w.photo === null) delete n.photo; if (!n.name || !n.text) throw new Error(`${w.slug}: nobody has written it up yet, so send its name and text`); if (kind === "list") { if (old.meta && !w.text) throw new Error(`${w.slug}: it was a full pick, so a free list needs its own text, with the day, time and place in it`); delete n.meta; delete n.photo; } else if (!n.meta) throw new Error(`${w.slug}: send its details line (meta)`); return n; };
  if (b.intro !== undefined) c.intro = A(b.intro); for (const k of ["free_line", "museums_line", "end"]) if (b[k] !== undefined) { if (b[k]) c[k] = b[k]; else delete c[k]; }
  if (b.lead !== undefined) c.lead = one(b.lead, "pick"); for (const k of ["free", "museums"]) if (b[k] !== undefined) c[k] = A(b[k]).map((x) => one(x, "list"));
  for (const k of ["days", "runs"]) if (b[k] !== undefined) c[k] = secs(b[k]).map((z) => ({ ...z, picks: z.picks.map((x: any) => one(x, "pick")) }));
  const gone = new Set<string>(A(b.drop)); if (gone.size) { Object.assign(c, without(c, gone)); if (c.lead && gone.has(c.lead.slug)) c.lead = null; }
  for (const x of A(b.picks)) { let hit = 0; const fix = (q: any) => { if (q.slug !== x.slug) return q; hit++; const n = { ...q, ...x }; if (x.photo === null) delete n.photo; return n; }; if (c.lead) c.lead = fix(c.lead); for (const k of ["free", "museums"]) c[k] = (c[k] ?? []).map(fix); for (const k of ["days", "runs"]) c[k] = (c[k] ?? []).map((z: any) => ({ ...z, picks: z.picks.map(fix) })); if (!hit) throw new Error(`${x.slug} isn't in this story`); }
  for (const x of A(b.add)) { if (x.to === "free" || x.to === "museums") { (c[x.to] ??= []).push(one(x.pick, "list")); continue; } const k = /^(running|last call|starting)/i.test(x.to) ? "runs" : "days"; let z = (c[k] ??= []).find((y: any) => y.heading === x.to); if (!z) c[k].push(z = { heading: x.to, picks: [] }); z.picks.push(one(x.pick, "pick")); }
  const n: any = { ...r, content: c }; for (const k of ["excerpt", "photo", "tags", "social", "notes", "stage", "title", "slug", "publish_at", "checked_note"]) if (b[k] !== undefined) n[k] = b[k];
  return n;
}
async function write(b: any) {
  const r = await find(b), n = await laid(r, b), L = (await listings([n]))[r.city as City], p = problems(n, L), today = clock(new Date()).day;
  if (p.hard.length && r.stage === "ready" && b.stage === undefined) return { ok: false, saved: false, why: "these would stop the story, and it is already on its way out, so nothing was saved", stops_it: p.hard, look_at: p.soft };
  const stage = b.stage ?? (p.hard.length ? r.stage : "ready"), { content, excerpt, photo, tags, social, notes, title, slug, publish_at, checked_note } = n;
  if (stage !== "base") delete content.old;
  await db("PATCH", `roundups?id=eq.${r.id}`, { content, excerpt, photo, tags, social, notes: stage === "ready" && b.notes === undefined && /^Split from/.test(notes ?? "") ? null : notes, title, slug, publish_at, stage, checked_note, checked_on: today, updated_at: new Date().toISOString() });
  await log("written", { id: r.id, story: name(r), what: Object.keys(b).filter((k) => !["action", "id", "city", "part", "starts"].includes(k)), stage });
  return { ok: !p.hard.length, saved: true, id: r.id, story: name(r), stage, picks: picks(content).length, words: words(toHtml(n)), stops_it: p.hard, look_at: p.soft };
}
async function picture(b: any) {
  const r = await fetch(String(b.url), { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/*,*/*" }, signal: AbortSignal.timeout(30000) }), type = (r.headers.get("content-type") ?? "").split(";")[0];
  if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new Error(`could not fetch a picture (${r.status} ${type})`);
  const bytes = new Uint8Array(await r.arrayBuffer()); if (bytes.length > 9_000_000) throw new Error("the picture is over 9 MB");
  const file = String(b.name || "roundup").replace(/\.[a-z]+$/i, "").replace(/[^a-z0-9-]+/gi, "-").slice(0, 80) + "." + type.split("/")[1].replace("jpeg", "jpg"), form = new FormData(); form.append("file", new Blob([bytes], { type }), file); form.append("purpose", "image"); form.append("ref", file);
  const u = await fetch(GHOST + "images/upload/", { method: "POST", headers: { authorization: "Ghost " + (await token()), "accept-version": "v5.0" }, body: form, signal: AbortSignal.timeout(60000) }), d = await u.json().catch(() => ({}));
  if (!u.ok) throw new Error("Ghost: " + (d?.errors?.[0]?.message ?? u.status)); return { ok: true, url: d.images[0].url, bytes: bytes.length, type };
}

// ---------- the old weekly roundups: saved, compared, taken off, deleted ----------
const OLD = /^What to do in (San Francisco|Los Angeles) this week: /, MINE = "title:~^'What to do in San Francisco this week: ',title:~^'What to do in Los Angeles this week: '", ALL = "formats=lexical,html&include=tags,authors,email,newsletter";
const FIELDS = ["title", "slug", "custom_excerpt", "meta_title", "meta_description", "og_title", "og_description", "og_image", "twitter_title", "twitter_description", "twitter_image", "feature_image", "feature_image_alt", "feature_image_caption", "canonical_url", "codeinjection_head", "codeinjection_foot", "custom_template", "visibility", "featured", "email_only", "published_at"];
function differs(p: any, r: any, fields: string[]): string[] {
  const out = fields.filter((f) => JSON.stringify(p[f] ?? null) !== JSON.stringify(r.post[f] ?? null));
  if (p.lexical !== r.lexical) out.push("text"); if ((p.tags ?? []).map((t: any) => t.id).join() !== r.tags.map((t: any) => t.id).join()) out.push("tags"); if ((p.authors ?? []).map((a: any) => a.id).join() !== r.authors.map((a: any) => a.id).join()) out.push("authors");
  return out;
}
const oldOne = async (id: string) => { const p = (await ghost("GET", `posts/${q(id)}/?${ALL}`)).posts[0]; if (!OLD.test(p.title)) throw new Error("not a weekly roundup: " + p.title); return p; };
/** Only the weekly ones that existed before the switch: the new weekday stories have headlines that start the same way. */
const mineToo = async () => new Set((await db("GET", "roundups?ghost_id=not.is.null&select=ghost_id")).map((r: any) => r.ghost_id));
async function weekly(b: any) {
  const page = Number(b.page) || 1, ours = await mineToo(), lim = Math.min(Number(b.limit) || 1, 15);
  if (b.do === "save" || b.do === "check") {
    const d = await ghost("GET", `posts/?filter=${q(`(${MINE})+status:[scheduled,published]`)}&${ALL}&order=published_at%20asc&limit=12&page=${page}`), mine = d.posts.filter((p: any) => OLD.test(p.title) && !ours.has(p.id)), info = { page, pages: d.meta.pagination.pages, total: d.meta.pagination.total };
    if (b.do === "save") {
      if (mine.some((p: any) => !p.lexical || !p.html || !p.published_at)) throw new Error("a story came back without its text or date; nothing saved from this page");
      await db("POST", "roundup_weekly?on_conflict=ghost_id", mine.map((p: any) => { const { lexical, html, tags, authors, ...rest } = p, s = clock(new Date(p.published_at)).day; return { ghost_id: p.id, city: /San Francisco/.test(p.title) ? "sf" : "la", week_start: s, week_end: plus(s, 6), title: p.title, slug: p.slug, excerpt: p.custom_excerpt, photo: p.feature_image, photo_alt: p.feature_image_alt, photo_caption: p.feature_image_caption, lexical, html, tags: (tags ?? []).map((t: any) => ({ id: t.id, slug: t.slug, name: t.name })), authors: (authors ?? []).map((a: any) => ({ id: a.id, slug: a.slug, name: a.name })), newsletter: p.newsletter?.slug ?? null, email_segment: p.email_segment ?? null, was_status: p.status, publish_at: p.published_at, ghost_updated_at: p.updated_at, post: rest, saved_at: new Date().toISOString(), checked_at: null }; }), "resolution=merge-duplicates,return=minimal");
      return { ok: true, ...info, saved: mine.length };
    }
    const rows = await db("GET", `roundup_weekly?ghost_id=in.(${mine.map((p: any) => p.id).join(",")})&select=ghost_id,lexical,html,tags,authors,newsletter,post`), bad: any[] = [], good: string[] = [];
    for (const p of mine) { const r = rows.find((z: any) => z.ghost_id === p.id), x = r ? differs(p, r, [...FIELDS, "status", "updated_at", "email_segment"]) : ["not saved"]; if (r && (p.newsletter?.slug ?? null) !== r.newsletter) x.push("newsletter"); if (r && p.html !== r.html) x.push("html"); if (x.length) bad.push({ title: p.title, differs: x }); else good.push(p.id); }
    if (good.length) await db("PATCH", `roundup_weekly?ghost_id=in.(${good.join(",")})`, { checked_at: new Date().toISOString() });
    return { ok: !bad.length, ...info, same: good.length, bad };
  }
  const del = b.do === "delete", dry = del ? b.dry !== false : b.dry === true, done: string[] = [], refused: any[] = [];
  const rows = await db("GET", `roundup_weekly?was_status=eq.scheduled&checked_at=not.is.null&${del ? "off_schedule_at=not.is.null&deleted_at=is.null" : "off_schedule_at=is.null"}${b.id ? `&ghost_id=eq.${q(b.id)}` : ""}&order=publish_at.desc&limit=${lim}${dry ? `&offset=${Number(b.offset) || 0}` : ""}&select=ghost_id,slug,title,lexical,html,tags,authors,newsletter,post`);
  for (const r of rows) try {
    if (ours.has(r.ghost_id)) throw new Error("that is a new story, not a weekly one");
    const p = await oldOne(r.ghost_id), x = differs(p, r, del ? FIELDS.filter((f) => f !== "published_at") : [...FIELDS, "status", "updated_at", "email_segment"]);
    if (x.length) throw new Error("it no longer matches its saved copy: " + x.join(", "));
    if (del) {
      if (p.status !== "draft") throw new Error("it is " + p.status + ", not a draft"); if (!r.lexical || !r.html || r.html.length < 4000) throw new Error("the saved copy looks incomplete");
      if (!dry) { await ghost("DELETE", `posts/${p.id}/`); let gone = false; try { await ghost("GET", `posts/${p.id}/?fields=id`); } catch (e) { gone = /not found|cannot read/i.test(msg(e)); } if (!gone) throw new Error("Ghost still has it"); await db("PATCH", `roundup_weekly?ghost_id=eq.${p.id}`, { deleted_at: new Date().toISOString() }); }
    } else {
      if (p.status !== "scheduled") throw new Error("it is " + p.status + ", not scheduled");
      if (!dry) { await ghost("PUT", `posts/${p.id}/`, { posts: [{ status: "draft", updated_at: p.updated_at }] }); const a = await oldOne(p.id); if (a.status !== "draft") throw new Error("Ghost still says " + a.status); const y = differs(a, r, FIELDS.filter((f) => f !== "published_at")); await db("PATCH", `roundup_weekly?ghost_id=eq.${p.id}`, { off_schedule_at: new Date().toISOString(), note: y.length ? "after unscheduling, Ghost differs in: " + y.join(", ") : null }); }
    }
    done.push(p.title);
  } catch (e) { refused.push({ title: r.title, why: msg(e) }); if (refused.length > 2) break; }
  return { ok: !refused.length, dry, did: b.do, done: done.length, first: done[0] ?? null, last: done.at(-1) ?? null, refused };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!isService(req)) return json({ error: "service key required" }, 401);
  try {
    const b = await req.json().catch(() => ({})), now = b.now ? new Date(b.now) : new Date(), dry = b.dry === true;
    if (b.action === "tick") return json(await tick(now, dry));
    if (b.action === "weekly") return json(await weekly(b));
    if (b.action === "write") return json(await write(b));
    if (b.action === "upload_image") return json(await picture(b));
    if (b.action === "status") {
      const cfg = await settings(), today = clock(now).day, days = Math.min(Number(b.days) || 50, 400), rows = await db("GET", `roundups?ends=gte.${today}&starts=lte.${plus(today, days)}&order=starts.asc,city.desc&select=*`), all = await report(rows), ready = new Set(rows.filter((r: any) => r.stage !== "base").map((r: any) => `${r.city}:${r.part}:${r.starts}`));
      return json({ ok: true, today, on: cfg.is_on, through: plus(today, days), unfinished: starts(today, days).flatMap((x) => ["sf", "la"].filter((c) => !ready.has(`${c}:${x.part}:${x.day}`)).filter((c) => x.day >= (cfg.first_day?.[c] ?? "")).map((c) => `${c} ${x.part} ${x.day}`)), stories: all });
    }
    if (b.action === "check") { const rows = b.from ? await db("GET", `roundups?starts=gte.${q(b.from)}&starts=lte.${q(b.to ?? b.from)}&order=starts.asc,city.desc&select=*`) : [await find(b)]; return json({ ok: true, stories: await report(rows) }); }
    if (b.action === "render") { const r = await find(b), x = await story(r, (await listings([r]))[r.city as City]); return json({ ok: true, slug: slugOf(r), ...x.s, tags: x.s.tags.map((t) => t.name), when: dueOf(await settings(), r).toISOString(), left_out: x.gone, picks: picks(x.view.content).length, words: words(x.html), html: x.html }); }
    if (b.action === "load") { const r = await find(b); if (r.ghost_id) throw new Error("already in Ghost"); if (r.stage !== "ready") throw new Error("it isn't marked ready"); return json({ ok: true, ...(await load(await settings(), r, (await listings([r]))[r.city as City], now, dry)) }); }
    if (b.action === "sync") { const r = await find(b); if (!r.ghost_id) throw new Error("it isn't in Ghost yet"); return json({ ok: true, ...((await sync(r, (await listings([r]))[r.city as City], dry, b.force === true)) ?? { did: "nothing to send" }) }); }
    return json({ error: "unknown action" }, 400);
  } catch (e) { return json({ ok: false, error: msg(e) }, 400); }
});

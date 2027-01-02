import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { day, look, looks, outside, parties } from "./render.ts";

// Frock Flock, thebolditalic.com/frock-flock/. The looks ("here's a dress we spotted") and the parties are rows in Supabase. They used to
// be Ghost pages, and Saul had those taken out on 2027-01-01. This puts the rows on the page. (It was called Frock Watch until that
// evening. This function, its tables and its hidden tag kept that name; nobody sees it.)
//
//   publish {}   -> draws the page's looks and parties and saves them in Ghost. Any change in the tables calls this by itself.
//   preview {}   -> the same HTML, saved nowhere
//   get {}       -> what is on the page right now
//
// The admin's Frock Flock page (admin.thebolditalic.com/frock-flock, under Content Creation, next to Audit) reads and saves through here too:
//   all {}                  -> every look and party, hidden and taken off included, the words around them, and the last run
//   save { kind, row }      -> checks a look, a party or the words ("page"), writes it down, publishes, and says whether the page has it
//   draw { row }            -> one look as it would be on the page, saved nowhere
//   history { kind, id }    -> how it stood before its last changes
//   emails {}               -> who signed up under "Join the flock"
//   a photo, as a form with "file" and "name" -> puts it in Ghost's files and gives back its address
//
// It saves in the code injection of a hidden Ghost tag, #frock-watch-looks: the looks in its header code, the parties in its footer code.
// The theme prints both (tag-frock-flock.hbs, partials/tbi/fw-night.hbs). Ghost only finds the tag while it is on a published page, so it
// sits on About, next to #site-looks, and this puts it back there if it ever comes off. When there are more looks than the tag can hold,
// the oldest go to the public file site-assets/frock-watch-older.json, and the button "Show more looks" fetches them.
//
// Tables: frock_watch_looks, frock_watch_parties, frock_watch_page (the words around the parties), frock_watch_log (every run),
// frock_watch_history (every row as it stood before each change).
// Notes: claude_runbook, row frock_flock, and MAINTENANCE.md in tbi-events-frontend, "Frock Flock".
// "Verify JWT" is off on purpose: this checks the caller itself. It takes the database's own calls (they carry the secret frock_watch_key from
// Supabase's vault, so nothing here depends on the older service key) and a signed-in admin.

// deno-lint-ignore no-explicit-any
type Any = any;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...cors } });
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/", PAGE = "https://www.thebolditalic.com/frock-flock/", OLDER = "site-assets/frock-watch-older.json";
const TAG = { name: "#frock-watch-looks", slug: "hash-frock-watch-looks", visibility: "internal", description: "The looks and the parties on the Frock Flock page, in this tag's code injection. Written by Supabase, so don't edit it here. Keep this tag on a published page (About) or the site can't read it." };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
class Say extends Error {}   // a message for the person at the admin page

/* ---- who is asking ---- */
async function who(req: Request): Promise<string> {
  const key = req.headers.get("x-frock-key");
  if (key) return (await rest("POST", "rpc/frock_watch_key_ok", { k: key })) === true ? "supabase" : "";
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return "";
  if (SERVICE && tok === SERVICE) return "service key";
  const r = await fetch(URL_ + "/auth/v1/user", { headers: { authorization: "Bearer " + tok, apikey: ANON } });
  const u = r.ok ? await r.json().catch(() => null) : null;
  return u?.id ? String(u.email || u.id) : "";
}

/* ---- the database and Ghost ---- */
async function rest(method: string, path: string, body?: unknown, more: Record<string, string> = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: SERVICE, authorization: "Bearer " + SERVICE, "content-type": "application/json", prefer: "return=representation", ...more }, body: body ? JSON.stringify(body) : undefined });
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
  if (r.status === 204) return {};
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("Ghost: " + (d?.errors?.[0]?.context || d?.errors?.[0]?.message || "HTTP " + r.status)) as Any; e.status = r.status; throw e; }
  return d;
}

/* ---- drawing it ---- */
const state = (): Promise<Any> => rest("POST", "rpc/frock_watch_state", {});
function draw(s: Any) {
  const l = looks(s.looks, `${URL_}/storage/v1/object/public/${OLDER}?v=${s.revision}`), foot = parties(s.page, s.parties, day(Date.now()));
  if (l.html.length > 65000 || foot.length > 65000) throw new Error("that's more than the hidden tag can hold");
  return { head: l.html, foot, older: l.older };
}

/* ---- saving it in Ghost ---- */
async function save(head: string, foot: string) {
  let t: Any = null, wrote = true;
  try { t = (await ghost("GET", `tags/slug/${TAG.slug}/?include=count.posts`)).tags[0]; } catch (e) { if ((e as Any).status !== 404) throw e; }
  if (!t) t = (await ghost("POST", "tags/", { tags: [{ ...TAG, codeinjection_head: head, codeinjection_foot: foot }] })).tags[0];
  else if (t.codeinjection_head === head && (t.codeinjection_foot ?? "") === foot) wrote = false;   // nothing new, so Ghost's copies of the site's pages can stay
  else t = { ...(await ghost("PUT", `tags/${t.id}/`, { tags: [{ codeinjection_head: head, codeinjection_foot: foot, updated_at: t.updated_at }] })).tags[0], count: t.count };
  if (t.codeinjection_head !== head || (t.codeinjection_foot ?? "") !== foot) throw new Error("Ghost kept something else");
  let put = "";
  if (!(t.count?.posts > 0)) {   // not on any page: back onto About
    const p = (await ghost("GET", "pages/slug/about/?include=tags")).pages[0];
    if (!p.tags.some((x: Any) => x.id === t.id)) await ghost("PUT", `pages/${p.id}/`, { pages: [{ updated_at: p.updated_at, tags: [...p.tags.map((x: Any) => ({ id: x.id })), { id: t.id }] }] });
    put = "put the hidden tag on About";
  }
  return { wrote, put };
}
async function publish(why: string) {
  const log: Any = { why, ok: false }; let note: Any = {};
  try {
    for (let i = 1; ; i++) {
      const s = await state(), d = draw(s);
      Object.assign(log, { revision: s.revision, looks: s.looks.length, parties: s.parties.length });
      if (d.older.length) {
        const r = await fetch(`${URL_}/storage/v1/object/${OLDER}`, { method: "POST", headers: { authorization: "Bearer " + SERVICE, apikey: SERVICE, "content-type": "application/json", "cache-control": "max-age=3600", "x-upsert": "true" }, body: JSON.stringify(d.older) });
        if (!r.ok) throw new Error("storage: " + (await r.text()).slice(0, 200));
      }
      try { note = { ...note, ...(await save(d.head, d.foot)), characters: [d.head.length, d.foot.length], in_the_file: d.older.length, tries: i }; }
      catch (e) { if ((e as Any).status === 409 && i < 6) { await sleep(300 * i); continue; } throw e; }   // two saves at once: read again, save again
      if ((await state()).revision === s.revision || i >= 6) {   // somebody changed a row meanwhile: once more
        note.on_the_page = false;
        for (let n = 1; n <= 3 && !note.on_the_page; n++) {   // Ghost needs about a second to let go of the old page
          await sleep(n === 1 ? 1000 : 2000);
          const page = await fetch(`${PAGE}?rev=${s.revision}-${n}`, { headers: { "user-agent": "Mozilla/5.0 (Frock Flock check)" }, signal: AbortSignal.timeout(20000) }).then((r) => r.ok ? r.text() : "").catch(() => "");
          note.on_the_page = page.includes(d.head) && page.includes(d.foot);
        }
        break;
      }
    }
    log.ok = true;
  } catch (e) { note.error = (e as Error).message; }
  log.note = note; await rest("POST", "frock_watch_log", log);
  return log;
}

/* ---- the admin page ---- */
const TABLE: Record<string, string> = { look: "frock_watch_looks", party: "frock_watch_parties", page: "frock_watch_page" };
const SAID: Record<string, string> = { look: "look", party: "party", page: "text" };
async function all() {
  const [l, p, w, log, mail] = await Promise.all([
    rest("GET", "frock_watch_looks?select=*&order=posted_at.desc,id.desc&limit=600"),
    rest("GET", "frock_watch_parties?select=*&order=on_date.asc,id.asc&limit=600"),
    rest("GET", "frock_watch_page?select=*&id=eq.1"),
    rest("GET", "frock_watch_log?select=at,ok,note&order=id.desc&limit=1"),
    rest("GET", "frock_watch_emails?select=id&left_at=is.null&limit=10000"),
  ]);
  return { now: new Date().toISOString(), today: day(Date.now()), looks: l, parties: p, page: w[0], last: log[0] ?? null, emails: mail.length };
}
function text(v: unknown, most: number, what: string, need = true): string {
  const s = String(v ?? "").replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
  if (need && !s) throw new Say(`${what} is empty.`);
  if (s.length > most) throw new Say(`${what} is too long. It has ${s.length.toLocaleString("en-US")} characters, and the most is ${most.toLocaleString("en-US")}.`);
  return s;
}
const oneLine = (v: unknown, most: number, what: string, need = true) => text(v, most, what, need).replace(/\s+/g, " ");
function web(v: unknown, what: string): string {
  let s = String(v ?? "").trim(); if (!s) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  try { const u = new URL(s); if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || /\s/.test(s)) throw 0; } catch { throw new Say(`${what} isn’t a web address: ${String(v).slice(0, 90)}`); }
  return s;
}
const LINK = /\[([^\[\]]+)\]\((https?:\/\/[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)\)/g;   // the same pattern render.ts looks for
function linked(s: string, what: string): string {
  for (const m of s.matchAll(LINK)) { try { if (!new URL(outside(m[2])).hostname.includes(".")) throw 0; } catch { throw new Say(`The link on “${m[1]}” in ${what} isn’t a web address.`); } }
  if (s.replace(LINK, "").includes("](")) throw new Say(`One of the links in ${what} isn’t finished.`);
  return s;
}
const isDay = (d: unknown): d is string => typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
function picture(v: unknown): string {
  const s = String(v ?? "").trim(); if (!s) throw new Say("It needs a photo.");
  if (!/^https:\/\/[^\s]+$/.test(s)) throw new Say("The photo didn’t finish uploading. Try again.");
  return s;
}
const kept = (r: Any) => ({ is_on: r.is_on !== false, removed_at: r.removed_at ? new Date(r.removed_at).toISOString() : null });
const clean: Record<string, (r: Any) => Any> = {
  look(r) {
    const headline = oneLine(r.headline, 160, "The headline"), words = linked(text(r.words, 4000, "The text").replace(/\n{3,}/g, "\n\n"), "the text");
    const buttons = (Array.isArray(r.buttons) ? r.buttons : []).slice(0, 6).map((b: Any) => ({ label: oneLine(b?.label, 80, "A button", false), link: web(b?.link, "A button’s link") })).filter((b: Any) => b.label || b.link);
    for (const b of buttons) { if (!b.link) throw new Say(`The button “${b.label}” needs a link.`); if (!b.label) throw new Say(`The button that goes to ${b.link.slice(0, 60)} needs words.`); }
    const at = r.posted_at ? Date.parse(r.posted_at) : Date.now(); if (isNaN(at) || at < Date.parse("2020-01-01") || at > Date.now() + 3 * 366 * 864e5) throw new Say("Check the date.");
    return { headline, words, buttons, posted_at: r.posted_at ? r.posted_at : new Date(at).toISOString(), photo: picture(r.photo), photo_alt: oneLine(r.photo_alt, 500, "The photo’s description", false) || headline, credit: oneLine(r.credit, 200, "The photo credit", false), credit_on_right: !!r.credit_on_right, ...kept(r) };
  },
  party(r) {
    const name = oneLine(r.name, 120, "The party’s name"); if (!isDay(r.on_date)) throw new Say("The party needs a date.");
    return { name, on_date: r.on_date, link: web(r.link, "The party’s link").replace(/^http:/i, "https:") || null, place: oneLine(r.place, 160, "The place", false) || null, words: linked(oneLine(r.words, 400, "The line about last time", false), "the line about last time") || null, photo: picture(r.photo), photo_alt: oneLine(r.photo_alt, 500, "The photo’s description", false) || name, ...kept(r) };
  },
  page(r) {
    const later = (Array.isArray(r.later) ? r.later : []).slice(0, 12).map((x: Any) => ({ words: linked(oneLine(x?.words, 900, "A sentence", false), "a sentence"), until: x?.until })).filter((x: Any) => x.words);
    for (const x of later) if (!isDay(x.until)) throw new Say(`This sentence needs a last day: “${x.words.slice(0, 60)}…”`);
    return { parties_title: oneLine(r.parties_title, 120, "The title"), parties_line: linked(oneLine(r.parties_line, 300, "The line under the title", false), "the line under the title"), parties_credit: oneLine(r.parties_credit, 200, "The photo credit", false), later };
  },
};
async function keep(b: Any) {
  const kind = String(b.kind), table = TABLE[kind]; if (!table || !b.row || typeof b.row !== "object") throw new Say("Nothing to save.");
  const id = kind === "page" ? 1 : Number(b.row.id) || 0, was = id ? (await rest("GET", `${table}?select=*&id=eq.${id}`))[0] : null;
  if (id && !was) throw new Say(`That ${SAID[kind]} isn’t there anymore. Reload the page.`);
  if (was && b.row.changed_at && b.row.changed_at !== was.changed_at) throw new Say(`This ${SAID[kind]} was changed somewhere else since you opened it. Copy what you wrote, reload the page, and put it in again.`);
  const row = clean[kind]({ ...(was ?? {}), ...b.row });
  const now = was ? await rest("PATCH", `${table}?id=eq.${id}`, row, { "x-frock-quiet": "1" }) : await rest("POST", table, row, { "x-frock-quiet": "1" });
  const published = await publish("the admin page");
  return { ...(await all()), saved: now[0].id, published };
}
const slug = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
async function photo(req: Request) {
  const f = await req.formData().catch(() => null), file = f?.get("file");
  if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/.test(file.type) || !file.size) throw new Say("That photo can’t be used. A JPEG or a PNG works.");
  if (file.size > 15e6) throw new Say("That photo is too big.");
  const name = `frock-flock-${slug(String(f!.get("name") ?? "")) || "photo"}.${file.type === "image/jpeg" ? "jpg" : file.type.slice(6)}`, fd = new FormData();
  fd.append("file", new File([await file.arrayBuffer()], name, { type: file.type })); fd.append("purpose", "image"); fd.append("ref", name);
  const r = await fetch(GHOST + "images/upload/", { method: "POST", headers: { authorization: "Ghost " + (await token()), "accept-version": "v5.0" }, body: fd, signal: AbortSignal.timeout(60000) });
  const d = await r.json().catch(() => ({})); if (!r.ok || !d?.images?.[0]?.url) throw new Error("Ghost didn’t take the photo: " + (d?.errors?.[0]?.message || "HTTP " + r.status));
  return { url: d.images[0].url };
}
function drawOne(r: Any): string {
  try { return look({ address: "look", headline: String(r?.headline ?? ""), posted_at: r?.posted_at || new Date().toISOString(), words: String(r?.words ?? ""), buttons: Array.isArray(r?.buttons) ? r.buttons.map((b: Any) => ({ label: b?.label, link: b?.link ? web(b.link, "A button’s link") : "" })) : [], photo: String(r?.photo || "https://photo.invalid/"), photo_alt: String(r?.photo_alt ?? ""), credit: String(r?.credit ?? ""), credit_on_right: !!r?.credit_on_right }, true); }
  catch (e) { throw e instanceof Say ? e : new Say("One of the links isn’t a web address."); }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const by = await who(req); if (!by) return json({ error: "Sign in first." }, 401);
    if (/^multipart\/form-data/i.test(req.headers.get("content-type") ?? "")) return json(await photo(req));
    const b = await req.json().catch(() => ({}));
    if (b.action === "all") return json(await all());
    if (b.action === "save") return json(await keep(b));
    if (b.action === "draw") return json({ html: drawOne(b.row) });
    if (b.action === "history") return json(TABLE[b.kind] && Number(b.id) ? await rest("GET", `frock_watch_history?select=at,before&what=eq.${TABLE[b.kind]}&row_id=eq.${Number(b.id)}&order=id.desc&limit=15`) : []);
    if (b.action === "emails") return json(await rest("GET", "frock_watch_emails?select=email,signed_up_at&left_at=is.null&order=signed_up_at.desc&limit=10000"));
    if (b.action === "get") return json(await state());
    if (b.action === "preview") return json(draw(await state()));
    if (b.action === "publish") { const r = await publish(String(b.why || by).slice(0, 60)); return json(r, r.ok ? 200 : 500); }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, e instanceof Say ? 400 : 500);
  }
});

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { day, looks, parties } from "./render.ts";

// Frock Watch, thebolditalic.com/frock-watch/. The looks ("here's a dress we spotted") and the parties are rows in Supabase. They used to
// be Ghost pages, and Saul had those taken out on 2027-01-01. This puts the rows on the page.
//
//   publish {}   -> draws the page's looks and parties and saves them in Ghost. Any change in the tables calls this by itself.
//   preview {}   -> the same HTML, saved nowhere
//   get {}       -> what is written down right now
//
// It saves in the code injection of a hidden Ghost tag, #frock-watch-looks: the looks in its header code, the parties in its footer code.
// The theme prints both (tag-frock-watch.hbs, partials/tbi/fw-night.hbs). Ghost only finds the tag while it is on a published page, so it
// sits on About, next to #site-looks, and this puts it back there if it ever comes off. When there are more looks than the tag can hold,
// the oldest go to the public file site-assets/frock-watch-older.json, and the button "Show more looks" fetches them.
//
// Tables: frock_watch_looks, frock_watch_parties, frock_watch_page (the words around the parties), frock_watch_log (every run).
// Notes: claude_runbook, row frock_watch, and MAINTENANCE.md in tbi-events-frontend, "Frock Watch".
// "Verify JWT" is off on purpose: this checks the caller itself. It takes the database's own calls (they carry the secret frock_watch_key from
// Supabase's vault, so nothing here depends on the older service key) and a signed-in admin.

// deno-lint-ignore no-explicit-any
type Any = any;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...cors } });
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/", PAGE = "https://www.thebolditalic.com/frock-watch/", OLDER = "site-assets/frock-watch-older.json";
const TAG = { name: "#frock-watch-looks", slug: "hash-frock-watch-looks", visibility: "internal", description: "The looks and the parties on the Frock Watch page, in this tag's code injection. Written by Supabase, so don't edit it here. Keep this tag on a published page (About) or the site can't read it." };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
        const first = s.looks[0]?.address; await sleep(1200);
        const page = await fetch(PAGE + "?look=" + s.revision, { headers: { "user-agent": "Mozilla/5.0 (Frock Watch check)" }, signal: AbortSignal.timeout(20000) }).then((r) => r.ok ? r.text() : "").catch(() => "");
        note.on_the_page = first ? page.includes(`id="${first}"`) : page.length > 0;
        break;
      }
    }
    log.ok = true;
  } catch (e) { note.error = (e as Error).message; }
  log.note = note; await rest("POST", "frock_watch_log", log);
  return log;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const by = await who(req); if (!by) return json({ error: "Sign in first." }, 401);
    const b = await req.json().catch(() => ({}));
    if (b.action === "get") return json(await state());
    if (b.action === "preview") return json(draw(await state()));
    if (b.action === "publish") { const r = await publish(String(b.why || by).slice(0, 60)); return json(r, r.ok ? 200 : 500); }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

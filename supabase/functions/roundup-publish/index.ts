import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Puts a weekly roundup ("What to do in San Francisco / Los Angeles this week: ...") into Ghost without a browser.
// Used by the monthly roundup task. Service key only. It never emails: Ghost only sends a post to members when a
// newsletter is named on the request, and nothing here ever names one.
//
// POST {action, ...}
//   list                         -> every roundup that is scheduled or published (newest first). Reads all pages since
//                                   2026-12-26; it used to stop at 40, which would have hidden the nearest weeks.
//   upload_image {url, name?}    -> fetches a picture from the web and stores it in Ghost; returns {url}
//   create {post}                -> makes a DRAFT; post = {title, slug, html, custom_excerpt, feature_image,
//                                   feature_image_alt, feature_image_caption, tags:[{name,slug}], authors:[{id}], featured}
//   update_html {id, html}       -> replaces the body of a roundup
//   update_meta {id, ...}        -> changes only what is sent: custom_excerpt, feature_image, feature_image_alt,
//                                   feature_image_caption. Added 2026-12-26 for the monthly recheck of scheduled roundups.
//   schedule {id, publish_at}    -> publish_at is an ISO time, or "now" to publish at once. Web only.
//   get {id}                     -> status, date, tags, email (always null)
//   read {id}                    -> the same, plus the story itself: html, excerpt, feature picture and its caption.
//                                   Works for scheduled and published roundups. Added 2026-12-22 so a run can study
//                                   the earlier roundups before it writes a new one.

const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/";
const ROUNDUP = /^What to do in (San Francisco|Los Angeles) this week: /;
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

function isService(req: Request): boolean {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return false;
  if (tok === (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "-")) return true;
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
async function ghost(method: string, path: string, body?: unknown, form?: FormData) {
  const headers: Record<string, string> = { authorization: "Ghost " + (await token()), "accept-version": "v5.0" };
  if (!form) headers["content-type"] = "application/json";
  const r = await fetch(GHOST + path, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined), signal: AbortSignal.timeout(40000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("ghost: " + (d?.errors?.[0]?.context || d?.errors?.[0]?.message || "HTTP " + r.status));
  return d;
}
const brief = (p: any) => ({ id: p.id, uuid: p.uuid, title: p.title, slug: p.slug, status: p.status, published_at: p.published_at, featured: p.featured,
  email: p.email ?? null, newsletter: p.newsletter ?? null, email_only: p.email_only, tags: (p.tags ?? []).map((t: any) => t.slug), authors: (p.authors ?? []).map((a: any) => a.name),
  preview: "https://www.thebolditalic.com/p/" + p.uuid + "/" });
async function roundup(id: string) {
  const p = (await ghost("GET", `posts/${id}/?include=tags,authors,email,newsletter`)).posts[0];
  if (!ROUNDUP.test(p.title)) throw new Error("not a weekly roundup: " + p.title);
  return p;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!isService(req)) return json({ error: "service key required" }, 401);
  try {
    const b = await req.json();
    if (b.action === "list") {
      const f = encodeURIComponent("title:~'What to do in'+status:[scheduled,published]");
      const all: any[] = [];
      for (let page = 1; page <= 10; page++) {
        const d = await ghost("GET", `posts/?filter=${f}&fields=id,uuid,title,slug,status,published_at&order=published_at%20desc&limit=100&page=${page}`);
        all.push(...d.posts);
        if (!d.meta?.pagination?.next) break;
      }
      return json({ ok: true, posts: all.filter((p: any) => ROUNDUP.test(p.title)) });
    }
    if (b.action === "upload_image") {
      const r = await fetch(String(b.url), { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "image/*,*/*" }, signal: AbortSignal.timeout(30000) });
      const type = (r.headers.get("content-type") ?? "").split(";")[0];
      if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new Error(`could not fetch a picture (${r.status} ${type})`);
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length > 9_000_000) throw new Error("picture is over 9 MB");
      const ext = type.split("/")[1].replace("jpeg", "jpg");
      const name = String(b.name || "roundup").replace(/\.[a-z]+$/i, "").replace(/[^a-z0-9-]+/gi, "-").slice(0, 80) + "." + ext;
      const form = new FormData(); form.append("file", new Blob([bytes], { type }), name); form.append("purpose", "image"); form.append("ref", name);
      const d = await ghost("POST", "images/upload/", undefined, form);
      return json({ ok: true, url: d.images[0].url, bytes: bytes.length, type });
    }
    if (b.action === "create") {
      const p = b.post ?? {};
      if (!ROUNDUP.test(p.title ?? "")) throw new Error("title must start 'What to do in San Francisco this week: ' or 'What to do in Los Angeles this week: '");
      if (!p.slug || !p.html) throw new Error("slug and html are required");
      const dup = await ghost("GET", `posts/?filter=${encodeURIComponent("slug:" + p.slug)}&fields=id,slug,status`);
      if (dup.posts.length) throw new Error("a post with that slug already exists (" + dup.posts[0].status + ")");
      const post = { title: p.title, slug: p.slug, html: p.html, status: "draft", custom_excerpt: p.custom_excerpt, feature_image: p.feature_image, feature_image_alt: p.feature_image_alt,
        feature_image_caption: p.feature_image_caption, tags: p.tags, authors: p.authors, featured: !!p.featured };
      const d = await ghost("POST", "posts/?source=html&include=tags,authors", { posts: [post] });
      return json({ ok: true, post: brief(d.posts[0]) });
    }
    if (b.action === "update_html") {
      const cur = await roundup(b.id);
      if (!b.html) throw new Error("html is required");
      const d = await ghost("PUT", `posts/${b.id}/?source=html&include=tags,authors,email,newsletter`, { posts: [{ html: b.html, updated_at: cur.updated_at }] });
      return json({ ok: true, post: brief(d.posts[0]) });
    }
    if (b.action === "update_meta") {
      const cur = await roundup(b.id);
      const change: Record<string, unknown> = { updated_at: cur.updated_at };
      for (const k of ["custom_excerpt", "feature_image", "feature_image_alt", "feature_image_caption"]) if (typeof b[k] === "string" && b[k]) change[k] = b[k];
      if (Object.keys(change).length < 2) throw new Error("nothing to change: send custom_excerpt, feature_image, feature_image_alt or feature_image_caption");
      const d = await ghost("PUT", `posts/${b.id}/?include=tags,authors,email,newsletter`, { posts: [change] });
      return json({ ok: true, post: brief(d.posts[0]) });
    }
    if (b.action === "schedule") {
      const cur = await roundup(b.id);
      if (cur.status === "published") throw new Error("already published");
      const now = b.publish_at === "now";
      if (!now && !(new Date(b.publish_at).getTime() > Date.now())) throw new Error("publish_at must be a future time, or 'now'");
      const change = now ? { status: "published", email_only: false, updated_at: cur.updated_at }
        : { status: "scheduled", published_at: new Date(b.publish_at).toISOString(), email_only: false, updated_at: cur.updated_at };
      const d = await ghost("PUT", `posts/${b.id}/?include=tags,authors,email,newsletter`, { posts: [change] });
      return json({ ok: true, post: brief(d.posts[0]) });
    }
    if (b.action === "get") return json({ ok: true, post: brief(await roundup(b.id)) });
    if (b.action === "read") {
      const p = (await ghost("GET", `posts/${b.id}/?formats=html&include=tags,authors,email,newsletter`)).posts[0];
      if (!ROUNDUP.test(p.title)) throw new Error("not a weekly roundup: " + p.title);
      return json({ ok: true, post: { ...brief(p), custom_excerpt: p.custom_excerpt ?? null, feature_image: p.feature_image ?? null,
        feature_image_alt: p.feature_image_alt ?? null, feature_image_caption: p.feature_image_caption ?? null, html: p.html ?? "" } });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 400);
  }
});


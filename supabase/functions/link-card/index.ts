// The Bold Italic - Social Automation Suite
// Edge Function: link-card. Says what a link's preview card will show, for the Preview button on the
// admin's Queue & Schedule page (assets/social-preview.js). Signed-in admin only. It reads one page
// and answers; it posts nothing and stores nothing.
//
// POST { url } -> { ok, live, status, host, title, description, image, x, bluesky, story }
//   live         does the address open right now?
//   host         the domain a card prints ("thebolditalic.com", "events.thebolditalic.com")
//   title, description, image   the page's sharing tags (og:), which Facebook, Threads, Substack and
//                LinkedIn cards are drawn from
//   x            { title, image } as X reads them: twitter: tags first
//   bluesky      { title, description } as the bluesky function reads them. That function stops at the
//                first straight quote mark or apostrophe in a tag, so a listing called "New Year's Eve"
//                goes out as "New Year". Story pages write their apostrophes as codes and are fine.
//                barTag below is that same reader. Fix both together, or the preview will be wrong.
//   story        only for a story that isn't out yet: { status, publishes_at }. The card is then built
//                from the story in Ghost, the way Ghost builds the tags (checked on live stories
//                2026-12-26), because the address itself answers "not found" until it publishes.
//
// The page is asked for as TBIBot, the name the bluesky and linkedin functions use. That is what makes
// events.thebolditalic.com answer with the listing's own card instead of the general events page.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const BOT = "Mozilla/5.0 (compatible; TBIBot/1.0; +https://thebolditalic.com)";
const GHOST = "https://the-bold-italic.ghost.io/ghost/api/admin/";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: Object.assign({ "content-type": "application/json" }, cors) });
}
function jwtRole(req: Request): string {
  try {
    const part = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim().split(".")[1];
    let b = part.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))).role || "";
  } catch (_e) { return ""; }
}

// ---- reading a page ----
const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201C", rdquo: "\u201D", hellip: "\u2026" };
function decode(s: string): string {
  return String(s || "").replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : whole;
  });
}
// A tag's value runs to the same quote mark that opened it.
function tag(html: string, name: string): string {
  const val = "(?:\"([^\"]*)\"|'([^']*)')";
  const m = html.match(new RegExp("<meta[^>]+(?:property|name)=[\"']" + name + "[\"'][^>]*?content=" + val, "i"))
    || html.match(new RegExp("<meta[^>]+content=" + val + "[^>]*?(?:property|name)=[\"']" + name + "[\"']", "i"));
  return m ? decode(m[1] !== undefined ? m[1] : m[2]).trim() : "";
}
// The bluesky function's reader (its metaPick), kept as it is there. See the note at the top.
function barTag(html: string, name: string): string {
  const tidy = (s: string) => (s || "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x2F;/g, "/");
  const m = html.match(new RegExp("<meta[^>]+(?:property|name)=[\"']" + name + "[\"'][^>]*content=[\"']([^\"']*)[\"']", "i"))
    || html.match(new RegExp("<meta[^>]+content=[\"']([^\"']*)[\"'][^>]*(?:property|name)=[\"']" + name + "[\"']", "i"));
  return m ? tidy(m[1]) : "";
}
// The sharing tags are all in <head>, so stop reading there. A story page is about 250 KB; its head is a fraction of that.
async function readHead(url: string): Promise<{ status: number; url: string; html: string }> {
  const r = await fetch(url, { headers: { "user-agent": BOT, accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(12000) });
  let html = "";
  if (r.body && /html/i.test(r.headers.get("content-type") || "")) {
    const reader = r.body.getReader(), dec = new TextDecoder();
    while (html.length < 600000 && !/<\/head>/i.test(html.slice(-70000))) {
      const { done, value } = await reader.read();
      if (done) break;
      html += dec.decode(value, { stream: true });
    }
    reader.cancel().catch(() => {});
  } else r.body?.cancel().catch(() => {});
  return { status: r.status, url: r.url || url, html };
}

// ---- a story that isn't out yet ----
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function ghostToken(): Promise<string> {
  const [id, secret] = (Deno.env.get("GHOST_ADMIN_KEY") || "").split(":");
  if (!id || !secret) throw new Error("GHOST_ADMIN_KEY is not set");
  const part = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const now = Math.floor(Date.now() / 1000);
  const data = part({ alg: "HS256", typ: "JWT", kid: id }) + "." + part({ iat: now, exp: now + 300, aud: "/admin/" });
  const raw = Uint8Array.from(secret.match(/../g) || [], (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return data + "." + b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))));
}
// deno-lint-ignore no-explicit-any
async function storyInGhost(slug: string): Promise<any | null> {
  const r = await fetch(GHOST + "posts/slug/" + encodeURIComponent(slug) + "/", {
    headers: { authorization: "Ghost " + (await ghostToken()), "accept-version": "v5.0" }, signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) { r.body?.cancel().catch(() => {}); return null; }
  return (await r.json()).posts?.[0] ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const role = jwtRole(req);
  if (role !== "authenticated" && role !== "service_role") return json({ error: "Unauthorized - admin login required" }, 401);

  const body = await req.json().catch(() => ({}));
  let u: URL;
  try { u = new URL(String(body.url || "").trim()); } catch (_e) { return json({ error: "That isn't a web address." }, 400); }
  // Public web pages only: no bare machine names or numeric addresses.
  if (!/^https?:$/.test(u.protocol) || !/\.(?!\d+$)[a-z0-9-]{2,}$/i.test(u.hostname)) return json({ error: "That isn't a web address." }, 400);

  let page = { status: 0, url: u.href, html: "" }; // 0 = nothing answered
  try { page = await readHead(u.href); } catch (_e) { /* leave it as "nothing answered" */ }
  const live = page.status >= 200 && page.status < 300;
  const host = new URL(live ? page.url : u.href).hostname.replace(/^www\./, "");
  const out = { ok: true, live, status: page.status, host, title: "", description: "", image: "", x: { title: "", image: "" }, bluesky: { title: "", description: "" }, story: null as null | { status: string; publishes_at: string | null } };

  if (live) {
    const h = page.html, plain = decode((h.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "").trim();
    out.title = tag(h, "og:title") || tag(h, "twitter:title") || plain;
    out.description = tag(h, "og:description") || tag(h, "twitter:description") || tag(h, "description");
    out.image = tag(h, "og:image") || tag(h, "twitter:image");
    out.x = { title: tag(h, "twitter:title") || out.title, image: tag(h, "twitter:image") || out.image };
    out.bluesky = { title: barTag(h, "og:title") || barTag(h, "twitter:title") || plain, description: barTag(h, "og:description") || barTag(h, "twitter:description") || barTag(h, "description") };
    return json(out);
  }

  const slug = u.pathname.split("/").filter(Boolean).pop() || "";
  if (page.status === 404 && host === "thebolditalic.com" && slug) {
    try {
      const p = await storyInGhost(slug);
      if (p) {
        out.title = p.og_title || p.meta_title || p.title || "";
        out.description = p.og_description || p.custom_excerpt || p.meta_description || p.excerpt || "";
        out.image = p.og_image || p.feature_image || "";
        out.x = { title: p.twitter_title || p.meta_title || p.title || "", image: p.twitter_image || p.feature_image || out.image };
        out.bluesky = { title: out.title, description: out.description };
        out.story = { status: p.status, publishes_at: p.status === "scheduled" ? p.published_at : null };
      }
    } catch (e) { console.error("link-card: Ghost lookup failed", e); }
  }
  return json(out);
});

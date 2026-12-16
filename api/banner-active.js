// /api/banner-active.js -- Vercel serverless function (MERGED "banners" + "short links" endpoint)
// One function serves the banner endpoints and the tbi.fyi short links, dispatched on ?a:
//   a=active     (default) -- GET  -> up to 10 currently-live banners { banner, banners }
//                (the admin dashboard reads Supabase directly since 2026-12-16; kept for
//                any outside caller)
//   a=click                -- GET ?id=<uuid> -> log click (service key) + 302 redirect
//   a=impression           -- POST { banner_id, session_id, page_url } -> insert + 204
//   a=link                 -- tbi.fyi short link: look up ?p=<slug>, log the click, 302 redirect
// Any request whose host is tbi.fyi is a short link, whatever its query says.
// Original public paths are preserved via vercel.json rewrites:
//   /api/banner-click      -> /api/banner-active?a=click
//   /api/banner-impression -> /api/banner-active?a=impression
//   /api/banner-active     -> (no ?a) defaults to active
//   tbi.fyi/<slug>         -> /api/banner-active?a=link&p=<slug>
// Behavior of each banner branch is identical to the original three functions.
// The short-link branch is the code that used to live in middleware.js (removed 2026-12-14
// because middleware ran, and billed CPU, on every request to the project). vercel.json now
// answers tbi.fyi/, tbi.fyi/donate, file-looking paths and /api on tbi.fyi with plain redirects,
// so only real slugs reach this code.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://scawgrjcjgcmvsimvash.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjYXdncmpjamdjbXZzaW12YXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzAxMDIsImV4cCI6MjA4ODM0NjEwMn0.lmks8ntJPZ0giQEpuH3tSSBllzmOj20oUrb96kBIdh0';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

var BOT_PATTERNS = [
  'bot', 'crawler', 'spider', 'slurp',
  'curl', 'wget', 'python-requests', 'python-urllib', 'java/', 'go-http-client',
  'facebookexternalhit', 'facebot', 'twitterbot', 'linkedinbot', 'slackbot',
  'telegrambot', 'whatsapp', 'discordbot', 'imessage', 'applebot',
  'googlebot', 'bingbot', 'petalbot', 'duckduckbot',
  'embedly', 'pinterest', 'redditbot', 'rogerbot', 'showyoubot',
  'outbrain', 'quora link preview', 'skypeuripreview', 'vkshare',
  'w3c_validator', 'headlesschrome', 'phantomjs', 'puppeteer', 'playwright'
];

function isBotUA(ua) {
  if (!ua) return true;
  ua = ua.toLowerCase();
  for (var i = 0; i < BOT_PATTERNS.length; i++) {
    if (ua.indexOf(BOT_PATTERNS[i]) !== -1) return true;
  }
  return false;
}

function isPrefetchRequest(req) {
  var purpose = (req.headers['purpose'] || req.headers['sec-purpose'] || req.headers['x-purpose'] || '').toLowerCase();
  if (purpose.indexOf('prefetch') !== -1 || purpose.indexOf('prerender') !== -1) return true;
  if ((req.headers['x-moz'] || '').toLowerCase() === 'prefetch') return true;
  return false;
}

// A real banner click navigates FROM one of our pages, so it carries a thebolditalic.com referer.
// Bots/link-followers/scanners hit the redirect URL directly with no (or foreign) referer -- skip those.
function clickRefererHost(req) {
  try { var r = req.headers['referer'] || req.headers['referrer'] || ''; return r ? new URL(r).hostname.toLowerCase() : ''; } catch (e) { return ''; }
}
function isTrustedReferer(req) {
  var h = clickRefererHost(req);
  return h === 'thebolditalic.com' || h.endsWith('.thebolditalic.com');
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  return {};
}

// ---- a=active : up to ten currently-active banners (date-range in force now) ----
async function handleActive(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed. Use GET.' });

  var nowIso = new Date().toISOString();
  var url = SUPABASE_URL + '/rest/v1/banners'
    + '?select=*'
    + '&is_active=eq.true'
    + '&or=(start_at.is.null,start_at.lte.' + encodeURIComponent(nowIso) + ')'
    + '&or=(end_at.is.null,end_at.gte.' + encodeURIComponent(nowIso) + ')'
    + '&order=placement_paragraph.asc,created_at.desc'
    + '&limit=10';

  try {
    var resp = await fetch(url, {
      headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }
    });
    if (!resp.ok) {
      var errText = await resp.text();
      return res.status(500).json({ error: 'Supabase query failed', details: errText });
    }
    var rows = await resp.json();
    var banners = Array.isArray(rows) ? rows : [];
    return res.status(200).json({ banner: banners[0] || null, banners: banners });
  } catch (err) {
    return res.status(500).json({ error: 'Server error: ' + err.message });
  }
}

// ---- a=click : lookup destination, fire-and-forget click log, 302 redirect ----
async function handleClick(req, res) {
  if (req.method !== 'GET') return res.status(405).send('Method not allowed');

  var id = req.query && req.query.id;
  if (!id) return res.status(400).send('Missing id');

  try {
    var lookupUrl = SUPABASE_URL + '/rest/v1/banners?select=destination_url&id=eq.' + encodeURIComponent(id) + '&limit=1';
    var lookupResp = await fetch(lookupUrl, {
      headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }
    });
    if (!lookupResp.ok) return res.status(500).send('Lookup failed');

    var rows = await lookupResp.json();
    var banner = rows && rows[0];
    if (!banner || !banner.destination_url) return res.status(404).send('Banner not found');

    var ua = req.headers['user-agent'] || '';
    var skipLog = isBotUA(ua) || isPrefetchRequest(req) || !isTrustedReferer(req); // must come from a TBI page
    if (SUPABASE_SERVICE_KEY && !skipLog) {
      var refererUrl = req.headers['referer'] || req.headers['referrer'] || '';
      var sessionId = (req.query && req.query.s) || null;
      fetch(SUPABASE_URL + '/rest/v1/banner_clicks', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_SERVICE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_SERVICE_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          banner_id: id,
          session_id: sessionId,
          page_url: refererUrl,
          destination_url: banner.destination_url,
          user_agent: ua
        })
      }).catch(function () { /* swallow */ });
    }

    res.setHeader('Location', banner.destination_url);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(302).end();
  } catch (err) {
    return res.status(500).send('Server error');
  }
}

// ---- a=impression : record a viewable banner impression ----
async function handleImpression(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed. Use POST.' });

  var body = parseBody(req);
  var bannerId = body.banner_id;
  var sessionId = body.session_id;
  var pageUrl = body.page_url || '';
  if (!bannerId || !sessionId) return res.status(400).json({ error: 'Missing banner_id or session_id' });

  var ua = req.headers['user-agent'] || '';
  try {
    var resp = await fetch(SUPABASE_URL + '/rest/v1/banner_impressions', {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ banner_id: bannerId, session_id: sessionId, page_url: pageUrl, user_agent: ua })
    });
    if (!resp.ok) {
      var errText = await resp.text();
      return res.status(500).json({ error: 'Insert failed', details: errText });
    }
    return res.status(204).end();
  } catch (err) {
    return res.status(500).json({ error: 'Server error: ' + err.message });
  }
}

// ============================================================
// tbi.fyi short links (moved here from middleware.js, same rules)
// ============================================================
var SHORT_LINK_HOSTS = { 'tbi.fyi': true, 'www.tbi.fyi': true };
var SHORT_LINK_FALLBACK_URL = 'https://www.thebolditalic.com/';

// Stable, high-traffic short links that skip the live Supabase lookup. `donate` itself is
// answered by a plain redirect in vercel.json (it is pinged around the clock by automated
// traffic); the entry stays here for tbi.fyi/donate/ and other spellings that reach this code.
// If any of these destinations ever change, update them here AND in vercel.json.
var STATIC_LINKS = {
  'donate':         'https://donate.mazloweb.com/donate/the-bold-italic',
  'donate_email':   'https://donate.mazloweb.com/donate/the-bold-italic',
  'donate_website': 'https://donate.mazloweb.com/donate/the-bold-italic'
};

// Slugs whose clicks we do NOT log (`donate` hits are ~90% automated noise).
var NO_LOG_SLUGS = { 'donate': true };

// Same rule as the database CHECK constraint on short_links.slug.
var SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

// Paths that are never looked up as slugs on tbi.fyi; they bounce to the fallback.
var LINK_RESERVED_PREFIXES = ['/api', '/admin', '/queue', '/banners', '/analytics', '/links', '/social', '/news_desk', '/dashboard', '/events'];
var LINK_RESERVED_EXACT = { '/robots.txt': true, '/sitemap.xml': true };

// The short-link bot filter, kept exactly as it was in middleware.js (a longer list than the
// banner one above, and an empty user agent counts as a bot). Changing it changes link stats.
var LINK_BOT_PATTERNS = [
  'facebookexternalhit', 'facebot', 'twitterbot', 'linkedinbot', 'slackbot',
  'telegrambot', 'whatsapp', 'discordbot', 'googlebot', 'bingbot',
  'imessage', 'applebot', 'petalbot', 'embedly', 'quora link preview',
  'showyoubot', 'outbrain', 'pinterest', 'vkshare', 'w3c_validator',
  'redditbot', 'rogerbot', 'summarlybot', 'skypeuripreview',
  'bot', 'crawler', 'spider', 'slurp', 'curl', 'wget',
  'python-requests', 'python-urllib', 'java/', 'go-http-client',
  'duckduckbot', 'headlesschrome', 'phantomjs', 'puppeteer', 'playwright',
  'iframely', 'node-fetch', 'undici', 'okhttp', 'axios', 'python-httpx',
  'ghost', 'signal', 'metainspector', 'opengraph', 'http-link-preview', 'guzzlehttp',
  'google-inspectiontool'
];

function isLinkBotUA(ua) {
  if (!ua) return true;
  ua = ua.toLowerCase();
  for (var i = 0; i < LINK_BOT_PATTERNS.length; i++) {
    if (ua.indexOf(LINK_BOT_PATTERNS[i]) !== -1) return true;
  }
  return false;
}

// Lightweight non-cryptographic hash (djb2). Roughly groups repeat clicks from the same IP
// for stats; never reversed back to an IP.
function hashString(s) {
  if (!s) return '';
  var h = 5381;
  for (var i = 0; i < s.length; i++) {
    h = (((h << 5) + h) + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

function getClientIp(req) {
  var fwd = req.headers['x-forwarded-for'] || '';
  if (fwd) {
    var first = String(fwd).split(',')[0].trim();
    if (first) return first;
  }
  return req.headers['x-real-ip'] || '';
}

// Registrable domain (last two labels, www-stripped).
function regDomain(host) {
  if (!host) return '';
  var parts = host.replace(/^www\./, '').toLowerCase().split('.');
  return parts.slice(-2).join('.');
}

// True when the click's referer is the same site as the destination (donation widgets,
// Partiful link scanners and the like re-pinging their own link). Redirect still happens.
function isSelfReferer(referer, destination) {
  try {
    var r = regDomain(new URL(referer).hostname);
    var d = regDomain(new URL(destination).hostname);
    return !!r && r === d;
  } catch (e) {
    return false;
  }
}

function linkRedirect(res, url) {
  var loc = url;
  try { loc = new URL(url).toString(); } catch (e) { loc = SHORT_LINK_FALLBACK_URL; }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', loc);
  res.statusCode = 302;
  return res.end();
}

async function handleLink(req, res) {
  var raw = req.query && req.query.p;
  if (Array.isArray(raw)) raw = raw[0];
  var slug = String(raw || '').replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();

  if (!slug) return linkRedirect(res, SHORT_LINK_FALLBACK_URL);

  var pathLower = '/' + slug;
  if (LINK_RESERVED_EXACT[pathLower]) return linkRedirect(res, SHORT_LINK_FALLBACK_URL);
  for (var i = 0; i < LINK_RESERVED_PREFIXES.length; i++) {
    var pre = LINK_RESERVED_PREFIXES[i];
    if (pathLower === pre || pathLower.indexOf(pre + '/') === 0) return linkRedirect(res, SHORT_LINK_FALLBACK_URL);
  }

  if (!SLUG_RE.test(slug)) return linkRedirect(res, SHORT_LINK_FALLBACK_URL);

  var destination = STATIC_LINKS[slug] || '';
  try {
    if (!destination) {
      var lookupUrl = SUPABASE_URL + '/rest/v1/short_links'
        + '?slug=eq.' + encodeURIComponent(slug)
        + '&is_active=eq.true'
        + '&select=destination_url'
        + '&limit=1';
      var resp = await fetch(lookupUrl, {
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }
      });
      if (resp.ok) {
        var rows = await resp.json();
        if (rows && rows.length > 0 && rows[0].destination_url) destination = rows[0].destination_url;
      }
    }
  } catch (e) { /* fall through to fallback */ }

  if (!destination) return linkRedirect(res, SHORT_LINK_FALLBACK_URL);

  // Log the click (skip bots, prefetches, self-referrals). Awaited so the row is saved before
  // the redirect; waiting on the database is not billed as CPU. A logging failure never
  // blocks the redirect.
  var ua = req.headers['user-agent'] || '';
  var referer = req.headers['referer'] || '';
  if (!NO_LOG_SLUGS[slug] && !isLinkBotUA(ua) && !isPrefetchRequest(req) && !isSelfReferer(referer, destination)) {
    try {
      await fetch(SUPABASE_URL + '/rest/v1/short_link_clicks', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          slug: slug,
          destination: destination,
          user_agent: ua,
          referer: referer,
          ip_hash: hashString(getClientIp(req))
        })
      });
    } catch (e) { /* never block the redirect on a logging failure */ }
  }

  return linkRedirect(res, destination);
}

module.exports = async function handler(req, res) {
  var host = String(req.headers['x-forwarded-host'] || req.headers['host'] || '').toLowerCase().split(':')[0];
  if (SHORT_LINK_HOSTS[host]) return handleLink(req, res);
  var a = (req.query && req.query.a) || 'active';
  if (a === 'link') return handleLink(req, res);
  if (a === 'click') return handleClick(req, res);
  if (a === 'impression') return handleImpression(req, res);
  return handleActive(req, res);
};

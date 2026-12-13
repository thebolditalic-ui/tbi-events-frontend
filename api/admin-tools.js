// /api/admin-tools.js -- Vercel serverless function (MERGED admin-side helpers, 2026-12-13)
// One function now serves four small endpoints that each used to be their own function, dispatched on ?a:
//   a=fb-invite-log    -- GET ?c=<count>&page=<fb url>&ref=&t= -> log an FB invite run, 302 back to Facebook
//   a=meshy-generate   -- POST { image_base64, name } from a signed-in admin -> store the PNG, start a Meshy task
//   a=meshy-webhook    -- POST ?s=<MESHY_WEBHOOK_SECRET> -> Meshy posts here on status change
//   a=meshy-reconcile  -- GET  ?s=<MESHY_WEBHOOK_SECRET> -> cron fallback for dropped webhooks
// Original public paths are preserved via vercel.json rewrites:
//   /api/fb-invite-log   -> /api/admin-tools?a=fb-invite-log
//   /api/meshy-generate  -> /api/admin-tools?a=meshy-generate
//   /api/meshy-webhook   -> /api/admin-tools?a=meshy-webhook
//   /api/meshy-reconcile -> /api/admin-tools?a=meshy-reconcile
// Behavior of each branch is identical to the original four functions.
// (The old /api/ghost-admin moved to a Supabase Edge Function of the same name; see vercel.json.)
const M = require('./_meshy.js');
const ANON = process.env.SUPABASE_ANON_KEY;

async function validateAuth(req) {
  var token = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return { status: 401, error: 'Missing Authorization header.' };
  try {
    var u = await fetch(M.SUPABASE_URL + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + token, apikey: ANON } });
    if (!u.ok) return { status: 401, error: 'Invalid or expired auth token.' };
    var ud = await u.json(); if (!ud.id) return { status: 401, error: 'Could not verify user.' };
  } catch (e) { return { status: 500, error: 'Auth verification failed: ' + e.message }; }
  return null;
}
function readBody(req) { if (!req.body) return {}; if (typeof req.body === 'object') return req.body; try { return JSON.parse(req.body); } catch (e) { return {}; } }
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://scawgrjcjgcmvsimvash.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjYXdncmpjamdjbXZzaW12YXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzAxMDIsImV4cCI6MjA4ODM0NjEwMn0.lmks8ntJPZ0giQEpuH3tSSBllzmOj20oUrb96kBIdh0';

// ---- a=fb-invite-log : server-side logger for the FB invite bookmarklet ----
// The bookmarklet runs inside facebook.com, whose CSP blocks any direct call to
// Supabase, and some browsers/extensions block third-party calls from our logger
// page too. So at the end of a run the bookmarklet NAVIGATES the tab here and we
// do the insert server-side (unblockable), then 302 back to the Facebook post.
function safeBack(page) {
  try { if (page && /^https?:\/\/([a-z0-9-]+\.)?facebook\.com\//i.test(page)) return page; } catch (e) {}
  return 'https://www.facebook.com/';
}

async function handleFbInviteLog(req, res) {
  var q = req.query || {};
  var back = safeBack(q.page || '');
  var cRaw = q.c;
  var c = parseInt(cRaw, 10);
  var hasCount = (cRaw !== undefined && cRaw !== null && cRaw !== '' && !isNaN(c) && c >= 0);

  if (hasCount) {
    try {
      await fetch(SUPABASE_URL + '/rest/v1/fb_invite_log', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ invited_count: c, page_url: (q.page || null), post_ref: (q.ref || null), post_text: (q.t ? String(q.t).slice(0, 300) : null), note: 'bookmarklet' })
      });
    } catch (e) { /* swallow; still redirect so the user is never stranded */ }
  }

  res.setHeader('Location', back);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(302).end();
}

// ---- a=meshy-generate : operator uploads a flat PNG; we store it, kick off Meshy image-to-3d ----
async function handleMeshyGenerate(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  if (!M.SERVICE) return res.status(500).json({ error: 'SUPABASE_SERVICE_ROLE_KEY not configured.' });
  if (!M.MESHY_KEY) return res.status(500).json({ error: 'MESHY_API_KEY not configured in Vercel.' });
  var authErr = await validateAuth(req); if (authErr) return res.status(authErr.status).json({ error: authErr.error });

  var body = readBody(req);
  var b64 = body.image_base64 || '';
  var name = (body.name || '').toString().slice(0, 120);
  if (!b64) return res.status(400).json({ error: 'image_base64 required (PNG data URI or raw base64).' });
  var comma = b64.indexOf(','); if (b64.slice(0, 5) === 'data:' && comma >= 0) b64 = b64.slice(comma + 1);
  var buf; try { buf = Buffer.from(b64, 'base64'); } catch (e) { return res.status(400).json({ error: 'bad base64' }); }
  if (!buf.length) return res.status(400).json({ error: 'empty image' });

  var genId = require('crypto').randomUUID();
  var pngPath = 'uploads/' + genId + '.png';
  try {
    await M.sbUpload(pngPath, buf, 'image/png');
    var signed = await M.sbSign(pngPath, 3600);
    await M.sbInsert('tov_generations', { id: genId, status: 'queued', name: name || null, source_png_path: pngPath });
    var mk = await M.meshyCreate(signed);
    if (!mk.ok) {
      var emap = { 402: 'Insufficient Meshy credits.', 429: 'Meshy rate limit hit (max 10 queued). Try again shortly.' };
      var msg = emap[mk.status] || ('Meshy error ' + mk.status + ': ' + ((mk.body && mk.body.message) || mk.raw || ''));
      await M.sbUpdate('tov_generations', 'id=eq.' + genId, { status: 'failed', error: msg });
      return res.status(mk.status === 402 || mk.status === 429 ? mk.status : 502).json({ error: msg, gen_id: genId });
    }
    await M.sbUpdate('tov_generations', 'id=eq.' + genId, { meshy_task_id: mk.body.result, status: 'running' });
    return res.status(200).json({ gen_id: genId, meshy_task_id: mk.body.result, status: 'running' });
  } catch (e) {
    try { await M.sbUpdate('tov_generations', 'id=eq.' + genId, { status: 'failed', error: e.message }); } catch (_) {}
    return res.status(500).json({ error: 'Generate failed: ' + e.message, gen_id: genId });
  }
}

// ---- a=meshy-webhook : Meshy posts on status change ----
// We do NOT trust the payload; we read only the task id, then re-GET the task with our own key.
async function handleMeshyWebhook(req, res) {
  var secret = process.env.MESHY_WEBHOOK_SECRET || '';
  if (!secret || !req.query || req.query.s !== secret) return res.status(404).end();
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  if (!M.SERVICE || !M.MESHY_KEY) return res.status(200).json({ ok: false, note: 'env not configured' });
  var body = readBody(req);
  var taskId = body.id || body.result || (body.data && body.data.id) || '';
  if (!taskId) return res.status(200).json({ ok: true, note: 'no task id in payload' });
  try {
    var rows = await M.sbSelect('tov_generations', 'meshy_task_id=eq.' + encodeURIComponent(taskId) + '&select=*');
    var row = rows && rows[0];
    if (!row) return res.status(200).json({ ok: true, note: 'no matching generation' });
    var result = await M.resolveTask(row);
    return res.status(200).json({ ok: true, result: result });
  } catch (e) {
    // still 200 so Meshy keeps delivering; the reconcile cron is the safety net
    return res.status(200).json({ ok: false, error: e.message });
  }
}

// ---- a=meshy-reconcile : cron fallback for dropped webhooks ----
async function handleMeshyReconcile(req, res) {
  var secret = process.env.MESHY_WEBHOOK_SECRET || '';
  if (!secret || !req.query || req.query.s !== secret) return res.status(404).end();
  if (!M.SERVICE || !M.MESHY_KEY) return res.status(500).json({ error: 'env not configured' });
  try {
    var cutoff = new Date(Date.now() - 20 * 60 * 1000).toISOString();
    var stale = await M.sbSelect('tov_generations', 'status=eq.running&created_at=lt.' + encodeURIComponent(cutoff) + '&select=*&order=created_at.asc&limit=25');
    var out = [];
    for (var i = 0; i < stale.length; i++) {
      var row = stale[i];
      if (Date.now() - new Date(row.created_at).getTime() > 6 * 3600 * 1000) {
        await M.sbUpdate('tov_generations', 'id=eq.' + row.id, { status: 'expired', error: 'timed out (no result in 6h)' });
        out.push({ id: row.id, status: 'expired' }); continue;
      }
      try { out.push(Object.assign({ id: row.id }, await M.resolveTask(row))); }
      catch (e) { out.push({ id: row.id, error: e.message }); }
    }
    return res.status(200).json({ checked: stale.length, results: out });
  } catch (e) { return res.status(500).json({ error: e.message }); }
}

module.exports = async function handler(req, res) {
  var a = (req.query && req.query.a) || '';
  if (a === 'fb-invite-log') return handleFbInviteLog(req, res);
  if (a === 'meshy-generate') return handleMeshyGenerate(req, res);
  if (a === 'meshy-webhook') return handleMeshyWebhook(req, res);
  if (a === 'meshy-reconcile') return handleMeshyReconcile(req, res);
  return res.status(404).end();
};

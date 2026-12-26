#!/usr/bin/env node
/* Checks that the Social page's previews tell the truth. It hands posts to copies of the real posting functions, and
   compares what each service would have been sent with what plan() in assets/social-preview.js draws. Every web request
   is answered here by a stand-in, so nothing leaves this computer and nothing can be posted.

       node --experimental-strip-types tools/check-social-preview.js FUNCTIONS [POSTS.json]

   FUNCTIONS   a folder with the live code of dispatch, facebook, instagram, threads, bluesky, buffer, substack and linkedin
               as dispatch.ts, facebook.ts and so on. They live in Supabase, not in this repo.
   POSTS.json  a list of post_queue rows, such as everything queued. A set of awkward made-up posts always runs as well.

   Run it after changing either side. It exits 1 and lists the differences if there are any. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const [dir, list] = process.argv.slice(2);
if (!dir) { console.error('Which folder has the posting functions? See the top of this file.'); process.exit(2); }

/* plan(), out of the page's own script */
const page = { window: {}, document: { addEventListener() {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/social-preview.js'), 'utf8'), page);
const plan = page.window.TBIPreview.plan;

/* the posting functions, with stand-ins for Supabase and every service */
const FUNCTIONS = ['dispatch', 'facebook', 'instagram', 'threads', 'bluesky', 'buffer', 'substack', 'linkedin'], run = {};
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const KEY = 'x.' + b64({ role: 'service_role' }) + '.x', DB = 'https://db.test';
const ENV = { SUPABASE_URL: DB, SUPABASE_SERVICE_ROLE_KEY: KEY, FB_PAGE_ID: '1', IG_USER_ID: '1', THREADS_USER_ID: '1', IG_ACCESS_TOKEN: 'x', THREADS_ACCESS_TOKEN: 'x', BLUESKY_HANDLE: 'x', BLUESKY_APP_PASSWORD: 'x', BUFFER_API_KEY: 'x' };
const SECRETS = { fb_page_access_token: 'x', ig_access_token: 'x', threads_access_token: 'x', substack_sid: 'x', substack_handle: 'x', linkedin_access_token: 'x', linkedin_org_urn: 'urn:li:organization:1' };
const later = setTimeout; globalThis.setTimeout = (f, ms, ...a) => later(f, 0, ...a); // the functions wait between steps
const own = u => { const m = /^https:\/\/wsrv\.nl\/\?url=([^&]+)/.exec(u); return m ? decodeURIComponent(m[1]) : u; }; // the photo behind the resizer
let sent; // what reached the service for the post being checked
const fresh = () => ({ text: '', card: '', photos: [], cover: '', comment: '', story: false });

globalThis.fetch = async function (to, init = {}) {
  const u = String(to), method = init.method || 'GET', posting = method === 'POST';
  const say = (o, status = 200, headers = {}) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers });
  const form = () => Object.fromEntries(new URLSearchParams(init.body)), body = () => JSON.parse(init.body);
  if (u.startsWith(DB + '/functions/v1/')) return run[u.split('/').pop()](new Request(u, init));
  if (u.startsWith(DB)) return say(/social_secrets/.test(u) ? [SECRETS] : posting ? [{ id: 1 }] : []);

  if (u.startsWith('https://graph.facebook.com/')) {
    if (!posting) return say({ id: '1_2', permalink_url: 'x' });
    const f = form();
    if (/\/comments$/.test(u)) sent.comment = f.message;
    else if (/\/photos$/.test(u)) { sent.photos.push(f.url); if (f.published !== 'false') sent.text = f.message || ''; }
    else { sent.text = f.message || ''; sent.card = f.link || ''; }
    return say({ id: '1_2' });
  }
  if (u.startsWith('https://graph.instagram.com/')) {
    if (!posting) return say({ status_code: 'FINISHED', permalink: 'x' });
    const f = form();
    if (f.image_url) sent.photos.push(f.image_url);
    if (f.caption) sent.text = f.caption;
    if (f.media_type === 'STORIES') sent.story = true;
    return say({ id: '1' });
  }
  if (u.startsWith('https://graph.threads.net/')) {
    if (!posting) return say({ status: 'FINISHED', permalink: 'x' });
    const f = form();
    if (f.creation_id) return say({ id: '1' });
    if ((f.text || '').length > 500) return say({ error: { message: 'too long' } }, 400); // the real one turns these away too
    Object.assign(sent, { text: f.text || '', card: f.link_attachment || '', photos: f.image_url ? [own(f.image_url)] : [] });
    return say({ id: '1' });
  }
  if (u.startsWith('https://bsky.social/')) {
    if (/createSession/.test(u)) return say({ accessJwt: 'x', did: 'x', handle: 'x' });
    if (/uploadBlob/.test(u)) return say({ blob: Buffer.from(init.body).toString() }); // a stand-in photo is just its own address
    const r = body().record, e = r.embed || {};
    sent.text = r.text; sent.card = e.external ? e.external.uri : ''; sent.photos = (e.images || []).map(i => i.image);
    return say({ uri: 'x/1' });
  }
  if (u.startsWith('https://api.buffer.com')) {
    const q = body();
    if (/organizations/.test(q.query)) return say({ data: { account: { organizations: [{ id: 1 }] } } });
    if (/channels\(/.test(q.query)) return say({ data: { channels: [{ id: 'x', service: 'twitter' }] } });
    sent.text = q.variables.t; sent.photos = (q.variables.a || []).map(a => a.image.url);
    return say({ data: { createPost: { post: { id: '1' } } } });
  }
  if (u.startsWith('https://substack.com/')) {
    const o = body();
    if (/attachment/.test(u)) { if (o.type === 'link') sent.card = o.url; else sent.photos.push(o.url); return say({ id: '1' }); }
    if (/\/image$/.test(u)) return say({ url: Buffer.from(o.image.split(',')[1], 'base64').toString() });
    sent.text = o.bodyJson.content.map(p => p.content.map(t => t.text).join('')).join('\n\n');
    return say({ id: 1 });
  }
  if (u.startsWith('https://api.linkedin.com/')) {
    if (/initializeUpload/.test(u)) return say({ value: { uploadUrl: 'https://upload.test/', image: 'photo' } });
    const p = body(), c = p.content || {};
    sent.text = p.commentary;
    if (c.article) { sent.card = c.article.source; sent.cover = c.article.thumbnail ? sent.up : ''; }
    if (c.media) sent.photos = [sent.up];
    return say('', 201, { 'x-restli-id': '1' });
  }
  if (u.startsWith('https://upload.test/')) { sent.up = Buffer.from(init.body).toString(); return say(''); }
  if (/wsrv\.nl|\.(jpe?g|png|webp)(\?|$)/.test(u)) return say(own(u), 200, { 'content-type': 'image/jpeg' });
  return say('<title>A page</title><meta property="og:title" content="A page"><meta property="og:image" content="https://page.test/own.jpg">');
};

/* the same facts, worked out from plan() */
function promised(post, ch) {
  const p = plan(post, ch), o = Object.assign(fresh(), { text: p.text, card: p.card, photos: [...p.photos], cover: p.cover, comment: p.comment, story: p.story });
  // X has no field for a link: it goes on the end of the words, and X swaps it for the card.
  if (ch === 'x' && p.card) { if (!p.text.includes(p.card)) o.text = (p.text ? p.text + '\n\n' : '') + p.card; o.card = ''; }
  if (ch === 'linkedin' && p.card && !p.cover) o.cover = 'https://page.test/own.jpg';
  return { ok: !p.fails, o };
}
const plain = (ch, o) => JSON.stringify([ch === 'substack' ? o.text.split(/\n{2,}/).map(t => t.trimEnd()).filter(t => t.trim()).join('\n\n') || ' ' : o.text, o.card.trim(), o.photos, o.cover, o.comment, o.story]);

/* made-up posts that each lean on a rule */
const L = 'https://www.thebolditalic.com/a-story/', pics = n => Array.from({ length: n }, (_, i) => `https://photos.test/${i + 1}.jpg`), long = n => 'fog '.repeat(200).slice(0, n);
const MADE_UP = [
  { text: 'Words.' }, { text: 'Words and a link.', link: L }, { link: L }, { text: 'One\n\ntwo \n\n\nthree', link: L }, { text: 'The link is in the words: ' + L, link: L },
  { text: 'One photo.', image_urls: pics(1) }, { image_urls: pics(1) }, { text: 'Photo and link.', image_urls: pics(1), link: L }, { image_urls: pics(2), link: L }, { text: 'Seven.', image_urls: pics(7), link: L }, { text: 'Eleven.', image_urls: pics(11) },
  { text: long(299), link: L }, { text: long(301), link: L }, { text: long(290), image_urls: pics(1), link: L }, { text: long(501) }, { text: long(490), image_urls: pics(1), link: L },
  { text: 'Card.', image_urls: pics(1), options: { first_comment: ' Read it: ' + L + ' ' } }, { text: 'No link here.', link: L, options: { fb_no_link: true, first_comment: L } }, { link: L, options: { fb_no_link: true } },
  { text: 'Story.', image_urls: pics(3), options: { ig_story: true, images: { instagram_story: ['https://photos.test/tall.jpg'], facebook: ['https://photos.test/fb.jpg'] } } },
  { text: 'Own photos.', image_urls: pics(1), link: L, options: { images: Object.fromEntries(['instagram', 'facebook', 'threads', 'bluesky', 'linkedin', 'x', 'substack'].map(c => [c, [`https://photos.test/${c}.jpg`, `https://photos.test/${c}-2.jpg`]])) } },
  { text: 'Empty lists.', image_urls: [], options: { images: { facebook: [], x: null } } }, { text: 'Video.', video_url: 'https://photos.test/a.mp4' }, {},
].map((p, i) => Object.assign({ id: 'made-up ' + (i + 1), channels: ['facebook', 'instagram', 'threads', 'bluesky', 'x', 'substack', 'linkedin'] }, p));

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'social-'));
  for (const name of FUNCTIONS) {
    const code = fs.readFileSync(path.join(dir, name + '.ts'), 'utf8').replace(/^import \{ createClient \} from .*$/m, 'const createClient = () => ({});');
    globalThis.Deno = { serve: f => { run[name] = f; }, env: { get: k => ENV[k] } };
    fs.writeFileSync(path.join(tmp, name + '.mts'), code); await import(path.join(tmp, name + '.mts'));
  }
  fs.rmSync(tmp, { recursive: true });
  const posts = MADE_UP.concat(list ? JSON.parse(fs.readFileSync(list, 'utf8')) : []); let n = 0, off = 0;
  for (const post of posts) for (const ch of post.channels || []) {
    sent = fresh();
    const r = await run.dispatch(new Request(DB, { method: 'POST', headers: { authorization: 'Bearer ' + KEY }, body: JSON.stringify(Object.assign({}, post, { action: 'post_now', channels: [ch] })) }));
    const d = await r.json(), real = { ok: !!d.ok, o: sent }, says = promised(post, ch); n++;
    if (real.ok === says.ok && (!real.ok || plain(ch, real.o) === plain(ch, says.o))) continue;
    off++; console.log(`\n${post.id}, ${ch}\n  posting code: ${real.ok ? plain(ch, real.o) : 'fails (' + (d.error || JSON.stringify(d.results)) + ')'}\n  preview:      ${says.ok ? plain(ch, says.o) : 'fails (' + plan(post, ch).fails + ')'}`);
  }
  console.log(`${off ? '\n' : ''}${posts.length} posts, ${n} previews checked, ${off} different`);
  process.exit(off ? 1 : 0);
})();

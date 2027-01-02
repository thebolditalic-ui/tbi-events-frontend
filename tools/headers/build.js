#!/usr/bin/env node
/* The header themes: the picture across the top of every public page, and the colors that go with it.
   looks.css and picker.js are the source. looks.json is the schedule that was live at the last build; the pages carry it as a
   fallback and look for a newer one by themselves, so a change in the admin (Site, Headers) never needs a build.

     node tools/headers/build.js                  this repo's pages, then the Los Angeles and the order pages made from them
     node tools/headers/build.js ../tbi-games     the games site's pages
     node tools/headers/build.js --theme FILE     partials/tbi/looks.hbs for the Ghost theme
   Add --fresh to take the schedule that is live right now first, --remove to take the block out of the pages.
   Notes: MAINTENANCE.md, "Header themes". */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..'), args = process.argv.slice(2), has = (a) => args.includes(a);
const FRESH = 'https://scawgrjcjgcmvsimvash.supabase.co/storage/v1/object/public/site-assets/looks.json';
const RE = /<!-- TBI header themes [\s\S]*?<!-- \/TBI header themes -->\n/;
const read = (f) => fs.readFileSync(f, 'utf8');

(async () => {
  const file = path.join(HERE, 'looks.json');
  if (has('--fresh')) { const r = await fetch(FRESH); const t = await r.text(); if (!r.ok || !JSON.parse(t).look) throw new Error('no schedule at ' + FRESH); fs.writeFileSync(file, t.trim() + '\n'); }
  const data = read(file).trim(); JSON.parse(data);
  const css = read(path.join(HERE, 'looks.css')).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  const js = read(path.join(HERE, 'picker.js')).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n').replace('@FRESH@', FRESH).replace('@BAKED@', () => data);
  if (/\{\{/.test(css + js)) throw new Error('two curly brackets in a row would be read as Handlebars by the Ghost theme');

  if (has('--theme')) {
    const out = args[args.indexOf('--theme') + 1];
    fs.writeFileSync(out, `{{!-- TBI header themes: the picture across the top of every page and the colors that go with it (since round 121, 2027-01-01).
      Called only from tbi/hz-none.hbs, in <head>, where the regular header's picture used to be loaded early, so the horoscopes
      and Frock Watch never get one. The schedule is in the hidden tag #site-looks (its code injection); the admin's Headers page
      writes it there, and the tag has to stay on a published page (About) or Ghost can't find it. Made by tools/headers/build.js in
      tbi-events-frontend: change looks.css or picker.js there, not this file. Notes: MAINTENANCE.md, "Header themes". --}}
<style>
${css}
</style>
<script type="application/json" id="tbi-looks-data" data-city="{{> "tbi/editions" part="city"}}">{{#get "tags" filter="slug:hash-site-looks" limit="1" as |s|}}{{#foreach s visibility="all"}}{{{codeinjection_head}}}{{/foreach}}{{/get}}</script>
<script type="text/template" id="tbi-cover-preload">{{> "tbi/editions" part="preload"}}</script>
<script>
${js}
</script>
`);
    return console.log('wrote', out);
  }

  const block = has('--remove') ? '' : `<!-- TBI header themes (since January 2027): the picture across the top and the colors that go with it. The dates and the default are in the
     admin, Site, Headers. Made by tools/headers/build.js in tbi-events-frontend, so don't edit it here. Notes: MAINTENANCE.md. -->
<style>
${css}
</style>
<script>
${js}
</script>
<!-- /TBI header themes -->
`;
  const games = args.find((a) => !a.startsWith('--')), root = games ? path.resolve(games) : ROOT;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.join(dir, e.name)] : []);
  const files = games ? walk(root).filter((f) => read(f).includes('id="header"')).sort() : ['index.html', 'disclosures.html', 'art/the-san-francisco-restaurants-we-all-still-mourn/index.html'].map((f) => path.join(root, f));
  for (const f of files) {
    const t = read(f); if (t.split('</head>').length !== 2) throw new Error('not exactly one </head> in ' + f);
    let n = t.replace(RE, '');
    if (block) n = n.includes('<!-- TBI Happy 2027 ') ? n.replace('<!-- TBI Happy 2027 ', () => block + '<!-- TBI Happy 2027 ') : n.replace('</head>', () => block + '</head>');
    if (n !== t) fs.writeFileSync(f, n);
    console.log(n !== t ? 'changed' : 'same   ', path.relative(root, f));
  }
  if (!games) for (const s of ['build-la.js', 'build-store.js']) console.log(execFileSync('node', [path.join(ROOT, 'tools', s)], { cwd: ROOT, encoding: 'utf8' }).trim());
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });

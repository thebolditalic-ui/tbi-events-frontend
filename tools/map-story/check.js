/* Looks at map stories on the real site, at phone and computer size. Needs Playwright and Chrome.
     node check.js draft <preview id>          one draft: the id in its preview address, thebolditalic.com/p/<id>/
     node check.js live <slug> [<slug> ...]    published stories
   For each: pins drawn, write-ups, photos that loaded, anything wider than the screen, whether the map's note stays in its box,
   whether the photo credit opens on a phone, and script errors. Run it on every map story after any change to the map files. */
const { chromium } = require('playwright');
const [mode, ...ids] = process.argv.slice(2);
const SKIP = /mediavine|google-analytics|googletagmanager|doubleclick|googlesyndication|facebook\.net|supabase\.co|amazon-adsystem|clarity|grow\.me|\/members\/api|events\.thebolditalic|\/ghost\/api/i;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'], proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  let bad = 0;
  for (const id of ids) for (const [w, h] of [[390, 844], [1280, 900]]) {
    const phone = w < 700, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, userAgent: phone ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' : undefined });
    await c.route(SKIP, r => r.abort()); const p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message.slice(0, 140))); p.on('console', m => { if (/tbi-map/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.goto('https://www.thebolditalic.com/' + (mode === 'draft' ? 'p/' : '') + id + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForTimeout(1500);
    if (!await p.evaluate(() => !!(window.tbiMaps && tbiMaps.src))) { console.log(id.slice(0, 46), w, 'no pins on this page'); await c.close(); continue; }
    await p.evaluate(() => document.querySelector('#tbi-map').scrollIntoView()); await p.waitForFunction(() => tbiMaps.drawn, null, { timeout: 25000 }).catch(() => errs.push('map not drawn'));
    const r = await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 110)); } await new Promise(r => setTimeout(r, 2000));
      const im = [...document.querySelectorAll('figure.tbi-mp-photo img')], note = document.querySelector('p.tbi-mp-credit'), box = note && note.closest('.tbi-mp-panel').getBoundingClientRect(), a = note && note.getBoundingClientRect();
      const pill = document.querySelector('figure .tbi-mp-pc'); let credit = ''; if (pill) { pill.click(); credit = pill.closest('figure').classList.contains('is-cap') ? 'opens' : 'STUCK'; document.body.click(); }
      return { pins: tbiMaps.src.pins.length, cards: document.querySelectorAll('.tbi-mp-spot').length, photos: im.length, notLoaded: im.filter(i => !i.complete || !i.naturalWidth).length, wide: document.documentElement.scrollWidth - innerWidth, note: !note || (getComputedStyle(note).position === 'static' && a.bottom <= box.bottom + 1) ? 'in its box' : 'LOOSE', credit };
    });
    const ok = !errs.length && !r.notLoaded && r.wide <= 0 && r.note === 'in its box' && r.credit !== 'STUCK'; if (!ok) bad++;
    console.log(ok ? 'ok ' : 'BAD', id.slice(0, 46), w, JSON.stringify(r), errs.join(' | ')); await c.close();
  }
  console.log('problems:', bad); await b.close();
})();

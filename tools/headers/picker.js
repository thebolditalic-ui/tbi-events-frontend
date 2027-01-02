(function () {
  var d = document, r = d.documentElement, p = location.pathname, HOURS = 6, FRESH = '@FRESH@', baked = @BAKED@,
    tag = d.getElementById('tbi-looks-data'), cover = d.getElementById('tbi-cover-preload'), live, kept, cfg, city = null, on = '', forced = '', m, o;

  /* thebolditalic.com loads the picture of its regular header early, but only when no theme takes its place. */
  function plain() { if (cover) { d.head.insertAdjacentHTML('beforeend', cover.textContent); cover = null; } }
  function read(s) { try { var x = JSON.parse(s); return x && x.look && x.def && x.run && x.base ? x : null; } catch (e) { return null; } }

  /* Horoscopes and Frock Watch have headers of their own. A game or a listing shown inside a story has none. */
  if (/^\/(horoscopes|frock-watch|tag\/frock-watch)(\/|$)/.test(p) || (window.self !== window.top && /^(events|games)\./.test(location.hostname))) return plain();

  /* The schedule comes with the page on thebolditalic.com. The events and games sites carry a copy and look for a newer one every few hours. */
  live = tag && read(tag.textContent);
  if (!live) try { kept = read(localStorage.getItem('tbi-looks')); } catch (e) {}
  cfg = live || (kept && kept.v > baked.v ? kept : baked);

  /* ?look=lion shows a theme ahead of time, in this tab only, until the tab is closed. ?look=off ends it. */
  m = /[?&]look=([a-z0-9-]+)/.exec(location.search);
  try { if (m) sessionStorage.setItem('tbi-look', m[1]); forced = sessionStorage.getItem('tbi-look') || ''; } catch (e) { forced = m ? m[1] : ''; }
  if (forced === 'off') { forced = ''; try { sessionStorage.removeItem('tbi-look'); } catch (e) {} }

  /* Two at once: the one that started later. */
  function which() {
    var now = Date.now() / 1000, bit = city === 'la' ? 2 : 1, best = null;
    if (forced) return forced;
    cfg.run.forEach(function (x) { if (now >= x[0] && now < x[1] && (x[3] & bit) && (!best || x[0] >= best[0])) best = x; });
    return best ? best[2] : cfg.def[city] || '';
  }
  function early(u) { var l = d.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = u; d.head.appendChild(l); }
  function show() {
    var key = which(), k = cfg.look[key] && cfg.look[key][city], s = r.style, u;
    if (key === on) return;
    r.className = r.className.replace(/(^|\s)(tbi-look|look-[\w-]+)(?=\s|$)/g, '');
    on = key;
    if (!k) { if (!key) plain(); return; }
    u = cfg.base + k[0];
    [['d', '-d'], ['w', '-w'], ['m', '-m'], ['logo', '-logo'], ['extra', '-top'], ['t', k[9] & 4 ? '-t' : '-d']].forEach(function (x) { s.setProperty('--lk-' + x[0], 'url("' + u + x[1] + '.webp")'); });
    [['', 1], ['-foot', 2], ['-line', 3], ['-btn', 4], ['-ring', 5], ['-ico', 7], ['-cream', 8]].forEach(function (x) { s.setProperty('--lk' + x[0], k[x[1]]); });
    s.setProperty('--lk-bar', k[6] + 'px'); s.setProperty('--lk-glow', k[7] === k[8] ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.8)');
    r.classList.add('tbi-look', 'look-' + key); if (k[9] & 1) r.classList.add('look-logo'); if (k[9] & 2) r.classList.add('look-extra');
    early(u + (matchMedia('(max-width: 480px)').matches ? '-m' : matchMedia('(min-width: 1441px)').matches ? '-w' : k[9] & 4 && matchMedia('(max-width: 1200px)').matches ? '-t' : '-d') + '.webp'); if (k[9] & 1) early(u + '-logo.webp');
  }
  /* Which city? thebolditalic.com says so at the top of the page. On the other two it's known as soon as the top of the page is there, before it's drawn. */
  function look() {
    var b = d.body, art;
    if (city !== null) return true;
    if (/^\/la(\/|$)/.test(p) || location.hash === '#la' || r.classList.contains('tbi-la')) city = 'la';
    else if (tag && tag.hasAttribute('data-city')) city = tag.getAttribute('data-city').trim();
    else {
      art = b && d.querySelector('body > .body-background');
      if (!b || (!art && d.readyState === 'loading')) return false;
      city = art && art.classList.contains('tbi-edition-cover') ? 'la' : 'sf';
    }
    if (!city) { plain(); return true; }
    show(); setInterval(show, 20000);   /* a page left open changes on time too */
    return true;
  }
  if (!look()) { o = new MutationObserver(function () { if (look()) o.disconnect(); }); o.observe(r, { childList: true, subtree: true }); d.addEventListener('DOMContentLoaded', look); }

  /* While you look at a theme ahead of time: Happy 2027 stays out of the way, and a small button at the bottom ends it. */
  if (forced) {
    new MutationObserver(function () { if (r.classList.contains('ny27')) r.classList.remove('ny27', 'ny27-la'); }).observe(r, { attributes: true, attributeFilter: ['class'] });
    d.addEventListener('DOMContentLoaded', function () {
      var a = d.createElement('a'); a.href = p + '?look=off' + location.hash; a.textContent = 'Header preview. Click to stop'; a.id = 'tbi-look-off';
      a.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483000;padding:10px 16px;border-radius:99px;background:#1E1B1B;color:#FFF3D9;font:600 14px/1.2 system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 12px rgba(0,0,0,.3)'; d.body.appendChild(a);
    });
  }

  if (!live && !(kept && Date.now() - kept.at < HOURS * 36e5)) setTimeout(function () {
    fetch(FRESH).then(function (x) { return x.text(); }).then(function (t) { var x = read(t); if (!x) return; x.at = Date.now(); localStorage.setItem('tbi-looks', JSON.stringify(x)); if (x.v > cfg.v) { cfg = x; if (city) show(); } }).catch(function () {});
  }, 1500);
})();

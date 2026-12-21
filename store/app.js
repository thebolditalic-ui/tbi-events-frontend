/* THE AD STORE. One script, three homes:
     www.thebolditalic.com/advertise/         the menu, the order forms and Talk to Saul. It's a Ghost page that only loads this file.
     www.thebolditalic.com/la-advertise/      the same under the Los Angeles header. Its card says data-city="la", and everything here follows from that.
     events.thebolditalic.com/advertise/...   receipts, fixes, Saul's approve buttons and writers' offers. Those links carry private
                                              keys, so they stay off the main site, where ad and analytics scripts run.
   Everything is drawn in a shadow root, a sealed box the main site's styles can't reach into.
   This is the source. After a change, run: node tools/build-store.js */
(function () {
  'use strict';
  var host = document.getElementById('tbi-store'); if (!host || host.shadowRoot) return;
  var FILES = new URL((document.currentScript && document.currentScript.src) || 'https://events.thebolditalic.com/').origin;      // pictures live next to this file
  var CITY = host.getAttribute('data-city') === 'la' ? 'la' : 'sf';          // which edition this page belongs to
  var HOMES = { sf: host.getAttribute('data-home') || 'https://www.thebolditalic.com/advertise/', la: host.getAttribute('data-home-la') || 'https://www.thebolditalic.com/la-advertise/' }, PRIVATE = host.getAttribute('data-private') || 'https://events.thebolditalic.com/advertise/';
  var API = 'https://scawgrjcjgcmvsimvash.supabase.co/functions/v1/store', IMG = FILES + '/assets/store/', TITLE = document.title;
  if (!document.querySelector('link[data-tbi-store]')) {                     // the italics and the heaviest weight, which the main site doesn't load
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-tbi-store', ''); l.href = 'https://fonts.bunny.net/css?family=playfair-display:400,400i,700,800,800i,900,900i&display=swap'; document.head.appendChild(l);
  }
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + '@@CSS@@' + '</style><div class="tbi"><div id="store">' + '@@MENU@@'.replace(/"\/assets\//g, '"' + FILES + '/assets/') + '</div><div id="flow" class="wrap"><p class="wait">One second.</p></div></div>';
  var flow = root.getElementById('flow'), M = null;                          // M: prices, open dates, maps, call times, how many people
  var $ = function (s, r) { return (r || root).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };

  /* ---------- addresses. At home the pages are #classified, #feature and so on; the private ones are real paths. ---------- */
  var OPEN = { listing: 1, classified: 1, 'photo-story': 1, feature: 1, talk: 1 }, atHome = !/^\/advertise\/+[a-z]/.test(location.pathname), query = new URLSearchParams(location.search);
  if (atHome && CITY === 'sf' && query.get('city') === 'la') return location.replace(HOMES.la + location.hash);       // how the Los Angeles calendar linked here for its first hour
  function here() { if (!atHome) return location.pathname.replace(/^\/advertise\/+|\/+$/g, ''); var x = location.hash.replace(/^#\/?/, ''); return OPEN[x] ? x : ''; }
  var to = function (p) { return (atHome ? '' : HOMES[CITY]) + (p || atHome ? '#' + (p || '') : ''); }, page = here(), menuY = 0, turn = 0;
  /* A private page: receipt, fix, the included classified. city=la puts it under the Los Angeles header. */
  var priv = function (p, key, la) { return PRIVATE + p + '?o=' + encodeURIComponent(key || '') + ((la === undefined ? CITY === 'la' : la) ? '&city=la' : ''); };
  /* Somebody who just followed a link starts in this page's city, whatever an old draft says. A reload keeps what they picked. */
  var landed = atHome && ((window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type || 'navigate') === 'navigate';
  var h = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var usd = function (c) { return '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0 }); };
  var num = function (n) { return Number(n).toLocaleString('en-US'); };
  var STAR = '<svg class="star" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M12 1.5C12.8 8 16 11.2 22.5 12 16 12.8 12.8 16 12 22.5 11.2 16 8 12.8 1.5 12 8 11.2 11.2 8 12 1.5Z" fill="#f4b8a4" stroke="#1e1b1b" stroke-width="1.3" stroke-linejoin="round"/></svg>';

  function api(a, body) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ a: a }, body)) })
      .catch(function () { throw new Error('We couldn’t reach the store. Check your connection and try again.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (r.ok) return d; var e = new Error(d.error || 'Something broke on our end. Try again.'); e.field = d.field; e.status = r.status; throw e; }); });
  }

  /* ---------- dates, written the way the rest of the site writes them ---------- */
  var MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'], DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var noon = function (d) { return new Date(d + 'T12:00:00Z'); }, short = function (d) { var x = noon(d); return MON[x.getUTCMonth()] + ' ' + x.getUTCDate(); }, long = function (d) { return DAY[noon(d).getUTCDay()] + ', ' + short(d); };
  var year = function (d) { return noon(d) - Date.now() > 270 * 864e5 ? ', ' + d.slice(0, 4) : ''; };      // most of a year away: say which year
  function span(a, b) { if (!a) return ''; if (!b || b === a) return short(a) + year(a); var x = noon(a), y = noon(b); return short(a) + ' to ' + (x.getUTCMonth() === y.getUTCMonth() && x.getUTCFullYear() === y.getUTCFullYear() ? y.getUTCDate() : short(b)) + year(b); }
  function clock(t) { if (!t) return ''; var p = t.split(':').map(Number); if (p[0] === 12 && !p[1]) return 'noon'; return (p[0] % 12 || 12) + (p[1] ? ':' + String(p[1]).padStart(2, '0') : '') + (p[0] < 12 ? ' a.m.' : ' p.m.'); }

  /* ---------- the menu: live prices and numbers ---------- */
  function crowd(some) {                                                      // everybody who follows us: "nearly 200,000", then "more than 200,000" once it's true
    var f = M.crowd, n = (some || ['x', 'facebook', 'instagram', 'threads']).reduce(function (a, k) { return a + f[k]; }, 0), round = Math.ceil(n / 50000) * 50000;
    return !some && n < round && n >= round * 0.985 ? 'nearly ' + num(round) : 'more than ' + num(Math.floor(n / 1000) * 1000);
  }
  function fillMenu() {
    var k = function (n) { return num(Math.floor(n / 1000) * 1000); }, f = M.crowd || {}, up = CITY === 'la' ? M.events_la : M.events;      // each edition counts its own calendar
    var x = { subscribers: num(M.subscribers), x: k(f.x), facebook: k(f.facebook), instagram: k(f.instagram), threads: k(f.threads), crowd: crowd(), Crowd: crowd().replace(/^./, function (c) { return c.toUpperCase(); }), views: num(M.views), classified: usd(M.prices.classified), photo: usd(M.prices.photo), feature: usd(M.prices.feature), events: up >= 100 ? num(Math.floor(up / 50) * 50) : '' };
    $$('[data-x]').forEach(function (el) { var v = x[el.getAttribute('data-x')]; if (v) el.textContent = v; });
    $$('[data-if="maps"]').forEach(function (el) { el.hidden = !M.maps.length; });
  }

  /* ---------- form pieces ---------- */
  var V = {}, P = null, step = 'details', order = null, busy = 0;            // V: what's been typed. P: which product. order: the buyer's key
  var gift = null;                                                           // the paid order this classified comes with, when there is one
  var up = null;                                                             // the free listing being made into a classified, when that's what this is
  var DRAFT = 'tbi-store-' + (CITY === 'la' ? 'la-' : ''), KEY = function () { return DRAFT + (gift ? 'ad' : up ? 'up' : P); };
  function save() { if (fix) return; try { sessionStorage.setItem(KEY(), JSON.stringify(V)); } catch (e) {} }      // a fix or a change to an order never becomes the next draft
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY())) || {}; } catch (e) { return {}; } }
  function field(id, label, o) {
    o = o || {}; var v = h(V[id]), at = ' id="' + id + '" data-k="' + id + '"' + (o.more || '') + ' aria-describedby="e-' + id + '"', c;
    if (o.pick) c = '<select' + at + '><option value="">' + (o.none || 'Pick one') + '</option>' + o.pick.map(function (p) { return '<option value="' + h(p.id) + '"' + (V[id] === p.id ? ' selected' : '') + '>' + h(p.name) + '</option>'; }).join('') + '</select>';
    else if (o.rows) c = '<textarea' + at + ' rows="' + o.rows + '">' + v + '</textarea>';
    else c = '<input' + at + ' type="' + (o.type || 'text') + '" value="' + v + '">';
    return '<div class="f ' + (o.w || '') + '" data-f="' + id + '"><label for="' + id + '">' + label + (o.opt ? ' <small>(optional)</small>' : '') + '</label>' + c + (o.help ? '<p class="help" id="h-' + id + '">' + o.help + '</p>' : '') + '<p class="err" id="e-' + id + '" aria-live="polite"></p></div>';
  }
  function group(title, inner, sub, key) { return '<section class="group"' + (key ? ' data-f="' + key + '"' : '') + '><h2>' + title + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '<div class="fields">' + inner + '</div>' + (key ? '<p class="err" id="e-' + key + '" aria-live="polite"></p>' : '') + '</section>'; }
  function radio(name, val, title, right, off) {
    if (off) return '<div class="choice off"><span class="c">' + title + '</span><span class="r">' + right + '</span></div>';
    return '<label class="choice"><input type="radio" name="' + name + '" data-k="' + name + '" value="' + h(val) + '"' + (String(V[name]) === String(val) ? ' checked' : '') + '><span class="c">' + title + '</span><span class="r">' + (right || '') + '</span></label>';
  }
  function seg(k, opts) { return '<div class="seg">' + opts.map(function (o) { return '<button type="button" data-seg="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (V[k] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function slots(list, weekly) {
    if (!list.length) return '<p>Every date is taken right now. <a href="' + to('talk') + '">Ask Saul</a> about the next one.</p>';
    return '<div class="choices">' + list.map(function (s) {
      var sq = ''; for (var i = 0; i < s.spots; i++) sq += '<i' + (i < s.spots - s.left ? ' class="on"' : '') + '></i>';
      return radio('slot', s.id, s.label, weekly ? (s.left ? 'Open' : 'Taken') : s.left ? '<span class="sq" aria-hidden="true">' + sq + '</span>' + s.left + (s.left === 1 ? ' spot left' : ' spots left') : 'Sold out', !s.left);
    }).join('') + '</div>';
  }
  var youGroup = function () { return group('Where do we reach you?', field('you', 'Your name', { w: 'h', more: ' autocomplete="name"' }) + field('email', 'Your email', { w: 'h', type: 'email', more: ' autocomplete="email" inputmode="email"' }) + '<div class="trap" aria-hidden="true"><label>Leave this empty <input data-k="website" tabindex="-1" autocomplete="off"></label></div>'); };
  var pic = function (i) { var p = (V.photos || [])[i]; return p && p.url; };
  function photo1(label) {
    return '<div class="f" data-f="photo"><label for="photo0">' + label + '</label><div class="photo">' + (pic(0) ? '<img src="' + h(pic(0)) + '" alt="Your photo">' : '') + '<span class="pick">' + (pic(0) ? 'Choose another photo' : 'Choose a photo') + '<input type="file" id="photo0" accept="image/*" data-photo="0" aria-describedby="e-photo"></span></div><p class="err" id="e-photo" aria-live="polite"></p></div>';
  }
  function photo3() {
    var out = ''; for (var i = 0; i < 3; i++) out += '<div class="shot"><span class="sqr">' + (pic(i) ? '<img src="' + h(pic(i)) + '" alt="Photo ' + (i + 1) + '">' : '+') + '</span><u>' + (pic(i) ? 'Change' : 'Add a photo') + '</u><input type="file" accept="image/*" data-photo="' + i + '" aria-label="' + (pic(i) ? 'Change photo ' : 'Add photo ') + (i + 1) + '"></div>';
    return '<div class="shots">' + out + '</div>';
  }

  /* ---------- photos: shrunk here, then sent straight to storage ---------- */
  function decode(file) {
    var viaImg = function () { return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(file); i.onload = function () { ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); no(new Error('That file didn’t open. Try a JPEG or PNG.')); }; i.src = u; }); };
    return window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(viaImg) : viaImg();
  }
  /* cap: the most bytes it may weigh. The quality steps down until it fits, so nothing heavy reaches storage or a reader's phone. */
  function shrink(img, edge, square, cap) {
    var w = img.width || img.naturalWidth, ht = img.height || img.naturalHeight, sw = w, sh = ht, sx = 0, sy = 0;
    if (square) { sw = sh = Math.min(w, ht); sx = (w - sw) / 2; sy = (ht - sh) / 2; }
    var k = Math.min(1, edge / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    var steps = [0.86, 0.8, 0.72, 0.64, 0.56, 0.48];
    return new Promise(function (ok, no) {
      (function go(i) { c.toBlob(function (b) {
        if (!b) return no(new Error('That photo didn’t work. Try another one.'));
        if (cap && b.size > cap && i < steps.length - 1) return go(i + 1);
        if (cap && b.size > cap && edge > 500) return shrink(img, Math.round(edge * 0.8), square, cap).then(ok, no);      // still heavy at the lowest quality: make it smaller and go again
        ok({ blob: b, w: c.width, h: c.height });
      }, 'image/jpeg', steps[i]); })(0);
    });
  }
  var KB = 1024, CAP = { page: 450 * KB, square: 150 * KB, story: 1200 * KB };      // a calendar or ad photo, its square cut for the email, a photo-story photo
  function upload(p) {
    return api('upload', { type: 'image/jpeg' }).then(function (d) {
      return fetch(d.put, { method: 'PUT', headers: { 'content-type': 'image/jpeg', 'cache-control': 'max-age=31536000' }, body: p.blob }).then(function (r) { if (!r.ok) throw new Error('That photo didn’t upload. Try it again.'); return { url: d.url, w: p.w, h: p.h }; });
    });
  }
  function choose(i, file) {
    if (!file) return;
    var mine = turn; busy++; said('photo', ''); buttons();
    decode(file).then(function (img) {
      if (Math.min(img.width || img.naturalWidth, img.height || img.naturalHeight) < 300) throw new Error('That one’s too small. Use a photo at least 600 pixels wide.');
      /* A classified also gets a square cut, because that's the shape it takes in the email. */
      return P === 'classified' ? Promise.all([shrink(img, 1600, false, CAP.page).then(upload), shrink(img, 600, true, CAP.square).then(upload)]) : shrink(img, P === 'photo' ? 2200 : 1600, false, P === 'photo' ? CAP.story : CAP.page).then(upload).then(function (x) { return [x]; });
    }).then(function (got) {
      if (mine !== turn) return;                                              // they've gone to another page meanwhile
      V.photos = V.photos || []; if (P === 'classified') V.photos = got; else V.photos[i] = got[0]; save(); busy--; draw(true);
    }).catch(function (e) { if (mine !== turn) return; busy--; buttons(); show('photo', e.message); });     // a photo that won't do gets the box too: it's the one thing a listing can't run without
  }

  /* ---------- previews: the same pieces that really run ---------- */
  var SAMPLE = { classified: IMG + 'show.webp', listing: IMG + 'show.webp', place: IMG + 'front.webp' };
  var COLORS = { 'Music': '#cba6f7', 'Comedy': '#f9e2af', 'Art & Culture': '#5ec49a', 'Food & Drink': '#fab387', 'Festivals': '#f0b8d8', 'Community': '#94e2d5', 'Events': '#cdd6f4', 'LGBTQ+': '#cdd6f4' };
  var or = function (v, d) { return h((v || '').trim() || d); };
  var face = function (i) { return h(pic(i || 0) || (V.kind === 'place' ? SAMPLE.place : SAMPLE[P] || SAMPLE.listing)); };
  var catPill = function () { var c = V.category || 'Events'; return c === 'Events' ? '' : '<span class="pill" style="background:' + (COLORS[c] || '#cdd6f4') + '">' + h(c) + '</span>'; };
  var PICK = '<span class="pill" style="background:#f9e2af">\u2726 Editor’s Pick</span>';
  var place0 = function () { return (V.venue || '').trim() || ((V.address || '').trim() ? '' : 'The place'); };      // their venue; nothing if they gave only an address; a stand-in on an empty form
  function rowPv(pinned) {
    var place = V.kind === 'place', m = place ? (V.address || '').trim() || 'Your address' : [span(V.starts, V.ends) || 'The date', V.time && !V.ends ? clock(V.time) : '', place0()].filter(Boolean).join(' · ');
    return '<div class="row ' + (pinned ? 'pin' : 'alt') + '"><img src="' + face() + '" alt=""><div>' + (place ? '' : catPill()) + (pinned ? PICK : '') + '<p class="t">' + or(V.name, place ? 'Your place' : 'Your event') + '</p><p class="m">' + h(m) + '</p></div>' + (pinned ? '<span class="badge">Sponsored</span>' : '<span class="r">' + h(V.price || '') + '</span>') + '</div>';
  }
  function adBox() {
    var place = V.kind === 'place', meta = place ? or(V.address, 'Your address') : h([span(V.starts, V.ends) || 'The date', V.time && !V.ends ? clock(V.time) : ''].filter(Boolean).join(', ')) + (place0() ? (V.time && !V.ends ? ',' : '') + ' at ' + h(place0() === 'The place' ? 'the place' : place0()) : '');
    return '<div class="ad"><span class="lab">Classified, sponsored</span><div class="in"><img src="' + h(pic(1) || pic(0) || (place ? SAMPLE.place : SAMPLE.classified)) + '" alt=""><div><p class="t">' + or(V.name, place ? 'Your place' : 'Your event') + '</p><p class="m">' + meta + '</p><p class="b">' + or(V.blurb, 'Your forty words.') + '</p><span class="go">' + (place ? 'Take a look' : /^free$/i.test((V.price || '').trim()) ? 'More info' : 'Get tickets') + '</span></div></div></div>';
  }
  var adPv = function () { return '<div class="card mailbox"><p class="from"><b>The Bold Italic</b> to everyone on the list</p><p class="subj" style="margin-bottom:14px">What to do ' + (V.city === 'la' ? '' : 'in San Francisco ') + 'this week</p>' + adBox() + '</div>'; };
  function pagePv() {
    var row = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
    return '<div class="card page"><img class="hero-pic" src="' + face() + '" alt=""><div class="in">' + catPill() + '<p class="t">' + or(V.name, 'Your event') + '</p><dl>' + row('When', h([span(V.starts, V.ends), clock(V.time)].filter(Boolean).join(', ')) || 'The date') + row('Where', h([V.venue, V.address].filter(Boolean).join(', ')) || 'The place') + row('Price', h(V.price)) + '</dl><p class="b">' + or(V.blurb, 'What people should know.') + '</p>' + ((V.link || '').trim() ? '<span class="go">More info &amp; tickets</span>' : '') + '</div></div>';
  }
  function fbPv() {
    var n = or(V.name, 'Your place'), y = (V.opened || '').trim();
    return '<div class="card fb"><div class="top"><img src="' + FILES + '/assets/tbi-mark.png" alt=""><p><b>The Bold Italic</b>Paid partnership with ' + n + '</p></div><p class="say">' + (V.name ? n + (y ? ' opened in ' + h(y) + '.' : '') + ' This is where your story goes. We write it from what you tell us, and you check the facts before anybody sees it.' : 'The Taraval Playhouse was a mattress showroom until 1974, and for the whole first season the audience watched from the floor models.') + '</p><div class="trio"><img src="' + h(pic(0) || IMG + 'front.webp') + '" alt=""><img src="' + h(pic(1) || IMG + 'y1974.webp') + '" alt="" style="object-position:50% 30%"><img src="' + h(pic(2) || IMG + 'show.webp') + '" alt=""></div></div>';
  }
  var MAPSVG = '@@MAPSVG@@';
  function preview() {
    if (P === 'listing') return '<h2 class="ph">On ' + ourCal() + '</h2>' + rowPv() + '<h2 class="ph">On its own page</h2>' + pagePv();
    if (P === 'classified') {
      var m = M.maps.filter(function (x) { return x.id === V.map; })[0];
      return '<h2 class="ph">In the email</h2>' + adPv() + '<h2 class="ph">And pinned to the top of ' + ourCal() + '</h2>' + rowPv(true) + (V.kind === 'place' && V.city !== 'la' && m ? '<h2 class="ph">And on our ' + h(m.name) + ' for a month</h2><div class="mapbox">' + MAPSVG + '<div><p class="t">' + or(V.name, 'Your place') + '</p><p class="m">Sponsored</p></div></div>' : '');
    }
    if (P === 'photo') return '<h2 class="ph">On social media</h2>' + fbPv() + '<h2 class="ph">What you get</h2><ul class="gets"><li><b>A photo story on social media</b>On X, Facebook, Instagram and Threads. A typical one gets about ' + num(M.views) + ' views on Facebook alone.</li><li><b>A classified in our email</b>A photo, forty words and a button. You write it after you pay.</li><li><b>A pinned “editor’s pick” on our calendar</b>Your classified, at the top, for up to a month.</li><li><b>The numbers</b>A week after each one runs.</li></ul>';
    return '<h2 class="ph">On the site</h2><figure class="story" style="margin:0"><div class="pic"><img src="' + IMG + 'show.webp" alt=""></div><div class="box"><p class="paid">Sponsored by ' + or(V.where, 'you') + '</p><p class="t">I Went to a Musical About Street Cleaning and Cried Twice</p><p class="by">Written by a local freelancer</p></div></figure><h2 class="ph">What you get</h2><ul class="gets"><li><b>A polished review on our site</b>500 to 700 words, by a local writer.</li><li><b>Its own email</b>To everyone on our list. We have more than ' + num(M.subscribers) + ' subscribers.</li><li><b>A photo story on social media</b>On X, Facebook, Instagram and Threads. A typical one gets about ' + num(M.views) + ' views on Facebook alone.</li><li><b>A classified in our email</b>A photo, forty words and a button. You write it after you pay.</li><li><b>A pinned “editor’s pick” on our calendar</b>Your classified, at the top, for up to a month.</li><li><b>The story, pinned too</b>At the top of the calendar for two weeks.</li><li><b>Banners</b>On every story we publish, for two weeks.</li><li><b>The numbers</b>A week after it runs.</li></ul>';
  }

  /* ---------- the four order forms ---------- */
  var WORD = {
    listing: ['Regular', 'regular', 'A listing'], classified: ['Italic', 'italic', 'A classified'],
    photo: ['Bold', 'bold', 'A photo story'], feature: ['Bold Italic', 'bolditalic', 'A feature']
  };
  var when2 = function () { return field('starts', 'Date', { type: 'date', w: 's', more: ' min="' + M.today + '"' }) + field('ends', 'Last day', { type: 'date', w: 's', opt: 1, more: ' min="' + (V.starts || M.today) + '"' }) + field('time', 'Start time', { type: 'time', w: 's', opt: 1 }); };
  var count = function () { var n = (V.blurb || '').trim().split(/\s+/).filter(Boolean).length; return { n: n, over: n - 40 }; };
  var ourCal = function (o) { return (o ? o.details.city : V.city) === 'la' ? 'our Los Angeles calendar' : 'our calendar'; };
  var whichCal = function (sub) { return group('Which calendar?', seg('city', [['sf', 'SF Bay Area'], ['la', 'Los Angeles']]), sub); };
  var BIG = { photo: 'photo story', feature: 'feature' }, PHOTO = 'Photo <small class="req">(required)</small>';
  function details(fixing) {
    var ev = V.kind !== 'place', maps = V.city === 'la' ? [] : M.maps;        // the maps are all San Francisco's
    if (P === 'listing') return whichCal() + group('Your event', field('name', 'What’s it called?') + when2() + field('venue', 'What’s the venue name?', { w: 'h', opt: 1 }) + field('address', 'Address', { w: 'h', more: ' placeholder="Street, city" autocomplete="off"' }) + field('category', 'What kind of event is it?', { w: 'h', pick: M.kinds }) + field('price', 'Price', { w: 'h', opt: 1, more: ' placeholder="$25, or Free"' }) + field('link', 'Link for tickets or more info', { opt: 1, help: 'No link? Leave it empty and the listing runs without a button.', more: ' inputmode="url" autocapitalize="off"' }) + field('blurb', 'What should people know?', { rows: 5 }) + photo1(PHOTO));
    if (P === 'classified' && up) return upIntro()
      + group('Your ad', field('blurb', 'Forty words', { rows: 5, help: ' ' }) + field('link', 'Link for the button', { more: ' inputmode="url" autocapitalize="off"' }) + photo1(PHOTO), 'The email has room for forty words and one button.')
      + group('Pick your email', slots(M.emails), 'Three classifieds to an email. When they’re gone, they’re gone.', 'slot');
    if (P === 'classified') return (fixing ? '' : group('What are you advertising?', seg('kind', [['event', 'An event'], ['place', 'A place']]))) + whichCal('That’s where we pin it. The email goes to everyone.')
      + group('Your ad', field('name', ev ? 'Name of the event' : 'Name of the place') + (ev ? when2() + field('venue', 'What’s the venue name?', { w: 'h', opt: 1 }) + field('address', 'Address', { w: 'h', more: ' placeholder="Street, city" autocomplete="off"' }) + field('category', 'What kind of event is it?', { w: 'h', pick: M.kinds }) + field('price', 'Price', { w: 'h', opt: 1, more: ' placeholder="$25, or Free"' }) : field('address', 'Address', { w: maps.length ? 'h' : '' }) + (maps.length ? field('map', 'Put it on a map too?', { w: 'h', pick: maps, opt: 1, none: 'No map' }) : ''))
        + field('blurb', 'Forty words', { rows: 5, help: ' ' }) + field('link', 'Link for the button', { more: ' inputmode="url" autocapitalize="off"' }) + photo1(PHOTO))
      + (fixing ? '' : group('Pick your email', slots(M.emails), 'Three classifieds to an email. When they’re gone, they’re gone.', 'slot'));
    if (P === 'photo') return group('Your place', field('name', 'What’s it called?') + field('address', 'Address', { w: 'h' }) + field('opened', 'Year it opened', { w: 's', opt: 1, more: ' inputmode="numeric"' }) + field('story', 'Tell us the good parts', { rows: 7, help: 'Old stories, loyal regulars, the strange thing on the wall. We’ll do the writing.' }))
      + group('Three photos', photo3(), 'Yours to use, please. An old one is worth ten new ones.', 'photo') + group('Your Facebook page', field('page', 'So we can tag you as the paid partner', { opt: 1 }))
      + (fixing ? '' : group('Pick a week', slots(M.weeks, true), 'We only run one a week.', 'slot'));
    return group('What should we come see?', field('name', 'The show, the opening, the dinner, the thing') + field('where', 'Where?'))
      + group('When can we come?', field('d1', 'First choice', { type: 'date', w: 'h', more: ' min="' + M.visitFrom + '"' }) + field('t1', 'Time', { type: 'time', w: 'h' }) + field('d2', 'Second choice', { type: 'date', w: 'h', more: ' min="' + M.visitFrom + '"' }) + field('t2', 'Time', { type: 'time', w: 'h' }) + field('ask', 'Who should our writer ask for?') + field('notes', 'Anything they should know?', { rows: 3, opt: 1 }), 'Give us two dates. We’ll confirm one within three business days, or you get your money back.')
      + (fixing ? '' : group('Send a photographer too?', '<label class="choice"><input type="checkbox" data-k="photographer"' + (V.photographer ? ' checked' : '') + '><span class="c">Yes, send one</span><span class="r">' + usd(M.prices.photographer) + ' more</span></label>', 'You can use the photos afterward. Otherwise, send us yours.'))
      + (V.photographer ? '' : group('Your photos', photo3(), 'Three is plenty. You can also send them later.', 'photo'));
  }
  /* What the listing's owner gets for the money, and the listing itself, exactly as they sent it. */
  function upIntro() {
    var o = up, d = o.details, row = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; }, pic0 = (o.photos[0] || {}).url;
    return '<section class="group"><h2>What ' + usd(M.prices.classified) + ' gets you</h2><ul class="gets">'
      + '<li><b>A classified in our email newsletter</b>A photo, forty words and a button, sent to more than ' + num(M.subscribers) + ' subscribers.</li>'
      + '<li><b>A pinned “editor’s pick” on ' + ourCal(o) + '</b>At the top of the calendar from the day the email goes out until your event is over, for up to a month.</li>'
      + '<li><b>The numbers</b>A week after it runs, we send you how it did.</li></ul></section>'
      + '<section class="group"><h2>Your event, as you sent it</h2><p class="sub">We use the same name, date, place and photo. You can change any of it after you book.</p>'
      + '<div class="card page sent">' + (pic0 ? '<img class="hero-pic" src="' + h(pic0) + '" alt="">' : '') + '<div class="in"><p class="t">' + h(o.title) + '</p><dl>' + row('When', h([span(d.starts, d.ends), clock(d.time)].filter(Boolean).join(', '))) + row('Where', h([d.venue, d.address].filter(Boolean).join(', '))) + row('Price', h(d.price)) + '</dl><p class="b">' + h(d.blurb) + '</p></div></div></section>';
  }
  var total = function () { return M.prices[P] + (P === 'feature' && V.photographer ? M.prices.photographer : 0); };
  var picked = function () { return (P === 'photo' ? M.weeks : M.emails).filter(function (s) { return String(s.id) === String(V.slot); })[0]; };
  var mapName = function () { return V.city === 'la' ? '' : (M.maps.filter(function (x) { return x.id === V.map; })[0] || {}).name || ''; };
  function summary() {
    var r = [[WORD[P][2], h(V.name)]], s = picked();
    if (s) r.push(['Runs', h(s.label)]);
    if (P === 'classified') r.push(['Then', 'Pinned to ' + ourCal() + (V.kind === 'place' ? ' for a month' : ', up to a month') + (V.kind === 'place' && mapName() ? ', and on the ' + h(mapName()) : '')]);
    if (P === 'photo') r.push(['Also', 'A classified in our email, pinned on our calendar']);
    if (P === 'feature') r.push(['Also', 'A photo story and a pinned classified'], ['First choice', long(V.d1) + ', ' + clock(V.t1)], ['Second choice', long(V.d2) + ', ' + clock(V.t2)], ['Photographer', V.photographer ? 'Yes, ' + usd(M.prices.photographer) : 'No']);
    return '<div class="sum"><h2>Your order</h2><dl>' + r.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '<div class="total"><dt>Total</dt><dd>' + usd(total()) + '</dd></div></dl></div><p style="margin-top:14px"><button type="button" class="btn line" data-go="details">Change something</button></p>';
  }
  function payStep() {
    var s = picked(), inv = s ? s.invoice : P !== 'feature' || (noon(V.d1) - noon(M.today)) / 864e5 >= 9;
    if (!inv && V.pay === 'invoice') V.pay = 'card';
    return '<section class="group" data-f="pay"><h2>How do you want to pay?</h2><div class="choices">' + radio('pay', 'card', 'Card, Apple Pay or Google Pay') + (inv ? radio('pay', 'invoice', 'Send me an invoice') : '') + '</div><p class="err" id="e-pay" aria-live="polite"></p></section>'
      + '<button type="button" class="btn ink" data-send>' + (V.pay === 'invoice' ? 'Send the invoice' : 'Pay ' + usd(total())) + '</button><p class="fine">' + (V.pay === 'invoice' ? 'We’ll email it to ' + h(V.email) + ' and hold your spot while you pay.' : 'You’ll finish on Stripe’s checkout page. We never see your card number. If we turn your ad down, you get all of it back.') + '</p>';
  }
  function titleBar(sub, withSteps) {
    var w = WORD[P], n = step === 'pay' ? 2 : 1;
    return '<a class="back" href="' + (up ? h(priv('order', query.get('o'))) + '">Back to your listing' : gift || (fix && fix.own) ? h(priv('order', query.get('o'))) + '">Back to your order' : to('') + '">Back to the menu') + '</a><div class="title"><h1><span class="big ' + w[1] + '">' + w[0] + '</span> <span class="sub">' + sub + '</span></h1>' + (withSteps ? '<ol class="steps" aria-label="Steps">' + ['Details', 'Pay', 'Booked'].map(function (x, i) { return '<li' + (i + 1 === n ? ' aria-current="step"' : '') + '>' + (i + 1) + '. ' + x + '</li>'; }).join('') + '</ol>' : '') + '</div>';
  }
  var fix = null;                                                             // the order being fixed, when Saul asked for a change. fix.own: the buyer is changing it on their own
  function top() { var y = host.getBoundingClientRect().top + window.scrollY - 12; if (window.scrollY > y || !atHome) window.scrollTo(0, atHome ? y : 0); }
  function draw(keep) {
    var y = window.scrollY, free = P === 'listing' || !!gift, sub = WORD[P][2] + ', ' + (gift ? 'included with your ' + BIG[gift.product] : M.prices[P] ? usd(M.prices[P]) : 'free');
    var own = fix && fix.own, live = own && (fix.status === 'approved' || fix.status === 'done');
    var cta = own ? '<div class="btns"><button type="button" class="btn ink" data-send>Save changes</button>' + moreBtns(fix, 'details') + '</div><p class="fine">' + (live ? 'We already approved this one, so Saul reads your changes before they go up. Until he has, the version he approved stays ' + (P === 'listing' ? 'on the calendar.' : 'where it is, and your spot is still yours.') : 'We haven’t read it yet, so your changes go straight in.') + '</p>'
      : fix ? '<button type="button" class="btn ink" data-send>Send it back</button>' : free ? '<button type="button" class="btn ink" data-send>Send it in</button><p class="fine">' + (gift ? 'There’s nothing to pay. We read every ad before it goes out.' : 'We read every one before it goes up.') + '</p>' : '<button type="button" class="btn ink" data-go="pay">Continue to payment' + (P === 'feature' ? ', ' + usd(total()) : '') + '</button>';
    flow.innerHTML = titleBar(own ? 'Your ' + NOUN[P] : fix ? 'Fix your ' + WORD[P][2].replace(/^An? /, '') : sub, !free && !fix) + (fix && fix.note ? '<p class="note"><b>Saul’s note</b>' + h(fix.note) + '</p>' : '') + '<p class="oops" id="oops" role="alert"></p>'
      + (step === 'pay' ? '<div class="cols"><div>' + payStep() + '</div><aside>' + summary() + '</aside></div>' : '<form class="cols" novalidate><div>' + (own ? orderBox(fix) : '') + details(!!fix) + ((fix && !own) || gift || up || (own && fix.from) ? '' : youGroup()) + cta + '</div><aside class="stick" id="preview">' + preview() + '</aside></form>');
    words(); buttons(); if (keep) window.scrollTo(0, y); else top();
  }
  function words() { var el = $('#h-blurb'); if (!el || P !== 'classified') return; var c = count(); el.textContent = c.over > 0 ? c.n + ' words. Cut ' + c.over + ' to continue.' : c.n + ' of 40 words'; el.classList.toggle('over', c.over > 0); }
  function buttons() { $$('[data-send],[data-go="pay"]').forEach(function (b) { b.disabled = busy > 0; if (busy > 0) { if (!b.dataset.was) b.dataset.was = b.textContent; b.textContent = 'One second…'; } else if (b.dataset.was) { b.textContent = b.dataset.was; delete b.dataset.was; } }); }
  function said(k, msg) { var e = $('#e-' + k); if (!e) return false; e.textContent = msg; var f = e.closest('[data-f]'); if (f) f.classList.toggle('bad', !!msg); return true; }
  /* The "not yet" box. Everything that's wrong, in one place they can't miss; closing it takes them to the first thing to fix. */
  function notYet(lead, list, then) {
    var d = $('#stop'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'stop'; d.className = 'stop'; d.setAttribute('aria-labelledby', 'stop-t');
    d.innerHTML = '<h2 id="stop-t">Not quite yet</h2><p>' + h(lead) + '</p>' + (list.length ? '<ul>' + list.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : '') + '<button type="button" class="btn ink" data-close>OK</button>';
    if (!d.showModal) { if (then) then(); return; }                           // a very old browser: the notes on the form have to do
    flow.appendChild(d);
    d.addEventListener('close', function () { d.remove(); if (then) then(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.showModal();
  }
  function show(k, msg, list) {                                               // puts a message where it belongs, says it out loud, and takes the person there
    if (step === 'pay' && k && k !== 'pay') { step = 'details'; draw(); }
    var found = !!k && said(k, msg), o = $('#oops'); if (!found && o) o.textContent = msg;
    notYet(list ? (list.length === 1 ? 'One thing is missing:' : 'A few things are missing:') : msg, list || [], function () {
      if (!found) { if (o) o.scrollIntoView({ block: 'center' }); return; }
      var box = $('#e-' + k).closest('[data-f]'), i = box && $('input,select,textarea', box); (box || $('#e-' + k)).scrollIntoView({ block: 'center' }); if (i && i.type !== 'file') i.focus({ preventScroll: true });
    });
  }
  function check() {                                                          // the store checks everything again; this saves a trip and names all of it at once
    var ev = [['name', 'What’s it called?', 'What it’s called'], ['starts', 'When is it?', 'The date'], ['address', 'What’s the address?', 'The address'], ['category', 'What kind of event is it?', 'What kind of event it is']];
    var ad = [['blurb', 'Write your ad. You get forty words.', 'Your forty words'], ['link', 'Where should the button go?', 'A link for the button'], ['photo', 'Add a photo.', 'A photo'], ['slot', 'Pick an email.', 'Which email it runs in']];
    var need = { listing: ev.concat([['blurb', 'Tell people what it is.', 'A description'], ['photo', 'Add a photo.', 'A photo']]),
      classified: V.kind === 'place' ? [['name', 'What’s it called?', 'What it’s called'], ['address', 'What’s the address?', 'The address']].concat(ad) : ev.concat(ad),
      photo: [['name', 'What’s it called?', 'What it’s called'], ['address', 'What’s the address?', 'The address'], ['story', 'Tell us the good parts.', 'The good parts'], ['photo', 'We need three photos.', 'Three photos'], ['slot', 'Pick a week.', 'Which week it runs']],
      feature: [['name', 'What should we come see?', 'What we should come see'], ['where', 'Where is it?', 'Where it is'], ['d1', 'Pick a date.', 'A first-choice date'], ['t1', 'What time?', 'A first-choice time'], ['d2', 'Pick a date.', 'A second-choice date'], ['t2', 'What time?', 'A second-choice time'], ['ask', 'Who should our writer ask for?', 'Who our writer should ask for']] }[P].concat((fix && !(fix.own && !fix.from)) || gift ? [] : [['you', 'What’s your name?', 'Your name'], ['email', 'We need an email address.', 'Your email']]);
    $$('.err').forEach(function (e) { e.textContent = ''; }); $$('.bad').forEach(function (e) { e.classList.remove('bad'); });
    var miss = need.filter(function (n) { var k = n[0]; return k === 'photo' ? (V.photos || []).filter(Boolean).length < (P === 'photo' ? 3 : 1) : k === 'slot' ? !fix && !picked() : !String(V[k] || '').trim(); });
    if (miss.length) { miss.slice(1).forEach(function (n) { said(n[0], n[1]); }); show(miss[0][0], miss[0][1], miss.map(function (n) { return n[2]; })); return false; }
    if (P === 'classified' && count().over > 0) { show('blurb', 'That’s ' + count().n + ' words. Cut ' + count().over + '.'); return false; }
    return true;
  }
  function send() {
    if (busy) return;
    var mine = turn; busy++; buttons(); var o = $('#oops'); if (o) o.textContent = '';
    var body = Object.assign({}, V, { product: P, photos: (V.photos || []).filter(Boolean), o: fix ? query.get('o') : gift ? undefined : order, with: gift ? query.get('o') : undefined });
    api(fix ? (fix.own ? 'edit' : 'fix') : 'order', body).then(function (d) {
      if (mine !== turn) return;
      if (fix && fix.own) {
        var k = query.get('o'), btns = '<a class="btn ink" href="' + h(priv('order', k)) + '">Back to your order</a><a class="btn line" href="' + h(priv('details', k)) + '">View order details</a>';
        done('Saved.', d.review ? 'Saul reads changes before they go up. Until he has, the version he approved stays ' + (P === 'listing' ? 'on the calendar.' : 'where it is, and your spot' + (fix.run ? ' in the ' + h(fix.run.replace(/^Week of/, 'week of')) + (P === 'photo' ? '' : ' email') : '') + ' is still yours.') : 'Your changes are in.', [], btns); busy = 0; return;
      }
      if (fix) { done('Thank you.', 'Saul will take another look. Your spot is still yours.', []); busy = 0; return; }
      if (d.go) { order = d.o; V.o = d.o; save(); location.href = d.go; return; }
      try { sessionStorage.removeItem(KEY()); } catch (e) {}
      location.href = priv('order', d.o, V.city === 'la');
    }).catch(function (e) {
      if (mine !== turn) return;
      busy--; buttons();
      if (e.field === 'slot') menu(true).then(function () { step = 'details'; V.slot = ''; draw(); show('slot', e.message); }); else show(e.field, e.message);
    });
  }
  flow.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k'); if (!k) return;
    V[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (P) save();
    if (k === 'photographer' || k === 'pay') { draw(true); var i = $('input[data-k="' + k + '"]' + (k === 'pay' ? ':checked' : '')); if (i) i.focus({ preventScroll: true }); return; }
    said(k, '');
    if (k === 'starts' && $('#ends')) $('#ends').min = V.starts || M.today;
    if (k === 'blurb') words();
    var p = $('#preview'); if (p) p.innerHTML = preview();
  });
  flow.addEventListener('change', function (e) { var i = e.target.getAttribute('data-photo'); if (i !== null) choose(Number(i), e.target.files[0]); });
  flow.addEventListener('submit', function (e) { e.preventDefault(); });
  flow.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !flow.contains(b)) return;
    if (b.hasAttribute('data-seg')) { V[b.getAttribute('data-seg')] = b.getAttribute('data-v'); if (P) { save(); draw(true); } else talkDraw(true); return; }
    var go = b.getAttribute('data-go'); if (go === 'pay') { if (check()) { step = 'pay'; V.pay = V.pay || 'card'; draw(); history.pushState({ step: 'pay' }, ''); } return; }
    if (go === 'details') { if (history.state && history.state.step === 'pay') history.back(); else { step = 'details'; draw(); } return; }
    if (b.hasAttribute('data-send') && P) { if (step === 'pay' || check()) send(); }
  });
  window.addEventListener('popstate', function (e) { if (here() !== page) return open(here(), true); if (P && step === 'pay' && !(e.state && e.state.step === 'pay')) { step = 'details'; draw(); } else if (P && e.state && e.state.step === 'pay') { step = 'pay'; draw(); } });

  /* ---------- after the order ---------- */
  var tail = '';                                                              // an order's own buttons, which orderPage puts after "Back to the menu"
  function done(title, intro, items, after) {
    document.title = title.replace(/\.$/, '') + ' — The Bold Italic';
    flow.innerHTML = '<div class="done"><h1>' + title + STAR + '</h1><p class="intro">' + intro + '</p>' + (items.length ? '<ol>' + items.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol>' : '') + '<div class="btns">' + (after || '') + '<a class="btn ' + (after ? 'line' : '') + '" href="' + to('') + '">Back to the menu</a>' + tail + '</div></div>'; tail = ''; top();
  }
  /* Every order has a details page; a paid one has a receipt. here: the page we're on, so it doesn't offer itself. */
  function moreBtns(o, here) {
    var k = query.get('o'), out = '';
    if (here !== 'details' && ['pending', 'expired'].indexOf(o.status) < 0) out += '<a class="btn line" href="' + h(priv('details', k)) + '">View order details</a>';
    if (here !== 'receipt' && o.paid_on && o.cents > 0) out += '<a class="btn line" href="' + h(priv('receipt', k)) + '">Print receipt</a>';
    return out;
  }
  var lower = function (s) { return s.replace(/^Week/, 'the week'); };
  var pinLine = function (o) { return ' It goes to the top of ' + ourCal(o) + ' too, as a pinned editor’s pick, and stays there ' + (o.kind === 'place' ? 'for a month.' : 'until it’s over or for a month.') + (o.details.map_name ? ' Your pin goes on our ' + h(o.details.map_name) + ' the same day.' : ''); };
  function orderPage(o) {
    tail = moreBtns(o);
    var t = h(o.title), e = h(o.email), paid = ['review', 'changes', 'approved', 'ran', 'done'].indexOf(o.status) >= 0, run = h(o.run), p = o.product, adLine = o.ad === undefined ? null : ['Your classified', !o.ad ? 'A photo, forty words and a button in our email, then pinned to the top of our calendar. It comes with this, so there’s nothing more to pay.' : (o.ad.status === 'changes' ? 'Saul has a note for you.' : 'It runs ' + h(o.ad.run) + '.') + ' <a href="' + h(priv('order', o.ad.key)) + '">See it</a>'], adBtn = o.ad === false ? '<a class="btn ink" href="' + h(priv('ad', query.get('o'))) + '">Write your classified</a>' : '', again = h(priv(SLUG[p], query.get('o')));
    if (o.status === 'changes') return done('One thing to fix.', 'Saul has a note about ' + t + ': ' + h(o.note), [], '<a class="btn ink" href="' + h(priv('fix', query.get('o'))) + '">Fix it</a>');
    if (o.status === 'pending') return done('Almost.', 'We’re holding ' + (run ? lower(run) : 'your spot') + ' for a few minutes, but we haven’t seen a payment yet. If you just paid, give it a minute and reload this page.', [], '<a class="btn ink" href="' + again + '">Finish paying</a>');
    if (o.status === 'expired') return done('That one timed out.', 'We never got a payment for ' + t + ', so the spot went back on the shelf. Nothing was charged.', [], '<a class="btn ink" href="' + again + '">Try again</a>');
    if (o.status === 'refunded') return done('Refunded.', 'All ' + h(o.total) + ' for ' + t + ' went back to your card. It can take five to ten days to show up.', []);
    if (o.status === 'declined' && o.from) return done('Not that one.', 'We’re not running this ad, but you still have a classified coming. Check your email for a note from us.', [], '<a class="btn ink" href="' + h(priv('ad', o.from.key)) + '">Write another one</a>');
    if (o.status === 'declined') return done('Not this time.', 'We’re not running ' + t + '. Check your email for a note from us.', []);
    if (p === 'listing' && o.event && o.status === 'review') return done('Your change is with Saul.', 'He reads changes before they go up. Until he has, ' + t + ' stays on ' + ourCal(o) + ' the way he approved it.', [], '<a class="btn ink" href="' + h(o.event) + '">See your listing</a>');
    var more = o.up ? [['Your classified', (o.up.status === 'changes' ? 'Saul has a note for you.' : 'The same event runs in our email ' + h(o.up.run) + ', and gets pinned to the top of ' + ourCal(o) + '.') + ' <a href="' + h(priv('order', o.up.key)) + '">See it</a>']]
      : [['Want more eyes on it?', 'The same event, near the top of our next email and pinned to the top of the calendar. We have more than ' + num(M.subscribers) + ' subscribers.']];
    var upBtn = o.up ? '' : '<a class="btn" href="' + h(priv('upgrade', query.get('o'))) + '">Make it a classified in our newsletter, ' + usd(M.prices.classified) + '</a>';
    if (p === 'listing') return o.event ? done('You’re up.', t + ' is on ' + ourCal(o) + '.', more, '<a class="btn ink" href="' + h(o.event) + '">See your listing</a>' + upBtn)
      : done('Got it.', 'We’ll look over ' + t + ' and email ' + e + ' when it’s up.', more, upBtn);
    var first = ['Today', paid ? 'Your receipt is on its way to ' + e + '.' : 'Your invoice is on its way to ' + e + '. Pay it by ' + h(o.held) + ' and the date is yours.'], head = paid ? 'You’re booked.' : 'Your date is held.', btn = !paid && o.invoice ? '<a class="btn ink" href="' + h(o.invoice) + '">Pay the invoice</a>' : '';
    if (o.status === 'ran' || o.status === 'done') return done('It’s out.', t + ' ran.' + (o.status === 'ran' ? ' We’ll send you the numbers in a week.' : ' Your numbers are in your inbox.'), adLine ? [adLine] : [], adBtn + (o.url ? '<a class="btn ink" href="' + h(o.url) + '">See it</a>' : ''));
    if (o.from) return done('Got it.', 'Your classified runs ' + run + '.', [['Before then', 'We read it. If something needs fixing, we’ll write to ' + e + '.'], [run, 'It goes out in the email.' + pinLine(o)], ['A week later', 'We send you the numbers.']], '<a class="btn" href="' + h(priv('order', o.from.key)) + '">See your ' + BIG[o.from.product] + '</a>');
    if (p === 'classified') return done(head, 'Your classified runs ' + run + '.', [first, ['Two days before', 'We’ve read it by now. If something needs fixing, we’ve written to you.'], [run, 'It goes out in the email.' + pinLine(o)], ['A week later', 'We send you the numbers.']], btn);
    if (p === 'photo') return done(head, 'Your photo story runs ' + lower(run) + '.', [first].concat(adLine ? [adLine] : [], [['In a few days', 'We send you a draft so you can fix any facts.'], [run, 'It goes up on Facebook with you tagged, and on X, Instagram and Threads.'], ['A week later', 'We send you the numbers.']]), btn + adBtn);
    return done(head, 'A writer is coming to see ' + t + '.', [first].concat(adLine ? [adLine] : [], [['Within three business days', o.visit ? 'Done. It’s ' + h(o.visit) + '.' : 'We confirm one of your two dates and introduce you to your writer.'], ['The visit', 'They ask for ' + h(String(o.details.ask || '').replace(/,.*$/, '')) + '. You do what you normally do.'], ['About a week later', 'You get a draft so you can fix any facts. Then it runs, and goes out to the whole list.'], ['A week after that', 'We send you the numbers.']]), btn + adBtn);
  }

  /* ---------- an order, spelled out: its details page and its receipt ---------- */
  var NOUN = { listing: 'listing', classified: 'classified', photo: 'photo story', feature: 'feature' };
  var ITEM = { listing: 'A listing on our calendar', classified: 'A classified in The Bold Italic, pinned on our calendar and sent in a regular email newsletter', photo: 'A photo story from The Bold Italic, with a classified pinned on our calendar', feature: 'A feature in The Bold Italic, with a photo story and a pinned classified' };
  var CARDS = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', discover: 'Discover', diners: 'Diners Club', jcb: 'JCB', unionpay: 'UnionPay' };
  var dated = function (d) { return d ? short(d) + ', ' + d.slice(0, 4) : ''; };                                  // Dec. 21, 2026
  var spanY = function (a, b) { var x = span(a, b); return !x || /\d{4}$/.test(x) ? x : x + ', ' + (b || a).slice(0, 4); };      // a receipt always says which year
  var runSaid = function (o) { return o.run ? lower(o.run) + (o.run_on ? ', ' + o.run_on.slice(0, 4) : '') : ''; };
  function paidHow(o) { var c = o.card; return o.pay === 'invoice' ? 'by invoice' : !c ? 'by card' : 'with ' + (CARDS[c.brand] ? CARDS[c.brand] + ' ending in ' : 'the card ending in ') + c.last4 + (c.wallet === 'apple_pay' ? ', through Apple Pay' : c.wallet === 'google_pay' ? ', through Google Pay' : ''); }
  function stateSaid(o) {
    var p = o.product, s = o.status;
    return s === 'pending' ? 'Waiting for payment' : s === 'invoiced' ? 'Invoice sent. Your date is held until ' + o.held + '.' : s === 'changes' ? 'Saul asked for a change'
      : s === 'review' ? (o.edits ? 'Your changes are waiting for Saul' : 'Waiting for us to read it')
      : s === 'approved' ? (p === 'classified' ? 'Approved. It runs ' + o.run + '.' : p === 'photo' ? 'Approved. It runs ' + lower(o.run) + '.' : 'Approved.' + (o.visit ? ' The visit is ' + o.visit + '.' : ''))
      : s === 'ran' ? 'It ran. Your numbers come a week later.' : s === 'done' ? (p === 'listing' ? 'On ' + ourCal(o) : 'It ran, and your numbers are in your inbox.')
      : s === 'refunded' ? 'Refunded ' + dated(o.refunded_on) : s === 'declined' ? 'Not running' : 'Timed out. Nothing was charged.';
  }
  /* Everything they typed, the way they'd say it back. */
  function fieldsOf(o) {
    var d = o.details, r = [], add = function (k, v) { if (v) r.push([k, String(v)]); }, kind = function (id) { return ((M.kinds || []).filter(function (x) { return x.id === id; })[0] || {}).name || id; };
    if (o.product === 'listing' || o.product === 'classified') {
      add(o.kind === 'place' ? 'Name of the place' : 'Name', o.title);
      if (o.kind === 'place') { add('Address', d.address); add('Map', d.map_name); }
      else { add('Date', spanY(d.starts, d.ends)); add('Start time', clock(d.time)); add('Where', d.venue); add('Address', d.address); add('Kind', kind(d.category)); add('Price', d.price); }
      add(o.product === 'classified' ? 'Your forty words' : 'Description', d.blurb); add('Link', d.link); add('Calendar', d.city === 'la' ? 'Los Angeles' : 'SF Bay Area');
    }
    if (o.product === 'photo') { add('Name', o.title); add('Address', d.address); add('Year it opened', d.opened); add('The good parts', d.story); add('Facebook page', d.page); }
    if (o.product === 'feature') { add('What', o.title); add('Where', d.where); add('First choice', d.d1_said); add('Second choice', d.d2_said); add('Ask for', d.ask); add('Notes', d.notes); add('Photographer', d.photographer ? 'Yes' : 'No'); }
    add('Your name', o.name); add('Your email', o.email);
    return r;
  }
  function moneySaid(o) {
    if (o.from) return 'Included with your ' + BIG[o.from.product];
    if (!o.cents) return 'Free';
    if (o.status === 'refunded') return o.total + ', refunded ' + dated(o.refunded_on);
    return o.total + (o.paid_on ? ', paid ' + dated(o.paid_on) + ' ' + paidHow(o) : o.status === 'invoiced' ? ', invoice sent' : o.status === 'expired' ? ', never charged' : ', not paid yet');
  }
  function orderBox(o) {
    var r = [['Order', o.code], ['Placed', dated(o.placed)], ['What', o.from ? 'A classified in our email, pinned on ' + ourCal(o) : ITEM[o.product]]];
    if (o.run) r.push(['Runs', o.run + (o.run_on ? ', ' + o.run_on.slice(0, 4) : '')]);
    if (o.extra) r.push(['Photographer', usd(o.extra) + ', in the total']);
    r.push(['Total', moneySaid(o)], ['Status', stateSaid(o)]);
    return '<div class="sum ob"><h2>Your order</h2><dl>' + r.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + h(x[1]) + '</dd></div>'; }).join('') + '</dl></div>';
  }
  var factsOf = function (o) { return '<dl class="facts">' + fieldsOf(o).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + (/^https?:\/\/\S+$/.test(x[1]) ? '<a href="' + h(x[1]) + '" target="_blank" rel="noopener">' + h(x[1]) + '</a>' : h(x[1])) + '</dd>'; }).join('') + '</dl>'; };
  var picsOf = function (o) { var list = (o.photos || []).filter(function (p, i) { return p && p.url && !(o.product === 'classified' && i === 1); }); return list.length ? '<div class="pics">' + list.map(function (p) { return '<a href="' + h(p.url) + '" target="_blank" rel="noopener"><img src="' + h(p.url) + '" alt="A photo you sent"></a>'; }).join('') + '</div>' : ''; };      // a classified's second photo is only the square cut of its first

  /* "View order details": the order, and every field they filled in. They can change the fields while that still makes sense. */
  function detailsPage(o) {
    var k = query.get('o'); o.can = o.can || { how: '', why: '' };
    if (o.can.how === 'fix') return location.replace(priv('fix', k));         // Saul asked for a change: his note and the same form live there
    P = o.product; V = Object.assign({}, o.details, { name: o.title, kind: o.kind, photos: o.photos, slot: o.slot, you: o.name, email: o.email }); V.city = V.city || 'sf';
    if (o.can.how === 'edit') { fix = o; fix.own = true; draw(); document.title = 'Your order — The Bold Italic'; return; }
    document.title = 'Your order — The Bold Italic'; fix = o; fix.own = true;   // read-only: same heading, no form
    flow.innerHTML = titleBar('Your ' + NOUN[P]) + '<div class="narrow wide">' + orderBox(o) + (o.can.why ? '<p class="note" style="margin-top:22px!important"><b>Need to change something?</b>' + h(o.can.why) + '</p>' : '')
      + '<h2 class="ph" style="margin-top:28px">What you sent us</h2>' + factsOf(o) + picsOf(o) + '<div class="btns">' + moreBtns(o, 'details') + '<a class="btn' + (moreBtns(o, 'details') ? ' line' : '') + '" href="' + h(priv('order', k)) + '">Back to your order</a></div></div>';
    top();
  }

  /* The receipt. On screen it's a sheet of paper; Print sends only that sheet to the printer, and Save as PDF writes a real file. */
  function itemsOf(o) {
    var out = [[ITEM[o.product], o.title + (runSaid(o) ? ', ' + runSaid(o) : ''), o.cents - (o.extra || 0)]];
    if (o.extra) out.push(['A photographer for the visit', '', o.extra]);
    return out;
  }
  function printOnly() {                                                      // on paper: the receipt, and none of the site around it
    if (!document.getElementById('tbi-print')) { var st = document.createElement('style'); st.id = 'tbi-print'; st.textContent = '@media print{[data-tbi-noprint]{display:none!important}html,body{background:#fff!important}@page{margin:14mm}}'; document.head.appendChild(st); }
    for (var el = host; el && el.parentElement && el !== document.body; el = el.parentElement) Array.prototype.forEach.call(el.parentElement.children, function (x) { if (x !== el && !/^(SCRIPT|STYLE|LINK)$/.test(x.tagName)) x.setAttribute('data-tbi-noprint', ''); });
  }
  function receiptPage(o) {
    var k = query.get('o'), la = o.details.city === 'la', back = false;
    if (!(o.paid_on && o.cents > 0)) return orderPage(o);                     // nothing was paid, so there's no receipt to show
    back = o.status === 'refunded'; document.title = 'Receipt ' + o.code + ' — The Bold Italic';
    flow.innerHTML = '<div class="rwrap"><div class="btns noprint"><button type="button" class="btn ink" data-print>Print</button><button type="button" class="btn" data-pdf>Save as PDF</button>' + moreBtns(o, 'receipt') + '<a class="btn line" href="' + h(priv('order', k)) + '">Back to your order</a></div><p class="oops noprint" id="oops" role="status"></p>'
      + '<article class="rcpt"><header><img class="logo" src="' + IMG + 'brand/' + (la ? 'la' : 'sf') + '.png" alt="The Bold Italic' + (la ? ' Los Angeles' : '') + '"><div class="id"><h1>Receipt</h1><p>Order ' + h(o.code) + '</p><p>Paid ' + dated(o.paid_on) + '</p>' + (back ? '<p><b>Refunded ' + dated(o.refunded_on) + '</b></p>' : '') + '</div></header>'
      + '<div class="parties"><div><h2>From</h2><p>The Bold Italic<br>thebolditalic.com<br>saul@thebolditalic.com</p></div><div><h2>For</h2><p>' + h(o.name) + '<br>' + h(o.email) + '</p></div></div>'
      + '<table class="lines"><thead><tr><th scope="col">What you bought</th><th scope="col">Amount</th></tr></thead><tbody>' + itemsOf(o).map(function (x) { return '<tr><td><b>' + h(x[0]) + '</b>' + (x[1] ? '<span>' + h(x[1]) + '</span>' : '') + '</td><td>' + usd(x[2]) + '</td></tr>'; }).join('') + '</tbody>'
      + '<tfoot><tr><th scope="row">Total paid</th><td>' + h(o.total) + '</td></tr>' + (back ? '<tr><th scope="row">Refunded ' + dated(o.refunded_on) + '</th><td>\u2212' + h(o.total) + '</td></tr>' : '') + '</tfoot></table>'
      + '<p class="paidby">Paid ' + dated(o.paid_on) + ' ' + h(paidHow(o)) + '.' + (back ? ' All of it went back the same way.' : '') + '</p>'
      + '<h2>What you sent us</h2>' + factsOf(o) + picsOf(o) + '<footer>Questions? Write to saul@thebolditalic.com.</footer></article></div>';
    top(); printOnly();
    if (!receiptPage.wired) { receiptPage.wired = true; window.addEventListener('beforeprint', printOnly); }
    $('[data-print]').onclick = function () { printOnly(); window.print(); };
    $('[data-pdf]').onclick = function () { savePdf(o, this); };
  }
  /* The PDF is written here in the browser, so it costs the site nothing. The drawing library loads only when somebody asks for one.
     Its built-in type covers English and the accented Latin alphabets. Anything else (emoji, Chinese, Greek) would come out as
     nonsense, so those receipts go to the print window, where "Save as PDF" is one of the choices. */
  var PLAIN = /^[\n\r\t\x20-\x7e\xa0-\xff\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]*$/;
  function pdfLib() {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = FILES + '/assets/store/vendor/jspdf.umd.min.js'; sc.onload = function () { if (window.jspdf) ok(window.jspdf.jsPDF); else no(new Error('no library')); }; sc.onerror = function () { no(new Error('no library')); }; document.head.appendChild(sc); });
  }
  function jpegOf(url, edge, exact) {                                         // a picture, small and on white, the way a PDF likes it. Never fails: no picture is fine. exact: no JPEG haze, for the logo
    return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(decode).then(function (img) {
      var w = img.width || img.naturalWidth, ht = img.height || img.naturalHeight, k = Math.min(1, edge / Math.max(w, ht)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(ht * k);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      return { data: exact ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86), kind: exact ? 'PNG' : 'JPEG', w: c.width, h: c.height };
    }).catch(function () { return null; });
  }
  function savePdf(o, btn) {
    var note = $('#oops'), was = btn.textContent, la = o.details.city === 'la', items = itemsOf(o), rows = fieldsOf(o), back = o.status === 'refunded';
    var viaPrint = function (why) { btn.disabled = false; btn.textContent = was; note.textContent = why + ' The print window is opening instead. Choose “Save as PDF” there.'; printOnly(); setTimeout(function () { window.print(); }, 60); };
    var all = [o.name, o.email, o.code].concat(items.map(function (x) { return x[0] + x[1]; }), rows.map(function (x) { return x[1]; })).join('\n');
    note.textContent = ''; if (!PLAIN.test(all)) return viaPrint('This receipt has letters or symbols our PDF maker can’t draw.');
    btn.disabled = true; btn.textContent = 'One second…';
    var pics = (o.photos || []).filter(function (p, i) { return p && p.url && !(o.product === 'classified' && i === 1); }).slice(0, 5);
    Promise.all([pdfLib(), jpegOf(IMG + 'brand/' + (la ? 'la' : 'sf') + '.png', 520, true), Promise.all(pics.map(function (p) { return jpegOf(p.url, 360); }))]).then(function (got) {
      var Doc = got[0], logo = got[1], shots = got[2].filter(Boolean), doc = new Doc({ unit: 'pt', format: 'letter' }), L = 54, R = 558, y = 54, INK = [30, 27, 27], MUTE = [107, 99, 96], LINE = [211, 197, 172];
      var font = function (f, style, size, c) { doc.setFont(f, style); doc.setFontSize(size); doc.setTextColor.apply(doc, c || INK); };
      var room = function (need) { if (y + need > 730) { doc.addPage(); y = 60; } };
      var rule = function (c) { doc.setDrawColor.apply(doc, c || LINE); doc.setLineWidth(0.75); doc.line(L, y, R, y); };
      doc.setProperties({ title: 'Receipt ' + o.code + ', The Bold Italic', subject: o.title, author: 'The Bold Italic' });
      var lh = 0; if (logo) { lh = 172 * logo.h / logo.w; doc.addImage(logo.data, logo.kind, L, y, 172, lh, undefined, 'FAST'); } else { font('times', 'bolditalic', 20); doc.text('The Bold Italic', L, y + 20); lh = 26; }
      font('times', 'bolditalic', 26); doc.text('Receipt', R, y + 20, { align: 'right' });
      font('helvetica', 'normal', 10, MUTE); doc.text('Order ' + o.code, R, y + 37, { align: 'right' }); doc.text('Paid ' + dated(o.paid_on), R, y + 51, { align: 'right' });
      if (back) { font('helvetica', 'bold', 10); doc.text('Refunded ' + dated(o.refunded_on), R, y + 65, { align: 'right' }); }
      y += Math.max(lh, back ? 70 : 56) + 26;
      [['From', ['The Bold Italic', 'thebolditalic.com', 'saul@thebolditalic.com'], L], ['For', [o.name, o.email], 306]].forEach(function (b) {
        font('helvetica', 'bold', 9, MUTE); doc.text(b[0], b[2], y); font('helvetica', 'normal', 10.5); b[1].forEach(function (t, i) { doc.text(doc.splitTextToSize(t, 240)[0], b[2], y + 15 + i * 14); });
      });
      y += 15 + 3 * 14 + 16;
      font('helvetica', 'bold', 9, MUTE); doc.text('What you bought', L, y); doc.text('Amount', R, y, { align: 'right' }); y += 7; rule(INK); y += 17;
      items.forEach(function (x) {
        font('helvetica', 'bold', 10.5); var name = doc.splitTextToSize(x[0], 400); font('helvetica', 'normal', 9.5); var about = x[1] ? doc.splitTextToSize(x[1], 400) : [];
        room(name.length * 14 + about.length * 12.5 + 14);
        font('helvetica', 'bold', 10.5); doc.text(name, L, y); font('helvetica', 'normal', 10.5); doc.text(usd(x[2]), R, y, { align: 'right' }); y += name.length * 14;
        if (about.length) { font('helvetica', 'normal', 9.5, MUTE); doc.text(about, L, y - 1); y += about.length * 12.5; }
        y += 4; rule(); y += 17;
      });
      room(60); font('times', 'bold', 13); doc.text('Total paid', L, y + 2); doc.text(o.total, R, y + 2, { align: 'right' }); y += 20;
      if (back) { font('helvetica', 'normal', 10.5); doc.text('Refunded ' + dated(o.refunded_on), L, y); doc.text('-' + o.total, R, y, { align: 'right' }); y += 16; }
      font('helvetica', 'normal', 10, MUTE); doc.text('Paid ' + dated(o.paid_on) + ' ' + paidHow(o) + '.' + (back ? ' All of it went back the same way.' : ''), L, y); y += 34;
      room(60); font('times', 'bold', 13); doc.text('What you sent us', L, y); y += 8; rule(INK); y += 18;
      rows.forEach(function (x) {
        font('helvetica', 'normal', 10); var val = doc.splitTextToSize(x[1], R - L - 132);
        val.forEach(function (ln, i) { room(14); if (!i) { font('helvetica', 'normal', 9.5, MUTE); doc.text(x[0], L, y); } font('helvetica', 'normal', 10); doc.text(ln, L + 132, y); y += 13.5; });
        y += 5;
      });
      if (shots.length) {
        var sh = 78; room(sh + 20); y += 6; var x0 = L + 132;
        shots.forEach(function (p) { var w = Math.min(130, sh * p.w / p.h), ht = w * p.h / p.w; if (x0 + w > R) { x0 = L + 132; y += sh + 8; room(sh + 8); } doc.addImage(p.data, 'JPEG', x0, y, w, ht); x0 += w + 8; });
        y += sh + 10;
      }
      var n = doc.getNumberOfPages();
      for (var i = 1; i <= n; i++) { doc.setPage(i); font('helvetica', 'normal', 9, MUTE); doc.text('Questions? Write to saul@thebolditalic.com.', L, 756); doc.text(n > 1 ? 'Page ' + i + ' of ' + n : 'thebolditalic.com', R, 756, { align: 'right' }); }
      doc.save('The-Bold-Italic-receipt-' + o.code + '.pdf');
      btn.disabled = false; btn.textContent = was; note.textContent = 'Saved. Look in your downloads for The-Bold-Italic-receipt-' + o.code + '.pdf.';
    }).catch(function () { viaPrint('We couldn’t make the file just now.'); });
  }

  /* ---------- Talk to Saul ---------- */
  function talkDraw(keep) {
    var y = window.scrollY, call = V.how === 'call';
    flow.innerHTML = '<a class="back" href="' + to('') + '">Back to the menu</a><div class="title"><h1 class="plain">Talk to Saul</h1><p class="say">Bigger idea, odd idea, or a question about any of this. He answers these himself.</p></div><p class="oops" id="oops" role="alert"></p><form style="max-width:640px" novalidate>'
      + group('How do you want to talk?', seg('how', [['write', 'Write to him'], ['call', 'Get a call']])) + group('What have you got?', field('idea', 'The short version', { rows: 5 }))
      + (call ? group('Pick a time', '<div class="choices">' + M.calls.map(function (c) { return radio('at', c.at, h(c.label), '15 minutes'); }).join('') + '</div><p class="help" style="margin:0;font:14px/1.45 var(--ui);color:var(--mute)">' + (CITY === 'la' ? 'Los Angeles' : 'San Francisco') + ' time.</p>' + field('phone', 'Your phone number', { type: 'tel', more: ' autocomplete="tel"' }), '', 'at') : '')
      + youGroup() + '<button type="submit" class="btn ink" data-talk>' + (call ? 'Book the call' : 'Send it') + '</button></form>';
    if (keep) window.scrollTo(0, y); else top();
    $('form', flow).onsubmit = function (e) {
      e.preventDefault(); if (busy) return; $$('.err').forEach(function (x) { x.textContent = ''; });
      if (call && !V.at) return show('at', 'Pick a time.');
      var b = $('[data-talk]'); busy++; b.disabled = true;
      api('talk', Object.assign({ city: CITY }, V)).then(function (d) { busy = 0; done(d.when ? 'It’s a date.' : 'Got it.', d.when ? 'Saul will call you at ' + h(V.phone) + ' on ' + h(d.when.replace(/, ([^,]+)$/, ' at $1')) + (/\.$/.test(d.when) ? '' : '.') + ' The invite is on its way to ' + h(V.email) + '.' : 'Saul will write back to ' + h(V.email) + ' himself.', []); })
        .catch(function (x) { busy = 0; b.disabled = false; if (x.field === 'at') menu(true).then(function () { V.at = ''; talkDraw(true); show('at', x.message); }); else show(x.field, x.message); });
    };
  }

  /* ---------- Saul's side of the buttons in his email ---------- */
  function factList(o) {
    var d = o.details, r = [['From', o.buyer + ', ' + o.email]], add = function (k, v) { if (v) r.push([k, v]); };
    if (o.product === 'listing' || o.product === 'classified') { if (o.kind === 'place') { add('Address', d.address); add('Map', d.map_name); } else { add('When', span(d.starts, d.ends) + (d.time ? ', ' + clock(d.time) : '')); add('Where', [d.venue, d.address].filter(Boolean).join(', ')); add('Kind', d.category); add('Price', d.price); } add('Link', d.link); if (o.product === 'listing') add('Blurb', d.blurb); if (d.city === 'la') add('Calendar', 'Los Angeles'); }
    if (o.product === 'photo') { add('Address', d.address); add('Opened', d.opened); add('Facebook page', d.page); add('The good parts', d.story); }
    if (o.product === 'feature') { add('Where', d.where); add('First choice', d.d1_said); add('Second choice', d.d2_said); add('Ask for', d.ask); add('Notes', d.notes); add('Photographer', d.photographer ? 'Yes' : 'No'); }
    if ((o.product === 'photo' || o.product === 'feature') && d.city === 'la') add('City', 'Los Angeles');
    return '<dl class="facts">' + r.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + (/^https?:/.test(x[1]) ? '<a href="' + h(x[1]) + '" target="_blank" rel="noopener">' + h(x[1]) + '</a>' : h(x[1])) + '</dd>'; }).join('') + '</dl>';
  }
  function reviewPage(o, mode) {
    P = o.product; V = Object.assign({}, o.details, { name: o.title, kind: o.kind, photos: o.photos }); var k = query.get('k'), paid = o.cents > 0, name = h(String(o.buyer).split(' ')[0]);
    document.title = o.title + ' — The store';
    var head = (paid ? h(WORD[P][2].replace(/^An? /, '')).replace(/^./, function (c) { return c.toUpperCase(); }) + ', ' + h(o.total) : o.from ? 'Classified, included with their ' + BIG[o.from.product] : 'Free listing'), body;
    if (o.status === 'review' && mode === 'ask') body = '<div class="f" data-f="note"><label for="note">Your note to ' + name + '</label><textarea id="note" rows="4"></textarea><p class="err" id="e-note"></p></div><div class="stack"><button type="button" class="btn ink" data-act="ask">Send it to ' + name + '</button><button type="button" class="btn line" data-mode="">Never mind</button></div>';
    else if (o.status === 'review' && mode === 'refund') body = '<div class="f" data-f="note"><label for="note">A note to ' + name + ' <small>(optional)</small></label><textarea id="note" rows="3"></textarea><p class="err" id="e-note"></p></div>' + (paid ? '<p class="fine">' + name + ' gets all ' + h(o.total) + ' back. Stripe keeps its fee' + (o.fee ? ' of ' + h(o.fee) : '') + ', which comes out of your balance.</p>' : '') + '<div class="stack"><button type="button" class="btn ink" data-act="refund">' + (paid ? 'Refund ' + h(o.total) : 'Turn it down') + '</button><button type="button" class="btn line" data-mode="">Never mind</button></div>';
    else if (o.status === 'review') body = '<div class="stack"><button type="button" class="btn ink" data-act="approve">Approve it</button><button type="button" class="btn line" data-mode="ask">Ask for a change</button><button type="button" class="btn line" data-mode="refund">' + (paid ? 'Turn it down, refund ' + h(o.total) : 'Turn it down') + '</button></div><p class="fine">Nothing runs until you approve it.</p>';
    else body = '<p class="note">' + ({ changes: '<b>Sent back</b>' + name + ' has a link to fix it, and the spot is held. You’ll get another email when it’s done.', approved: '<b>Approved. You’re done.</b>' + (P === 'classified' ? 'It goes in the email on ' + h(o.run) + ', and ' + name + ' has been told. The numbers go out a week after it runs.' : name + ' has been told. The next step is in the Orders tab.'), refunded: '<b>Refunded</b>' + name + ' gets all ' + h(o.total) + ' back, with a note.' + (o.run ? ' The spot is open again.' : ''), declined: '<b>Turned down</b>' + name + (o.from ? ' can send us another one.' : ' has been told.'), ran: '<b>It ran</b>', done: '<b>' + (P === 'listing' ? 'It’s on the calendar' : 'All done') + '</b>' }[o.status] || '<b>Not paid</b>This order was never paid for.') + '</p><div class="btns">' + (o.event ? '<a class="btn" href="' + h(o.event) + '">See the listing</a>' : '') + '<a class="btn line" href="https://admin.thebolditalic.com/orders">Open Orders</a></div>';
    flow.innerHTML = '<div class="narrow"><p class="fine" style="margin:14px 0 0!important">' + head + (o.run ? ', for ' + h(lower(o.run)) : '') + '</p><h1>' + h(o.title) + '</h1><p class="oops" id="oops" role="alert"></p>' + (P === 'classified' ? '<div style="margin:18px 0 0">' + adBox() + '</div>' : (o.photos.length ? '<div class="pics">' + o.photos.map(function (p) { return '<a href="' + h(p.url) + '" target="_blank" rel="noopener"><img src="' + h(p.url) + '" alt=""></a>'; }).join('') + '</div>' : '')) + (P === 'classified' ? body + '<div style="height:34px"></div>' + factList(o) : factList(o) + body) + '</div>';      // an ad speaks for itself, so its buttons come first
    $$('[data-mode]', flow).forEach(function (b) { b.onclick = function () { reviewPage(o, b.getAttribute('data-mode')); var n = $('#note'); if (n) n.focus(); }; });
    $$('[data-act]', flow).forEach(function (b) { b.onclick = function () {
      $$('button', flow).forEach(function (x) { x.disabled = true; }); b.textContent = 'One second…';
      api('review', { k: k, act: b.getAttribute('data-act'), note: ($('#note') || {}).value || '' }).then(function (d) { history.replaceState(null, '', location.pathname + location.search); reviewPage(Object.assign(o, d), ''); top(); }).catch(function (x) { reviewPage(o, mode); show(x.field, x.message); });
    }; });
  }

  /* ---------- a writer or photographer answering an offer ---------- */
  function offerPage(o) {
    var w = query.get('w'), first = h(o.name.split(' ')[0]), facts = [['What', o.what], ['Where', o.where], ['First choice', o.d1], ['Second choice', o.d2], ['Ask for', o.ask], ['Notes', o.notes]].filter(function (x) { return x[1]; });
    if (o.off || o.status === 'withdrawn') return done('Too late.', 'This one went to somebody else. We’ll be back.', []);
    if (o.status !== 'sent') return done(o.status === 'yes' ? 'You’re on.' : 'No problem.', o.status === 'yes' ? 'The details are in your inbox.' : 'We’ll ask you again sometime.', []);
    var write = o.role === 'writer';
    flow.innerHTML = '<div class="narrow"><h1>' + (write ? 'Want to write about this?' : 'Want to shoot this?') + '</h1><p>Hi, ' + first + '. It’s a sponsored ' + (write ? 'story: 500 to 700 words, in your own voice. The sponsor gets to fix facts and nothing else.' : 'shoot: the place, the people, the thing itself.') + ' It pays ' + h(o.fee) + '.</p><p class="oops" id="oops" role="alert" style="margin-top:18px!important"></p><dl class="facts" style="margin-top:24px">' + facts.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + h(x[1]) + '</dd>'; }).join('') + '</dl><div class="stack">' + (o.visit && !write ? '<button type="button" class="btn ink" data-yes="1">Yes, ' + h(o.visit) + '</button>' : '<button type="button" class="btn ink" data-yes="1">Yes, ' + h(o.d1) + '</button><button type="button" class="btn ink" data-yes="2">Yes, ' + h(o.d2) + '</button>') + '<button type="button" class="btn line" data-yes="0">No, thanks</button></div></div>';
    $$('[data-yes]', flow).forEach(function (b) { b.onclick = function () { var c = Number(b.getAttribute('data-yes')); $$('button', flow).forEach(function (x) { x.disabled = true; }); api('offer', { w: w, yes: c > 0, choice: c || 1 }).then(function (d) { done(d.yes ? 'You’re on.' : 'No problem.', d.yes ? 'You’re going ' + h(d.visit) + '. The details are in your inbox.' : 'We’ll ask you again sometime.', []); }).catch(function (x) { $$('button', flow).forEach(function (y) { y.disabled = false; }); show('', x.message); }); }; });
  }

  /* ---------- which page is this? ---------- */
  var SLUG = { listing: 'listing', classified: 'classified', photo: 'photo-story', feature: 'feature' };
  function menu(fresh) { return fetch(API + (fresh ? '?t=' + Date.now() : '')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { M = d; }); }
  function stop(title, words) { flow.innerHTML = '<div class="done"><h1>' + title + '</h1><p class="intro">' + words + '</p><a class="btn" href="' + to('') + '">Back to the menu</a></div>'; }
  var lost = function (e) { stop('Hm.', h(e && e.message || 'The store didn’t load.') + ' You can always email <a href="mailto:saul@thebolditalic.com">saul@thebolditalic.com</a>.'); };
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var x = a.getAttribute('href').slice(1), spot = x && !OPEN[x] && root.getElementById(x);
    if (spot) { e.preventDefault(); spot.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
    else if (atHome) { e.preventDefault(); if (!page) menuY = window.scrollY; history.scrollRestoration = 'manual'; history.pushState({}, '', location.pathname + location.search + (x ? '#' + x : '')); open(x); }
  });
  window.addEventListener('hashchange', function () { if (atHome && here() !== page) open(here(), true); });
  function open(next, back) {                                                 // shows the menu, or starts one of the other pages fresh
    if (back && !page) menuY = menuY || window.scrollY;
    page = next; P = null; V = {}; step = 'details'; order = null; fix = null; gift = null; up = null; busy = 0;
    if (page) host.setAttribute('data-flow', ''); else host.removeAttribute('data-flow');
    document.title = TITLE; flow.innerHTML = page ? '<p class="wait">One second.</p>' : '';
    if (!page) { window.scrollTo(0, menuY); menuY = 0; } else top();
    run();
  }
  function run() { var mine = ++turn; menu(page !== '').then(function () { if (mine !== turn) return; fillMenu(); if (page) return show1(); }).catch(function (e) { if (mine === turn && page) lost(e); }); }
  function astray(o) {                                                        // an LA order opened without city=la on the link: same page again, under the right header
    if (atHome || CITY === 'la' || query.get('city') || !o.details || o.details.city !== 'la') return false;
    location.replace(location.pathname + location.search + '&city=la' + location.hash); return true;
  }
  function show1() {
    var prod = Object.keys(SLUG).filter(function (k) { return SLUG[k] === page; })[0];
    if (prod) {
      P = prod; V = load(); order = query.get('o') || V.o || null; V.kind = V.kind === 'place' && P === 'classified' ? 'place' : 'event'; V.city = atHome && (landed || P === 'photo' || P === 'feature') ? CITY : V.city || CITY; landed = false;
      if (!picked()) { var s = (P === 'photo' ? M.weeks : P === 'classified' ? M.emails : []).filter(function (x) { return x.left; })[0]; V.slot = s ? String(s.id) : ''; }
      document.title = { listing: 'List an event', classified: 'Book a classified', photo: 'Book a photo story', feature: 'Book a feature' }[P] + ' — The Bold Italic';
      if (!M.open || M.off.indexOf(P) >= 0) return stop('Not right now.', 'We’re not taking these at the moment. <a href="' + to('talk') + '">Talk to Saul</a> and he’ll sort you out.');
      if (M.prices[P] && !M.card) return stop('Almost open.', 'We’re setting up card payments. <a href="' + to('talk') + '">Talk to Saul</a> and he’ll book you in himself.');
      if (order && query.get('o')) return api('mine', { o: order }).then(function (o) {                    // back from Stripe without paying
        if (astray(o)) return;
        if (['pending', 'expired'].indexOf(o.status) < 0) return orderPage(o);
        if (!V.name) V = Object.assign({}, o.details, { name: o.title, kind: o.kind, photos: o.photos, slot: String(o.slot || ''), you: o.name, email: o.email, pay: 'card' });
        if (picked() || P === 'feature') { V.pay = V.pay || 'card'; step = 'pay'; }
        draw();
      }, function () { draw(); });
      if (atHome && V.o) return api('mine', { o: V.o }).then(function (o) {                                  // this draft already became a paid order, so start clean
        if (['pending', 'expired'].indexOf(o.status) < 0) { V = { you: V.you, email: V.email, kind: 'event', city: V.city, slot: V.slot }; order = null; save(); }
      }, function () {}).then(function () { if (page && P === prod) draw(); });
      return draw();
    }
    if (page === 'talk') { document.title = 'Talk to Saul — The Bold Italic'; V = { how: query.get('how') === 'call' || !query.get('how') ? 'call' : 'write' }; if (!M.calls.length) V.how = 'write'; return talkDraw(); }
    if (page === 'order') return api('mine', { o: query.get('o') }).then(function (o) { if (query.get('paid')) { try { sessionStorage.removeItem(DRAFT + o.product); } catch (e) {} } if (!astray(o)) orderPage(o); });
    if (page === 'upgrade') return api('mine', { o: query.get('o') }).then(function (o) {                    // a free listing, on its way to being a classified
      if (astray(o)) return;
      if (o.up) return location.replace(priv('order', o.up.key));               // they already did
      if (o.product !== 'listing' || ['review', 'done'].indexOf(o.status) < 0) return orderPage(o);
      if (!M.open || M.off.indexOf('classified') >= 0) return stop('Not right now.', 'We’re not taking these at the moment. <a href="' + to('talk') + '">Talk to Saul</a> and he’ll sort you out.');
      if (!M.card) return stop('Almost open.', 'We’re setting up card payments. <a href="' + to('talk') + '">Talk to Saul</a> and he’ll book you in himself.');
      var d = o.details, k = query.get('o');
      P = 'classified'; up = o; V = load(); document.title = 'Make it a classified — The Bold Italic';
      if (V.up !== k) V = { up: k, kind: 'event', city: d.city === 'la' ? 'la' : 'sf', name: o.title.slice(0, 90), starts: d.starts, ends: d.ends || '', time: d.time || '', venue: d.venue || '', address: d.address || '', category: d.category, price: d.price || '', link: d.link || '', blurb: d.blurb || '', you: o.name, email: o.email };
      if (!picked()) { var s = M.emails.filter(function (x) { return x.left; })[0]; V.slot = s ? String(s.id) : ''; }
      save(); draw();
      if (!pic(0) && o.photos[0]) fetch(o.photos[0].url).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b && !pic(0) && up) choose(0, b); }, function () {});      // their photo, cut for the email too
    });
    if (page === 'details') return api('mine', { o: query.get('o') }).then(function (o) { if (!astray(o)) detailsPage(o); });
    if (page === 'receipt') return api('mine', { o: query.get('o'), receipt: 1 }).then(function (o) { if (!astray(o)) receiptPage(o); });
    if (page === 'ad') return api('mine', { o: query.get('o') }).then(function (o) {                         // writing the classified that came with something bigger
      if (astray(o)) return;
      if (o.ad === undefined) return orderPage(o);
      if (o.ad) return location.replace(priv('order', o.ad.key));
      P = 'classified'; gift = o; V = load(); document.title = 'Write your classified — The Bold Italic';
      if (V.with !== query.get('o')) V = { with: query.get('o'), kind: o.product === 'photo' ? 'place' : 'event', name: o.title.slice(0, 90), address: o.details.address || '', venue: (o.details.where || '').slice(0, 120), city: o.details.city === 'la' || /los angeles|hollywood|santa monica|pasadena|long beach|\b9[01]\d{3}\b/i.test((o.details.address || '') + (o.details.where || '')) ? 'la' : 'sf' };
      if (!picked()) { var s = M.emails.filter(function (x) { return x.left; })[0]; V.slot = s ? String(s.id) : ''; }
      save(); draw();
      if (!pic(0) && o.photos[0]) fetch(o.photos[0].url).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b && !pic(0) && gift) choose(0, b); }, function () {});      // start with a photo they already gave us
    });
    if (page === 'fix') return api('mine', { o: query.get('o') }).then(function (o) {
      if (astray(o)) return;
      if (o.status !== 'changes') return orderPage(o);
      P = o.product; fix = o; V = Object.assign({}, o.details, { name: o.title, kind: o.kind, photos: o.photos, slot: o.slot, you: o.name, email: o.email }); V.city = V.city || 'sf'; document.title = 'Fix your ad — The Bold Italic'; draw();
    });
    if (page === 'review') return api('review', { k: query.get('k') }).then(function (o) { reviewPage(o, o.status === 'review' ? { '#ask': 'ask', '#refund': 'refund' }[location.hash] || '' : ''); });
    if (page === 'offer') return api('offer', { w: query.get('w') }).then(offerPage);
    stop('Nothing here.', 'That page doesn’t exist. The menu does.');
  }
  $$('[data-in]').forEach(function (el) { if (el.getAttribute('data-in') === CITY) el.hidden = false; else el.remove(); });      // the few words that differ by city
  if (page || !atHome) host.setAttribute('data-flow', '');
  run();
})();

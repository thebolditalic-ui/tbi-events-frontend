/* ============================================================
   TBI: map stories (2026-12-26, rounds 71, 72, 74 to 80, 89, 113, 115 and 116)
   ============================================================
   Loaded only on stories tagged Maps (see partials/tbi/map-head.hbs and default.hbs). Styles are in tbi-map.css.

   What it does to a map story, without changing anything in the editor:
   - draws the map in the site's own look: one set of filters, a pin for every place at every zoom, and a card that slides up
     on the map when one is tapped ("Read more" goes down to the write-up). A pin shows its number where there is room; where
     places crowd, some are small dots in the same color, which turn into their numbers as the map zooms in. (Until round 80
     crowded pins were joined into "12 spots" pills. Saul found them hard to use: on a phone they hid 8 places in 10.);
   - turns each write-up into a white card like the weekly roundups, numbered to match its pin, with
     "See on map" and "Directions" under it;
   - adds a "Jump to" row under the map when the story has two or more section headings;
   - says what a place costs under its address, in bold, when the write-up has a bold line of its own such as "What it costs to
     get in: $150 a year". When five or more places have one, "In Brief" and a white box right under the map list every place
     and its cost, in the order of the story, and each name goes to its write-up. That takes the place of the "Jump to" row.
     The box reads those lines, so a price is only ever changed in one spot. Words in brackets at the end of the line go under
     the price in smaller type (Saul, 2027-01-01, rounds 113 and 115);
   - sets a line that opens with "Where we found" and the bulleted list under it ("Where we found club fees:", then links) in
     small type at the end of the card, above the buttons (Saul, 2027-01-01, round 116);
   - turns an "In brief" list into white cards, one per neighborhood, that open and close (phones start with the first one
     open). Every place gets its pin's number and a "See more details" link down to its write-up, which then shows a
     "Back to the list" link;
   - where a story is only a list, with no write-ups, gives each place its number and a "See on map" link;
   - puts a place's other photos right under its first one, on the right, on wide screens: one at the same width, or two
     side by side at half the width. Three or more stay in a row under the text, and on phones they all follow the text
     (Saul, 2026-12-28, round 89);
   - sets photo captions in a small white pill on the lower part of the photo. On phones, lists with more than 15 photos show
     small ones, and there a "Photo credit" pill opens the caption;
   - asks Ghost for light WebP copies of the photos (the photo viewer still opens the full one).

   Where the pins come from. Either kind of map card works:
   1. The cards made through 2026: their own Leaflet script still runs, out of sight, and this file reads its pins and
      presses its chips and switches. Editing the list of places in the card still changes the map.
   2. A plain list of places (for new maps):
        <div data-tbi-map><script type="application/json">
        { "title": "The San Francisco ramen map",
          "cats":  [["a", "Ramen specialists", "#C8472B"], ["b", "Izakaya and sushi", "#E9B03A"]],
          "spots": [["a", "Marufuku Ramen", 37.78502, -122.43151, "1581 Webster St · Japantown"]],
          "note":  "Hours change, so check before you go." }
        </script></div>
      Each place can carry three more, in this order: a line for its card on the map, a website, and where "Directions" should
      go when that isn't the pin (a trailhead, say: "Palomarin Trailhead, Bolinas, CA").
      A map of areas (zip codes, neighborhoods) also carries "areas": {"94105, Rincon Hill": "<shape>"}. Each shape belongs to
      the pin of that name and is shaded in the pin's color; tapping it opens the pin's card. A shape is one or more
      outlines in Google's encoded polyline format, with a space between them, and "!" before each hole in an outline
      (tools/map-story/shapes.py makes them).
      "backdrop": {"label": "What burned", "color": "#C8472B", "shape": "<shape>"} shades one area behind the pins, with its own
      line in the key. It isn't anybody's pin and can't be tapped.
      "far": ["The Cliff House"] names places so far off that the map should open without them. They are still on it.
      "lines": {"Lands End": "<line>"} draws a route for a pin, such as a trail, in the pin's color. A line is in the same format as a
      shape, with a space between pieces. The pin marks where to start. Tapping either one zooms to the whole route and opens the
      card, and closing the card goes back to where the map was.
      "directions": false leaves "Directions" off, for places nobody would drive to, like a zip code.

   How to write an "In brief" list: a heading that says exactly "In brief", then for each neighborhood a label (a bold line
   or a smaller heading) and a bulleted list, each bullet opening with the place's name in bold, then its address and
   link. A photo among the lists moves to the write-up of the place its caption names.

   How a pin finds its write-up: by name, with the street address as a tie-breaker. The write-up is a heading that
   carries the place's name ("Marufuku Ramen | Japantown"), then its details line, photo and text, up to the next
   heading or line. A photo sitting just above a heading goes with that heading if its caption names the place. A pin with no write-up is a plain dot and its card on the map shows everything it has.

   Ads. Mediavine looks only at the pieces that sit directly in the story. It puts an ad after a piece that is a plain
   block or a flex row with words and no picture, never after a heading, and wants three pieces between ads. So a card is
   three pieces: the photo, the words (display: list-item, which it won't use), and the line with "See on map" and
   "Directions", a plain <p>. Ads can then only fall between cards, and as often as before. If you change the card, keep
   that: no flex or block display on .tbi-mp-spot, nothing pictured in .tbi-mp-go, and keep the hidden words in
   .tbi-mp-go, because the house banner counts paragraphs of 60 characters or more. Essays (long write-ups) are left as
   ordinary text, with a number on each name, for the same reason.
   Nothing may come between the map and the list of costs, or inside the list (Saul, 2027-01-01). So the list is inside the
   map's own piece, and the house game and the first ad after the map land beneath the list.

   If anything goes wrong the page shows as it did before (tbiMaps.plain in map-head.hbs).
   To undo all of it: take the two map lines out of default.hbs, or activate the round before this one. */
(function () {
  'use strict';
  var W = window, D = document, M = W.tbiMaps;
  var root = D.querySelector('.post-template .main-content');
  if (!M || !M.on || !root) return;
  var GL = 'https://unpkg.com/maplibre-gl@5.24.1/dist/', TILES = 'https://tiles.openfreemap.org/styles/positron';
  var PHONE = W.matchMedia('(max-width:767px)').matches;
  var INK = '#1E1B1B';

  /* ---------- helpers ---------- */
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function text(n) { return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function all(sel, from) { return [].slice.call((from || root).querySelectorAll(sel)); }
  function norm(s) {
    s = String(s || '').toLowerCase().replace(/&/g, ' and ');
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/['\u2018\u2019`]/g, '').replace(/[^a-z0-9#]+/g, ' ').trim();
  }
  /* is one phrase, whole words only, inside another? */
  function has(hay, needle) { if (!needle) return false; var i = hay.indexOf(needle), n = needle.length; while (i >= 0) { if ((i === 0 || hay.charAt(i - 1) === ' ') && (i + n === hay.length || hay.charAt(i + n) === ' ')) return true; i = hay.indexOf(needle, i + 1); } return false; }
  /* "3465 W 6th St" -> "3465 6th" */
  function street(s) { var m = norm(s).replace(/\b(n|s|e|w|north|south|east|west)\b/g, ' ').replace(/\s+/g, ' ').match(/\b(\d{1,5}) ([a-z0-9]+)/); return m ? m[1] + ' ' + m[2] : ''; }
  function lite(u, w) { return /\/content\/images\/(size\/w\d+\/)?20\d\d\//.test(u) ? u.replace(/\/content\/images\/(size\/w\d+\/)?20/, '/content/images/size/w' + w + '/format/webp/20') : ''; }
  function rgb(c) { var m = String(c).match(/\d+(\.\d+)?/g); return m ? m.slice(0, 3).map(Number) : [200, 71, 43]; }
  function hex(c) { return c.charAt(0) === '#' ? [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }) : rgb(c); }
  /* dark or white figures on a pin, whichever reads better */
  function ink(c) { var l = hex(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 1.05 / (0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] + 0.05) < 3.6 ? INK : '#fff'; }

  /* ---------- 1. the pins ---------- */
  /* a shape's outlines: a list of areas, each one a ring of [lng, lat] and then the rings of its holes */
  function rings(s) {
    return s ? s.split(' ').map(function (a) { return a.split('!').map(function (e) {
      var i = 0, y = 0, x = 0, r = []; function step() { var b, k = 0, v = 0; do { b = e.charCodeAt(i++) - 63; v |= (b & 31) << k; k += 5; } while (b >= 32); return v & 1 ? ~(v >> 1) : v >> 1; }
      while (i < e.length) { y += step(); x += step(); r.push([x / 1e5, y / 1e5]); } return r;
    }); }) : null;
  }
  function fromList() {
    var node = root.querySelector('[data-tbi-map]'), d, keys = [], only = -1;
    if (!node) return null;
    d = JSON.parse(node.querySelector('script').textContent);
    return {
      node: node, title: d.title, toggles: [], areas: !!d.areas, nogo: d.directions === false, back: d.backdrop && { label: d.backdrop.label, color: d.backdrop.color, area: rings(d.backdrop.shape) },
      inView: d.far ? function (p) { return d.far.indexOf(p.name) < 0; } : null, always: !!d.far,
      note: (d.note ? esc(d.note) + ' ' : '') + 'Basemap &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, tiles by <a href="https://openfreemap.org/">OpenFreeMap</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a>.',
      cats: d.cats.map(function (c) { keys.push(c[0]); return { label: c[1], color: c[2] }; }),
      pins: d.spots.map(function (s) { return { cat: keys.indexOf(s[0]), name: s[1], ll: [s[2], s[3]], addr: s[4] || '', rows: [], notes: s[5] || '', links: s[6] ? [{ t: 'Website', u: s[6] }] : [], go: s[7] || '', area: rings((d.areas || {})[s[1]]), line: (rings((d.lines || {})[s[1]]) || []).map(function (a) { return a[0]; }) }; }),
      show: function (k) { only = k; }, isShown: function (p) { return only < 0 || p.cat === only; }
    };
  }

  function fromOldCard() {
    M.start.splice(0).forEach(function (f) { f.call(W); });
    var map = M.maps.filter(function (m) { return root.contains(m.getContainer()); })[0];
    if (!map) return null;
    var node = map.getContainer(); while (node.parentElement !== root) node = node.parentElement;
    var up = {};
    function html(m) { var h = m.getPopup && m.getPopup() && m.getPopup().getContent(); return h ? (h.outerHTML || String(h)) : ''; }
    /* a pin is known by where it is and what its popup says: some cards make new pins every time a filter changes */
    function id(m) { if (m.tbiId == null) { var h = m.getLatLng ? html(m) : '', ll = h && m.getLatLng(); m.tbiId = h ? ll.lat.toFixed(6) + ',' + ll.lng.toFixed(6) + h : ''; } return m.tbiId; }
    function look() { up = {}; map.eachLayer(function (m) { var k = id(m); if (k) up[k] = 1; }); }
    function read(m, d) {
      var ll = m.getLatLng(), a = d.querySelector('.pop-addr, .pop-meta');
      var tags = all('.pop-tag', d).map(text); all('.pop-tags', d).forEach(function (n) { n.remove(); });
      if (a) all('br', a).forEach(function (b) { b.replaceWith(' \u00b7 '); });
      return { key: id(m), ll: [ll.lat, ll.lng], cat: -1, name: text(d.querySelector('.pop-name')), addr: a && a.className === 'pop-meta' ? text(a).split(' \u00b7 ').reverse().join(' \u00b7 ') : text(a), first: text(d.querySelector('.pop-drink')), tags: tags,
        rows: all('.pop-row', d).map(function (r) { var k = r.querySelector('.k, .pop-k'), v = r.querySelector('.v, .pop-v'), t = text(k); return [t.replace(/:$/, ''), v ? text(v) : text(r).slice(t.length).trim()]; }),
        notes: [text(d.querySelector('.pop-notes')), text(d.querySelector('.pop-free'))].filter(Boolean).join(' '),
        links: all('a[href]', d).map(function (l) { return { t: text(l).replace(/\s*\u2192$/, ''), u: l.getAttribute('href') }; }) };
    }
    var chips = all('.dot', node).map(function (dot) {
      var c = dot.parentElement, cs = W.getComputedStyle(dot), col = rgb(cs.backgroundColor), lab = c.querySelector('.lab');
      if (col[0] + col[1] + col[2] > 720) col = rgb(cs.borderTopColor);
      col = 'rgb(' + col.join(',') + ')';
      return { el: c, label: text(lab || c), sub: lab ? text(c.querySelector('.sub')) : '', color: col === 'rgb(217,150,27)' ? '#E9B03A' : col };
    });
    function lit(c) { return !(c.classList.contains('off') || c.getAttribute('data-on') === 'false' || c.getAttribute('aria-pressed') === 'false'); }
    function press(k) { chips.forEach(function (c, i) { if (lit(c.el) !== (k < 0 || i === k)) c.el.click(); }); }
    var marks = [], seen = {}; map.eachLayer(function (m) { var k = id(m); if (k && !seen[k]) { seen[k] = 1; marks.push(m); } });
    var popups = new DOMParser().parseFromString(marks.map(function (m) { return '<section>' + html(m) + '</section>'; }).join(''), 'text/html').body.children;
    var pins = marks.map(function (m, i) { return read(m, popups[i]); }).filter(function (p) { return p.name; });
    if (!pins.length) return null;
    /* which filter each pin belongs to: leave one chip on at a time and see what stays */
    chips.forEach(function (c, i) { press(i); look(); pins.forEach(function (p) { if (up[p.key]) p.cat = i; }); });
    press(-1); look();
    var view = map.getBounds(), foot = node.querySelector('[id$="footer"], [class*="footer"], [class$="-foot"]');
    return {
      node: node, title: text(node.querySelector('h1, .cm-title')), note: foot ? foot.innerHTML : '', cats: chips, pins: pins,
      toggles: all('input[type=checkbox], .tog', node).filter(function (n) { return !(n.tagName !== 'INPUT' && n.querySelector('input')) && !(n.closest('label') && n.closest('label').style.display === 'none'); }).map(function (n) {
        var box = n.tagName === 'INPUT';
        return { label: text(box ? n.closest('label') : n), on: function () { return box ? n.checked : n.classList.contains('on'); }, flip: function () { n.click(); look(); } };
      }),
      show: function (k) { press(k); look(); }, isShown: function (p) { return !!up[p.key]; },
      inView: function (p) { return view.contains(p.ll); }
    };
  }

  /* ---------- 2. the write-ups ---------- */
  function findSpots(src) {
    var kids = [].filter.call(root.children, function (n) { return !/^(SCRIPT|STYLE|LINK|META|TITLE)$/.test(n.tagName) && n !== src.node; });
    var after = kids.filter(function (n) { return src.node.compareDocumentPosition(n) & 4; });
    var CLOSE = /not-for-profit media organization|become a paid subscriber|^(got|have) a (news )?tip\b|^saul sugarman is |^(all |top )?photo(s|graphs?|graphy)? (are |is )?(courtesy|by|credits?|via|from|of)\b|^words (and|by)\b|^this (guide|map|article|story|list) (was|first|is)\b|^original(ly)? (story|published)/i;
    var names = {}; src.pins.forEach(function (p) { names[norm(p.name)] = 1; });
    function isHead(n) { return /^H[1-4]$/.test(n.tagName); }
    function lead(n) { var b = n.tagName === 'P' && n.firstElementChild; return !!b && /^(STRONG|B)$/.test(b.tagName) && text(n).indexOf(text(b)) === 0 && !!names[norm(text(b))]; }
    /* names in bold that open one short paragraph after another are a list, not write-ups: leave those alone */
    var leads = kids.filter(lead), run = leads.filter(function (n) { return n.nextElementSibling && lead(n.nextElementSibling); }).length;
    var bold = leads.length > 2 && run < leads.length * 0.3;
    function starts(n) { return isHead(n) || (bold && lead(n)); }
    function flat(s) { return norm(s).replace(/\b(n|s|e|w|north|south|east|west)\b/g, ' ').replace(/\s+/g, ' '); }
    var blocks = [];
    kids.forEach(function (n, i) {
      if (!starts(n)) return;
      var parts = [], j = i + 1;
      while (j < kids.length && !starts(kids[j]) && kids[j].tagName !== 'HR' && !(kids[j].tagName === 'P' && CLOSE.test(text(kids[j]))) && !(src.node.compareDocumentPosition(n) & 2 && src.node.compareDocumentPosition(kids[j]) & 4)) parts.push(kids[j++]);
      var t = text(isHead(n) ? n : n.firstElementChild).replace(/^\d{1,3}[.)]\s+/, ''), ps = parts.filter(function (p) { return p.tagName === 'P'; }), list = parts.some(function (p) { return /^[UO]L$/.test(p.tagName); });
      var det = [ps[0], ps[ps.length - 1]].filter(function (p) { return p && isDetails(p); }).map(text).concat(isHead(n) ? [] : [text(n)]).join(' ');
      blocks.push({ h: n, parts: parts, full: norm(t), first: norm(t.split(/\s*\|\s*/)[0]), list: list, det: flat(det), body: flat(parts.map(text).join(' ')) + ' ' + flat(det), pins: [],
        segs: t.split(/\s*\|\s*|\s+[\u2014\u2013-]\s+/).concat(t.replace(/\s*\([^)]*\)/g, ''), t.split(/\s*\|\s*|\s+\u2014\s+|,\s+/)).map(norm).filter(Boolean) });
    });
    /* photos set above the heading they belong to: the caption says so for the first one, and the next ones follow suit */
    var front = false, dull = /^(photo|photos|image|courtesy|from|view|with|that|this|the|and|san|francisco|los|angeles)$/;
    function words(t) { return norm(t).split(' ').filter(function (w) { return w.length > 3 && !dull.test(w); }); }
    blocks.forEach(function (b, i) {
      var f = kids[kids.indexOf(b.h) - 1], a = blocks[i - 1]; if (!f || !isPhoto(f) || !a || a.parts[a.parts.length - 1] !== f) { front = false; return; }
      var w = words(text(f.querySelector('figcaption')) + ' ' + (f.querySelector('img').alt || '')), hit = function (t) { return w.some(function (x) { return has(t, x); }); };
      front = hit(b.full) ? !hit(a.full) : front && !hit(a.full) && a.parts.length > 2; if (!front) return;
      a.parts.pop(); b.parts.unshift(f);
    });
    /* each pin goes to the write-up whose name fits best; the street address settles ties, or stands in for a changed name */
    src.pins.forEach(function (p) {
      var n = norm(p.name), bare = norm(p.name.replace(/\s*\([^)]*\)/g, '')), st = street(p.addr), best = null, top = 29, w = n.split(' ');
      blocks.forEach(function (b) {
        if (!b.parts.length) return;
        var s = 0;
        if (b.segs.indexOf(n) >= 0 || b.segs.indexOf(bare) >= 0) s = 100;
        else if (n.length > 3 && !/^and /.test(n) && (has(b.full, n) || has(b.full, bare))) s = 60 + Math.min(30, bare.length);
        else if (!b.list) b.segs.forEach(function (g) { if (g.length > (g === b.first ? 3 : 5) && (bare + ' ').indexOf(g + ' ') === 0) s = Math.max(s, 50 + Math.min(30, g.length)); });
        if (!s || /\?\s*$/.test(b.h.textContent)) return;
        s += w.filter(function (x) { return has(b.full, x); }).length; if (st) s += has(b.body, st) ? 25 : street(b.det) ? -35 : 0;
        if (s > top) { top = s; best = b; }
      });
      if (best) best.pins.push(p); else p.loose = true;
    });
    var bare0 = blocks.filter(function (b) { return !b.pins.length && !b.list && b.det; });
    src.pins.forEach(function (p) {
      var st = p.loose && street(p.addr), b = st && bare0.filter(function (x) { return has(x.det, st); })[0];
      if (b) { b.pins.push(p); p.loose = false; }
    });
    var spots = blocks.filter(function (b) { return b.pins.length; });
    /* a heading set just like the matched ones, but whose place isn't on the map, gets the same card without a number */
    var tags = {}; spots.forEach(function (b) { tags[b.h.tagName] = (tags[b.h.tagName] || 0) + 1; });
    if (spots.length > 2) spots = blocks.filter(function (b) { return b.pins.length || (tags[b.h.tagName] > spots.length * 0.6 && !b.list && isDetails(b.parts[0]) && !/\?\s*$/.test(b.h.textContent)); });
    return { spots: spots, blocks: blocks, after: after, leads: leads };
  }
  function isDetails(p) {
    if (!p || p.tagName !== 'P') return false;
    var t = text(p), it = all('em, i', p).filter(function (e) { return !e.parentElement.closest('em, i'); }).reduce(function (n, e) { return n + text(e).length; }, 0);
    if (!t || t.length > 340) return false;
    return it > t.length * 0.85 || !!p.querySelector('br') || /^\d/.test(t) || (t.length < 60 && !!p.querySelector('a') && text(p.querySelector('a')).length > t.length * 0.8);
  }

  function build(src, found) {
    var spots = found.spots; root.classList.add('tbi-mp'); if (!spots.length || spots[0].row) return;
    var ranked = spots.length > 1 && spots.every(function (b) { return /^\s*\d{1,3}[.)]\s/.test(b.h.textContent); });
    var mid = spots.map(function (b) { return b.parts.reduce(function (n, p) { return n + (p.tagName === 'P' ? text(p).length : 0); }, 0); }).sort(function (a, b) { return a - b; })[spots.length >> 1];
    var photos = spots.filter(function (b) { return b.parts.some(isPhoto); }).length;
    var long = mid > 900 || (mid > 550 && spots.length < 15 && photos < spots.length / 2);
    if (long) root.classList.add('tbi-mp-long'); if (photos > 15 || spots.length > 40) root.classList.add('tbi-mp-small');
    var no = 0;
    spots.forEach(function (b) {
      var h = b.h, raw = h.textContent, m = raw.match(/^\s*(\d{1,3})[.)]\s+/);
      if (b.pins.length) b.no = ranked ? +m[1] : ++no;
      b.cat = b.pins.length ? b.pins[0].cat : -1;
      b.pins.forEach(function (p) { p.spot = b; });
      try { card(b, src, m, long); } catch (e) { if (W.console) console.error('[tbi-map.js] card', text(h), e); }
    });
    settle();
  }

  /* a plain letter G, so people know "Directions" opens Google Maps */
  var G_MARK = '<span class="tbi-mp-g" aria-hidden="true">G</span>';

  /* Google Maps directions. An address that opens with its own venue ("Rickshaw Stop, 155 Fell St") doesn't need the pin's name too */
  function dirs(name, addr, ll, go) {
    if (go) return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(go);
    var venue = /^\D+\d/.test(addr), alone = !/[,\u00b7]/.test(addr.replace(/, *(#|ste|unit|suite).*$/i, ''));
    var where = ll[0] > 37.7 && ll[0] < 37.84 && ll[1] < -122.35 && ll[1] > -122.53 ? 'San Francisco, CA' : alone && ll[0] > 33.5 && ll[0] < 35 && ll[1] > -119.3 && ll[1] < -117.4 ? 'Los Angeles, CA' : 'CA';
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([venue ? '' : name.replace(/\s*\(.*?\)/g, ''), addr.replace(/\s*\([^)]*\)/g, '').replace(/\s*\u00b7\s*/g, ', '), where].filter(Boolean).join(', '));
  }

  /* a bold line that says what the place costs: "What it costs to get in: $150 a year" */
  var COST = /^(what it costs\b[^:]{0,30}):\s*(?=\S)/i;
  var SOURCES = /^where we found\b.{0,60}:$/i;
  function card(b, src, rank, long) {
    var h = b.h, bold = h.tagName === 'P', color = b.cat >= 0 ? src.cats[b.cat].color : '#5f5647', rest = '', name, d = null, parts = b.parts.slice(), i;
    /* the name, and what follows it on the same line */
    if (bold) {
      name = text(h.firstElementChild); d = el('p'); while (h.firstElementChild.nextSibling) d.appendChild(h.firstElementChild.nextSibling);
      if (d.firstChild && d.firstChild.nodeType === 3) d.firstChild.nodeValue = d.firstChild.nodeValue.replace(/^\s*[,.]?\s*/, '').replace(/^[a-z]/, function (c) { return c.toUpperCase(); });
    } else {
      var t = text(h); if (rank) t = t.replace(/^\d{1,3}[.)]\s+/, '');
      var cut = t.match(/^(.*?)\s*\|\s*(.*)$/) || t.match(/^(.*\S)\s+\u2014\s+(.*)$/);
      name = cut ? cut[1] : t; rest = cut ? cut[2] : '';
      if (!cut && !parts.some(isDetails) && (cut = t.match(/^(.*?)\s*\(([^)]+)\)$/))) { name = cut[1]; rest = cut[2]; }
    }
    b.name = name;
    var label = el('span', 'tbi-mp-t');
    if (h.querySelector('a') && !rest) { while (h.firstChild) label.appendChild(h.firstChild); if (rank) { var tn = D.createTreeWalker(label, 4).nextNode(); if (tn) tn.nodeValue = tn.nodeValue.replace(/^\s*\d{1,3}[.)]\s+/, ''); } }
    else label.textContent = name;
    h.textContent = ''; if (b.no) { h.appendChild(el('span', 'tbi-mp-n', String(b.no))); h.classList.add('is-numbered'); } h.appendChild(label); h.classList.add('tbi-mp-name');
    /* the details line: the paragraph after the name, or a closing line of its own in italics, or the address from the pin */
    if (!d) for (i = 0; i < parts.length && !d; i++) { if (parts[i].tagName === 'FIGURE') continue; if (parts[i].tagName === 'P' && isDetails(parts[i])) d = parts.splice(i, 1)[0]; break; }
    if (!d && parts.length && isDetails(parts[parts.length - 1]) && /\d/.test(text(parts[parts.length - 1]))) d = parts.pop();
    if (!d) { d = el('p'); if (b.pins.length === 1) d.textContent = b.pins[0].addr; }
    d.classList.add('tbi-mp-info');
    /* a line break before a lone web address becomes a dot; other lines stay lines */
    all('br', d).forEach(function (br) {
      var tail = '', n = br.nextSibling; while (n && n.nodeName !== 'BR') { tail += n.textContent; n = n.nextSibling; }
      tail = tail.trim(); if (!tail) { br.remove(); return; }
      if (/\s/.test(tail) || tail.length > 60) return;
      var w = D.createTreeWalker(d, 4), last = null, x; while ((x = w.nextNode()) && !(br.compareDocumentPosition(x) & 4)) if (x.nodeValue.trim()) last = x;
      if (last && !/[ap]\.m\.\s*$/i.test(last.nodeValue)) last.nodeValue = last.nodeValue.replace(/\.?\s*$/, '');
      br.replaceWith(' \u00b7 ');
    });
    (function (w, x) { while ((x = w.nextNode())) x.nodeValue = x.nodeValue.replace(/\s\|\s/g, ' \u00b7 '); })(D.createTreeWalker(d, 4));
    if (rest && !has(norm(text(d)), norm(rest))) { if (text(d)) d.insertBefore(D.createTextNode(' \u00b7 '), d.firstChild); d.insertBefore(el('span', 'tbi-mp-hood', esc(rest)), d.firstChild); }
    var cost = null; for (i = 0; i < parts.length && !cost; i++) if (parts[i].tagName === 'P' && COST.test(text(parts[i]))) cost = parts.splice(i, 1)[0];
    if (cost) { b.costs = text(cost).match(COST)[1]; b.cost = text(cost).replace(COST, ''); cost.classList.add('tbi-mp-info', 'tbi-mp-cost'); }
    /* the line under the card. It is what ads and the house banner go after: see the notes at the top */
    var many = b.pins.length > 1, p0 = b.pins[0], go = el('p', 'tbi-mp-go');
    if (p0) go.innerHTML = '<a href="#tbi-map" data-show="' + b.no + '">' + (b.pins.length === 2 ? 'See both on the map' : many ? 'See all ' + b.pins.length + ' on the map' : 'See on map') + '<span class="tbi-mp-vh">: ' + esc(b.name + (p0.addr && !many ? ', ' + p0.addr : '')) + '</span></a>' +
      (many || src.nogo ? '' : ' <a href="' + esc(dirs(p0.name, p0.addr, p0.ll, p0.go)) + '" target="_blank" rel="noopener">Directions' + G_MARK + '<span class="tbi-mp-vh"> to ' + esc(b.name) + ' in Google Maps</span></a>');
    b.go = go;
    if (long) { /* an essay: number and links, but the text stays as it is */
      b.top = h; if (!h.id) h.id = 'spot-' + b.no; b.id = h.id; b.nodes = []; /* the filters narrow the map only */
      h.classList.add('tbi-mp-lead'); h.style.setProperty('--c', color); h.style.setProperty('--t', ink(color));
      if (!d.parentNode && text(d)) h.parentNode.insertBefore(d, h.nextSibling);
      if (p0) (cost || (d.parentNode ? d : h)).insertAdjacentElement('afterend', go);
      b.img = b.parts.map(function (p) { return p.tagName === 'FIGURE' && p.querySelector('img'); }).filter(Boolean)[0];
      return;
    }
    /* a card is up to three pieces side by side in the story: the photo, the words, the links. See "Ads" at the top */
    var box = el('article', 'tbi-mp-spot'), fig = null, txt = el('div', 'tbi-mp-text');
    box.style.setProperty('--c', color); box.style.setProperty('--t', ink(color));
    h.parentNode.insertBefore(box, h);
    for (i = 0; i < parts.length; i++) if (isPhoto(parts[i])) { fig = parts.splice(i, 1)[0]; break; }
    box.appendChild(h); if (text(d)) box.appendChild(d); if (cost) box.appendChild(cost);
    if (fig) {
      fig.classList.add('tbi-mp-photo'); box.classList.add('has-photo'); box.parentNode.insertBefore(fig, box);
      var cap = fig.querySelector('figcaption');
      if (cap && text(cap) && has(norm(name), norm(text(cap)))) { var im = fig.querySelector('img'); if (!im.alt) im.alt = name; cap.classList.add('tbi-mp-vh'); cap = null; }
      /* phones, long lists: the photo is too small for its caption, so a "Photo credit" pill opens it */
      if (cap && text(cap) && PHONE && root.classList.contains('tbi-mp-small')) {
        var cb = el('button', 'tbi-mp-pc', /^(photo|image|courtesy)/i.test(text(cap)) ? 'Photo credit' : 'Photo info'); cb.type = 'button'; cb.setAttribute('aria-expanded', 'false');
        cb.addEventListener('click', (function (f, x) { return function (e) { e.preventDefault(); e.stopPropagation(); shut(); f.classList.add('is-cap'); x.setAttribute('aria-expanded', 'true'); }; })(fig, cb)); fig.appendChild(cb);
      }
    }
    /* where the facts came from: a line that opens with "Where we found" and the list of links under it (round 116) */
    for (i = 0; i < parts.length - 1; i++) if (parts[i].tagName === 'P' && SOURCES.test(text(parts[i])) && /^[UO]L$/.test(parts[i + 1].tagName)) {
      var from = el('div', 'tbi-mp-from'); from.appendChild(parts[i]); from.appendChild(parts[i + 1]); parts.splice(i, 2, from);
    }
    /* more photos of the same place: under the first one on wide screens, after the text on phones (round 89) */
    var strip = null; parts.forEach(function (p) { if (isPhoto(p)) { if (!strip) strip = el('div', 'tbi-mp-more'); strip.appendChild(p); } else txt.appendChild(p); });
    box.appendChild(txt);
    if (strip) { txt.appendChild(strip); if (strip.children.length < 2) strip.classList.add('is-one'); if (strip.children.length < 3) extras.push({ el: strip, box: box, words: txt }); }
    if (p0) box.insertAdjacentElement('afterend', go); else box.classList.add('no-go');
    b.top = fig || box; b.top.id = b.id = b.no ? 'spot-' + b.no : 'spot-' + norm(name).replace(/ /g, '-');
    b.nodes = [fig, box, p0 && go].filter(Boolean); b.img = fig && fig.querySelector('img');
    var nx = (p0 ? go : box).nextElementSibling; if (nx && nx.tagName === 'HR' && nx.nextElementSibling && starts.indexOf(nx.nextElementSibling) >= 0) nx.classList.add('tbi-mp-off');
  }
  var starts = []; /* where each write-up begins */
  var extras = [], WIDE = W.matchMedia('(min-width:768px)');
  function settle() { extras.forEach(function (s) { if (WIDE.matches) s.box.insertBefore(s.el, s.box.firstChild); else s.words.appendChild(s.el); s.el.classList.toggle('is-under', WIDE.matches); }); }
  if (WIDE.addEventListener) WIDE.addEventListener('change', settle); else if (WIDE.addListener) WIDE.addListener(settle);
  /* an opened photo credit closes on the next tap anywhere else */
  function shut(e) { all('.is-cap').forEach(function (f) { if (e && f.contains(e.target)) return; f.classList.remove('is-cap'); var x = f.querySelector('.tbi-mp-pc'); if (x) x.setAttribute('aria-expanded', 'false'); }); }
  D.addEventListener('click', shut);
  function isPhoto(n) { return n.tagName === 'FIGURE' && n.classList.contains('kg-image-card') && !!n.querySelector('img'); }

  /* ---------- 2b. lists of places: "In brief", and stories that are only a list ---------- */
  function isLabel(n) { return /^H[34]$/.test(n.tagName) || (n.tagName === 'P' && !!n.querySelector('strong, b') && text(n).length < 90 && text(n.querySelector('strong, b')) === text(n)); }
  /* "<b>La Taqueria</b> — 2889 Mission St · Website" or "Zeitgeist, 199 Valencia St (Website)": the name, then the rest */
  function split(n) {
    var b = n.firstElementChild, t = n.firstChild, m;
    if (b && /^(STRONG|B)$/.test(b.tagName) && text(b) && text(n).indexOf(text(b)) === 0) return { name: text(b).replace(/[.,:]$/, ''), bold: b };
    while (t && !String(t.nodeValue || '').trim()) t = t.nextSibling;
    m = t && t.nodeType === 3 && t.nodeValue.match(/^\s*(.+?)(?:,|\s+[\u2014\u2013-]|\s+\u00b7)\s+(?=\d)/);
    return m ? { name: m[1], node: t, cut: m[0].length } : null;
  }
  function findLists(src, found) {
    var list = found.after, out = { h: null, groups: [], figs: [], rows: [] }, label = null, i, n, k;
    function row(node) { var s = split(node); return { li: node, cut: s, name: s ? s.name : '', st: street(text(node).slice(s ? s.name.length : 0)) }; }
    function next(j) { while (list[++j] && isPhoto(list[j])); return list[j]; }
    for (i = 0; i < list.length && !(/^H[2-4]$/.test(list[i].tagName) && /^in brief$/i.test(text(list[i]))); i++);
    if (i < list.length) for (out.h = list[i], k = i + 1; k < list.length; k++) {
      n = list[k];
      if (/^[UO]L$/.test(n.tagName)) { out.groups.push({ label: label, ul: n, rows: [].map.call(n.children, row) }); label = null; }
      else if (isPhoto(n)) out.figs.push(n);
      else if (!label && isLabel(n) && next(k) && /^[UO]L$/.test(next(k).tagName)) label = n;
      else break;
    }
    if (found.spots.length) {
      var all1 = [].concat.apply([], out.groups.map(function (g) { return g.rows; }));
      /* each bullet to its write-up: by name, then by street address */
      all1.forEach(function (r) {
        var a = norm(r.name), top = 59; if (!a) return;
        found.spots.forEach(function (b) {
          if (b.brief) return;
          var s = b.segs.indexOf(a) >= 0 ? 100 : has(b.full, a) || (b.first.length > 3 && has(a, b.first)) ? 60 : 0; if (!s) return;
          if (r.st) s += has(b.det, r.st) || b.pins.some(function (p) { return street(p.addr) === r.st; }) ? 50 : b.det || b.pins.length ? -30 : 0;
          if (s > top) { top = s; r.spot = b; }
        });
        if (r.spot) r.spot.brief = r;
      });
      if (!all1.length || all1.filter(function (r) { return r.spot; }).length < all1.length * 0.6) { all1.forEach(function (r) { if (r.spot) r.spot.brief = null; }); return null; }
      /* the photos in the list belong to one place each, and that place's write-up is where they go */
      out.figs = out.figs.filter(function (f) {
        var c = norm(text(f.querySelector('figcaption'))), r = c && all1.filter(function (x) { var a = norm(x.name); return x.spot && (a === c || (a + ' ').indexOf(c + ' ') === 0 || (c + ' ').indexOf(a + ' ') === 0); }).filter(function (x) { return !x.spot.parts.some(isPhoto); })[0];
        if (!r) return true; found.blocks.forEach(function (b) { b.parts = b.parts.filter(function (p) { return p !== f; }); }); r.spot.parts.unshift(f); return false;
      });
      out.brief = true; return out;
    }
    /* no write-ups anywhere: the list itself is the story */
    var nodes = [], free = src.pins.slice();
    list.forEach(function (x) { if (/^[UO]L$/.test(x.tagName)) nodes.push.apply(nodes, x.children); });
    if (nodes.length < 3) nodes = found.leads.length > 5 ? list.filter(function (x) { return x.tagName === 'P' && split(x) && split(x).bold && /\d/.test(text(x)); }) : [];
    out.rows = nodes.map(row).filter(function (r) {
      var a = norm(r.name), top = 59, best = -1;
      free.forEach(function (p, j) { var b = norm(p.name), s = a === b ? 100 : has(a, b) || has(b, a) ? 60 : 0; if (s && r.st && street(p.addr)) s += street(p.addr) === r.st ? 50 : -30; if (s > top) { top = s; best = j; } });
      if (best >= 0) r.pin = free.splice(best, 1)[0]; return !!r.pin;
    });
    if (out.rows.length < 5 || out.rows.length < nodes.length * 0.7) return null;
    found.spots = out.rows.map(function (r, j) { var b = { h: r.li, no: j + 1, name: r.pin.name, pins: [r.pin], parts: [], nodes: [r.li], cat: r.pin.cat, id: 'spot-' + (j + 1), row: true }; r.pin.spot = r.spot = b; return b; });
    return out;
  }
  /* one numbered line: the name, then the address and links, and whatever else the line says */
  function drawRow(r, src, more) {
    var n = r.li, s = r.spot, d = el('span', 'tbi-mp-rd'), t, w, x, c = s && s.cat >= 0 ? src.cats[s.cat].color : '#5f5647';
    n.classList.add('tbi-mp-row'); n.style.setProperty('--c', c); n.style.setProperty('--t', ink(c));
    if (!r.cut) return;
    if (r.cut.bold) r.cut.bold.remove(); else r.cut.node.nodeValue = r.cut.node.nodeValue.slice(r.cut.cut);
    while (n.firstChild) d.appendChild(n.firstChild);
    w = D.createTreeWalker(d, 4); x = w.nextNode(); if (x) x.nodeValue = x.nodeValue.replace(/^[\s\u00a0.,\u00b7\u2014\u2013-]+/, '');
    /* "199 Valencia St (Website · Instagram)" loses its brackets */
    t = [].filter.call(d.childNodes, function (y) { return y.nodeType === 3; });
    if (t.length > 1 && /\(\s*$/.test(t[0].nodeValue) && /^\s*\)\s*$/.test(t[t.length - 1].nodeValue)) { t[0].nodeValue = t[0].nodeValue.replace(/\s*\(\s*$/, ' \u00b7 '); t[t.length - 1].remove(); }
    for (w = D.createTreeWalker(d, 4); (x = w.nextNode());) x.nodeValue = x.nodeValue.replace(/[\s\u00a0]*\u00b7[\s\u00a0]*/g, '\u00a0\u00b7 ');
    /* "525 Valencia St — Kaiseki-trained Japanese curry": what follows the dash is a line of its own */
    var say = null; if (n.tagName === 'P') t.some(function (y) { var k = y.nodeValue.search(/\s[\u2014\u2013]\s/); if (k < 0 || !y.parentNode) return false; say = el('span', 'tbi-mp-rt'); var z = y.splitText(k); while (z) { var nx = z.nextSibling; say.appendChild(z); z = nx; } say.firstChild.nodeValue = say.firstChild.nodeValue.replace(/^\s*[\u2014\u2013]\s*/, ''); return true; });
    if (s && s.no) n.appendChild(el('span', 'tbi-mp-n', String(s.no)));
    n.appendChild(el('strong', 'tbi-mp-rn', esc(r.name))); n.appendChild(D.createTextNode(' ')); if (text(d)) n.appendChild(d);
    if (s && more) { n.id = 'brief-' + (s.no || norm(s.name).replace(/ /g, '-')); n.appendChild(D.createTextNode(' ')); n.appendChild(el('a', 'tbi-mp-down', 'See more details<span class="tbi-mp-vh"> about ' + esc(s.name) + '</span>')).href = '#' + s.id; r.go = n.lastChild; }
    else if (s) { n.id = s.id; if (text(d)) d.appendChild(D.createTextNode('\u00a0\u00b7 ')); d.insertAdjacentHTML('beforeend', '<a href="#tbi-map" data-show="' + s.no + '">See on map<span class="tbi-mp-vh">: ' + esc(s.name) + '</span></a>'); }
    if (say) { n.appendChild(D.createTextNode(' ')); n.appendChild(say); }
  }
  function drawLists(L, src, areas) {
    if (!L) return null;
    root.classList.add('tbi-mp-listy');
    if (!L.brief) {
      L.rows.forEach(function (r) { drawRow(r, src, false); if (r.li.parentElement !== root) r.li.parentElement.classList.add('tbi-mp-rows', 'is-card'); else r.li.classList.add('is-card'); });
      return null;
    }
    L.h.classList.add('tbi-mp-brief', 'tbi-mp-star');
    L.groups.forEach(function (g, i) {
      var box = el('details', 'tbi-mp-group'), n = g.rows.length; box.open = !PHONE || i === 0;
      box.innerHTML = '<summary><h3>' + esc(g.label ? text(g.label) : L.h.textContent) + '</h3><span></span></summary>';
      g.ul.parentNode.insertBefore(box, g.ul); box.appendChild(g.ul); g.ul.classList.add('tbi-mp-rows');
      if (g.label) { if (g.label.id) box.id = g.label.id; areas.forEach(function (a) { if (a.h === g.label) a.h = box; }); g.label.remove(); }
      function rank(r) { return r.spot && r.spot.no || 999; }
      g.rows.map(function (r, j) { return [rank(r), j, r]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (x) { g.ul.appendChild(x[2].li); });
      g.rows.forEach(function (r) { drawRow(r, src, true); if (r.spot) r.spot.nodes.push(r.li); });
      g.el = box; g.n = box.querySelector('summary span'); g.n.textContent = n + (n === 1 ? ' spot' : ' spots');
    });
    if (PHONE && L.groups.length > 2) {
      var b = el('button', 'tbi-mp-allopen', 'Open all'); b.type = 'button'; L.h.insertAdjacentElement('afterend', b);
      b.onclick = function () { var o = !L.groups.every(function (g) { return g.el.open; }); L.groups.forEach(function (g) { g.el.open = o; }); };
      var say = function () { b.textContent = L.groups.every(function (g) { return g.el.open; }) ? 'Close all' : 'Open all'; }; L.groups.forEach(function (g) { g.el.addEventListener('toggle', say); });
    }
    /* down to the write-up, and a way back up to the same line */
    root.addEventListener('click', function (e) {
      var a = e.target.closest('.tbi-mp-down, .tbi-mp-back'), r; if (!a) return;
      L.groups.some(function (g) { return g.rows.some(function (x) { if (x.go === a || x.back === a) r = x; return !!r; }) && (g.el.open = true); }); if (!r) return;
      all('.tbi-mp-back').forEach(function (x) { x.remove(); });
      if (r.go !== a) return;
      r.back = el('a', 'tbi-mp-back', 'Back to the list'); r.back.href = '#' + r.li.id;
      var h = r.spot.h; h.parentNode.insertBefore(r.back, h);
    });
    /* the filters narrow this list too */
    return function (live) {
      var left = 0;
      L.groups.forEach(function (g) {
        g.rows.forEach(function (r) { if (!r.spot) r.li.classList.toggle('tbi-mp-off', live); });
        var n = g.rows.filter(function (r) { return !r.li.classList.contains('tbi-mp-off'); }).length; left += n;
        g.el.classList.toggle('tbi-mp-off', !n); g.n.textContent = n + (n === 1 ? ' spot' : ' spots');
        if (live && g.was == null) g.was = g.el.open; if (live) g.el.open = true; else if (g.was != null) { g.el.open = g.was; g.was = null; }
      });
      L.h.classList.toggle('tbi-mp-off', !left); return left;
    };
  }

  /* Light photos, for every photo in the story. Each one asks for a copy about twice as wide, in pixels, as it shows: that is all
     the eye can use. Same rule as partials/tbi/light-photos.hbs (2026-12-31; before that a card photo loaded as if it filled the page). */
  function lighten() {
    var small = root.classList.contains('tbi-mp-small'), phone = W.matchMedia('(max-width:767px)').matches;
    all('figure img.kg-image').forEach(function (i) {
      var u = i.getAttribute('src') || '', a = lite(u, 600) + ' 600w'; if (!lite(u, 600) || /\.gif$/i.test(u)) return;
      var more = i.closest('.tbi-mp-more'), card = i.closest('.tbi-mp-spot, .tbi-mp-photo'), full = Math.min(+i.getAttribute('width') || 2000, 2000);
      i.loading = 'lazy';
      i.sizes = more ? '(max-width:767px) 44vw, 290px' : card ? (small ? '(max-width:767px) 104px, 290px' : '(max-width:767px) 90vw, 290px') : '(max-width:1080px) 100vw, 1040px';
      if (more || (card && !phone)) i.srcset = a;
      else if (card) i.srcset = small ? lite(u, 320) + ' 320w' : a + ', ' + lite(u, 720) + ' 720w';
      else i.srcset = a + ', ' + (phone ? lite(u, 800) + ' 800w' : lite(u, 1000) + ' 1000w' + (full > 1000 ? ', ' + lite(u, 1600) + ' 1600w' : ''));
    });
  }

  /* ---------- 3. sections and the "Jump to" row ---------- */
  function findAreas(found) {
    var tops = found.spots.map(function (b) { return b.h; }), out = [], cur = null;
    function took(n) { var i = tops.indexOf(n); if (i >= 0 && cur) cur.spots.push(found.spots[i]); return i >= 0; }
    found.after.forEach(function (n) {
      if (took(n) || (/^[UO]L$/.test(n.tagName) && [].filter.call(n.children, took).length)) return;
      if (/^H[23]$/.test(n.tagName)) { cur = { h: n, name: text(n).split('|')[0].trim(), spots: [], lines: 0 }; out.push(cur); }
      else if (cur && /^[UO]L$/.test(n.tagName)) cur.lines += n.children.length;
      else if (cur && found.leads.indexOf(n) >= 0) cur.lines++;
    });
    var a = out.filter(function (x) { return x.spots.length; }), l = out.filter(function (x) { return !x.spots.length && x.lines > 1; });
    if (a.length > 1 && l.length > 1 && l.some(function (x) { return a.some(function (y) { return y.name === x.name; }); })) l = [];
    return out.filter(function (x) { return a.indexOf(x) >= 0 || l.indexOf(x) >= 0; });
  }

  /* ---------- 3b. the contents: every place and what it costs ---------- */
  function contents(box, spots) {
    var sum = el('div', 'tbi-mp-sum', '<h2 class="tbi-mp-star">In Brief</h2><nav class="tbi-mp-toc" aria-label="' + esc(spots.filter(function (b) { return b.costs; })[0].costs) + '"><ol></ol></nav>'), list = sum.lastChild, ol = list.firstChild;
    spots.forEach(function (b) {
      var m = (b.cost || '').match(/^(.*?)\s*\(([^()]*)\)\s*$/) || ['', b.cost || '', ''], li = el('li');
      li.id = 'list-' + b.id.replace(/^spot-/, '');
      li.innerHTML = '<a href="#' + esc(b.id) + '"><b>' + esc(b.name) + '</b> <span' + (/^unknown/i.test(m[1]) ? ' class="is-unknown"' : '') + '>' + esc(m[1]) + (m[2] ? ' <small>' + esc(m[2]) + '</small>' : '') + '</span></a>';
      ol.appendChild(li); if (b.nodes.length) b.nodes.push(li); /* the map's filters narrow this list too */
    });
    box.appendChild(sum);
    /* down to the write-up, and a way back up to the same line */
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a'), b = a && spots.filter(function (x) { return '#' + x.id === a.getAttribute('href'); })[0], back; if (!b) return;
      all('.tbi-mp-back').forEach(function (x) { x.remove(); });
      back = el('a', 'tbi-mp-back', 'Back to the list'); back.href = '#' + a.parentNode.id; back.onclick = function () { back.remove(); };
      b.h.parentNode.insertBefore(back, b.h);
    });
    return sum;
  }

  /* ---------- 4. the map ---------- */
  function mapBlock(src, spots, areas, lists) {
    var box = el('section', 'tbi-mp-box'), pins = src.pins, map = null, marks = {}, on = null, cat = -1, shaded = false, lined = false, was = null, gone = null, spread = [], kept = {}, G;
    box.id = 'tbi-map'; box.setAttribute('aria-label', 'Map');
    function chip(k, label, n, extra) { return '<button type="button" class="tbi-mp-chip" aria-pressed="' + (k < 0) + '" data-cat="' + k + '"' + (extra || '') + '>' + (k < 0 ? '' : '<i></i>') + '<b>' + label + '</b> <span>' + n + '</span></button>'; }
    var chips = src.cats.length > 1 ? chip(-1, 'All', pins.length) + src.cats.map(function (c, k) { return chip(k, esc(c.label) + (c.sub ? '<small>' + esc(c.sub) + '</small>' : ''), pins.filter(function (p) { return p.cat === k; }).length, ' style="--c:' + c.color + '"'); }).join('') : '';
    var tog = src.toggles.map(function (t, i) { return '<button type="button" class="tbi-mp-chip tbi-mp-tog" aria-pressed="false" data-tog="' + i + '"><i></i><b>' + esc(t.label) + '</b></button>'; }).join('');
    var priced = spots.filter(function (b) { return b.cost; }).length > 4, sum = null;
    var jump = areas.length > 1 && !priced ? el('nav', 'tbi-mp-jump', '<p>Jump to</p><div>' + areas.map(function (a, i) { if (!a.h.id) a.h.id = 'area-' + (i + 1); return '<a href="#' + esc(a.h.id) + '" data-area="' + i + '">' + esc(a.name) + ' <span>' + (a.spots.length || a.lines) + '</span></a>'; }).join('') + '</div>') : null;
    if (jump) jump.setAttribute('aria-label', 'Jump to a section');
    box.innerHTML = '<h2 class="tbi-mp-star">' + esc(src.title) + '</h2><div class="tbi-mp-panel"><div class="tbi-mp-tools">' + chips + (src.back ? '<span class="tbi-mp-key"><i style="--c:' + esc(src.back.color) + '"></i>' + esc(src.back.label) + '</span>' : '') + (tog ? '<span class="tbi-mp-togs">' + tog + '</span>' : '') + '</div><p class="tbi-mp-count" aria-live="polite" hidden></p><div class="tbi-mp-map"><div class="tbi-mp-peek" hidden></div></div><p class="tbi-mp-credit"><span class="tbi-mp-hint" hidden>Zoom in to see every number. </span>' + src.note + '</p></div>';
    all('a', box.querySelector('.tbi-mp-credit')).forEach(function (a) { a.className = 'tbi-mp-credit-l'; });
    /* the map has its own title, so a heading over it that only says "The Map" goes */
    var over = src.node.previousElementSibling; while (over && /^(SCRIPT|STYLE|LINK|META|TITLE)$/.test(over.tagName)) over = over.previousElementSibling;
    if (over && /^H[2-4]$/.test(over.tagName) && /^(the )?map$/i.test(text(over))) over.classList.add('tbi-mp-off');
    src.node.parentNode.insertBefore(box, src.node); box.appendChild(src.node);
    if (priced) sum = contents(box, spots); else if (jump) box.insertBefore(jump, src.node);
    var mapEl = box.querySelector('.tbi-mp-map'), peek = box.querySelector('.tbi-mp-peek'), count = box.querySelector('.tbi-mp-count'), hint = box.querySelector('.tbi-mp-hint');
    /* room around the pins when the map opens. On phones there are two ways to clear the zoom buttons, beside them or under
       them, and the one that opens closer in is used */
    var PADS = PHONE ? [{ top: 26, bottom: 26, left: 22, right: 58 }, { top: 120, bottom: 26, left: 22, right: 22 }] : [{ top: 32, bottom: 32, left: 50, right: 66 }], SIZES = [28, 26, 24];
    if (src.areas) { box.classList.add('tbi-mp-areas'); SIZES = [23, 21]; PADS = PHONE ? [{ top: 14, bottom: 14, left: 10, right: 46 }, { top: 112, bottom: 14, left: 10, right: 10 }] : [{ top: 24, bottom: 24, left: 40, right: 60 }]; }
    function pad(b) {
      function y(d) { return Math.log(Math.tan(Math.PI / 4 + d * Math.PI / 360)); }
      var w = (b.getEast() - b.getWest()) * Math.PI / 180 || 1e-9, h = y(b.getNorth()) - y(b.getSouth()) || 1e-9;
      return PADS.map(function (p) { return { p: p, z: Math.min((mapEl.clientWidth - p.left - p.right) / w, (mapEl.clientHeight - p.top - p.bottom) / h) }; }).sort(function (m, n) { return n.z - m.z; })[0].p;
    }

    function shown() { return pins.filter(src.isShown); }
    function bounds(list) { var b = new G.LngLatBounds(); list.forEach(function (p) { b.extend([p.ll[1], p.ll[0]]); (p.area || []).map(function (a) { return a[0]; }).concat(p.line || []).forEach(function (l) { l.forEach(function (q) { b.extend(q); }); }); }); return b; }
    /* what the map opens on: every pin, unless a few far-off ones would shrink the rest */
    function home() {
      if (!src.inView) return pins;
      var near = pins.filter(src.inView); if (src.always && near.length) return near; if (near.length === pins.length || near.length < pins.length * 0.6) return pins;
      function span(l) { var y = l.map(function (p) { return p.ll[0]; }), x = l.map(function (p) { return p.ll[1]; }); return Math.max(Math.max.apply(0, y) - Math.min.apply(0, y), (Math.max.apply(0, x) - Math.min.apply(0, x)) * 0.8); }
      return span(pins) > span(near) * 1.6 ? near : pins;
    }
    /* maps of areas: each pin's area is shaded in its color, under the street names, and opens the pin when tapped */
    function shade() {
      var top = map.getStyle().layers.filter(function (l) { return l.type === 'symbol'; })[0], under = top && top.id, k = src.back;
      if (k && !map.getSource('tbi-back')) {
        map.addSource('tbi-back', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: k.area } } });
        map.addLayer({ id: 'tbi-back', type: 'fill', source: 'tbi-back', paint: { 'fill-color': k.color, 'fill-opacity': 0.3 } }, under);
        map.addLayer({ id: 'tbi-back-line', type: 'line', source: 'tbi-back', paint: { 'line-color': k.color, 'line-width': 1.4, 'line-opacity': 0.8 } }, under);
      }
      if (!lined && pins.some(function (p) { return p.line && p.line.length; })) {
        var round = { 'line-cap': 'round', 'line-join': 'round' };
        map.addSource('tbi-ways', { type: 'geojson', data: { type: 'FeatureCollection', features: pins.map(function (p, i) { return p.line && p.line.length && { type: 'Feature', properties: { i: i, c: p.cat >= 0 ? src.cats[p.cat].color : INK }, geometry: { type: 'MultiLineString', coordinates: p.line } }; }).filter(Boolean) } });
        map.addLayer({ id: 'tbi-way-edge', type: 'line', source: 'tbi-ways', layout: round, paint: { 'line-color': '#fff', 'line-width': 6.5, 'line-opacity': 0.9 } }, under);
        map.addLayer({ id: 'tbi-way', type: 'line', source: 'tbi-ways', layout: round, paint: { 'line-color': ['get', 'c'], 'line-width': 3.6 } }, under);
        map.addLayer({ id: 'tbi-way-on', type: 'line', source: 'tbi-ways', filter: ['==', ['get', 'i'], -1], layout: round, paint: { 'line-color': INK, 'line-width': 5 } }, under);
        map.addLayer({ id: 'tbi-way-tap', type: 'line', source: 'tbi-ways', layout: round, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 24 } }, under);
        map.on('click', 'tbi-way-tap', function (e) { var f = e.features && e.features[0]; if (f) open(pins[f.properties.i]); });
        map.on('mouseenter', 'tbi-way-tap', function () { map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', 'tbi-way-tap', function () { map.getCanvas().style.cursor = ''; });
        lined = true; draw();
      }
      if (shaded || !pins.some(function (p) { return p.area; })) return;
      map.addSource('tbi-areas', { type: 'geojson', data: { type: 'FeatureCollection', features: pins.map(function (p, i) { return p.area && { type: 'Feature', properties: { i: i, c: p.cat >= 0 ? src.cats[p.cat].color : INK }, geometry: { type: 'MultiPolygon', coordinates: p.area } }; }).filter(Boolean) } });
      map.addLayer({ id: 'tbi-area', type: 'fill', source: 'tbi-areas', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.6 } }, under);
      map.addLayer({ id: 'tbi-area-line', type: 'line', source: 'tbi-areas', paint: { 'line-color': '#fff', 'line-width': 1.6 } }, under);
      map.addLayer({ id: 'tbi-area-on', type: 'line', source: 'tbi-areas', filter: ['==', ['get', 'i'], -1], paint: { 'line-color': INK, 'line-width': 2.6 } }, under);
      map.on('click', 'tbi-area', function (e) { var f = e.features && e.features[0]; if (f) open(pins[f.properties.i]); });
      map.on('mouseenter', 'tbi-area', function () { map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', 'tbi-area', function () { map.getCanvas().style.cursor = ''; });
      shaded = true; draw();
    }
    function draw() {
      if (shaded || lined) {
        var some = ['in', ['get', 'i'], ['literal', shown().map(function (p) { return pins.indexOf(p); })]], now = ['==', ['get', 'i'], on ? pins.indexOf(on.pin || on.spot.pins[0]) : -1];
        if (shaded) { map.setFilter('tbi-area', some); map.setFilter('tbi-area-line', some); map.setFilter('tbi-area-on', now); }
        if (lined) { map.setFilter('tbi-way-edge', some); map.setFilter('tbi-way', some); map.setFilter('tbi-way-tap', some); map.setFilter('tbi-way-on', now); }
      }
      var list = shown(); list.forEach(function (p) { p.at = map.project([p.ll[1], p.ll[0]]); });
      var key = map.getZoom().toFixed(3) + '|' + list.map(function (p) { return pins.indexOf(p); }).join();
      if (kept.key !== key) kept = { key: key, l: (map.getZoom() >= 14.5 ? near(list) : place(list)).map(function (q) { return { p: q.p, dx: q.x - q.p.at.x, dy: q.y - q.p.at.y, s: q.s, dot: q.dot }; }) };
      spread = kept.l.map(function (q) { return { p: q.p, x: q.p.at.x + q.dx, y: q.p.at.y + q.dy, s: q.s, dot: q.dot }; });
      if (hint) { hint.hidden = !spread.some(function (q) { return q.dot && num(q.p); }); hint = null; }
      if (on) spread = make(spread);
      var seen = {};
      spread.sort(function (a, b) { return (num(a.p) || 999) - (num(b.p) || 999); }).forEach(function (q) {
        var p = q.p, i = pins.indexOf(p), k = marks[i], t = num(p) && !q.dot ? String(num(p)) : '', look = [q.s, t, q.on].join(), x = q.x - p.at.x, y = q.y - p.at.y, b; seen[i] = 1;
        if (!k) { k = marks[i] = { b: button(p) }; k.m = new G.Marker({ element: k.b, offset: [x, y] }).setLngLat([p.ll[1], p.ll[0]]).addTo(map); }
        else if (Math.abs(k.x - x) > 0.05 || Math.abs(k.y - y) > 0.05) k.m.setOffset([x, y]);
        k.x = x; k.y = y; if (k.look === look) return; k.look = look; b = k.b; b.textContent = t;
        b.classList.toggle('is-dot', !t); b.classList.toggle('is-on', !!q.on);
        b.style.width = b.style.height = q.s + 'px'; b.style.fontSize = Math.min(16, Math.round(q.s * 0.46)) - (t.length > 2 ? 2 : 0) + 'px'; b.style.zIndex = q.on ? 4 : t ? 2 : 1;
      });
      Object.keys(marks).forEach(function (i) { if (!seen[i]) { marks[i].m.remove(); delete marks[i]; } });
    }
    function button(p) {
      var n = num(p), c = p.cat >= 0 ? src.cats[p.cat].color : INK, b = el('button', 'tbi-mp-pin'); b.type = 'button'; b.style.setProperty('--c', c); b.style.setProperty('--t', ink(c));
      b.dataset.name = (n ? n + '. ' : '') + p.name; b.setAttribute('aria-label', b.dataset.name + (p.addr ? ', ' + p.addr : ''));
      b.onclick = function (e) { e.stopPropagation(); open(p, false, !e.detail); };
      b.onmouseenter = function () { var x = b.getBoundingClientRect(), m = mapEl.getBoundingClientRect(); b.classList.toggle('to-l', x.left - m.left > m.width - 150); b.classList.toggle('to-r', x.left - m.left < 130); b.classList.toggle('to-b', x.top - m.top < 40); };
      return b;
    }
    function num(p) { return p.spot && p.spot.no || 0; }
    function lit(p) { return on && (on.pin ? on.pin === p : on.spot === p.spot); }
    /* close up, every number shows and ones that would overlap are pushed apart */
    function near(list) {
      var l = list.map(function (p, i) { return { p: p, x: p.at.x + i * 0.01, y: p.at.y, s: num(p) ? SIZES[0] : 22, dot: !num(p) }; });
      for (var t = 0; t < 60; t++) l.forEach(function (a, i) { for (var j = i + 1; j < l.length; j++) push(a, l[j], 30, 0.5); });
      return l;
    }
    /* moves two markers apart until they are d apart: a by `part` of the way, b by the rest */
    function push(a, b, d, part) {
      var ux = b.x - a.x, uy = b.y - a.y, h, k; if (ux >= d || ux <= -d || uy >= d || uy <= -d) return 0;
      h = Math.sqrt(ux * ux + uy * uy) || 0.01; if (h >= d) return 0;
      k = (d - h) / h; a.x -= ux * k * part; a.y -= uy * k * part; b.x += ux * k * (1 - part); b.y += uy * k * (1 - part); return 1;
    }
    /* farther out, in this order: every number, if a small step aside is enough; or as many numbers as fit, and dots for the
       rest; or, where that's little more than half or they would push the dots out of place, dots for all until it zooms in */
    function place(list) {
      var N = list.filter(num), rest = list.filter(function (p) { return !num(p); }), set, left = [], d, i, s;
      function off(l) { return l.map(function (q) { return Math.hypot(q.x - q.p.at.x, q.y - q.p.at.y); }); }
      function sum(l) { return off(l).reduce(function (t, h) { return t + h; }, 0); }
      var piled = N.some(function (p) { return N.filter(function (q) { return Math.abs(q.at.x - p.at.x) < 10 && Math.abs(q.at.y - p.at.y) < 10; }).length > 6; });
      for (i = piled ? SIZES.length : 0, s = SIZES[SIZES.length - 1]; i < SIZES.length; i++) {
        s = SIZES[i]; set = N.map(function (p, k) { return { p: p, x: p.at.x + Math.cos(k * 2.4) / 2, y: p.at.y + Math.sin(k * 2.4) / 2, s: s }; }); settle(set, [], (s - 2) / s);
        if (Math.max.apply(0, off(set).concat(0)) < 20 && sum(set) <= set.length * 7) { d = dots(rest, set); if (sum(d) <= list.length * 5) return set.concat(d); break; }
      }
      set = [];
      N.forEach(function (p) {
        for (var r = 0; r <= 10; r += 2.5) for (var k = 0, n = r ? 12 : 1; k < n; k++) {
          var x = p.at.x + r * Math.cos(k * 0.5236), y = p.at.y + r * Math.sin(k * 0.5236);
          if (set.every(function (q) { return Math.abs(q.x - x) >= s - 2 || Math.abs(q.y - y) >= s - 2 || Math.hypot(q.x - x, q.y - y) >= s - 2; })) return set.push({ p: p, x: x, y: y, s: s });
        }
        left.push(p);
      });
      d = dots(left.concat(rest), set, 1); return set.length >= N.length * 0.55 && sum(d) <= list.length * 5 ? set.concat(d) : dots(list, [], 1);
    }
    /* dots, as big as fits, moved off the numbers and off each other */
    function dots(list, set, tiny) {
      var out = [], S = [20, 17, 15, 13, 12, 11, 10, 9].filter(function (s) { return (!tiny || s < 14) && (!set.length || s > 11); });
      for (var i = 0; i < S.length; i++) {
        out = list.map(function (p, k) { return { p: p, x: p.at.x + Math.cos(k * 2.4) / 2, y: p.at.y + Math.sin(k * 2.4) / 2, s: S[i], dot: true }; }); settle(out, set, 0.82);
        out.off = out.reduce(function (t, q) { return t + Math.hypot(q.x - q.p.at.x, q.y - q.p.at.y); }, 0) / (out.length || 1); if (out.off < 4) break;
      }
      return out;
    }
    /* l is kept in order from left to right, so each marker is only compared with its neighbors */
    function settle(l, set, gap) {
      var all = l; l = l.slice(); function across(a, b) { return a.x - b.x; }
      for (var t = 0, any = 1; t < 50 && any; t++) {
        any = t < 30; l.sort(across);
        for (var i = 0; i < l.length; i++) {
          var a = l[i], j; if (t < 30) { a.x += (a.p.at.x - a.x) * 0.05; a.y += (a.p.at.y - a.y) * 0.05; }
          for (j = i + 1; j < l.length && l[j].x - a.x < a.s; j++) any = push(a, l[j], a.s * gap, 0.5) || any;
          for (j = 0; j < set.length; j++) any = push(a, set[j], (a.s + set[j].s) / 2 - 2, 1) || any;
        }
      }
      if (!set.length) return;
      all.forEach(function (a) { /* any still caught under a number get the nearest free place */
        function free(x, y) { return set.every(function (b) { return Math.hypot(b.x - x, b.y - y) >= (a.s + b.s) / 2 - 3; }) && all.every(function (b) { return b === a || Math.hypot(b.x - x, b.y - y) >= a.s * 0.6; }); }
        if (free(a.x, a.y)) return;
        for (var r = 3; r < 60; r += 3) for (var k = 0; k < 20; k++) { var x = a.x + r * Math.cos(k * 0.314), y = a.y + r * Math.sin(k * 0.314); if (free(x, y)) { a.x = x; a.y = y; return; } }
      });
    }
    /* the open place is bigger, on its exact spot, and the ones next to it step aside */
    function make(l) {
      var big = l.filter(function (q) { return lit(q.p); }).map(function (q) { return { p: q.p, x: q.p.at.x, y: q.p.at.y, s: num(q.p) ? (src.areas ? 34 : 38) : 28, dot: !num(q.p), on: true }; }), others = l.filter(function (q) { return !lit(q.p); });
      function by(q, d) { return big.some(function (b) { return Math.abs(b.x - q.x) < d && Math.abs(b.y - q.y) < d; }); }
      others.forEach(function (q) { if (!q.dot) big.forEach(function (b) { push(q, b, (q.s + b.s) / 2 - 3, 1); }); });
      var move = others.filter(function (q) { return q.dot && by(q, 60); }); settle(move, big.concat(others.filter(function (q) { return move.indexOf(q) < 0 && by(q, 100); })), 0.82); return big.concat(others);
    }
    /* what the map is fitted to: the filtered places, or all of them */
    function frame() { var b = bounds(cat >= 0 || src.toggles.some(function (t) { return t.on(); }) ? shown() : home()); return { b: b, how: { padding: pad(b), maxZoom: 15 } }; }
    /* the + button goes where the places are: on the open one, or, if the middle of the map would be left nearly empty, on the
       part of the view with the most of them. The - button ends on the whole map, not off to one side of it */
    function step(closer, by) {
      var w = mapEl.clientWidth, h = mapEl.clientHeight, to = { x: w / 2, y: h / 2 }, z = map.getZoom() + (closer ? 1 : -1), o = on && (on.pin || on.spot.pins[0]).ll;
      if (o) return map.easeTo({ zoom: z, around: [o[1], o[0]], duration: 300 }, by);
      if (!closer) { var f = frame(), c = shown().length && map.cameraForBounds(f.b, f.how); return map.easeTo(c && z < c.zoom + 0.5 && z + 1 > c.zoom + 0.05 ? { zoom: c.zoom, center: c.center, duration: 300 } : { zoom: z, duration: 300 }, by); }
      var v = shown().map(function (p) { return map.project([p.ll[1], p.ll[0]]); }).filter(function (q) { return q.x > 0 && q.y > 0 && q.x < w && q.y < h; });
      function hold(c) { return v.filter(function (q) { return Math.abs(q.x - c.x) < w * 0.22 && Math.abs(q.y - c.y) < h * 0.22; }); }
      var here = hold(to), best = here; v.forEach(function (q) { var l = hold(q); if (l.length > best.length) best = l; });
      if (here.length < best.length * 0.6) to = { x: best.reduce(function (t, q) { return t + q.x; }, 0) / best.length, y: best.reduce(function (t, q) { return t + q.y; }, 0) / best.length };
      map.easeTo({ zoom: z, center: map.unproject([to.x, to.y]), duration: 300 }, by);
    }
    mapEl.addEventListener('click', function (e) { var b = map && e.target.closest && e.target.closest('.maplibregl-ctrl-zoom-in, .maplibregl-ctrl-zoom-out'); if (b) { e.stopPropagation(); step(/zoom-in/.test(b.className), { originalEvent: e }); } }, true);
    /* a tap that just misses a pin still opens it */
    function closest(at) {
      var best = null, d = PHONE ? 15 : 5; if (src.areas || lined) return null;
      spread.forEach(function (q) { var e = map.project([q.p.ll[1], q.p.ll[0]]), h = Math.hypot(e.x + q.x - q.p.at.x - at.x, e.y + q.y - q.p.at.y - at.y) - q.s / 2; if (h < d) { d = h; best = q.p; } }); return best;
    }
    function open(p, whole, keys) {
      start(); if (!map) return;
      var s = p.spot, n = s && s.no, read = n && !s.row, many = whole && s && s.pins.length > 1, photo = s && s.img ? (lite(s.img.getAttribute('src') || '', 600) || s.img.currentSrc || s.img.src) : '', rows = p.rows.filter(function (r) { return r[1]; });
      on = { spot: s, pin: many ? null : p };
      var links = (read ? '<a href="#' + esc(s.id) + '">Read more</a>' : p.links.filter(function (l) { return !/^directions$/i.test(l.t); }).slice(0, 1).map(function (l) { return '<a href="' + esc(l.u) + '" target="_blank" rel="noopener">' + esc(l.t) + '</a>'; }).join('')) +
        (many || src.nogo ? '' : '<a href="' + esc(dirs(p.name, p.addr, p.ll, p.go)) + '" target="_blank" rel="noopener">Directions' + G_MARK + '<span class="tbi-mp-vh"> in Google Maps</span></a>');
      peek.className = 'tbi-mp-peek' + (photo ? '' : ' no-photo');
      peek.innerHTML = (photo ? '<img alt="" src="' + esc(photo) + '">' : '') + '<div><strong>' + (n ? n + '. ' : '') + esc(p.first ? p.first + ', ' + p.name : p.name) + '</strong><em>' + esc(many ? s.pins.length + ' addresses' : p.addr) + '</em>' +
        (read ? (rows[0] ? '<span class="tbi-mp-peek-1">' + esc(rows[0][1]) + '</span>' : '') : rows.map(function (r) { return '<span>' + (r[0] ? '<b>' + esc(r[0]) + ':</b> ' : '') + esc(r[1]) + '</span>'; }).join('') + (p.notes ? '<span>' + esc(p.notes) + '</span>' : '') + ((p.tags || []).length ? '<span>' + esc(p.tags.join(' \u00b7 ')) + '</span>' : '')) +
        '<p class="tbi-mp-peek-go">' + links + '</p></div><button class="tbi-mp-x" type="button" aria-label="Close">&times;</button>';
      peek.hidden = false; peek.scrollTop = 0; peek.querySelector('.tbi-mp-x').onclick = hide;
      if (keys) { peek.tabIndex = -1; peek.focus({ preventScroll: true }); }
      var room = peek.offsetHeight + 12;
      function mark() { if (gone) { was = gone; gone = null; } if (!was) was = { center: map.getCenter(), zoom: map.getZoom() }; }
      if (whole) was = gone = null;
      if (p.line && p.line.length && !many) { if (!whole) mark(); map.fitBounds(bounds([p]), { padding: { top: 36, left: 36, right: 62, bottom: room + 14 }, maxZoom: 16, duration: whole ? 0 : 450 }); }
      else if (many) map.fitBounds(bounds(s.pins), { padding: { top: 40, left: 40, right: 60, bottom: room + 20 }, maxZoom: 15, duration: 0 });
      else if (whole) map.jumpTo({ center: [p.ll[1], p.ll[0]], zoom: Math.max(map.getZoom(), 15.5) }), map.panBy([0, room / 2], { duration: 0 });
      else { var at = map.project([p.ll[1], p.ll[0]]), low = mapEl.clientHeight - room - 34; if (at.y > low && at.x < peek.offsetLeft + peek.offsetWidth + 20) { mark(); map.panBy([0, at.y - low], { duration: 250 }); } }
      draw();
    }
    function hide() { if (!on) return; on = null; peek.hidden = true; if (!map) return; draw(); if (!was) return;
      /* back to where the map was before the card moved it, unless this click also opened another one */
      var w = gone = was; was = null; setTimeout(function () { if (gone === w && !on) map.easeTo({ center: w.center, zoom: w.zoom, duration: 450 }); if (gone === w) gone = null; }, 0); }

    /* filters: the map and the cards together */
    function tidy() {
      var now = shown(), live = cat >= 0 || src.toggles.some(function (t) { return t.on(); });
      spots.forEach(function (s) { var gone = live && !s.pins.some(function (p) { return now.indexOf(p) >= 0; }); s.off = gone; s.nodes.forEach(function (n) { n.classList.toggle('tbi-mp-off', gone); }); });
      var left = lists && lists.tidy ? lists.tidy(live) : 0;
      areas.forEach(function (a, i) {
        if (!a.spots.length && !(lists && a.h === lists.h)) return; var n = a.spots.length ? a.spots.filter(function (s) { return !s.off; }).length : left, l = jump && jump.querySelector('[data-area="' + i + '"]');
        a.h.classList.toggle('tbi-mp-off', !n); if (l) { l.classList.toggle('tbi-mp-off', !n); l.querySelector('span').textContent = n; }
      });
      /* with cards hidden, ads would pile up next to each other: keep only those with something to read before them */
      var tall = 900, cut = spots.some(function (s) { return s.off && s.nodes.length; });
      [].forEach.call(root.children, function (n) {
        if (!/\bmv-ad-box\b/.test(n.className)) { tall += n.offsetHeight; return; }
        var gone = cut && tall < 500; n.classList.toggle('tbi-mp-off', gone); if (!gone) tall = 0;
      });
      count.hidden = !src.toggles.some(function (t) { return t.on(); });
      count.textContent = now.length ? now.length + ' of ' + pins.length + ' match' : 'Nothing matches. Turn a filter off to see more.';
      all('.tbi-mp-chip', box).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tog ? src.toggles[b.dataset.tog].on() : +b.dataset.cat === cat)); });
      if (map) { was = gone = null; if (now.length) { var f = frame(); f.how.duration = 0; map.fitBounds(f.b, f.how); } draw(); }
    }
    box.querySelector('.tbi-mp-tools').onclick = function (e) {
      var b = e.target.closest('.tbi-mp-chip'); if (!b) return; hide();
      if (b.dataset.tog) src.toggles[b.dataset.tog].flip(); else { cat = +b.dataset.cat; src.show(cat); }
      tidy();
    };
    root.addEventListener('click', function (e) {
      var a = e.target.closest('[data-show]'); if (!a) return; e.preventDefault();
      var s = spots.filter(function (x) { return x.no === +a.dataset.show; })[0]; if (!s) return;
      if (!s.pins.every(src.isShown)) { src.toggles.forEach(function (t) { if (t.on()) t.flip(); }); cat = -1; src.show(-1); tidy(); }
      (M.ok ? box : src.node).scrollIntoView(); open(s.pins[0], true);
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

    function start() {
      if (map || !W.maplibregl) return; G = W.maplibregl; var first = bounds(home());
      try {
        map = new G.Map({ container: mapEl, style: TILES, attributionControl: false, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false, bounds: first, fitBoundsOptions: { padding: pad(first), maxZoom: 15 }, maxZoom: 18.5 });
      } catch (e) { /* no WebGL here: go back to the old map */
        map = null; box.parentNode.insertBefore(src.node, box); if (sum) box.parentNode.insertBefore(sum, box); box.classList.add('tbi-mp-off'); src.node.classList.remove('tbi-mp-old'); src.node.style.marginBottom = '24px'; M.ok = false; M.plain(); return;
      }
      map.addControl(new G.NavigationControl({ showCompass: false }), 'top-right');
      map.addControl(new G.GeolocateControl({ trackUserLocation: false }), 'top-right');
      map.touchZoomRotate.disableRotation(); map.on('zoomend', draw); map.on('movestart', function (e) { if (e.originalEvent) was = null; }); map.on('click', function (e) { var p = closest(e.point); if (p && !lit(p)) open(p); else hide(); }); map.on('load', function () { try { shade(); } catch (e) { if (W.console) console.error('[tbi-map.js] areas', e); } M.drawn = true; }); draw(); M.map = map;
    }
    function soon() {
      if (!('IntersectionObserver' in W)) return start();
      var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); start(); } }, { rootMargin: '900px 0px' }); io.observe(mapEl);
    }
    if (W.maplibregl) soon(); else { var css = el('link'), js = el('script'); css.rel = 'stylesheet'; css.href = GL + 'maplibre-gl.css'; js.src = GL + 'maplibre-gl.js'; js.onload = soon; D.head.appendChild(css); D.head.appendChild(js); }
    return { open: open, start: start };
  }

  /* ---------- go ---------- */
  var t0 = W.performance ? performance.now() : 0;
  try {
    var src = fromList() || fromOldCard();
    if (!src) { M.plain(); return; }
    var found = findSpots(src), lists = findLists(src, found), areas = findAreas(found);
    starts = found.blocks.map(function (b) { return b.h; });
    src.node.classList.add('tbi-mp-old'); src.node.setAttribute('aria-hidden', 'true');
    build(src, found);
    if (lists) lists.tidy = drawLists(lists, src, areas);
    areas.forEach(function (a) { a.h.classList.add('tbi-mp-area'); });
    found.after.forEach(function (n) { if (n.tagName === 'H2' && !n.classList.contains('tbi-mp-name')) n.classList.add('tbi-mp-star'); });
    lighten();
    M.api = mapBlock(src, found.spots, areas, lists); M.ok = true; M.src = src; M.found = found; M.areas = areas; M.lists = lists; M.ms = W.performance ? Math.round(performance.now() - t0) : 0;
    D.documentElement.classList.remove('tbi-mp-wait');
  } catch (e) {
    if (W.console) console.error('[tbi-map.js]', e);
    all('.tbi-mp-old').forEach(function (n) { var b = n.closest('.tbi-mp-box'); if (b) b.parentNode.insertBefore(n, b); n.classList.remove('tbi-mp-old'); }); all('.tbi-mp-box').forEach(function (n) { n.remove(); });
    M.plain();
  }
})();

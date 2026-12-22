/* ============================================================
   §14  Weekly roundups: each pick in a white card (2026-12-21, round 50)
   ============================================================
   On a story whose headline starts "What to do" and says "this week", this marks each pick so
   §17 in tbi-site.css can draw it as one white card: the pick's name, its details line, its
   photo, its description.

   What counts as a pick: the lead ("If you only do one thing: ..."), and any small heading whose
   next paragraph is a details line, meaning it has the " · " dots between date, place and price.
   A small heading without one (a P.S., a thank-you note at the foot of the story) is left alone.

   - "If you only do one thing" becomes a plain heading above the lead pick's card (the script
     adds that heading and leaves the pick's name as the card's title).
   - "Free this week" stays a plain heading; the card under it holds the line, the photo and the list.
   - A photo goes inside the card of the pick it shows, under the details line, wherever it was
     put in the editor. Which pick that is, in this order:
       1. it is already under a details line, or between a pick's name and its details line;
       2. its caption or alt text names a pick (most of the words of the pick's name are in it);
       3. it sits between two picks: it goes with the one after it (a section heading in between
          does not matter), unless its caption plainly talks about the one before it;
       4. only one of the two is a pick: it goes with that one.
     A photo that fits none of these stays where it is. Each photo is placed once, on the first
     pass. Bookmark cards, videos and galleries are never moved.
   - The pieces of a card are kept next to each other. If the game banner or an ad lands between
     them, the later pieces are moved up, so the banner or ad follows the card.

   The banner and the ads arrive late, so the script runs again whenever something is added to
   the story (it watches for that, and stops after 80 passes), and a few times after the page loads.
   Nothing changes in the editor. To undo: delete this section and §17 in tbi-site.css. */
try {
(function () {
  var AD = /^(DIV|IFRAME|INS|ASIDE|SCRIPT|STYLE|NOSCRIPT)$/;
  var NOT_PHOTO = /kg-(bookmark|embed|video|audio|file|product|gallery|button|callout|toggle|header|signup)-card/;
  var DOTS = /[\u00b7\u2022|]/;
  var STOP = /^(the|and|for|with|from|this|that|your|photo|image|courtesy|night|show|live|tour|party|free|week|weekend|san|francisco|los|angeles|its|his|her|are|was|new|year|years|eve|day|days|holiday|holidays|christmas|xmas|winter|spring|summer|fall|annual|edition|presents|opening|closing|first|last|very|more|all|one|two)$/;
  function words(s) {
    s = (s || '').toLowerCase(); if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var seen = {}, out = [];
    s.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').forEach(function (w) { if (w.length >= 3 && !STOP.test(w) && !seen[w]) { seen[w] = 1; out.push(w); } });
    return out;
  }
  function run() {
    var h1 = document.querySelector('.post-template h1');
    var t = ((h1 && h1.textContent) || '').trim().toLowerCase();
    if (!/^what to do\b/.test(t) || !/this week/.test(t)) return;
    var root = document.querySelector('.post-template .main-content');
    if (!root) return;
    var any = false;
    function isAd(n) { return AD.test(n.tagName); }
    function isWrap(n) { return !!n && n.tagName === 'DIV' && n.classList.contains('tbi-article-content') && n.parentElement === root; }
    function after(x) {
      var n = x.nextElementSibling;
      if (!n && isWrap(x.parentElement)) n = x.parentElement.nextElementSibling;
      while (isWrap(n)) n = n.firstElementChild || n.nextElementSibling;
      return n || null;
    }
    function content() {
      var out = [];
      [].forEach.call(root.children, function (c) { if (isWrap(c)) [].push.apply(out, c.children); else out.push(c); });
      return out;
    }
    function isFree(n) { return n.tagName === 'H2' && /^free this week/i.test(n.textContent.trim()); }
    function details(h) { var n = after(h); while (n && (isAd(n) || n.tagName === 'FIGURE')) n = after(n); return (n && n.tagName === 'P') ? n : null; }
    function isPick(n) {
      if (n.tagName === 'H2') return n.classList.contains('tbi-ru-lead');
      if (n.tagName !== 'H3') return false;
      var d = details(n);
      return !!d && DOTS.test(d.textContent);
    }
    function isPhoto(n) { return n.tagName === 'FIGURE' && !NOT_PHOTO.test(n.className) && !!n.querySelector('img'); }
    function placePhotos() {
      var seq = content().filter(function (n) { return !isAd(n); });
      var picks = seq.filter(isPick), names = picks.map(function (h) { return words(h.textContent); });
      function back(i) { i--; while (i >= 0 && seq[i].tagName === 'FIGURE') i--; return i; }
      function fwd(i) { i++; while (i < seq.length && seq[i].tagName === 'FIGURE') i++; return i < seq.length ? i : -1; }
      function near(i, cap) {
        var seen = {}, c = 0;
        words(seq[i].textContent).forEach(function (w) { if (cap[w]) c++; });
        for (var x = i; x < seq.length; x++) {
          if (x > i && /^(H2|H3|HR)$/.test(seq[x].tagName)) break;
          if (seq[x].tagName !== 'FIGURE') words(seq[x].textContent).forEach(function (w) { if (cap[w] && !seen[w]) { seen[w] = 1; c++; } });
        }
        return c;
      }
      seq.forEach(function (fig, i) {
        if (fig._tbiRu || !isPhoto(fig)) return;
        fig._tbiRu = 1;
        var j = back(i), k = j >= 0 ? back(j) : -1, target = null;
        if (j >= 0 && isFree(seq[j])) return;
        if (j >= 0 && seq[j].tagName === 'P' && k >= 0 && (isFree(seq[k]) || isPick(seq[k]))) return;
        if (j >= 0 && isPick(seq[j])) target = seq[j];
        var cap = {}, capN = 0, fc = fig.querySelector('figcaption'), im = fig.querySelector('img');
        words((fc ? fc.textContent : '') + ' ' + (im ? im.getAttribute('alt') || '' : '')).forEach(function (w) { cap[w] = 1; capN++; });
        if (!target && capN) {
          var best = 0, hits = 0, dist = 1e9;
          picks.forEach(function (h, x) {
            var tw = names[x]; if (!tw.length) return;
            var hit = tw.filter(function (w) { return cap[w]; }).length, sc = hit / tw.length, d = Math.abs(seq.indexOf(h) - i);
            if (sc >= 0.6 && (sc > best || (sc === best && (hit > hits || (hit === hits && d < dist))))) { best = sc; hits = hit; dist = d; target = h; }
          });
        }
        if (!target) {
          var n = fwd(i), p = -1;
          if (n >= 0 && seq[n].tagName === 'H2' && !isPick(seq[n]) && !isFree(seq[n])) n = fwd(n);
          if (n >= 0 && !isPick(seq[n])) n = -1;
          for (var b = j; b >= 0; b--) {
            if (isPick(seq[b])) { p = b; break; }
            if (!/^(P|UL|OL|FIGURE)$/.test(seq[b].tagName)) break;
          }
          if (n >= 0 && p >= 0 && capN) { var sp = near(p, cap), sn = near(n, cap); target = seq[(sp >= 2 && sp > sn) ? p : n]; }
          else if (n >= 0 || p >= 0) target = seq[n >= 0 ? n : p];
        }
        if (!target) return;
        var anchor = details(target) || target;
        while (anchor.nextElementSibling && anchor.nextElementSibling.tagName === 'FIGURE' && anchor.nextElementSibling !== fig) anchor = anchor.nextElementSibling;
        if (anchor.nextElementSibling !== fig) anchor.parentNode.insertBefore(fig, anchor.nextSibling);
      });
    }
    function card(first, kind) {
      var parts = [first], n = after(first), prev = first, ps = first.tagName === 'P' ? 1 : 0, ul = first.tagName === 'UL';
      while (n && !(kind === 'free' && ul)) {
        var tag = n.tagName, nx = after(n);
        if (isAd(n)) { n = nx; continue; }
        var ok = tag === 'P' || tag === 'UL' || tag === 'OL' || (tag === 'FIGURE' && (kind === 'lead' || (kind === 'free' && !ul) || (kind === 'pick' && ps === 1)));
        if (!ok) break;
        if (prev.nextElementSibling !== n) prev.parentNode.insertBefore(n, prev.nextSibling);
        parts.push(n); prev = n; if (tag === 'P') ps++; if (tag === 'UL') ul = true;
        n = nx;
      }
      if (parts.length < (kind === 'free' ? 1 : 2)) return;
      parts.forEach(function (p, i) {
        p.classList.remove('tbi-ru-top'); p.classList.remove('tbi-ru-mid'); p.classList.remove('tbi-ru-end'); p.classList.remove('tbi-ru-meta');
        p.classList.add(i === 0 ? 'tbi-ru-top' : (i === parts.length - 1 ? 'tbi-ru-end' : 'tbi-ru-mid'));
      });
      if (parts.length === 1) first.classList.add('tbi-ru-end');
      if (kind !== 'free' && parts[1].tagName === 'P') parts[1].classList.add('tbi-ru-meta');
      any = true;
    }
    var heads = [].slice.call(root.querySelectorAll('h2, h3')).filter(function (h) { return !h.classList.contains('tbi-ru-head'); });
    heads.forEach(function (h) {
      if (h.tagName !== 'H2' || h.classList.contains('tbi-ru-lead') || !/^if you only do one thing/i.test(h.textContent.trim())) return;
      h.classList.add('tbi-ru-lead');
      var first = h.firstChild;
      if (first && first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^\s*If you only do one thing:?\s*/i, '');
      var hd = document.createElement('h2'); hd.className = 'tbi-ru-head'; hd.textContent = 'If you only do one thing';
      h.parentNode.insertBefore(hd, h);
    });
    placePhotos();
    heads.forEach(function (h) {
      if (h.tagName === 'H3') { if (isPick(h)) card(h, 'pick'); return; }
      if (h.classList.contains('tbi-ru-lead')) { card(h, 'lead'); return; }
      if (isFree(h)) { var f = after(h); while (f && isAd(f)) f = after(f); if (f && /^(P|UL|FIGURE)$/.test(f.tagName)) card(f, 'free'); }
    });
    if (any) root.classList.add('tbi-ru');
  }
  var passes = 0, watcher = null;
  function soon() {
    if (passes >= 80) { if (watcher) watcher.disconnect(); return; }
    passes++;
    try { run(); } catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }
    try {
      var root = document.querySelector('.post-template .main-content.tbi-ru');
      if (!root || !window.MutationObserver) return;
      if (!watcher) watcher = new MutationObserver(soon);
      watcher.disconnect();
      watcher.observe(root, { childList: true });
      [].forEach.call(root.children, function (c) { if (c.tagName === 'DIV' && c.classList.contains('tbi-article-content')) watcher.observe(c, { childList: true }); });
    } catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  window.addEventListener('load', function () { soon(); setTimeout(soon, 1500); setTimeout(soon, 4000); });
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }

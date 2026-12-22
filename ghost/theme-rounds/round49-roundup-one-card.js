/* ============================================================
   §14  Weekly roundups: each pick in a white card (2026-12-21, round 49)
   ============================================================
   On a story whose headline starts "What to do" and says "this week", this marks each pick so
   §17 in tbi-site.css can draw it as one white card: the pick's name, its details line, its photo
   when the photo comes right after the details, and its description.
   - "If you only do one thing" becomes a plain heading above the lead pick's card (the script
     adds that heading and leaves the pick's name as the card's title).
   - "Free this week" stays a plain heading; the card under it holds the line, the photo and the list.
   - The pieces of a card are kept next to each other. If the game banner, an ad or the block at
     the top of the story sits between them, the later pieces are moved up, so the banner or ad
     follows the card. A photo that comes after a pick's description is left alone, between cards.
   It runs again a few times after the page loads, because the banner and the ads arrive late.
   Nothing changes in the editor. To undo: delete this section and §17. */
try {
(function () {
  var AD = /^(DIV|IFRAME|INS|ASIDE)$/;
  function run() {
    var h1 = document.querySelector('.post-template h1');
    var t = ((h1 && h1.textContent) || '').trim().toLowerCase();
    if (!/^what to do\b/.test(t) || !/this week/.test(t)) return;
    var root = document.querySelector('.post-template .main-content');
    if (!root) return;
    var any = false;
    function after(x) {
      if (x.nextElementSibling) return x.nextElementSibling;
      var p = x.parentElement;
      return (p && p !== root && p.parentElement === root) ? p.nextElementSibling : null;
    }
    function card(first, kind) {
      var parts = [first], n = after(first), prev = first, ps = first.tagName === 'P' ? 1 : 0, ul = first.tagName === 'UL';
      while (n && !(kind === 'free' && ul)) {
        var tag = n.tagName, nx = after(n);
        if (AD.test(tag)) { if (kind === 'pick' && ps >= 2) break; n = nx; continue; }
        var ok = tag === 'P' || tag === 'UL' || (tag === 'FIGURE' && (kind === 'lead' || (kind === 'free' && !ul) || (kind === 'pick' && ps === 1)));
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
    [].forEach.call(root.querySelectorAll('h2, h3'), function (h) {
      if (h.classList.contains('tbi-ru-head')) return;
      var s = h.textContent.trim();
      if (h.tagName === 'H3') { card(h, 'pick'); return; }
      if (h.classList.contains('tbi-ru-lead') || /^if you only do one thing/i.test(s)) {
        if (!h.classList.contains('tbi-ru-lead')) {
          h.classList.add('tbi-ru-lead');
          var first = h.firstChild;
          if (first && first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^\s*If you only do one thing:?\s*/i, '');
          var hd = document.createElement('h2'); hd.className = 'tbi-ru-head'; hd.textContent = 'If you only do one thing';
          h.parentNode.insertBefore(hd, h);
        }
        card(h, 'lead');
      } else if (/^free this week/i.test(s)) {
        var f = after(h); while (f && AD.test(f.tagName)) f = after(f);
        if (f && /^(P|UL|FIGURE)$/.test(f.tagName)) card(f, 'free');
      }
    });
    if (any) root.classList.add('tbi-ru');
  }
  function soon() { try { run(); } catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  window.addEventListener('load', function () { soon(); setTimeout(soon, 1500); setTimeout(soon, 4000); });
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }

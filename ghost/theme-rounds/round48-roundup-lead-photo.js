/* ============================================================
   §14  Weekly roundups: each pick in a white card (2026-12-21, round 48)
   ============================================================
   On a story whose headline starts "What to do" and says "this week", this marks the lead pick
   ("If you only do one thing"), the "Free this week" list and every other pick (an h3 with its
   paragraphs) so §17 in tbi-site.css can draw them as cards. A card is the heading plus what
   belongs to it: the details line, a photo if there is one, the description, the list.
   The lead pick's card holds its photo and its whole description. If the game banner or an ad
   has been put in the middle of a pick, the rest of the pick is moved up to sit with its heading,
   so the banner or ad follows the card instead of splitting it. Nothing else is moved, and nothing
   changes in the editor. It runs again a few times after the page loads, because the banner and
   the ads arrive late. To undo: delete this section and §17. */
try {
(function () {
  var AD = /^(DIV|IFRAME|INS|ASIDE)$/;
  function label(h, rx, text) {
    if (h.querySelector('.tbi-ru-label')) return;
    var first = h.firstChild;
    if (!first || first.nodeType !== 3 || !rx.test(first.nodeValue)) return;
    first.nodeValue = first.nodeValue.replace(rx, '');
    var sp = document.createElement('span'); sp.className = 'tbi-ru-label'; sp.textContent = text;
    h.insertBefore(sp, h.firstChild);
  }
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
    function card(head, kind) {
      var parts = [], n = after(head), gap = false, prev = head, ul = false;
      while (n) {
        var tag = n.tagName, nx = after(n);
        if (AD.test(tag)) { if (kind === 'pick' && parts.length >= 2) break; gap = true; n = nx; continue; }
        var ok = tag === 'P' || tag === 'UL' || (tag === 'FIGURE' && (kind === 'lead' || (kind === 'free' && !ul)));
        if (!ok) break;
        if (gap) prev.parentNode.insertBefore(n, prev.nextSibling);
        parts.push(n); prev = n; if (tag === 'UL') ul = true;
        if (kind === 'free' && ul) break;
        n = nx;
      }
      if (!parts.length) return;
      head.classList.add('tbi-ru-top');
      parts.forEach(function (p, i) {
        p.classList.remove('tbi-ru-mid'); p.classList.remove('tbi-ru-end'); p.classList.remove('tbi-ru-meta');
        p.classList.add(i === parts.length - 1 ? 'tbi-ru-end' : 'tbi-ru-mid');
      });
      if (kind !== 'free' && parts[0].tagName === 'P') parts[0].classList.add('tbi-ru-meta');
      any = true;
    }
    [].forEach.call(root.querySelectorAll('h2, h3'), function (h) {
      var s = h.textContent.trim();
      if (h.tagName === 'H3') { card(h, 'pick'); return; }
      if (h.classList.contains('tbi-ru-lead') || /^if you only do one thing/i.test(s)) { h.classList.add('tbi-ru-lead'); label(h, /^\s*If you only do one thing:?\s*/i, 'If you only do one thing'); card(h, 'lead'); }
      else if (h.classList.contains('tbi-ru-free') || /^free this week/i.test(s)) { h.classList.add('tbi-ru-free'); label(h, /^\s*Free this week\s*/i, 'Free this week'); card(h, 'free'); }
    });
    if (any) root.classList.add('tbi-ru');
  }
  function soon() { try { run(); } catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  window.addEventListener('load', function () { soon(); setTimeout(soon, 1500); setTimeout(soon, 4000); });
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }

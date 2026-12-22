
/* ============================================================
   §14  Weekly roundups: each pick in a white card (2026-12-21)
   ============================================================
   On a story whose headline starts "What to do" and says "this week", this marks the lead pick
   ("If you only do one thing"), the "Free this week" list and every other pick (an h3 with its
   paragraphs) so §17 in tbi-site.css can draw them as cards. It adds classes and two small labels
   and moves nothing, so the ad code sees the same story it always did. Nothing changes in the
   editor: a roundup is still headings and paragraphs. To undo: delete this section and §17. */
try {
(function () {
  function label(h, rx, text) {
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
    if (!root || root.classList.contains('tbi-ru')) return;
    var any = false;
    function card(head, free) {
      var n = head.nextElementSibling, last = null, got = 0;
      while (n) {
        if (/^(DIV|IFRAME|INS|ASIDE)$/.test(n.tagName)) { n = n.nextElementSibling; continue; }
        if (n.tagName !== 'P' && n.tagName !== 'UL') break;
        n.classList.add('tbi-ru-mid');
        if (!got && !free && n.tagName === 'P') n.classList.add('tbi-ru-meta');
        last = n; got++; n = n.nextElementSibling;
      }
      if (!last) return;
      head.classList.add('tbi-ru-top'); last.classList.remove('tbi-ru-mid'); last.classList.add('tbi-ru-end'); any = true;
    }
    [].forEach.call(root.querySelectorAll('h2, h3'), function (h) {
      var s = h.textContent.trim();
      if (h.tagName === 'H3') { card(h, false); return; }
      if (/^if you only do one thing/i.test(s)) { h.classList.add('tbi-ru-lead'); label(h, /^\s*If you only do one thing:?\s*/i, 'If you only do one thing'); card(h, false); }
      else if (/^free this week/i.test(s)) { h.classList.add('tbi-ru-free'); label(h, /^\s*Free this week\s*/i, 'Free this week'); card(h, true); }
    });
    if (any) root.classList.add('tbi-ru');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 14', e); }

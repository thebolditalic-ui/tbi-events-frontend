/* ============================================================
   §17  Slide-out menu closes itself when the window is widened (2026-12-26, round 65)
   ============================================================ */
/* From 1201px the header shows the full menu. A slide-out menu left open while the window was made
   that wide (or a tablet was turned) stayed open beside it, with the page pushed over and dimmed. */
try {
(function () {
  var full = window.matchMedia('(min-width: 1201px)');
  function close() { if (full.matches) document.documentElement.classList.remove('epcl-menu-open'); }
  if (full.addEventListener) full.addEventListener('change', close); else full.addListener(close);
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 17', e); }

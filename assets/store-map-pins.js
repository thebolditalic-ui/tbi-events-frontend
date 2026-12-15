/* Sponsored pins on The Bold Italic's food and drink maps (sold at events.thebolditalic.com/advertise).
   The main site's footer loads this only on pages that have a Leaflet map. It asks the store which pins are
   paid up for this page today, adds them to the map that's already there, and labels them Sponsored.
   Nothing in the story itself changes, and a pin disappears by itself when its month is over. */
(function () {
  'use strict';
  if (!window.L || !L.Map || window.__tbiStorePins) return;
  window.__tbiStorePins = true;
  var SB = 'https://scawgrjcjgcmvsimvash.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjYXdncmpjamdjbXZzaW12YXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzAxMDIsImV4cCI6MjA4ODM0NjEwMn0.lmks8ntJPZ0giQEpuH3tSSBllzmOj20oUrb96kBIdh0';
  var path = location.pathname.replace(/\/?$/, '/');
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  fetch(SB + '/rest/v1/store_map_pins?select=name,address,lat,lng,blurb,link&path=eq.' + encodeURIComponent(path), { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (pins) { if (pins.length) withMap(function (map) { draw(map, pins); }); })
    .catch(function () {});

  /* The story keeps its map to itself, but Leaflet calls invalidateSize on it whenever the window resizes. */
  function withMap(done) {
    var real = L.Map.prototype.invalidateSize, map = null, tries = 0;
    L.Map.prototype.invalidateSize = function () { map = map || this; return real.apply(this, arguments); };
    window.dispatchEvent(new Event('resize'));
    var t = setInterval(function () {
      if (!map && ++tries < 60) return;
      clearInterval(t);
      L.Map.prototype.invalidateSize = real;
      if (map) done(map);
    }, 50);
  }
  function draw(map, pins) {
    var icon = L.divIcon({
      className: 'tbi-store-pin', iconSize: [38, 50], iconAnchor: [19, 49], popupAnchor: [0, -44],
      html: '<svg width="38" height="50" viewBox="0 0 38 50" aria-hidden="true"><path d="M19 49C5 32 1.5 26.500 1.500 18.500a17.500 17.500 0 0 1 35 0C36.500 26.500 33 32 19 49Z" fill="#ffd682" stroke="#1e1b1b" stroke-width="2"/><circle cx="19" cy="18.500" r="6.500" fill="#fff" stroke="#1e1b1b" stroke-width="1.500"/></svg>'
    });
    pins.forEach(function (p) {
      L.marker([p.lat, p.lng], { icon: icon, zIndexOffset: 1000, title: p.name + ' (sponsored)', alt: p.name + ', sponsored' }).addTo(map).bindPopup(
        '<div style="font:14px/1.45 -apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;color:#3b3a3a"><span style="display:inline-block;margin-bottom:6px;padding:2px 9px;border-radius:12px;background:#ffd682;font-size:11px;font-weight:700;color:#1e1b1b">Sponsored</span>'
        + '<div style="font:800 17px/1.25 \'Playfair Display\',Georgia,serif;color:#1e1b1b">' + esc(p.name) + '</div>' + (p.address ? '<div style="color:#6b6360">' + esc(p.address) + '</div>' : '') + (p.blurb ? '<div style="margin-top:6px">' + esc(p.blurb) + '</div>' : '')
        + (/^https?:/.test(p.link || '') ? '<div style="margin-top:8px"><a href="' + esc(p.link) + '" target="_blank" rel="noopener sponsored">Take a look</a></div>' : '') + '</div>');
    });
  }
})();

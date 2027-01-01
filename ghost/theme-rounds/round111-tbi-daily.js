/* ============================================================
   TBI: daily horoscopes (2026-12-30, round 94)
   ============================================================
   Goes with tbi-daily.css and tbi-horoscope.js, which draws the white cards. Loaded in three places:
     - every daily horoscope story (hidden tag #daily-horoscope; partials/tbi/daily-head.hbs);
     - the two weekly horoscope pages (partials/tbi/horoscope-head.hbs);
     - the "page not found" page, only for addresses like /your-san-francisco-horoscope-january-2/ (partials/tbi/daily-ahead.hbs).

   THE DAYS READERS CAN LOOK AT are small public files that the timer "horoscope-daily" (Supabase) keeps: today and the next
   six days, for each city.
     days.json        which days there are, and which are up on the site as stories
     january-2.json   one day: its headline, photo and text
   A day that has gone by, or one that was taken down in Ghost, is not in there.

   WHAT THIS DOES
     strip()   the row of days near the top. A day that is up as a story is an ordinary link. A day that isn't up yet is a
               button, so search engines never see a link to it. (Its address answers "not found" until the story is up.)
     ahead()   on the "not found" page: draws the day that was asked for, the way its story will look, with only the date where
               "Published January 2, 2027" goes. Nothing here tells readers it isn't up yet (Saul, 2026-12-30, round 96).
               If there is no such day, it says so and links to today's.
     tidy()    the note about the sky in small type, and the photo credits moved under it.
   To undo: activate the round before this one. The stories stay readable as plain headings and paragraphs. */
(function () {
  'use strict';
  var d = document, FILES = 'https://scawgrjcjgcmvsimvash.supabase.co/storage/v1/object/public/horoscopes/';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var CITY = { sf: { name: 'San Francisco', weekly: '/your-san-francisco-horoscope/' }, la: { name: 'Los Angeles', weekly: '/your-los-angeles-horoscope/' } };

  function el(tag, cls, text) { var x = d.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function link(href, text, cls) { var a = el('a', cls, text); a.href = href; return a; }
  function get(file) {
    return fetch(FILES + file, { credentials: 'omit' }).then(function (r) { if (!r.ok) { var e = new Error(file + ' ' + r.status); e.none = r.status === 400 || r.status === 404; throw e; } return r.json(); });
  }
  /* Today's date, by the clock in San Francisco and Los Angeles. */
  function key() {
    var g = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).forEach(function (x) { g[x.type] = x.value; });
    return g.year + '-' + g.month + '-' + g.day;
  }
  /* Today's day in the list. None before January 1, 2027, or if today's was taken down. */
  function todayOf(j) { var k = key(); return j.days.filter(function (x) { return x.day === k; })[0] || null; }
  /* The list of days, without any that has gone by: the file can be an hour old, or older if the timer ever stops (round 109). */
  function days(city) { return get(city + '/days.json').then(function (j) { var k = key(); j.days = j.days.filter(function (x) { return x.day >= k; }); return j; }); }
  /* City and day, from the address, or from the headline when the address doesn't say (a preview in Ghost). */
  function which() {
    var m = /^\/your-(san-francisco|los-angeles)-horoscope-([a-z]+)-(\d{1,2})\/?$/.exec(location.pathname), h, i;
    if (m) {
      for (i = 0; i < 12; i++) if (MONTHS[i].toLowerCase() === m[2]) return { city: m[1] === 'los-angeles' ? 'la' : 'sf', month: MONTHS[i], date: +m[3] };
      return null;
    }
    h = d.querySelector('#single h1.main-title');
    m = h && /^\s*Your (San Francisco|Los Angeles) daily horoscope, ([A-Z][a-z]+)\s(\d{1,2})\b/.exec(h.textContent);
    return m ? { city: m[1] === 'Los Angeles' ? 'la' : 'sf', month: m[2], date: +m[3] } : null;
  }

  /* ---------- the row of days ---------- */
  function goTo(x, cls) {
    if (x.up) return link(x.path, '', cls);
    var b = el('button', cls); b.type = 'button';
    b.onclick = function () { location.href = x.path; };
    return b;
  }
  function strip(city, day) {
    var root = d.querySelector('.main-article.tag-horoscopes .main-content'), spot = root && (root.querySelector('.tbi-hs-jump') || root.querySelector('h2[id]'));
    if (!spot || root.querySelector('.tbi-hd-days')) return;
    var nav = el('nav', 'tbi-hd-days'), row = el('div', 'tbi-hd-row'), list = el('ol', 'tbi-hd-list'), i;
    nav.setAttribute('aria-label', day ? 'Horoscopes for other days' : 'Daily horoscopes');
    if (!day) nav.appendChild(el('p', 'tbi-hd-label', 'Today’s horoscope, and the week ahead'));
    for (i = 0; i < 7; i++) list.appendChild(el('li', 'tbi-hd-wait'));   // holds the space while the list of days arrives
    row.appendChild(list);
    if (day) row.appendChild(link(CITY[city].weekly, 'View your weekly horoscope', 'tbi-hd-week'));
    nav.appendChild(row); spot.parentNode.insertBefore(nav, spot);
    var ad = d.querySelector('.hz-sponsor[hidden]'); if (ad) { spot.parentNode.insertBefore(ad, spot); ad.hidden = false; }   // a sponsor's line, when there is one (partials/tbi/hz-sponsor.hbs, round 108)

    days(city).then(function (j) {
      var here = false, now = todayOf(j), first = j.days[0], label = nav.querySelector('.tbi-hd-label'); list.textContent = '';
      if (!day && !first) { nav.parentNode.removeChild(nav); return; }
      if (label && !now) label.textContent = 'Daily horoscopes, starting ' + first.weekday + ', ' + first.month + ' ' + first.date;
      j.days.forEach(function (x) {
        var mine = !!day && x.month === day.month && x.date === day.date, li = el('li'), c = mine ? el('span') : goTo(x);
        here = here || mine;
        c.className = 'tbi-hd-day' + (mine ? ' tbi-hd-here' : '');
        c.appendChild(el('small', '', x === now ? 'Today' : x.weekday.slice(0, 3))); c.appendChild(d.createTextNode(x.date));
        c.setAttribute('aria-label', (x === now ? 'Today' : x.weekday) + ', ' + x.month + ' ' + x.date + (mine ? ', the one you’re reading' : ''));
        if (mine) { c.setAttribute('aria-current', 'page'); c.setAttribute('role', 'link'); c.setAttribute('aria-disabled', 'true'); }
        li.appendChild(c); list.appendChild(li);
      });
      if (!j.days.length) list.parentNode.removeChild(list);
      if (!day) return;
      if (here && j.yesterday && j.yesterday !== location.pathname.replace(/\/?$/, '/')) { row.className += ' tbi-hd-has-back'; row.insertBefore(link(j.yesterday, 'Yesterday', 'tbi-hd-back'), row.lastChild); }
      // A day that has gone by: say so, and offer today's.
      if (!here && now) {
        var p = el('p', 'tbi-hd-old', 'This one was for ' + day.month + ' ' + day.date + '. '), t = goTo(now, 'tbi-hd-now');
        t.textContent = 'Read today’s horoscope'; p.appendChild(t); nav.insertBefore(p, row);
      }
    }).catch(function () { if (list.parentNode) list.parentNode.removeChild(list); if (!day) nav.parentNode.removeChild(nav); });
  }

  /* ---------- small type for the sky, and the photo credits under it ---------- */
  function tidy() {
    var root = d.querySelector('.main-article.tag-hash-daily-horoscope .main-content'); if (!root) return;
    var ps = [].slice.call(root.querySelectorAll('p')), sky = ps.filter(function (p) { return /^\s*Today.s sky\./.test(p.textContent); })[0], credit = root.querySelector('.tbi-hs-credit'), rule = root.querySelectorAll('hr');
    if (sky) sky.className += ' tbi-hd-sky';
    if (credit && rule.length) rule[rule.length - 1].parentNode.insertBefore(credit, rule[rule.length - 1]);
  }
  function cards() { if (window.tbiHoroscopeCards) window.tbiHoroscopeCards(); }

  /* ---------- a day that isn't up yet, drawn on the "not found" page ---------- */
  function ahead() {
    var art = d.getElementById('tbi-ahead'), day = which(); if (!art) return false;
    var title = art.querySelector('h1'), when = art.querySelector('.tbi-hd-when'), text = art.querySelector('.main-content'), fig = art.querySelector('.featured-image');
    function none(e) {
      var city = /\btag-hash-la\b/.test(art.className) ? 'la' : 'sf', name = CITY[city].name;
      fig.parentNode.removeChild(fig); art.classList.remove('tbi-hd-loading'); art.removeAttribute('aria-busy');
      title.textContent = !e.none ? 'That horoscope isn’t loading' : day ? 'There’s no ' + name + ' horoscope for ' + day.month + ' ' + day.date + ' yet' : 'There’s no horoscope at this address';
      d.title = title.textContent; when.parentNode.parentNode.removeChild(when.parentNode); text.textContent = '';
      var p = el('p'); text.appendChild(p);
      function say(today) {
        p.textContent = e.none ? 'We put them up a week ahead. Until then, there’s ' : 'Give it a minute and try again. Until then, there’s ';
        if (today) { var t = goTo(today, 'tbi-hd-now'); t.textContent = 'today’s'; p.appendChild(t); p.appendChild(d.createTextNode(' and ')); }
        p.appendChild(link(CITY[city].weekly, 'your weekly one')); p.appendChild(d.createTextNode('.'));
      }
      say(); days(city).then(function (j) { var now = todayOf(j); if (now) say(now); }).catch(function () {});
    }
    if (!day) { none({ none: true }); return true; }
    get(day.city + '/' + day.month.toLowerCase() + '-' + day.date + '.json').then(function (j) {
      var img = fig.querySelector('img');
      d.title = j.seo; title.textContent = j.title; when.textContent = j.publishes;
      if (j.photo) { fig.querySelector('.featured-image-caption').innerHTML = j.photo.caption; img.alt = j.photo.alt; img.src = j.photo.url; } else fig.parentNode.removeChild(fig);
      text.innerHTML = j.html;
      var ai = d.getElementById('hz-ai-line'); if (ai) text.appendChild(ai.content.cloneNode(true));   // the line about AI that ends every horoscope (partials/tbi/hz-ai.hbs)
      var first = text.querySelector('p'); if (first) first.className = 'has-dropcap';
      art.classList.remove('tbi-hd-loading'); art.removeAttribute('aria-busy');
      cards(); tidy(); tie(); strip(day.city, day);
      var to = location.hash.length > 1 && d.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView();
    }).catch(none);
    return true;
  }

  /* ---------- headlines: "January 1" and "Jan. 3" stay on one line (round 108) ---------- */
  function tie() {
    var h = d.querySelector('#single h1.main-title'), t = h && h.firstChild;
    if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|(?:Jan|Feb|Aug|Sept|Oct|Nov|Dec)\.) (\d)/g, '$1\u00a0$2');
  }

  /* ---------- the horoscopes home links to the planet map in the weekly column (#planet-map, round 108) ---------- */
  function map() {
    var img = d.querySelector('.main-article.tag-horoscopes .main-content figure img[src*="planets-map"]'), fig = img && img.closest('figure');
    if (!fig || fig.id) return;
    fig.id = 'planet-map';
    if (location.hash !== '#planet-map') return;
    var moved = false, go = function () { if (!moved) requestAnimationFrame(function () { fig.scrollIntoView({ block: 'start' }); }); };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, function () { moved = true; }, { once: true, passive: true }); });
    go(); window.addEventListener('load', go); img.addEventListener('load', go);   // again once the map has its height, unless the reader has moved
  }

  function start() {
    try {
      map();
      if (ahead()) return;
      var day = which(), art = d.querySelector('.main-article.tag-horoscopes');
      if (day) { tidy(); tie(); strip(day.city, day); }
      else if (art && art.getAttribute('data-tbi-standing') === 'week') tie(), strip(/\btag-(hash-la|los-angeles)\b/.test(art.className) ? 'la' : 'sf', null);
    } catch (e) { if (window.console && console.error) console.error('[tbi daily horoscope]', e); }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();

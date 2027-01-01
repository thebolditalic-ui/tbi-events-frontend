/* The Los Angeles side of pages that both cities share: About Us, staff, pitching, policies.

   Those pages exist once, with the San Francisco header. A link from the Los Angeles side ends in "#la", and a page opened
   that way wears the Los Angeles header instead: logo, backdrop and menu. Google ignores "#la", so there's no duplicate page.
   A few lines in Ghost (Settings, Code injection, Site header; copy in ghost/site-header-la.html) load this file when
     1. the address ends in "#la", or
     2. the page already has the Los Angeles header, like /la/, /la-maps/ and Los Angeles stories.
   Either way, links to shared pages get their "#la", "Advertise with us" goes to the Los Angeles version, and so do the
   footer's two links to this week's events and horoscope (name and address).
   San Francisco pages never load it.

   One sentence changes too. About Us says its essays are "on the brains and lips of San Franciscans. (And Los Angeles.)"
   Opened from the Los Angeles side it says "on the brains and lips of Angelenos. (And San Francisco.)", with San Francisco
   linking to the main homepage. The page in Ghost keeps the San Francisco wording; see words() below.

   "Get Our Newsletter" opens the sign-up window on the page itself. Opened from the Los Angeles side, that window signs people
   up for the Los Angeles list; the theme does that part (assets/tbi/tbi-site.js, section 19).

   Nothing about the header is written down here. It's copied from /la/, so when that changes, this follows. If /la/ can't be
   reached, the normal header stays.

   To share another page: add its address to SHARED, here and in assets/tbi-footer.js (the footer on the events and games
   sites keeps the same list). */
(function () {
  'use strict';
  if (window.tbiLosAngeles) return; window.tbiLosAngeles = true;
  var SHARED = ['about', 'the-bold-italic-staff', 'pitch-please', 'how-to-write-for-the-bold-italic', 'privacy-policy-for-the-bold-italic', 'independent-media-statement', 'ethics-and-corrections-policy', 'the-bold-italic-ai-disclosures'];
  var d = document, root = d.documentElement, MENUS = ['#header nav.main-nav', 'nav.mobile.main-nav'], KEEP = 'tbi-la-header-6';   /* change the number when the menu gains, loses or renames an item: a kept copy of the old one no longer fits */
  /* Menu items the Los Angeles side doesn't have. They come out of the menu before it takes the Los Angeles names and links,
     because wear() matches the two menus item by item and does nothing when their lengths differ. */
  var SF_ONLY = 'ul.menu > li > a[href*="/tag/frock-watch"]';
  var all = function (scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); };
  var show = function () { if (!/(^| )tbi-la-on( |$)/.test(root.className)) root.className += ' tbi-la-on'; };

  /* The pages that always show the current week, one per city. The footer's links name San Francisco (Ghost, Settings,
     Navigation, Secondary); on the Los Angeles side they name and open the Los Angeles ones. Same rule in assets/tbi-footer.js. */
  var WEEKLY = /^(?:what-to-do-in-san-francisco-this-week|your-san-francisco-horoscope)$/;

  /* ---- links ---- */
  function links() {
    all(d, 'a[href]').forEach(function (a) {
      var m = /^https?:\/\/(?:www\.)?thebolditalic\.com\/([a-z0-9-]+)\/?(#.*)?$/.exec(a.href);
      if (!m) return;
      if (m[1] === 'advertise') a.href = '/la-advertise/' + (m[2] || '');
      else if (WEEKLY.test(m[1]) && a.closest('.secondary-nav')) { a.href = '/' + m[1].replace('san-francisco', 'los-angeles') + '/'; a.textContent = a.textContent.replace('San Francisco', 'Los Angeles'); }
      else if (!m[2] && SHARED.indexOf(m[1]) >= 0) a.href = '/' + m[1] + '/#la';
    });
  }

  /* ---- AI Disclosures: the links in its text name San Francisco pages (events, games, the weekly roundup, section pages). Opened
     from the Los Angeles side they go to the Los Angeles ones, and a single story opens with the Los Angeles header. ---- */
  var SECTIONS = { 'astrology': '/horoscopes/la/', 'made-up-charts': '/la-made-up-charts/', 'maps': '/la-maps/', 'food-and-drink': '/la-food-and-drink/', 'lgbtq': '/la-lgbtq/', 'i-love-san-francisco': '/tag/i-love-los-angeles/' };
  function disclosures() {
    if (!/^\/the-bold-italic-ai-disclosures\/?$/.test(location.pathname)) return;
    all(d, '.post-content a[href]').forEach(function (a) {
      var tag = /^\/tag\/([a-z0-9-]+)\/?$/.exec(a.pathname);
      if (/^(?:events|games)\.thebolditalic\.com$/.test(a.hostname) && a.pathname === '/') a.href = 'https://' + a.hostname + '/la/';
      else if (!/^(?:www\.)?thebolditalic\.com$/.test(a.hostname)) return;
      else if (tag && SECTIONS[tag[1]]) a.href = SECTIONS[tag[1]];   // any section page he links to, not only the ones there today
      else if (/^\/what-to-do-in-san-francisco-this-week/.test(a.pathname)) a.href = '/what-to-do-in-los-angeles-this-week-dec-21-to-27-2026/';   // one finished week as an example, like the San Francisco link
      else if (a.pathname === '/') a.href = '/la/';
      else if (/^\/horoscopes(?:\/la)?\/?$/.test(a.pathname)) a.href = '/horoscopes/la/';   // the horoscopes have a home per city
      else if (a.hash !== '#la' && /^\/(?!la-|la\/)[a-z0-9-]+\/?$/.test(a.pathname)) a.href = a.pathname + (a.hash ? '?to=' + a.hash.slice(1) : '') + '#la';   // a single story: same story, Los Angeles header
    });
  }

  /* ---- jump: "#la" takes the place where a link would name a heading to jump to, so that goes in "?to=" instead:
     /some-story/?to=the-heading#la opens with the Los Angeles header, at that heading. ---- */
  function jump() {
    var m = /[?&]to=([a-z0-9-]+)/.exec(location.search), el = m && d.getElementById(m[1]), moved = false;
    if (!el) return;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, function () { moved = true; }, { once: true, passive: true }); });
    var go = function () { if (!moved) el.scrollIntoView(); };
    go(); window.addEventListener('load', go);   // again once pictures above it have their size, unless the reader has moved
  }

  /* ---- words: the sentence on About Us that names the city. Found by its wording, so if that sentence is rewritten in
     Ghost this does nothing and the page reads as written there, until the wording here is updated to match. ---- */
  function words() {
    if (!/^\/about\/?$/.test(location.pathname)) return;
    all(d, 'p').forEach(function (p) {
      if (p.textContent.indexOf('brains and lips of San Franciscans') < 0) return;
      all(p, 'a[href$="/la/"]').forEach(function (a) { a.setAttribute('href', 'https://www.thebolditalic.com/'); a.textContent = 'San Francisco'; });
      Array.prototype.forEach.call(p.childNodes, function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace('lips of San Franciscans', 'lips of Angelenos'); });
    });
  }

  /* ---- the header: read off /la/ once, then remembered for this visit so the next page doesn't wait ---- */
  function read(la) {
    var bg = function (el) { return el ? { cls: el.className, src: all(el, 'img').map(function (i) { return i.getAttribute('src'); }) } : null; };
    var box = la.querySelector('#header .logo'), a = box && box.querySelector('a'), img = box && box.querySelector('img');
    if (!a || !img) throw new Error('no header on /la/');
    return {
      home: a.getAttribute('href'), logo: img.getAttribute('src'), top: bg(la.querySelector('.body-background:not(.flip)')), foot: bg(la.querySelector('#footer .body-background')),
      menus: MENUS.map(function (sel) {
        var nav = la.querySelector(sel);
        return nav ? all(nav, 'ul.menu > li[class*="nav-"]').map(function (li) { var l = li.querySelector('a'); return { cls: li.className.replace(/\s*current-menu-item/g, ''), href: l ? l.getAttribute('href') : '', html: l ? l.innerHTML : '' }; }) : [];
      })
    };
  }
  function wear(h) {
    var dress = function (el, as) { all(el, 'img').forEach(function (img, i) { var s = as.src[Math.min(i, as.src.length - 1)]; if (s) { img.removeAttribute('srcset'); img.src = s; } }); el.className = as.cls; };
    all(d, '.logo:not(.hz-logo)').forEach(function (box) {                     // header, phone menu and footer. The horoscopes' own logo leads to their home, so it stays
      var a = box.querySelector('a'), img = box.querySelector('img');
      if (a) a.href = h.home;
      if (img) { img.removeAttribute('srcset'); img.src = h.logo; }
    });
    var top = d.querySelector('.body-background:not(.flip)'), foot = d.querySelector('#footer .body-background');
    if (top && h.top) dress(top, h.top);
    if (foot) { if (h.foot) dress(foot, h.foot); else foot.style.display = 'none'; }
    MENUS.forEach(function (sel, n) {                                          // same items in the same order, with the Los Angeles names and links
      var nav = d.querySelector(sel);
      if (nav) all(nav, SF_ONLY).forEach(function (a) { a.parentNode.parentNode.removeChild(a.parentNode); });
      var mine = nav ? all(nav, 'ul.menu > li[class*="nav-"]') : [], theirs = h.menus[n] || [];
      if (!mine.length || mine.length !== theirs.length) return;
      mine.forEach(function (li, i) {
        var l = li.querySelector('a'), t = theirs[i], here = /(^| )current-menu-item( |$)/.test(li.className);
        if (!l || !t.href) return;
        li.className = t.cls + (here ? ' current-menu-item' : ''); l.innerHTML = t.html;
        if (l.getAttribute('href').indexOf('#/portal/') < 0) l.setAttribute('href', t.href);   // "Get Our Newsletter" opens the sign-up on this page, so it keeps its own link
      });
    });
  }
  function header() {
    var kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(KEEP)); } catch (e) {}
    if (kept && kept.h && Date.now() - kept.at < 36e5) { wear(kept.h); show(); return; }
    fetch('/la/', { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('/la/ ' + r.status); return r.text(); }).then(function (t) {
      var h = read(new DOMParser().parseFromString(t, 'text/html')); wear(h);
      try { sessionStorage.setItem(KEEP, JSON.stringify({ at: Date.now(), h: h })); } catch (e) {}
    }).catch(function () {}).then(show);
  }
  function start() { links(); if (location.hash === '#la' || /(^| )tbi-la( |$)/.test(root.className)) { words(); disclosures(); header(); jump(); } }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();

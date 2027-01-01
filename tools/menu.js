#!/usr/bin/env node
/* The site menu, for every page that isn't on thebolditalic.com itself: the events pages, the disclosures page, the
   order pages, the story page in art/ and the games site. Both rows, the slide-out menu, the social icons, the search
   button, their styles and the scripts behind them are written once, here, and stamped into each page.

       node tools/menu.js                    this repo: index.html, disclosures.html, the story page in art/, store/header.css
       node tools/menu.js ../tbi-games       the games site: the hub and each game's page
       node tools/menu.js --check [folder]   changes nothing; exits 1 if a page is out of date

   To add, drop, rename or move an item: edit MAIN, SECOND or SOCIAL below, run it for both repos, then in this repo
       node tools/build-la.js && node tools/build-store.js
   which carry it to the Los Angeles pages and the order pages. An item with a Los Angeles version also needs its line in
   SWAPS in tools/build-la.js and in MENU in the games pages. thebolditalic.com draws its own menu (Ghost: Settings,
   Navigation, and the theme's partials/navigation.hbs), so change it there too.

   An item that is San Francisco only, like Frock Watch, is left out in four places: SWAPS in tools/build-la.js (the Los
   Angeles events and order pages), the .tbi-la line in CSS below (the games pages, which are one page for both cities),
   SF_ONLY in assets/la-header.js (About Us and the other shared pages) and the theme's partials/tbi/editions.hbs. */
'use strict';
const fs = require('fs'), path = require('path');
const WWW = 'https://www.thebolditalic.com', HERE = path.join(__dirname, '..');

/* [class, address, label] */
const MAIN = [
  ['nav-about-us', WWW + '/about/', 'About Us'],
  ['nav-going-out', 'https://events.thebolditalic.com/', 'Going Out'],
  ['nav-i-sf', WWW + '/tag/i-love-san-francisco/', 'I ❤️ SF'],
  ['nav-food-drink', WWW + '/tag/food-and-drink/', 'Food &amp; Drink'],
  ['nav-lgbtq', WWW + '/tag/lgbtq/', 'LGBTQ+'],
  ['nav-get-our-newsletter', WWW + '/subscribe/', 'Get Our Newsletter'],
];
const SECOND = [
  ['nav-maps', WWW + '/tag/maps/', 'Maps'],
  ['nav-games', 'https://games.thebolditalic.com/', 'Games'],
  ['nav-made-up-charts', WWW + '/tag/made-up-charts/', 'Made-Up Charts'],
  ['nav-frock-watch', WWW + '/tag/frock-watch/', 'Frock Watch'],   /* San Francisco only (2026-12-31): see below */
  ['nav-horoscopes', WWW + '/horoscopes/', 'Horoscopes'],   /* "Horoscopes & Astrology", at /tag/astrology/, until 2026-12-31 */
];
/* [name, address, icon]. Instagram, Facebook and Twitter are the icons on thebolditalic.com's own share buttons. Threads
   and Bluesky come from the same set (Remix Icon, Apache 2.0). */
const SOCIAL = [
  ['Instagram', 'https://www.instagram.com/thebolditalic/', 'M12.001 9C10.3436 9 9.00098 10.3431 9.00098 12C9.00098 13.6573 10.3441 15 12.001 15C13.6583 15 15.001 13.6569 15.001 12C15.001 10.3427 13.6579 9 12.001 9ZM12.001 7C14.7614 7 17.001 9.2371 17.001 12C17.001 14.7605 14.7639 17 12.001 17C9.24051 17 7.00098 14.7629 7.00098 12C7.00098 9.23953 9.23808 7 12.001 7ZM18.501 6.74915C18.501 7.43926 17.9402 7.99917 17.251 7.99917C16.5609 7.99917 16.001 7.4384 16.001 6.74915C16.001 6.0599 16.5617 5.5 17.251 5.5C17.9393 5.49913 18.501 6.0599 18.501 6.74915ZM12.001 4C9.5265 4 9.12318 4.00655 7.97227 4.0578C7.18815 4.09461 6.66253 4.20007 6.17416 4.38967C5.74016 4.55799 5.42709 4.75898 5.09352 5.09255C4.75867 5.4274 4.55804 5.73963 4.3904 6.17383C4.20036 6.66332 4.09493 7.18811 4.05878 7.97115C4.00703 9.0752 4.00098 9.46105 4.00098 12C4.00098 14.4745 4.00753 14.8778 4.05877 16.0286C4.0956 16.8124 4.2012 17.3388 4.39034 17.826C4.5591 18.2606 4.7605 18.5744 5.09246 18.9064C5.42863 19.2421 5.74179 19.4434 6.17187 19.6094C6.66619 19.8005 7.19148 19.9061 7.97212 19.9422C9.07618 19.9939 9.46203 20 12.001 20C14.4755 20 14.8788 19.9934 16.0296 19.9422C16.8117 19.9055 17.3385 19.7996 17.827 19.6106C18.2604 19.4423 18.5752 19.2402 18.9074 18.9085C19.2436 18.5718 19.4445 18.2594 19.6107 17.8283C19.8013 17.3358 19.9071 16.8098 19.9432 16.0289C19.9949 14.9248 20.001 14.5389 20.001 12C20.001 9.52552 19.9944 9.12221 19.9432 7.97137C19.9064 7.18906 19.8005 6.66149 19.6113 6.17318C19.4434 5.74038 19.2417 5.42635 18.9084 5.09255C18.573 4.75715 18.2616 4.55693 17.8271 4.38942C17.338 4.19954 16.8124 4.09396 16.0298 4.05781C14.9258 4.00605 14.5399 4 12.001 4ZM12.001 2C14.7176 2 15.0568 2.01 16.1235 2.06C17.1876 2.10917 17.9135 2.2775 18.551 2.525C19.2101 2.77917 19.7668 3.1225 20.3226 3.67833C20.8776 4.23417 21.221 4.7925 21.476 5.45C21.7226 6.08667 21.891 6.81333 21.941 7.8775C21.9885 8.94417 22.001 9.28333 22.001 12C22.001 14.7167 21.991 15.0558 21.941 16.1225C21.8918 17.1867 21.7226 17.9125 21.476 18.55C21.2218 19.2092 20.8776 19.7658 20.3226 20.3217C19.7668 20.8767 19.2076 21.22 18.551 21.475C17.9135 21.7217 17.1876 21.89 16.1235 21.94C15.0568 21.9875 14.7176 22 12.001 22C9.28431 22 8.94514 21.99 7.87848 21.94C6.81431 21.8908 6.08931 21.7217 5.45098 21.475C4.79264 21.2208 4.23514 20.8767 3.67931 20.3217C3.12348 19.7658 2.78098 19.2067 2.52598 18.55C2.27848 17.9125 2.11098 17.1867 2.06098 16.1225C2.01348 15.0558 2.00098 14.7167 2.00098 12C2.00098 9.28333 2.01098 8.94417 2.06098 7.8775C2.11014 6.8125 2.27848 6.0875 2.52598 5.45C2.78014 4.79167 3.12348 4.23417 3.67931 3.67833C4.23514 3.1225 4.79348 2.78 5.45098 2.525C6.08848 2.2775 6.81348 2.11 7.87848 2.06C8.94514 2.0125 9.28431 2 12.001 2Z'],
  ['Facebook', 'https://www.facebook.com/TheBoldItalic/', 'M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47062 14 5.5 16 5.5H17.5V2.1401C17.1743 2.09685 15.943 2 14.6429 2C11.9284 2 10 3.65686 10 6.69971V9.5H7V13.5H10V22H14V13.5Z'],
  ['Threads', 'https://www.threads.com/@thebolditalic', 'M16.7051 11.1081C16.543 8.12137 14.911 6.41148 12.1708 6.39398C10.5193 6.3838 9.13771 7.08389 8.29233 8.36664L9.79941 9.40046C10.4334 8.43852 11.4342 8.24015 12.1593 8.24685C13.0616 8.2526 13.7425 8.51494 14.1832 9.02653C14.5038 9.39899 14.7183 9.91367 14.8245 10.5632C14.0246 10.4273 13.1594 10.3855 12.2345 10.4385C9.62919 10.5886 7.95426 12.1081 8.06675 14.2194C8.12384 15.2904 8.65739 16.2118 9.56906 16.8137C10.3399 17.3225 11.3326 17.5713 12.3644 17.515C13.727 17.4403 14.7959 16.9205 15.5416 15.9699C16.1079 15.248 16.4661 14.3125 16.6243 13.1338C17.2737 13.5257 17.7549 14.0414 18.0207 14.6613C18.4726 15.7151 18.499 17.4469 17.086 18.8587C15.848 20.0955 14.3598 20.6306 12.1108 20.6471C9.61601 20.6286 7.72924 19.8285 6.50253 18.269C5.35381 16.8088 4.76014 14.6996 4.73799 12C4.76014 9.30038 5.35381 7.19117 6.50253 5.73092C7.72924 4.17147 9.61597 3.37141 12.1107 3.35287C14.6236 3.37155 16.5433 4.17547 17.8169 5.74244C18.4415 6.51086 18.9123 7.47721 19.2227 8.60394L20.9888 8.13274C20.6125 6.74587 20.0205 5.55078 19.2148 4.55966C17.582 2.55073 15.1816 1.52134 12.1046 1.5C9.03385 1.52127 6.6725 2.55457 5.08614 4.57117C3.67451 6.3657 2.94634 8.87742 2.92188 12.0074C2.94634 15.1373 3.67451 17.6343 5.08614 19.4289C6.6725 21.4454 9.04616 22.4788 12.1169 22.5C14.847 22.4811 16.7713 21.7663 18.3566 20.1825C20.4307 18.1103 20.3682 15.513 19.6846 13.9185C19.1595 12.6943 18.1141 11.7129 16.7051 11.1081ZM12.2669 15.6648C11.125 15.7291 9.93869 15.2166 9.88019 14.1188C9.83684 13.3048 10.4595 12.3966 12.3369 12.2884C13.2594 12.2352 14.1138 12.2976 14.8701 12.463C14.6538 15.1648 13.3848 15.6035 12.2669 15.6648Z'],
  ['Twitter', 'https://x.com/thebolditalic', 'M18.205 2.25h3.308l-7.227 8.26 8.502 11.24H16.13l-5.214-6.817L4.95 21.75H1.64l7.73-8.835L1.215 2.25H8.04l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.045 4.126H5.078L17.044 19.77Z'],
  ['Bluesky', 'https://bsky.app/profile/thebolditalic.bsky.social', 'M12 11.3884C11.0942 9.62673 8.62833 6.34423 6.335 4.7259C4.13833 3.17506 3.30083 3.4434 2.75167 3.69256C2.11583 3.9784 2 4.95506 2 5.52839C2 6.10339 2.315 10.2367 2.52 10.9276C3.19917 13.2076 5.61417 13.9776 7.83917 13.7309C4.57917 14.2142 1.68333 15.4017 5.48083 19.6292C9.65833 23.9542 11.2058 18.7017 12 16.0392C12.7942 18.7017 13.7083 23.7651 18.4442 19.6292C22 16.0392 19.4208 14.2142 16.1608 13.7309C18.3858 13.9784 20.8008 13.2076 21.48 10.9276C21.685 10.2376 22 6.10256 22 5.52923C22 4.95423 21.8842 3.97839 21.2483 3.6909C20.6992 3.44256 19.8617 3.17423 17.665 4.72423C15.3717 6.34506 12.9058 9.62756 12 11.3884Z'],
];
const FONT = '  <link href="https://fonts.bunny.net/css?family=quattrocento-sans:700&display=swap" rel="stylesheet">\n';

const CSS = `    /* ==== SECOND MENU ROW (since 2026-12-26) ====
       Maps, Games, Made-Up Charts, Frock Watch, Horoscopes and the social icons, in their own white row under the menu.
       Put here by tools/menu.js in tbi-events-frontend. Change it there, not here. */
    .tbi-icons { position: absolute; width: 0; height: 0; overflow: hidden; }
    .second-nav { display: none; }
    .tbi-la .nav-frock-watch { display: none !important; }   /* San Francisco only: a games page opened under /la/ is this same page with "tbi-la" on it */
    .second-nav ul, nav.mobile-main-nav ul.menu-social { list-style: none; margin: 0; padding: 0; }
    .second-nav svg, nav.mobile-main-nav .menu-social svg { display: block; width: 18px; height: 18px; fill: currentColor; }

    /* From 1201px up, the same width where the main menu shows */
    @media (min-width: 1201px) {
      .site-header .main-nav { vertical-align: top; }               /* no gap between the two rows */
      .site-header .main-nav li.epcl-nav-login { display: none; }   /* the hidden Sign In held the menu 15px left of center */
      .second-nav { display: block; background: #fff; }   /* no line under it: Saul's pick, 2026-12-26 */
      .second-nav ul { display: flex; align-items: center; justify-content: center; height: 42px; padding-right: 5px; }   /* 5px: centers what you see, not the icons' round hover spots */
      .second-nav li { padding: 0 14px; }
      .second-nav a { display: block; position: relative; padding: 10px 4px 8px; font: 700 15px/24px 'Quattrocento Sans', Arial, sans-serif; letter-spacing: .02em; color: #3B3A3A; text-decoration: none; white-space: nowrap; transition: color .18s ease-out, background-color .18s ease-out; }
      .second-nav a:hover, .second-nav a:focus-visible { color: #000; }
      .second-nav li:not(.social) a::after { content: ""; position: absolute; left: 4px; right: 4px; bottom: 7px; height: 2px; background: #111; transform: scaleX(0); transition: transform .18s ease-out; }
      .second-nav li:not(.social) a:hover::after, .second-nav li:not(.social) a:focus-visible::after { transform: scaleX(1); }
      .second-nav li.social { padding: 0 5px; }
      .second-nav li.social a { padding: 7px; border-radius: 50%; }
      .second-nav li.social a:hover, .second-nav li.social a:focus-visible { background: #FFD682; }
      .second-nav li.social-first { position: relative; margin-left: 16px; padding-left: 21px; }
      .second-nav li.social-first::before { content: ""; position: absolute; left: 0; top: 50%; width: 1px; height: 18px; margin-top: -9px; background: #b3a48a; }
    }

    /* The slide-out menu: the main menu, the second row under a line, then the icons. Its spacing follows the height of
       the screen, so all of it shows on a phone without scrolling. */
    nav.mobile-main-nav { bottom: auto; height: 100dvh; padding: clamp(24px, 5vh, 60px) 40px 24px; }   /* dvh: as tall as what you can see, so the smallest phones can scroll to the end */
    nav.mobile-main-nav ul.menu { padding: clamp(8px, 1.8vh, 22px) 0 0; }
    nav.mobile-main-nav ul.menu > li { padding: 0; }
    nav.mobile-main-nav ul.menu > li > a { display: block; padding: clamp(5px, calc(2.2vh - 8px), 13px) 0; }   /* tighter on short screens since Frock Watch made eleven items (2026-12-31) */
    nav.mobile-main-nav ul.menu.menu-second { margin-top: clamp(8px, 1.5vh, 16px); padding-top: clamp(8px, 1.5vh, 16px); border-top: 1px solid #d3c5ac; }
    nav.mobile-main-nav ul.menu-social { display: flex; gap: 6px; margin: clamp(6px, 1.2vh, 14px) 0 0 -11px; }
    nav.mobile-main-nav .menu-social a { display: block; padding: 11px; color: #1E1B1B; }
    nav.mobile-main-nav .menu-social svg { width: 21px; height: 21px; }
    nav.mobile-main-nav .nav-login { margin-top: clamp(10px, 2.2vh, 28px); }
    /* ==== END SECOND MENU ROW ==== */
`;

const SCRIPT = `// --- Mobile menu toggle (matches live site: epcl-menu-open on <html>) ---
(function() {
  var toggle = document.getElementById('menu-toggle');
  var overlay = document.getElementById('menu-overlay');
  var mobileNav = document.getElementById('mobile-nav');
  function openMenu() { document.documentElement.classList.add('epcl-menu-open'); }
  function closeMenu() { document.documentElement.classList.remove('epcl-menu-open'); }
  function isOpen() { return document.documentElement.classList.contains('epcl-menu-open'); }
  if (toggle) {
    toggle.addEventListener('click', function(e) {
      e.stopPropagation();
      if (isOpen()) closeMenu(); else openMenu();
    });
  }
  if (overlay) overlay.addEventListener('click', closeMenu);
  if (mobileNav) {
    mobileNav.querySelectorAll('a').forEach(function(a) {
      a.addEventListener('click', closeMenu);
    });
  }
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeMenu();
  });
  /* From 1201px the full menu shows and this one is gone, so close it when the window is widened (or a tablet is turned)
     past that. Left open, it kept the page pushed 400px over and dimmed with nothing on screen to close it. */
  var fullMenu = window.matchMedia('(min-width: 1201px)');
  function onWidth() { if (fullMenu.matches) closeMenu(); }
  if (fullMenu.addEventListener) fullMenu.addEventListener('change', onWidth); else fullMenu.addListener(onWidth);
})();
`;

/* The search button at the top right. It is the main site's: the same yellow circle in the same spot at every width, and it
   opens the same pop-up, which is Ghost's own search. So it finds stories, writers and tags on thebolditalic.com, not event
   listings (the events page has its own box for those). GHOST_KEY is Ghost's public reading key, the one
   assets/tbi-footer.js uses. If the main site moves to a newer search (look for "sodo-search@" in its page source), change
   the number in SODO to match. */
const SODO = 'https://cdn.jsdelivr.net/ghost/sodo-search@~1.9/umd/', GHOST = 'https://the-bold-italic.ghost.io/', GHOST_KEY = '53dbcc02d5748f0a74e48cd3cc';
const SEARCH_CSS = `    /* ==== SEARCH BUTTON (since 2026-12-26) ====
       The main site's: same circle, same spot at every width, same glow under the pointer. It opens the main site's story
       search. Put here by tools/menu.js in tbi-events-frontend. Change it there, not here. */
    .site-header .epcl-search-button { position: absolute; z-index: 2; top: 72.25px; right: 20px; box-sizing: border-box; width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 50%; background: #FFD682; font: 600 16px/44px 'Playfair Display', 'Times New Roman', serif; text-align: center; cursor: pointer; transition: all 300ms ease; -webkit-appearance: none; appearance: none; }
    .site-header .epcl-search-button svg { display: inline; width: 21px; height: 21px; margin-top: -2px; vertical-align: middle; }
    .site-header .epcl-search-button::after { content: ""; position: absolute; z-index: -1; left: 0; top: 0; box-sizing: border-box; width: 100%; height: 100%; border: 1px solid #707070; border-radius: 100px; transform: translate(2px, 2px); transition: all .2s ease-out; pointer-events: none; }
    .site-header .epcl-search-button:hover::after { width: 23px; height: 23px; background: #FFF6E6; box-shadow: 0 0 5px 0 #FFF6E6; transform: translate(var(--x, 2px), var(--y, 3px)); }
    @media (max-width: 1450px) {   /* up to this width the main site's header is 90px narrower than this one */
      .site-header .epcl-search-button { right: max(20px, calc(50% - 600px)); }
    }
    @media (max-width: 1200px) {
      .site-header .epcl-search-button { top: calc(50% - 17px); right: 40px; }
      .site-header .epcl-search-button:hover::after { width: 100%; height: 100%; background: none; transform: none; }
    }
    @media (max-width: 991px) {
      .site-header .epcl-search-button { top: calc(50% - 27px); }
    }
    @media (max-width: 767px) {
      .site-header .epcl-search-button { top: calc(50% - 20px); right: 20px; width: 40px; height: 40px; border: 1px solid #707070; line-height: 38px; }
      .site-header .epcl-search-button svg { position: relative; top: -2px; width: 16px; height: 16px; }
      .site-header .epcl-search-button::after { display: none; }
    }
    /* ==== END SEARCH BUTTON ==== */
`;
/* Two things that kept the header on these pages from matching the main site's. The menu icon was dark gray on phones and
   upright iPads; the main site's is black at every size. And an iPad held upright (768 to 991px wide) used the phone layout,
   which sat 20px higher than the main site's, with the logo 10px off center. Held sideways, or wider, it already matched. */
const TABLET_CSS = `    /* ==== UPRIGHT IPAD (since 2026-12-26) ====
       The main site's header on an iPad held upright, and its black menu icon at every size. An iPad mini gets the phone layout,
       on the main site too. The artwork keeps its extra fade on purpose: text sits on top of it on these pages.
       Put here by tools/menu.js in tbi-events-frontend. Change it there, not here. */
    .site-header .menu-mobile svg { color: #000; }
    @media (min-width: 768px) and (max-width: 991px) {
      .site-header .menu-wrapper { padding-top: 45px; }   /* the logo row starts 50px down */
      .site-header .grid-container { padding-top: 0; padding-bottom: 0; }
      .site-header .logo { margin-left: 0; }
      .site-header .menu-mobile { left: 32px; top: calc(50% + 1px); }   /* the spot you can tap stays 48px, bigger than the icon */
      .site-header .menu-mobile svg { width: 32px; height: 32px; }
    }
    /* ==== END UPRIGHT IPAD ==== */
`;
const SEARCH_BUTTON = '        <button type="button" class="epcl-search-button" data-ghost-search aria-label="Search stories"><svg viewBox="0 0 21 21" aria-hidden="true"><path d="M15.6406 14.4083L15.361 14.7578L15.6774 15.0742L19.6066 19.0034L18.8995 19.7105L14.9704 15.7813L14.6539 15.4649L14.3044 15.7445C12.8499 16.9082 11.0063 17.6039 9 17.6039C4.30814 17.6039 0.5 13.7957 0.5 9.10388C0.5 4.41202 4.30814 0.603882 9 0.603882C13.6919 0.603882 17.5 4.41202 17.5 9.10388C17.5 11.1102 16.8043 12.9538 15.6406 14.4083Z" fill="#fff" stroke="#302B2B"/></svg></button>\n';
const SEARCH_SCRIPT = `
// --- Search button: opens the main site's story search ---
(function() {
  var button = document.querySelector('.site-header [data-ghost-search]');
  if (!button || window.self !== window.top) return;   /* shown inside another page: no header, so nothing to load */
  /* Ghost's search finds the button by its data-ghost-search mark and does the rest */
  var search = document.createElement('script');
  search.src = '${SODO}sodo-search.min.js';
  search.crossOrigin = 'anonymous';
  search.setAttribute('data-sodo-search', '${GHOST}');
  search.setAttribute('data-key', '${GHOST_KEY}');
  search.setAttribute('data-styles', '${SODO}main.css');
  search.setAttribute('data-locale', 'en');
  document.head.appendChild(search);
  /* the glow follows the pointer */
  button.addEventListener('mousemove', function(e) {
    var box = button.getBoundingClientRect();
    button.style.setProperty('--x', (e.clientX - box.left - 10) + 'px');
    button.style.setProperty('--y', (e.clientY - box.top - 10) + 'px');
  });
})();
// --- End search button ---
`;

/* ---- the pieces ---- */
const id = name => 'i-' + name.toLowerCase();
const item = current => ([cls, href, label]) => `<li class="${cls}${cls === current ? ' current' : ''}"><a href="${href}">${label}</a></li>`;
const icon = (first) => ([name, href], i) => `<li class="social${first && !i ? ' social-first' : ''}"><a class="social-${name.toLowerCase()}" href="${href}" target="_blank" rel="noopener" aria-label="${name}" title="${name}"><svg aria-hidden="true"><use href="#${id(name)}"/></svg></a></li>`;
const rows = (list, indent) => list.map(l => ' '.repeat(indent) + l + '\n').join('');

const ICONS = '  <!-- Social icons, used by both menus -->\n  <svg class="tbi-icons" aria-hidden="true" focusable="false">\n' +
  rows(SOCIAL.map(([name, , d]) => `<symbol id="${id(name)}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`), 4) + '  </svg>\n\n';
const drawer = current => '    <ul class="menu">\n' + rows(MAIN.map(item(current)), 6) +
  `      <li class="epcl-nav-login"><a href="${WWW}/signin">Sign In</a></li>\n    </ul>\n` +
  '    <ul class="menu menu-second">\n' + rows(SECOND.map(item(current)), 6) + '    </ul>\n' +
  '    <ul class="menu-social">\n' + rows(SOCIAL.map(icon(false)), 6) + '    </ul>\n';
const bar = current => '        <nav class="main-nav" id="main-nav">\n          <ul class="menu">\n' + rows(MAIN.map(item(current)), 12) +
  `            <li class="epcl-nav-login"><a href="${WWW}/signin" class="epcl-login epcl-button">Sign In</a></li>\n          </ul>\n        </nav>\n`;
const second = current => '    <!-- Second menu row (1201px and wider; narrower screens have all of it in the slide-out menu above) -->\n' +
  '    <nav class="second-nav" aria-label="More from The Bold Italic">\n      <ul>\n' + rows(SECOND.map(item(current)), 8) + rows(SOCIAL.map(icon(true)), 8) + '      </ul>\n    </nav>\n';

/* ---- putting them in: each piece goes between two bits of text that every page has ---- */
function between(text, from, to, put, what, name) {
  const a = text.indexOf(from), b = a < 0 ? -1 : text.indexOf(to, a + from.length);
  if (a < 0 || b < 0) throw new Error(name + ': could not find ' + what + '. Nothing was changed.');
  return text.slice(0, a) + put + text.slice(b);
}
const without = (text, from, to) => { const a = text.indexOf(from); if (a < 0) return text; const b = text.indexOf(to, a); return text.slice(0, a) + text.slice(b + to.length); };
const CSS_FROM = '    /* ==== SECOND MENU ROW', CSS_TO = '    /* ==== END SECOND MENU ROW ==== */\n';
const SEARCH_FROM = '    /* ==== SEARCH BUTTON', SEARCH_TO = '    /* ==== END SEARCH BUTTON ==== */\n';
const TABLET_FROM = '    /* ==== UPRIGHT IPAD', TABLET_TO = '    /* ==== END UPRIGHT IPAD ==== */\n';
const noStyles = text => without(without(without(text, CSS_FROM, CSS_TO), SEARCH_FROM, SEARCH_TO), TABLET_FROM, TABLET_TO), STYLES = CSS + '\n' + SEARCH_CSS + '\n' + TABLET_CSS;

function stampPage(text, name, current) {
  let t = text;
  /* styles: last in the <style> block that holds the header's own */
  t = noStyles(t);
  const head = t.indexOf('.site-header .main-nav ul.menu'), end = t.indexOf('</style>', head);
  if (head < 0 || end < 0) throw new Error(name + ': could not find the header styles. Nothing was changed.');
  const at = t.lastIndexOf('\n', end) + 1;
  t = t.slice(0, at).replace(/\n+$/, '\n') + '\n' + STYLES + t.slice(at);
  if (t.indexOf(FONT) < 0) {   /* after the page's last font link */
    const link = t.lastIndexOf('  <link href="https://fonts.bunny.net/css?family='), eol = t.indexOf('\n', link) + 1;
    if (link < 0) throw new Error(name + ': could not find the font links. Nothing was changed.');
    t = t.slice(0, eol) + FONT + t.slice(eol);
  }
  /* icons, slide-out menu, menu bar, second row, script */
  t = without(t, '  <!-- Social icons, used by both menus', '  </svg>\n\n');
  t = between(t, '  <!-- Mobile slide-out nav', '', ICONS + '  <!-- Mobile slide-out nav', 'the slide-out menu', name).replace('<!-- Mobile slide-out nav  <!-- Mobile slide-out nav', '<!-- Mobile slide-out nav');
  const nav = t.indexOf('<nav class="mobile-main-nav"'), ul = t.indexOf('    <ul class="menu">', nav), login = t.indexOf('    <div class="nav-login">', ul);
  if (nav < 0 || ul < 0 || login < 0) throw new Error(name + ': could not find the slide-out menu. Nothing was changed.');
  t = t.slice(0, ul) + drawer(current) + t.slice(login);
  t = between(t, '        <nav class="main-nav" id="main-nav">', '        </nav>\n', '@@BAR@@', 'the menu bar', name).replace('@@BAR@@        </nav>\n', () => bar(current));
  /* the search button goes between the menu bar and the button that opens the slide-out menu */
  const barEnd = t.indexOf('        </nav>\n', t.indexOf('        <nav class="main-nav" id="main-nav">')) + '        </nav>\n'.length;
  const toggle = t.indexOf('        <div class="menu-mobile" id="menu-toggle"', barEnd);
  if (toggle < 0) throw new Error(name + ': could not find the button that opens the slide-out menu. Nothing was changed.');
  t = t.slice(0, barEnd) + '\n' + SEARCH_BUTTON + '\n' + t.slice(toggle);
  t = without(t, '    <!-- Second menu row', '    </nav>\n');
  const close = t.indexOf('  </header>', t.indexOf('class="site-header'));
  if (close < 0) throw new Error(name + ': could not find the end of the header. Nothing was changed.');
  t = t.slice(0, close).replace(/\n+$/, '\n') + '\n' + second(current) + t.slice(close);
  t = without(t, '\n// --- Search button', '// --- End search button ---\n');
  return between(t, '// --- Mobile menu toggle', '\n})();\n', '@@S@@', 'the menu script', name).replace('@@S@@\n})();\n', () => SCRIPT + SEARCH_SCRIPT);
}
const stampCss = text => noStyles(text).replace(/\s*$/, '\n') + '\n' + STYLES;

/* ---- which pages ---- */
const args = process.argv.slice(2), check = args.includes('--check'), folder = args.find(a => a !== '--check');
const PAGES = folder
  ? ['index.html', 'crosswords/index.html', 'find-the-typo-game/index.html', 'fog_city_frenzy/index.html', 'homophones-game/index.html', 'san-francisco-parking-game/index.html', 'this_old_victorian/index.html', 'trolley_problem/index.html', 'driving-the-38-geary/index.html', 'san-francisco-cable-car-game/index.html',
     'la.html', 'los-angeles-parking-game/index.html', 'boyfriend-twins-game/index.html'].map(f => [path.join(folder, f), stampPage, ''])
  : [['index.html', stampPage, 'nav-going-out'], ['disclosures.html', stampPage, 'nav-going-out'], ['horoscope-methodology.html', stampPage, 'nav-horoscopes'],
     ['art/the-san-francisco-restaurants-we-all-still-mourn/index.html', stampPage, ''], ['store/header.css', stampCss]].map(([f, how, cur]) => [path.join(HERE, f), how, cur]);
try {
  const done = PAGES.map(([file, how, current]) => { const was = fs.readFileSync(file, 'utf8'), now = how(was, path.basename(path.dirname(file)) + '/' + path.basename(file), current); return [file, was, now]; });
  const stale = done.filter(([, was, now]) => was !== now);
  if (check) { stale.forEach(([f]) => console.error('out of date: ' + f)); if (stale.length) process.exit(1); console.log('The menu is up to date on all ' + done.length + ' files.'); }
  else { stale.forEach(([f, , now]) => fs.writeFileSync(f, now)); console.log(stale.length + ' of ' + done.length + ' files updated.'); }
} catch (e) { console.error(e.message); process.exit(1); }

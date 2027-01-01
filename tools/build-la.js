#!/usr/bin/env node
/* ============================================================
   Builds la.html (events.thebolditalic.com/la) from index.html.

   The Los Angeles events page is the San Francisco page with a fixed list of
   swaps: LA's table instead of SF's, LA's header, LA's wording, and every link
   under /la/. index.html is never changed by this script.

   Why a build and not a second hand-kept page: the SF page took real work to
   match the main site 1:1 and keeps getting fixes. Copying it by hand would
   drift. This way a fix to index.html reaches LA by re-running one command:

       node tools/build-la.js           writes la.html, la-disclosures.html and la-horoscope-methodology.html
       node tools/build-la.js --check   exits 1 if any of them is out of date

   It also builds la-disclosures.html (events.thebolditalic.com/la/disclosures) from
   disclosures.html: the same words, wearing the Los Angeles header, so a reader who
   opens the disclosures from a Los Angeles listing is not sent back to the SF header.

   And la-horoscope-methodology.html (events.thebolditalic.com/la/horoscope-methodology) from
   horoscope-methodology.html, with Los Angeles first in the text and the table.

   Every swap below says how many times its text must appear in index.html.
   If index.html changes so that a swap no longer matches, the build stops and
   names the swap, and la.html is left as it was. Nothing is ever half-applied.

   The two cities share no data. LA reads la_events / la_events_public /
   la_featured_slots, the rows marked "la" in store_pins, Ghost posts tagged #la-editorspick,
   and weekly roundups tagged #la.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'index.html');
const OUT = path.join(ROOT, 'la.html');
const DISC_OUT = path.join(ROOT, 'la-disclosures.html');
const METHOD_OUT = path.join(ROOT, 'la-horoscope-methodology.html');

const LA_LOGO = 'https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/images/2026/12/TheBoldItalic_LA_matched_v2.png';
const LA_COVER = 'https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/images/2026/12/LAcropped.png';

/* Added to la.html only. Each rule is copied from what Chrome applies on thebolditalic.com/la:
   - the cover crop (theme rule for .tbi-edition-cover)
   - the logo's hover lift eases over 300ms and the logo sits on its own layer, as on the main
     site (theme rules "a { transition: all 300ms ease }" and "a img { backface-visibility: hidden;
     transition: all 300ms ease }"). Without these the logo snaps 2px on hover instead of gliding. */
const LA_HEADER_CSS = '<style>\n' +
  '    /* LA edition: header details matched to thebolditalic.com/la (see tools/build-la.js) */\n' +
  '    .body-background.tbi-edition-cover img.fullwidth { aspect-ratio: 2000 / 463; height: auto; object-fit: cover; object-position: center top; }\n' +
  '    .site-header .logo a { -webkit-transition: all 300ms ease; transition: all 300ms ease; }\n' +
  '    .site-header .logo a img { -webkit-backface-visibility: hidden; backface-visibility: hidden; -webkit-transition: all 300ms ease; transition: all 300ms ease; }\n' +
  '  </style>\n';

/* Weekly roundups ("What to do in Los Angeles this week: Dec. 14 to 20, 2026") go into box 1 by themselves when they
   are published and leave once their last day is over. The rule is the functions marked ROUNDUP RULE in index.html
   (roundupWeek down to END ROUNDUP RULE), so la.html gets it like everything else
   and both cities behave the same. The admin pages use a second copy, assets/roundup-rule.js; ruleCopiesMatch()
   below stops the build if the two have drifted apart. The Ghost theme has its own copies for the Los Angeles
   front page and story pages (partials/tbi/edition-home-la.hbs, assets/tbi/tbi-site.js section 12): a change to
   the rule has to be made there by hand too. */
const RULE_ASSET = path.join(ROOT, 'assets', 'roundup-rule.js');
function ruleText(text, name) {
  const a = text.indexOf('function roundupWeek(title, published) {');
  const tail = '/* END ROUNDUP RULE */';
  const b = text.indexOf(tail);
  if (a === -1 || b === -1 || b < a) throw new Error('The roundup rule (roundupWeek down to END ROUNDUP RULE) is missing from ' + name + '.');
  return text.slice(a, b + tail.length).split('\n').map(function (l) { return l.trim(); }).join('\n');
}
function ruleCopiesMatch(indexSrc) {
  const asset = fs.readFileSync(RULE_ASSET, 'utf8');
  if (ruleText(indexSrc, 'index.html') !== ruleText(asset, 'assets/roundup-rule.js')) {
    throw new Error('The roundup rule in index.html and the copy in assets/roundup-rule.js are no longer the same.\n' +
      'Make them word for word the same (the admin pages use the second one), then run this again.');
  }
}

/* [what it is, text in index.html, replacement, times it must appear] */
const SWAPS = [
  /* ---- page title and link-preview tags ---- */
  ['page title tags', "What's Happening in SF — The Bold Italic", "What's Happening in LA — The Bold Italic", 3],
  ['page description tags', "The Bold Italic's guide to the greatest events in San Francisco and the Bay Area.",
    "The Bold Italic's guide to the greatest events in Los Angeles.", 3],
  ['page address tag', '<meta property="og:url" content="https://events.thebolditalic.com/">',
    '<meta property="og:url" content="https://events.thebolditalic.com/la/">', 1],

  /* ---- header: LA logo, LA backdrop, LA menu (matches thebolditalic.com/la) ---- */
  ['logo link and image',
    '<a href="https://www.thebolditalic.com">\n        <img src="https://www.thebolditalic.com/content/images/2025/11/TBI-Logo.png"',
    '<a href="https://www.thebolditalic.com/la/">\n        <img src="' + LA_LOGO + '"', 1],
  ['logo link and image (desktop header)',
    '<a href="https://www.thebolditalic.com">\n            <img src="https://www.thebolditalic.com/content/images/2025/11/TBI-Logo.png"',
    '<a href="https://www.thebolditalic.com/la/">\n            <img src="' + LA_LOGO + '"', 1],
  ['backdrop image', 'https://www.thebolditalic.com/content/images/2025/11/VibrantSF5.jpg', LA_COVER, 1],
  ['menu: I love SF', '<a href="https://www.thebolditalic.com/tag/i-love-san-francisco/">I ❤️ SF</a>',
    '<a href="https://www.thebolditalic.com/tag/i-love-los-angeles/">I ❤️ LA</a>', 2],
  ['menu class', 'nav-i-sf', 'nav-i-la', 2],
  ['menu: Going Out', '<a href="https://events.thebolditalic.com/">Going Out</a>',
    '<a href="https://events.thebolditalic.com/la/">Going Out</a>', 2],
  /* On Los Angeles pages the main site links Food & Drink to its LA page (theme: edition-la.hbs, "nav-food"). */
  ['menu: Food & Drink', '<a href="https://www.thebolditalic.com/tag/food-and-drink/">Food &amp; Drink</a>',
    '<a href="https://www.thebolditalic.com/la-food-and-drink/">Food &amp; Drink</a>', 2],
  /* Los Angeles has an email list of its own. Opened over /la/, the main site's sign-up window signs people up for that one
     (theme: assets/tbi/tbi-site.js, section 19). */
  ['menu: Get Our Newsletter', 'https://www.thebolditalic.com/subscribe/">Get Our Newsletter',
    'https://www.thebolditalic.com/la/#/portal/signup">Get Our Newsletter', 2],
  ['menu: Subscribe button', 'https://www.thebolditalic.com/subscribe" class="epcl-button">Subscribe',
    'https://www.thebolditalic.com/la/#/portal/signup" class="epcl-button">Subscribe', 1],

  /* ---- header details that differ from SF, matched to thebolditalic.com/la (checked 2026-12-13) ----
     The LA backdrop picture is a different shape from SF's (1350x337 against 2000x463). The main
     site crops it into SF's shape with the class below, so the fade over it ends at the same
     height on both. Without this the box is about 30px taller and the picture shows past the menu. */
  ['backdrop box', '<div class="body-background">', '<div class="body-background tbi-edition-cover">', 1],
  ['LA header styles', '</head>', LA_HEADER_CSS + '</head>', 1],

  /* The footer (assets/tbi-footer.js) is told outright that this is a Los Angeles page: Los Angeles logo, and links
     that stay on the Los Angeles side. It would also work it out from the /la address. */
  ['footer: Los Angeles', '<script defer src="/assets/tbi-footer.js"></script>', '<script defer src="/assets/tbi-footer.js" data-city="la"></script>', 1],

  /* On Los Angeles pages the main site links Maps to Los Angeles Maps (theme: edition-la.hbs, "nav-maps"). */
  ['menu: Maps', '<a href="https://www.thebolditalic.com/tag/maps/">Maps</a>',
    '<a href="https://www.thebolditalic.com/la-maps/">Maps</a>', 2],

  /* Same for LGBTQ+: Los Angeles pages link it to the Los Angeles LGBTQ+ page (theme: "nav-lgbtq"). */
  ['menu: LGBTQ+', '<a href="https://www.thebolditalic.com/tag/lgbtq/">LGBTQ+</a>',
    '<a href="https://www.thebolditalic.com/la-lgbtq/">LGBTQ+</a>', 2],

  /* Games: the games site has a Los Angeles version under /la/ (same games, Los Angeles header). */
  ['menu: Games', '<a href="https://games.thebolditalic.com/">Games</a>',
    '<a href="https://games.thebolditalic.com/la/">Games</a>', 2],

  /* Made-Up Charts and Horoscopes: Los Angeles pages in Ghost under the Los Angeles header (theme: "nav-charts" and
     "nav-astrology" in edition-la.hbs). The first lists the same stories, Los Angeles ones first; the second is the Los
     Angeles horoscopes home. */
  ['menu: Made-Up Charts', '<a href="https://www.thebolditalic.com/tag/made-up-charts/">Made-Up Charts</a>',
    '<a href="https://www.thebolditalic.com/la-made-up-charts/">Made-Up Charts</a>', 2],
  /* Frock Watch is San Francisco only (2026-12-31), so it comes out of both menus. */
  ['menu: Frock Watch (slide-out)', '\n      <li class="nav-frock-watch"><a href="https://www.thebolditalic.com/tag/frock-watch/">Frock Watch</a></li>', '', 1],
  ['menu: Frock Watch (second row)', '\n        <li class="nav-frock-watch"><a href="https://www.thebolditalic.com/tag/frock-watch/">Frock Watch</a></li>', '', 1],
  ['menu: Horoscopes', '<a href="https://www.thebolditalic.com/horoscopes/">Horoscopes</a>',
    '<a href="https://www.thebolditalic.com/horoscopes/la/">Horoscopes</a>', 2],

  /* About Us: one page for both cities. Opened with "#la" on the end it borrows the Los Angeles
     header (a script in that page's own code injection in Ghost). Google ignores "#la". */
  ['menu: About Us', '<a href="https://www.thebolditalic.com/about/">About Us</a>',
    '<a href="https://www.thebolditalic.com/about/#la">About Us</a>', 2],
  ['about link under a listing', '<a href="https://thebolditalic.com/about/" target="_blank"',
    '<a href="https://www.thebolditalic.com/about/#la" target="_blank"', 1],

  /* Disclosures: Los Angeles listings open the Los Angeles-header copy (la-disclosures.html). */
  ['disclosures links', 'https://events.thebolditalic.com/disclosures', 'https://events.thebolditalic.com/la/disclosures', 2],

  /* ---- data: LA's own table, view, featured slots and Ghost tags ---- */
  ['listings view', '/rest/v1/events_public', '/rest/v1/la_events_public', 5],
  ['listings table', '/rest/v1/events?', '/rest/v1/la_events?', 2],

  /* The three boxes up top fill themselves until Saul picks them in the admin. In Los Angeles the
     self-fill takes listings from venues and calendars only: a post someone put on Meetup or
     Partiful can sit in the list, but it does not get one of the three big boxes on its own.
     (Hand picks in la_featured_slots are not affected: he can still feature anything.) */
  ['featured boxes fill from venues and calendars',
    "query += '&order=event_date.asc&limit=' + (limit || 3);",
    "query += '&source_name=not.in.(Meetup,Partiful)';\n      query += '&order=event_date.asc&limit=' + (limit || 3);", 1],
  ['featured slots table', '/rest/v1/featured_slots?', '/rest/v1/la_featured_slots?', 1],
  /* Weekly roundups leave their box when their week is over: that rule is in index.html now, so it needs no swap.
     The row stays in la_featured_slots until something else is put in that box.
     They also go up by themselves once published. This page takes Los Angeles's (Ghost stories tagged #la). */
  ['roundup city', 'var ROUNDUP_LA = false;', 'var ROUNDUP_LA = true;', 1],
  /* Pinned editor's picks from the ad store: each calendar shows only its own city's. */
  ['pinned picks', "var PIN_CITY = 'sf';", "var PIN_CITY = 'la';", 1],
  /* The two pills under the intro open the ad store's Los Angeles page (a Ghost page tagged #la, like la-maps). */
  ['pill: list an event', 'https://www.thebolditalic.com/advertise/#listing"', 'https://www.thebolditalic.com/la-advertise/#listing"', 1],
  ['pill: advertise', 'https://www.thebolditalic.com/advertise/"', 'https://www.thebolditalic.com/la-advertise/"', 1],
  /* This one had been typed straight into la.html; it lives here now so a rebuild keeps it. */
  ['live reader address', "path: 'events.thebolditalic.com/' + slug + '/',",
    "path: 'events.thebolditalic.com/la/' + slug + '/', // LA listings live under /la/; the dashboard links to this path", 1],
  ['Ghost editors-pick tag', "'&filter=tag:hash-editorspick'", "'&filter=tag:hash-la-editorspick'", 1],
  ['internal tag names (featured)', "'#featuredevent'", "'#la-featuredevent'", 1],
  ['internal tag names (editors pick)', "'#editorspick'", "'#la-editorspick'", 1],

  /* The holiday page (/holiday/) is San Francisco only. */
  ['holiday page off', 'var HOLIDAY_PAGE = true;', 'var HOLIDAY_PAGE = false;', 1],

  /* ---- every link lives under /la/ ---- */
  ['listing links', "url: '/' + r.slug + '/'", "url: '/la/' + r.slug + '/'", 5],
  ['category address', "history.pushState({ cat: activeCat }, '', '/' + (_cslug ? _cslug + '/' : ''));",
    "history.pushState({ cat: activeCat }, '', '/la/' + (_cslug ? _cslug + '/' : ''));", 1],
  ['listing address', "history.pushState({ slug: slug }, '', '/' + slug + '/');",
    "history.pushState({ slug: slug }, '', '/la/' + slug + '/');", 1],
  ['share address', "var shareUrl = window.location.origin + '/' + event.slug + '/';",
    "var shareUrl = window.location.origin + '/la/' + event.slug + '/';", 1],
  ['back-to-list address', "history.pushState({}, '', '/');", "history.pushState({}, '', '/la/');", 1],
  ['back links', '<a href="/"', '<a href="/la/"', 4],
  ['back links (click handler)', "root.querySelectorAll('a[href=\"/\"]')", "root.querySelectorAll('a[href=\"/la/\"]')", 1],
  ['router reads the address',
    "var path = location.pathname.replace(/^\\/+|\\/+$/g, '');\n    if (!path || path === 'index.html') {",
    "var path = location.pathname.replace(/^\\/+|\\/+$/g, '').replace(/^la(?:\\/|$)/, '');\n    if (!path || path === 'index.html' || path === 'la.html') {", 1],

  /* ---- wording ---- */
  ['headline', 'What\\u2019s Happening in SF', 'What\\u2019s Happening in LA', 4],
  ['category headline', "' Events in SF'", "' Events in LA'", 1],
  ['category tab title', "' Events in SF \\u2014 The Bold Italic'", "' Events in LA \\u2014 The Bold Italic'", 1],
  ['featured label', 'Featured Bay Area Events, Reviews &', 'Featured Los Angeles Events, Reviews &', 2],
  ['intro line', 'guide to the greatest events in San Francisco and the Bay Area.', 'guide to the greatest events in Los Angeles.', 2],
  ['footer note', 'This event has been shared to build community in San Francisco and the greater Bay Area',
    'This event has been shared to build community in Los Angeles', 1],
  ['back button', 'Browse All SF Events', 'Browse All LA Events', 1],

  /* ---- parts of town instead of SF / Oakland ---- */
  ['location tabs',
    "secHtml += '<h2 class=\"ev-loc-tab ev-loc-inactive\" data-loc=\"all\">All Events</h2>';\n" +
    "    secHtml += '<h2 class=\"ev-loc-tab\" data-loc=\"sf\">SF Events</h2>';\n" +
    "    secHtml += '<h2 class=\"ev-loc-tab ev-loc-inactive\" data-loc=\"oakland\">Oakland Events</h2>';",
    "secHtml += '<h2 class=\"ev-loc-tab\" data-loc=\"all\">All LA</h2>';\n" +
    "    secHtml += '<h2 class=\"ev-loc-tab ev-loc-inactive\" data-loc=\"central,downtown,eastside\">Central &amp; East</h2>';\n" +
    "    secHtml += '<h2 class=\"ev-loc-tab ev-loc-inactive\" data-loc=\"westside,south\">Westside &amp; South Bay</h2>';\n" +
    "    secHtml += '<h2 class=\"ev-loc-tab ev-loc-inactive\" data-loc=\"valley,sgv\">Valley &amp; Pasadena</h2>';", 1],
  ['default tab', "var activeLoc = 'sf';", "var activeLoc = 'all';", 1],
  ['default tab on reset', "setLocTabUI('sf');", "setLocTabUI('all');", 1],
  ['tab filter', "query += '&city=eq.' + filters.city;", "query += '&city=in.(' + filters.city + ')';", 1],
  ['part of town comes from the listing', 'ev.city = classifyCity(ev);', "ev.city = r.city || 'la';", 1],
  ['part of town default', "city: r.city || 'sf', monthData: monthData,", "city: r.city || 'la', monthData: monthData,", 1],
  ['place pill',
    "var headerPillText = 'EVENT IN SAN FRANCISCO';\n" +
    "    var cityLower = (event.city || '').toLowerCase();\n" +
    "    if (cityLower === 'oakland') {\n" +
    "      headerPillText = 'EVENT IN OAKLAND';\n" +
    "    } else if (cityLower !== 'sf' && cityLower !== 'san francisco' && cityLower !== '') {\n" +
    "      headerPillText = 'EVENT IN ' + event.city.toUpperCase();\n" +
    "    } else {\n" +
    "      var inferred = inferCity(event);\n" +
    "      if (inferred) headerPillText = 'EVENT IN ' + inferred;\n" +
    "    }",
    "/* The town the address names (Santa Monica, Pasadena, West Hollywood...), else Los Angeles. */\n" +
    "    var headerPillText = 'EVENT IN LOS ANGELES';\n" +
    "    var laTown = /,\\s*([A-Za-z .'-]{3,30}),\\s*CA\\b/.exec(event.address || '');\n" +
    "    if (laTown && !/^los angeles$/i.test(laTown[1].trim())) headerPillText = 'EVENT IN ' + laTown[1].trim().toUpperCase();", 1],

  /* ---- ads: DoLA listings never carry them, same as DoTheBay ---- */
  ['ad-free sources', "var AD_BLOCKED = ['funcheap', 'partiful', 'meetup', 'dothebay', 'eventbrite'];",
    "var AD_BLOCKED = ['funcheap', 'partiful', 'meetup', 'dothebay', 'eventbrite', 'dolosangeles'];", 1],
  ['ad-free picture and link hosts',
    "var AD_BLOCKED_ASSETS = ['funcheap', 'partiful', 'meetup', 'dothebay', 'dostuffmedia', 'eventbrite', 'evbuc'];",
    "var AD_BLOCKED_ASSETS = ['funcheap', 'partiful', 'meetup', 'dothebay', 'dostuffmedia', 'eventbrite', 'evbuc', 'dolosangeles'];", 1],
];

function count(hay, needle) {
  let n = 0; let i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
  return n;
}

/* Applies a list of swaps to one file's text. Stops, naming the swaps, if any no longer match. */
function applySwaps(src, swaps, srcName, outName) {
  let out = src;
  const problems = [];
  for (const [label, from, to, times] of swaps) {
    const found = count(out, from);
    if (found !== times) { problems.push('  "' + label + '": expected ' + times + ', found ' + found); continue; }
    out = out.split(from).join(to);
  }
  if (problems.length) {
    throw new Error(srcName + ' no longer matches ' + problems.length + ' swap(s), so ' + outName + ' was not built:\n' + problems.join('\n') +
      '\nUpdate the swap in tools/build-la.js to match the new ' + srcName + ', then run it again.');
  }
  return out;
}

/* The Los Angeles disclosures page uses the header swaps from the list above (picked by name, so
   the header is defined once, and the footer's city with it) plus its own. The words of the page are left exactly as they are. */
const HEADER_SWAP_NAMES = ['logo link and image', 'logo link and image (desktop header)', 'backdrop image',
  'menu: I love SF', 'menu class', 'menu: Going Out', 'menu: Food & Drink', 'menu: Get Our Newsletter', 'menu: Subscribe button',
  'backdrop box', 'LA header styles', 'footer: Los Angeles', 'menu: Maps', 'menu: LGBTQ+', 'menu: Games', 'menu: Made-Up Charts', 'menu: Frock Watch (slide-out)', 'menu: Frock Watch (second row)', 'menu: Horoscopes', 'menu: About Us'];
const HEADER_SWAPS = HEADER_SWAP_NAMES.map(function (name) {
  const found = SWAPS.filter(function (s) { return s[0] === name; });
  if (found.length !== 1) throw new Error('build-la.js: header swap "' + name + '" is missing from the list.');
  return found[0];
});
const DISC_SWAPS = HEADER_SWAPS.concat([
  ['about link in the text', '<a href="https://www.thebolditalic.com/about/">Learn more about us</a>',
    '<a href="https://www.thebolditalic.com/about/#la">Learn more about us</a>', 1],
]);
/* How the horoscopes are made: the same page with Los Angeles first. Its table's two city columns trade places below. */
const METHOD_SWAPS = HEADER_SWAPS.concat([
  ['address tag', 'content="https://events.thebolditalic.com/horoscope-methodology"', 'content="https://events.thebolditalic.com/la/horoscope-methodology"', 1],
  ['picture for shared links', 'tbi-horoscopes-share-sf.jpg', 'tbi-horoscopes-share-la.jpg', 2],
  ['cities in the first line', '<a href="https://www.thebolditalic.com/horoscopes/">San Francisco</a> and <a href="https://www.thebolditalic.com/horoscopes/la/">Los Angeles</a>',
    '<a href="https://www.thebolditalic.com/horoscopes/la/">Los Angeles</a> and <a href="https://www.thebolditalic.com/horoscopes/">San Francisco</a>', 1],
  ['the moon in Scorpio', 'the moon got to the Tenderloin at', 'the moon got to Koreatown at', 1],
  ['AI disclosures link', 'https://www.thebolditalic.com/the-bold-italic-ai-disclosures/"', 'https://www.thebolditalic.com/the-bold-italic-ai-disclosures/#la"', 1],
  ['ethics link', 'https://www.thebolditalic.com/ethics-and-corrections-policy/"', 'https://www.thebolditalic.com/ethics-and-corrections-policy/#la"', 1],
]);

/* A small page that both cities share, in the Los Angeles header. */
function buildCopy(srcName, outName, swaps, more) {
  const src = fs.readFileSync(path.join(ROOT, srcName), 'utf8');
  let out = applySwaps(src, swaps, srcName, outName);
  if (more) out = more(out);
  if (out.indexOf('TBI-Logo.png') !== -1 || out.indexOf('VibrantSF5') !== -1) throw new Error(outName + ' would still show the SF logo or backdrop. Not built.');
  const stamp = crypto.createHash('sha1').update(src).digest('hex').slice(0, 12);
  const banner = '<!-- GENERATED FILE. Do not edit ' + outName + ' by hand: change ' + srcName + ' or\n' +
    '     tools/build-la.js, then run: node tools/build-la.js     (built from ' + srcName + ' ' + stamp + ') -->\n';
  return out.replace('<html lang="en">\n', '<html lang="en">\n' + banner);
}
function buildDisclosures() { return buildCopy('disclosures.html', 'la-disclosures.html', DISC_SWAPS); }
function buildMethodology() {
  return buildCopy('horoscope-methodology.html', 'la-horoscope-methodology.html', METHOD_SWAPS, function (html) {
    let rows = 0;
    html = html.replace('<th scope="col">San Francisco</th><th scope="col">Los Angeles</th>', '<th scope="col">Los Angeles</th><th scope="col">San Francisco</th>')
      .replace(/(<tr><th scope="row">[^<]+<\/th>)(<td>[^<]+<\/td>)(<td>[^<]+<\/td>)/g, function (_m, sign, sf, la) { rows++; return sign + la + sf; });
    if (rows !== 12 || html.indexOf('<th scope="col">Los Angeles</th><th scope="col">San Francisco</th>') === -1) throw new Error('la-horoscope-methodology.html: the table of signs was not as expected (' + rows + ' rows). Not built.');
    return html;
  });
}

function build() {
  const src = fs.readFileSync(SRC, 'utf8');
  ruleCopiesMatch(src);
  const out = applySwaps(src, SWAPS, 'index.html', 'la.html');
  /* Nothing on the LA page may still point at the SF data or the SF root. */
  const leaks = [];
  if (/\/rest\/v1\/(events_public|events\?|featured_slots)/.test(out)) leaks.push('a San Francisco table');
  if (/hash-featuredevent|hash-editorspick/.test(out)) leaks.push('a San Francisco Ghost tag');
  if (/href=\\?["']\/(?!la\/)["'a-z]/.test(out)) leaks.push('a link outside /la/');
  if (leaks.length) throw new Error('la.html would still use ' + leaks.join(', ') + '. Not built.');
  if (out.indexOf('!roundupIsOver(r.title') === -1) throw new Error('la.html would no longer take a finished weekly roundup out of its box. Not built.');
  if (out.indexOf('roundupNow(GHOST_URL, GHOST_CONTENT_KEY, ROUNDUP_LA)') === -1 || out.indexOf('var ROUNDUP_LA = true;') === -1) throw new Error('la.html would no longer put the Los Angeles roundup in box 1 by itself. Not built.');

  const stamp = crypto.createHash('sha1').update(src).digest('hex').slice(0, 12);
  const banner = '<!-- GENERATED FILE. Do not edit la.html by hand: change index.html or tools/build-la.js,\n' +
    '     then run: node tools/build-la.js     (built from index.html ' + stamp + ') -->\n';
  return out.replace('<html lang="en">\n', '<html lang="en">\n' + banner);
}

const check = process.argv.indexOf('--check') !== -1;
try {
  const html = build();
  const disc = buildDisclosures();
  const method = buildMethodology();
  if (check) {
    const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (have !== html) { console.error('la.html is out of date. Run: node tools/build-la.js'); process.exit(1); }
    const haveDisc = fs.existsSync(DISC_OUT) ? fs.readFileSync(DISC_OUT, 'utf8') : '';
    if (haveDisc !== disc) { console.error('la-disclosures.html is out of date. Run: node tools/build-la.js'); process.exit(1); }
    const haveMethod = fs.existsSync(METHOD_OUT) ? fs.readFileSync(METHOD_OUT, 'utf8') : '';
    if (haveMethod !== method) { console.error('la-horoscope-methodology.html is out of date. Run: node tools/build-la.js'); process.exit(1); }
    console.log('la.html is up to date (' + SWAPS.length + ' swaps). la-disclosures.html is up to date (' + DISC_SWAPS.length + ' swaps). la-horoscope-methodology.html is up to date (' + METHOD_SWAPS.length + ' swaps).');
  } else {
    fs.writeFileSync(OUT, html);
    fs.writeFileSync(DISC_OUT, disc);
    fs.writeFileSync(METHOD_OUT, method);
    console.log('la.html written: ' + SWAPS.length + ' swaps, ' + html.length + ' bytes.');
    console.log('la-disclosures.html written: ' + DISC_SWAPS.length + ' swaps, ' + disc.length + ' bytes.');
    console.log('la-horoscope-methodology.html written: ' + METHOD_SWAPS.length + ' swaps, ' + method.length + ' bytes.');
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

/* The Bold Italic's footer, for pages that are not on the main site.

   thebolditalic.com is a Ghost site and its theme draws the footer there: the dark band with the logo, Quick Links and
   the newsletter box. The events pages (this site) and games.thebolditalic.com are separate sites, so they get the same
   footer from this one file. A page asks for it with one line in its <head>:

       <script defer src="https://events.thebolditalic.com/assets/tbi-footer.js"></script>

   What it does
     - Draws the footer as the last thing in the page's #wrapper (or the page itself, if there is none). A page shown
       inside another page (an embed) gets none: the page around it has its own.
     - Keeps to itself: it draws inside a shadow root, so the page's styles can't restyle it and it can't restyle the page.
     - Los Angeles pages get the Los Angeles logo, and links that stay on the Los Angeles side, the same way
       assets/la-header.js does it on the main site. A page counts as Los Angeles when its address starts with /la,
       when it carries ?city=la (ad store orders), when <html> has the class "tbi-la" (the games site sets that), or
       when the script tag says data-city="la".
     - Quick Links are read from Ghost (Settings, Navigation, Secondary), once a day per reader. Change the list there
       and every footer follows. The list typed in below is only what shows until Ghost answers, or if it can't.
     - The newsletter box signs the reader up with Ghost, the same request Ghost's own sign-up form sends. On Los Angeles
       pages it says so and signs them up for the Los Angeles list instead of the main one (since 2026-12-27). The theme does
       the same on the main site: assets/tbi/tbi-site.js, section 19. Keep the two alike.
     - The year in the copyright line is the current year.

   Where the look comes from
     The rules in CSS below are the main site's own, read off thebolditalic.com on 2026-12-17: every rule that touches
     the footer, in the order the main site applies them. "div:not(.post-template)" was "body:not(.post-template)"
     there; the <div class="tbi-page"> wrapper stands in for <body>, and the selector is kept so each rule weighs the
     same as on the main site. If the main site's footer is redesigned, this block is what to bring up to date.
     Two things the main site has in its footer are left out: the theme-credit line (hidden there too) and the
     back-to-top button.

   The typefaces (Quattrocento Sans and Playfair Display, as on the main site) come from fonts.bunny.net, the font
   service these pages already use, so they cost this site nothing to serve. They load under private names
   ("TBI Footer Sans", "TBI Footer Serif") so nothing else on the page changes. If that service can't be reached, the
   browser falls back to copies of the main site's own files in assets/fonts/. */
(function () {
  'use strict';
  if (window.tbiFooter) return; window.tbiFooter = true;
  try { if (window.top !== window.self) return; } catch (e) { return; }   /* embedded in another page */

  var d = document, me = d.currentScript;
  var HERE = 'https://events.thebolditalic.com';
  try { if (me && me.src) HERE = new URL(me.src).origin; } catch (e) {}
  var WWW = 'https://www.thebolditalic.com';
  var GHOST = 'https://the-bold-italic.ghost.io', GHOST_KEY = '53dbcc02d5748f0a74e48cd3cc';   /* Ghost's public reading key, the one index.html uses */
  var HOME = { sf: WWW, la: WWW + '/la/' };
  var LOGO = {
    sf: WWW + '/content/images/2025/11/TBI-Logo.png',
    la: 'https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/images/2026/12/TheBoldItalic_LA_matched_v2.png'
  };
  /* Los Angeles has an email list of its own in Ghost (Settings, Newsletters). LIST is its address there. The sign-up
     window on the main site signs people up for that list when it is opened over /la/. */
  var LIST = 'los-angeles', JOIN = { sf: WWW + '/#/portal/signup', la: WWW + '/la/#/portal/signup' };
  var LA_WORDS = 'Los Angeles stories, maps and events in your inbox, plus <b>your horoscope</b> every Monday.';
  /* Pages both cities share. Keep this list the same as SHARED in assets/la-header.js. */
  var SHARED = ['about', 'the-bold-italic-staff', 'pitch-please', 'how-to-write-for-the-bold-italic', 'privacy-policy-for-the-bold-italic', 'independent-media-statement', 'ethics-and-corrections-policy', 'the-bold-italic-ai-disclosures'];
  /* The pages that always show the current week, one per city. Ghost's list names San Francisco; a Los Angeles page names
     and opens the Los Angeles ones. Same rule in assets/la-header.js. */
  var WEEKLY = /\/(?:what-to-do-in-san-francisco-this-week|your-san-francisco-horoscope)\/?$/;
  /* Quick Links until Ghost answers (see refresh). Copied from Ghost on 2026-12-28. */
  var LINKS = [
    { label: 'Sign up', url: JOIN.sf },
    { label: 'What To Do in San Francisco This Week', url: WWW + '/what-to-do-in-san-francisco-this-week/' },
    { label: 'Your San Francisco Horoscope', url: WWW + '/your-san-francisco-horoscope/' },
    { label: 'About Us', url: WWW + '/about/' },
    { label: 'Advertise With Us', url: WWW + '/advertise/' },
    { label: 'Privacy Policy', url: WWW + '/privacy-policy-for-the-bold-italic/' },
    { label: 'Do Not Sell or Share My Personal Information', url: 'mailto:info@thebolditalic.com?subject=CCPA%20Opt-Out%20Request' }
  ];

  var CSS = `/* The footer keeps to itself: nothing from the page gets in. */
:host { all: initial; display: block; }
/* .tbi-page stands in for the main site's <body>: its colors, type and sizes, which the footer inherits there.
   It is its own layer, so the band behind the footer (z-index -3) stays above the page's background. */
.tbi-page { position: relative; z-index: 0; --epcl-font-family: "TBI Footer Sans", "Quattrocento Sans", Arial, sans-serif; --epcl-title-font-family: "TBI Footer Serif", "Playfair Display", "Times New Roman", serif; --epcl-main-color: var(--lk, var(--ny, #e5ce9e)); --epcl-secondary-color: #FFD682; --epcl-titles-color: #1E1B1B; --epcl-text-color: #3B3A3A; --epcl-background-color: #FFF6E6; --epcl-boxes-background-color: #FFF0D3; --epcl-boxes-border-color: #FFEBC4; --epcl-border-color: var(--lk-line, var(--ny-gold, #707070)); --epcl-soft-border-color: rgba(0,0,0,0.07); --epcl-input-bg-color: #FFF; --epcl-small-shadow: 0px 2px 5px 0px rgba(0,0,0,0.02); --epcl-medium-border-radius: 10px; --epcl-large-border-radius: 100px; --x: 2px; --y: 3px;
  color: var(--epcl-text-color); font-family: var(--epcl-font-family); font-size: 16px; font-weight: 400; line-height: 1.8; text-align: start;
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; overflow-wrap: break-word; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
/* The main site sets its type a size smaller on screens up to 1200 pixels wide. */
@media screen and (max-width: 1200px) { .tbi-page { font-size: 14px; } }
@keyframes spin { to { transform: rotate(360deg); } }
/* ---- from here down: the main site's own rules, in its order ---- */
.clear { clear: both; display: block; overflow: hidden; visibility: hidden; width: 0px; height: 0px; }
.grid-container::after, .grid-container::before { content: "."; display: block; overflow: hidden; visibility: hidden; font-size: 0px; line-height: 0; width: 0px; height: 0px; }
.grid-container::after { clear: both; }
.grid-container { margin-left: auto; margin-right: auto; max-width: 1290px; padding-left: 20px; padding-right: 20px; }
.grid-33, .mobile-grid-100, .tablet-grid-50 { box-sizing: border-box; padding-left: 20px; padding-right: 20px; }
@media screen and (max-width: 767px) {
  .hide-on-mobile { display: none !important; }
  .mobile-grid-100 { clear: both; width: 100%; }
}
@media screen and (min-width: 768px) and (max-width: 1023px) {
  .hide-on-tablet { display: none !important; }
  .tablet-grid-50 { float: left; width: 50%; }
}
@media screen and (min-width: 1024px) {
  .hide-on-desktop { display: none !important; }
  .grid-33 { float: left; width: 33.3333%; }
}
a, b, button, div, footer, form, h2, h3, i, img, li, nav, p, section, span, ul { margin: 0px; padding: 0px; border: 0px; font: inherit; vertical-align: baseline; text-size-adjust: 100%; -webkit-font-smoothing: antialiased; text-rendering: optimizelegibility; }
footer, nav, section { display: block; }
ul { list-style: none; }
a { text-decoration: none; outline: 0px; }
button, input { margin: 0px; padding: 0px; border: 0px; outline: 0px; }
a, button { cursor: pointer; }
h2, h3 { font-weight: normal; }
b { font-weight: 700; }
i { font-style: italic; }
::selection { background-color: var(--epcl-secondary-color); color: var(--epcl-text-color); text-shadow: none; }
h2 { font-size: 24px; }
h3 { font-size: 22px; }
.title { font-family: var(--epcl-title-font-family); font-weight: 800; font-size: 30px; margin-bottom: 40px; line-height: 1.45; color: var(--epcl-titles-color); letter-spacing: 0px; }
.title.medium { font-size: 22px; line-height: 1.4; margin-bottom: 30px; }
.title.bordered { position: relative; z-index: 2; font-weight: 800; }
.title.bordered .dot { vertical-align: top; }
.underline-effect a:not(.epcl-button) { padding-bottom: 5px; background-image: linear-gradient(to right,var(--epcl-text-color) 0%,var(--epcl-text-color) 100%); background-size: 0% 4%; background-repeat: no-repeat; background-position: 100% 85%; transition: background-size 300ms; }
.underline-effect a:not(.epcl-button):hover { color: var(--epcl-text-color); background-size: 100% 4%; background-position: 0% 85%; }
.border-effect a:not(.epcl-button) { padding-bottom: 5px; background-image: linear-gradient(to right,var(--epcl-text-color) 0%,var(--epcl-text-color) 100%); background-size: 100% 1px; background-repeat: no-repeat; background-position: left 75%; transition: background-size 300ms; }
.border-effect a:not(.epcl-button):hover { background-size: 0% 1px; background-position: 100% 75%; }
.epcl-button:not(.epcl-shortcode) { display: inline-block; color: var(--lk-cream, var(--ny-cream, var(--epcl-text-color))); font-size: 16px; padding: 7px 25px; position: relative; z-index: 2; font-family: var(--epcl-title-font-family); font-weight: 600; border-radius: var(--epcl-large-border-radius); letter-spacing: 0.1px; cursor: pointer; background: var(--epcl-main-color); transition: 300ms; }
.epcl-button:not(.epcl-shortcode)::after { content: ""; position: absolute; left: 0px; top: 0px; width: 100%; height: 100%; box-sizing: border-box; border-radius: var(--epcl-large-border-radius); border: 1px solid var(--epcl-border-color); z-index: -1; pointer-events: none; transform: translate(2px, 3px); transition: 0.2s ease-out; }
.epcl-button:not(.epcl-shortcode):hover::after { width: 23px; height: 23px; background: var(--epcl-background-color); transform: translate(var(--x),var(--y)); box-shadow: 0px 0px 5px 0px var(--epcl-background-color); }
.epcl-button:not(.epcl-shortcode).secondary { background: var(--epcl-secondary-color); }
.epcl-button:not(.epcl-shortcode).circle { padding: 0px; width: 44px; height: 44px; border-radius: 50%; text-align: center; line-height: 44px; font-size: 16px; }
.epcl-button:not(.epcl-shortcode).circle::after { transform: translate(2px, 2px); }
.epcl-button:not(.epcl-shortcode).circle:hover::after { transform: translate(var(--x),var(--y)); }
.inputbox, input[type="email"] { display: block; background: var(--epcl-input-bg-color); border: 1px solid transparent; color: var(--epcl-text-color); font-size: 16px; font-family: var(--epcl-font-family); line-height: 1.8; letter-spacing: 0.25px; padding: 15px 25px; height: 45px; width: 100%; margin-bottom: 15px; box-sizing: border-box; outline: 0px; box-shadow: var(--epcl-small-shadow); border-radius: var(--epcl-large-border-radius); transition: 300ms; }
.inputbox::-webkit-input-placeholder, input[type="email"]::-webkit-input-placeholder { color: rgb(102, 121, 149); }
.inputbox:focus, input[type="email"]:focus { border-color: var(--epcl-secondary-color); }
.inputbox.large { height: 54px; padding: 15px 30px; font-size: 15px; letter-spacing: 0.5px; }
button[type="submit"] { display: inline-block; color: var(--epcl-text-color); font-weight: 600; border-radius: var(--epcl-large-border-radius); letter-spacing: 0.1px; cursor: pointer; font-family: var(--epcl-title-font-family); font-size: 18px; padding: 12px 35px; background: none; position: relative; z-index: 2; transition: 300ms; }
button[type="submit"]::after { content: ""; position: absolute; left: 0px; top: 0px; width: 100%; height: 100%; box-sizing: border-box; border-radius: var(--epcl-large-border-radius); border: 1px solid var(--epcl-border-color); z-index: -1; pointer-events: none; transform: translate(2px, 3px); transition: 0.2s ease-out; }
button[type="submit"]:hover::after { width: 23px; height: 23px; background: var(--epcl-background-color); transform: translate(var(--x),var(--y)); box-shadow: 0px 0px 5px 0px var(--epcl-background-color); }
button[type="submit"].absolute { position: absolute; right: 12px; top: 8px; bottom: 8px; line-height: 1; }
button { transition: 300ms; }
.form-group { position: relative; z-index: 2; }
form p { padding-bottom: 15px; }
.widget { position: relative; z-index: 2; }
.widget .widget-content { min-height: 125px; }
.widget_text .textwidget { margin-top: -9px; font-size: 15px; }
.widget_text p { margin-bottom: 20px; }
.widget_text a { font-weight: 600; }
.widget_menu { font-size: 16px; text-align: left; }
.widget_menu .arrow { position: absolute; right: 95%; top: 20px; z-index: -1; }
.widget_menu nav { padding: 0px; }
.widget_menu ul li { text-align: left; border-top: 1px solid var(--epcl-soft-border-color); padding: 10px 0px; }
.widget_menu ul li:first-of-type { border: 0px; padding-top: 0px; }
.widget_epcl_subscribe { position: relative; text-align: center; font-size: 15px; padding: 0px; }
.widget_epcl_subscribe .widget-content { position: relative; }
.widget_epcl_subscribe .title { margin-bottom: 25px; font-size: 28px; }
.widget_epcl_subscribe form { padding-top: 25px; }
.widget_epcl_subscribe form .inputbox { margin-bottom: 0px; }
.widget_epcl_subscribe .epcl-plane { left: -57px; }
#footer .widget_epcl_subscribe { margin-bottom: 10px; }
#footer .widget_epcl_subscribe .widget-content { padding: 35px; }
svg.icon { fill: rgb(255, 255, 255); width: 18px; height: 18px; vertical-align: middle; }
img { max-width: 100%; height: auto; }
a { color: var(--epcl-text-color); transition: 300ms; }
a img { backface-visibility: hidden; transition: 300ms; }
.textcenter { text-align: center !important; }
.fw-bold { font-weight: 700 !important; }
.grid-container { max-width: 1290px; }
.grid-container.grid-small { max-width: 780px; }
.grid-container.grid-large { max-width: 1400px; }
.epcl-flex { display: flex; width: 100%; -webkit-box-align: center; align-items: center; }
.section { padding-top: 80px; padding-bottom: 80px; }
.fullwidth { display: block; width: 100%; height: auto; }
.bg-box { background-color: var(--epcl-boxes-background-color); border-radius: var(--epcl-medium-border-radius); border: 1px solid var(--epcl-boxes-border-color); position: relative; }
.bg-box.section { padding: 30px; }
.br-decoration { position: relative; }
.br-decoration::after { content: ""; position: absolute; width: 100%; height: 100%; left: 0px; top: 0px; z-index: 2; box-sizing: border-box; transform: translate(-15px, 15px); border: 1px solid var(--epcl-border-color); border-radius: var(--epcl-medium-border-radius); pointer-events: none; transition: 250ms; }
.br-decoration:hover::after { transform: translate(0px); }
.br-decoration.br-below::after { z-index: -2; transform: translate(-15px, 15px); }
.epcl-plane { position: absolute; left: -62px; top: -15px; z-index: 2; }
.dot { width: 15px; height: 15px; background: url("data:image/svg+xml,<svg width='15' height='15' viewBox='0 0 15 15' fill='none' xmlns='http://www.w3.org/2000/svg'><path d='M8.75841 6.06067L8.79481 6.20616L8.9403 6.24253L13.9697 7.50008L8.94026 8.75841L8.79481 8.79481L8.75841 8.94026L7.49992 13.9703L6.24064 8.94022L6.20424 8.79481L6.05881 8.75842L1.03017 7.50008L6.05878 6.24253L6.20424 6.20616L6.24064 6.06071L7.49992 1.02987L8.75841 6.06067Z' fill='%23FEBDD0' stroke='black' stroke-width='0.5'/></svg>"); vertical-align: middle; margin: 0px 3px; border-radius: 10px; position: relative; top: -1px; display: inline-block !important; }
.dot.small { width: 12px; height: 12px; background-size: 12px auto; }
#footer { margin-top: 120px; padding-bottom: 30px; position: relative; }
#footer .widgets { padding: 40px; position: relative; }
#footer .widgets::after { bottom: -30px; }
#footer .widgets .title.bordered { margin-bottom: 30px; }
#footer .widgets .desktop-footer { display: flex; }
#footer .widgets .widget { padding-right: 80px; border-radius: 0px; box-sizing: border-box; }
#footer .widgets .widget:first-child { width: 40%; }
#footer .widgets .widget:nth-child(3) { padding-right: 0px; }
#footer .widgets .grid-33 { -webkit-box-flex: 1; flex-grow: 1; }
#footer .widgets .widget_text a { font-weight: bold; }
#footer .logo { margin-top: -10px; margin-bottom: 20px; }
#footer .logo a { display: inline-block; color: var(--epcl-titles-color); font-size: 40px; }
#footer .logo a:hover { transform: translateY(-3px); }
.subscribe-form .error-detail, .subscribe-form .success-message { opacity: 0; height: 0px; text-align: center; transition: 300ms; padding: 0px !important; font-size: 13px !important; margin-bottom: 0px !important; }
.subscribe-form.success .success-message { height: auto; opacity: 1; margin-top: 10px; }
.subscribe-form.error .error-detail { height: auto; opacity: 1; margin-top: 10px; }
.subscribe-form.loading .submit { pointer-events: none; opacity: 0.6; padding-right: 15px; }
.subscribe-form.loading .submit .loader { content: ""; display: inline-block; position: relative; height: 8px; width: 8px; border: 2px solid var(--epcl-text-color); border-radius: 100%; border-right-color: transparent; border-top-color: transparent; animation: spin 0.5s infinite linear; z-index: 10; margin-left: 10px; }
@media screen and (min-width: 1201px) {
  .hide-on-desktop-lg { display: none !important; }
}
@media screen and (max-width: 1450px) {
  .grid-container { max-width: 1200px; }
}
@media screen and (max-width: 1200px) {
  .title { font-size: 20px; }
  .title.medium { font-size: 18px; }
  .epcl-button:not(.epcl-shortcode) { font-size: 13px; }
  .epcl-button:not(.epcl-shortcode):hover::after { background: none; width: 100%; height: 100%; transform: translate(0px, 0px) !important; }
  .widget .bg-box { padding: 25px; }
  #footer { margin-top: 100px; }
}
@media screen and (min-width: 981px) and (max-width: 1200px) {
  .hide-on-desktop-sm { display: none !important; }
  img { max-width: 100%; height: auto; }
  .grid-container { padding-left: 40px; padding-right: 40px; }
  .title { font-size: 20px; }
  .inputbox.large { padding: 15px 20px; font-size: 14px; }
  #footer .widgets { padding: 0px; }
  #footer .widgets .widget { width: 45%; }
  #footer .widgets .widget:first-child { width: 55%; padding-left: 0px; }
  #footer .widgets .widget:last-of-type { padding-right: 0px; }
}
@media screen and (min-width: 768px) and (max-width: 990px) {
  .grid-container { padding-left: 40px; padding-right: 40px; }
  .bg-box.section { padding: 20px; }
  .section { padding-top: 60px; padding-bottom: 60px; }
  .widget { margin-bottom: 30px; }
  #footer .widgets { padding: 0px; margin: 0px -20px; }
  #footer .widgets .widget { margin-bottom: 0px; padding-right: 50px; width: 60%; }
  #footer .widgets .widget:last-of-type { width: 35%; padding-right: 0px; }
}
@media screen and (max-width: 767px) {
  [class^="grid"] { padding-left: 20px; padding-right: 20px; }
  .section { padding-top: 30px; padding-bottom: 30px; }
  .grid-container { padding-left: 30px; padding-right: 30px; }
  .bg-box { padding: 30px 20px; }
  .title { font-size: 18px; margin-bottom: 20px; }
  .title.medium { font-size: 20px; }
  .epcl-button:not(.epcl-shortcode) { font-size: 13px; }
  .epcl-button:not(.epcl-shortcode).circle { width: 38px; height: 38px; line-height: 38px; border: 1px solid var(--epcl-border-color); }
  .epcl-button:not(.epcl-shortcode).circle svg.icon { width: 16px; height: 16px; top: -2px; position: relative; }
  .epcl-button:not(.epcl-shortcode).circle::after { display: none; transform: none; }
  input[type="email"] { padding: 12px 20px; font-size: 16px; }
  .inputbox.large { padding: 12px 20px; }
  .br-decoration.br-below:not(.br-rounded)::after { transform: translate(-7px, 7px); }
  .epcl-plane, .widget_epcl_subscribe .epcl-plane { width: 65px; left: 50%; top: -55px; transform: translateX(-50%); }
  .subscribe-form .form-group .inputbox.large { padding: 15px 130px 15px 15px; font-size: 13px; }
  .subscribe-form .form-group .submit.absolute { padding: 0px 20px; }
  #footer { margin-top: 80px; }
  #footer .mobile-footer { -webkit-box-orient: vertical; -webkit-box-direction: normal; flex-flow: column wrap; }
  #footer .widgets { padding: 0px 0px 40px; }
  #footer .widgets .title.bordered { margin-bottom: 20px; }
  #footer .widgets .widget { padding: 0px; margin: 0px 0px 80px; width: auto !important; }
  #footer .widgets .widget.widget_text { -webkit-box-ordinal-group: 3; order: 2; margin-bottom: 0px; }
  #footer .widgets .widget.widget_epcl_subscribe .widget-content { padding: 45px 20px 30px; }
}
svg { pointer-events: none !important; }
@media screen and (max-width: 1200px) {
  div:not(.post-template) #footer .widgets { display: grid; grid-template-columns: minmax(0px, 1fr) minmax(0px, 1.15fr); grid-template-rows: auto 1fr; gap: 14px 60px; }
  div:not(.post-template) #footer .widgets > .desktop-footer, div:not(.post-template) #footer .widgets > .mobile-footer { display: contents !important; }
  div:not(.post-template) #footer .desktop-footer > :not(.widget_menu), div:not(.post-template) #footer .widget_menu .arrow { display: none; }
  div:not(.post-template) #footer .widgets .widget { margin: 0px; padding: 0px; width: auto !important; }
  div:not(.post-template) #footer .widgets .mobile-footer .widget_text { grid-area: 1 / 1; }
  div:not(.post-template) #footer .widgets .widget_menu { grid-area: 2 / 1; }
  div:not(.post-template) #footer .widgets .mobile-footer .widget_epcl_subscribe { grid-area: 1 / 2 / 3 / 3; }
}
@media screen and (max-width: 767px) {
  div:not(.post-template) #footer .widgets { grid-template-columns: minmax(0px, 1fr); grid-template-rows: none; gap: 56px; }
  div:not(.post-template) #footer .widgets .mobile-footer .widget_epcl_subscribe { grid-area: 1 / 1; }
  div:not(.post-template) #footer .widgets .mobile-footer .widget_text { grid-area: 3 / 1; justify-self: center; text-align: center; }
}
div:not(.post-template) #footer { position: relative; margin-top: 70px; padding: 64px 0px 56px; }
div:not(.post-template) #footer::before { content: ""; position: absolute; inset: 0px; z-index: -3; background: var(--lk-foot, var(--ny-foot, rgb(28, 20, 16))); }
div:not(.post-template) #footer .logo img { filter: invert(1); }
div:not(.post-template) #footer svg.arrow path { fill: rgb(255, 255, 255); }
div:not(.post-template) #footer .widget_menu .title, div:not(.post-template) #footer .widget_menu .title span { color: rgb(255, 255, 255); }
div:not(.post-template) #footer .widget_menu nav li { border-top-color: rgba(255, 255, 255, 0.18); }
div:not(.post-template) #footer .widget_menu nav a, div:not(.post-template) #footer .widget_menu nav a:hover { color: rgb(255, 255, 255); background-image: linear-gradient(to right, rgb(255, 255, 255) 0%, rgb(255, 255, 255) 100%); }
div:not(.post-template) #footer .widget_epcl_subscribe .bg-box::after { border-color: rgba(255, 255, 255, 0.6); }
@media screen and (max-width: 767px) {
  div:not(.post-template) #footer { margin-top: 50px; padding: 48px 0px 40px; }
}
.tbi-copyright { font-size: 13px; line-height: 1.5; margin: 14px 0px 0px; color: rgba(255, 255, 255, 0.75); }
/* ---- not from the main site ---- */
.inputbox::placeholder, input[type="email"]::placeholder { color: rgb(102, 121, 149); opacity: 1; }
`;

  var TEXT = '<section class="widget widget_text grid-33 tablet-grid-50 mobile-grid-100"><div class="logo"><a><img alt="The Bold Italic" width="170" height="60" decoding="async"></a></div>' +
    '<div class="textwidget"><p></p><p class="tbi-copyright"></p></div><div class="clear"></div></section>';
  var MENU = '<section class="widget widget_menu underline-effect grid-33 tablet-grid-50 mobile-grid-100">' +
    '<svg class="arrow" width="60" height="61" viewBox="0 0 60 61" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M37.0476 3.52381C23.2381 14.7619 16.2857 29.619 18 44L18.5714 48.5714H15.5238H12.381L17.3333 53.2381L22.2857 58L22.9044 53.5C23.2853 51.0238 23.833 47.1429 24.4044 46C25 44 25.5 44.5 22 47L20 48.5L19.5238 43.9048C18.7619 38.2857 20.7619 27.7143 23.619 22.1905C26.5714 16.381 32.7619 8.95238 38 5.04762C42.381 1.80952 43.8095 0 42 0C41.619 0 39.4286 1.61905 37.0476 3.52381Z" fill="black"/></svg>' +
    '<h2 class="title medium bordered"><span>Quick Links</span><span class="dot"></span></h2><nav class="secondary-nav grid-container grid-small textcenter"><ul class="menu loaded"></ul></nav><div class="clear"></div></section>';
  var SIGNUP = '<section class="widget widget_epcl_subscribe grid-33 tablet-grid-50 mobile-grid-100"><div class="widget-content bg-box section br-decoration br-below">' +
    '<h3 class="title textcenter fw-bold">Subscribe to our Newsletter</h3><p>Subscribe to our email newsletter and unlock access to <b>members-only</b> content and <b>exclusive updates.</b></p>' +
    '<form class="subscribe-form"><div class="form-group"><input type="email" name="email" class="inputbox large" required placeholder="Enter your email" aria-label="Your email address">' +
    '<button class="epcl-button submit absolute" type="submit">Submit<span class="loader"></span></button></div><p class="error-detail" role="alert"></p>' +
    '<p class="success-message" role="status">Subscription was sent successfully, check your email</p></form><div class="clear"></div>' +
    '<svg class="epcl-plane" width="100" height="106" viewBox="0 0 112 116" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M112 3L5.75 62.375L43.25 68.625L52.625 115.5L65.125 78L90.125 96.75L112 3Z" fill="#FEBDD0"/><path d="M58.9007 75.0919L46.996 110.806L37.9903 65.7769L37.9226 65.4385L37.5822 65.3818L1.4882 59.3661L105.506 1.2386L84.0621 93.1404L59.675 74.85L59.12 74.4338L58.9007 75.0919Z" fill="#FEBDD0" stroke="black"/><path d="M58.9007 75.0919L46.996 110.806L38.0442 66.0467L103.717 3.35861L58.951 74.985L58.9195 75.0354L58.9007 75.0919Z" fill="#FF84A8" stroke="black"/></svg></div></section>';
  /* The main site keeps two copies, as its theme does: one for wide screens (logo, Quick Links, newsletter) and one for
     the rest (logo, newsletter). Below 1200 pixels the rules lift Quick Links out of the first into the second. */
  var HTML = '<div class="tbi-page"><footer id="footer"><div class="grid-container grid-large"><div class="widgets">' +
    '<div class="desktop-footer hide-on-mobile hide-on-tablet hide-on-desktop-sm epcl-flex">' + TEXT + MENU + SIGNUP + '<div class="clear"></div></div>' +
    '<div class="mobile-footer hide-on-desktop-lg epcl-flex">' + TEXT + SIGNUP + '</div>' +
    '</div><div class="clear"></div></div></footer></div>';

  var all = function (scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); };

  /* ---- which city ---- */
  function whichCity() {
    var said = me && me.getAttribute('data-city');
    if (said === 'la' || said === 'sf') return said;
    var p = location.pathname;
    if (/(^| )tbi-la( |$)/.test(d.documentElement.className) || p === '/la' || p.indexOf('/la/') === 0 || /[?&]city=la(&|$)/.test(location.search)) return 'la';
    return 'sf';
  }
  /* A Los Angeles reader stays on the Los Angeles side: the ad store's LA page, the LA sign-up, and "#la" on pages both
     cities share. */
  function forCity(url, city) {
    if (city !== 'la') return url;
    if (url === JOIN.sf) return JOIN.la;
    if (WEEKLY.test(url)) return url.replace('san-francisco', 'los-angeles');
    var m = /^https?:\/\/(?:www\.)?thebolditalic\.com\/([a-z0-9-]+)\/?(#.*)?$/.exec(url);
    if (!m) return url;
    if (m[1] === 'advertise') return WWW + '/la-advertise/' + (m[2] || '');
    if (!m[2] && SHARED.indexOf(m[1]) >= 0) return WWW + '/' + m[1] + '/#la';
    return url;
  }

  /* ---- Quick Links ---- */
  var KEEP = 'tbi-footer-links';
  function kept() {
    try { var k = JSON.parse(localStorage.getItem(KEEP)); if (k && k.at && Array.isArray(k.links) && k.links.length) return k; } catch (e) {}
    return null;
  }
  /* Ghost's list, tidied: full addresses, and only web and email links. */
  function tidy(nav) {
    var out = [];
    (Array.isArray(nav) ? nav : []).forEach(function (item) {
      if (!item || typeof item.label !== 'string' || typeof item.url !== 'string' || !item.label.trim()) return;
      try { var u = new URL(item.url, WWW + '/'); if (/^(https?|mailto):$/.test(u.protocol)) out.push({ label: item.label.trim().slice(0, 80), url: u.href }); } catch (e) {}
    });
    return out.slice(0, 12);
  }
  function refresh(then) {
    if (!window.fetch) return;
    fetch(GHOST + '/ghost/api/content/settings/?key=' + GHOST_KEY).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var links = tidy(j && j.settings && j.settings.secondary_navigation);
      if (!links.length) return;
      try { localStorage.setItem(KEEP, JSON.stringify({ at: Date.now(), links: links })); } catch (e) {}
      then(links);
    }).catch(function () {});
  }
  function drawLinks(root, links, city) {
    all(root, 'ul.menu').forEach(function (ul) {
      while (ul.firstChild) ul.removeChild(ul.firstChild);
      links.forEach(function (l) {
        var li = d.createElement('li'), sep = d.createElement('span'), a = d.createElement('a');
        li.className = 'nav-' + l.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        sep.className = 'sep'; a.href = forCity(l.url, city); a.textContent = city === 'la' && WEEKLY.test(l.url) ? l.label.replace('San Francisco', 'Los Angeles') : l.label;
        li.appendChild(sep); li.appendChild(a); ul.appendChild(li);
      });
    });
  }

  /* ---- the newsletter box: the request Ghost's own sign-up form sends ---- */
  function signUp(form, city) {
    var box = form.querySelector('input[type="email"]'), note = form.querySelector('.error-detail');
    var email = (box.value || '').trim();
    if (!email || /(^| )loading( |$)/.test(form.className)) return;
    form.classList.remove('success', 'error'); form.classList.add('loading');
    var failed = function (words, link) {
      form.classList.remove('loading'); note.textContent = words;
      if (link) { var a = d.createElement('a'); a.href = JOIN[city]; a.textContent = 'Sign up on thebolditalic.com'; a.style.textDecoration = 'underline'; note.appendChild(d.createTextNode(' ')); note.appendChild(a); }
      form.classList.add('error');
    };
    /* Ghost takes a list by its name. Asked for by its address, so renaming the list in Ghost doesn't break this. */
    var name = city !== 'la' ? null : fetch(GHOST + '/ghost/api/content/newsletters/?key=' + GHOST_KEY + '&filter=slug:' + LIST)
      .then(function (r) { return r.json(); }).then(function (j) { return j.newsletters[0].name; }).catch(function () { return 'The Bold Italic Los Angeles'; });
    var token = fetch(WWW + '/members/api/integrity-token/', { method: 'GET' })
      .then(function (r) { if (!r.ok) throw new Error('token ' + r.status); return r.text(); });
    Promise.all([token, name])
      .then(function (got) {
        var ask = {
          email: email, emailType: 'subscribe', integrityToken: got[0],
          /* Tells Ghost where the sign-up came from, so it shows under the member's "Signup info". */
          urlHistory: [{ time: Date.now(), referrerSource: location.hostname, referrerMedium: 'Embed', referrerUrl: location.origin + location.pathname }]
        };
        /* The link in the email opens the Los Angeles homepage. "list=" there adds the list for somebody who already gets
           our email: Ghost only signs them in and skips the list they asked for. */
        if (got[1]) { ask.newsletters = [{ name: got[1] }]; ask.redirect = WWW + '/la/?list=' + LIST; }
        return fetch(WWW + '/members/api/send-magic-link/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ask) });
      })
      .then(function (r) {
        if (r.ok) { form.classList.remove('loading'); form.classList.add('success'); return; }
        return r.json().catch(function () { return null; }).then(function (j) {
          var e = j && j.errors && j.errors[0];
          failed((e && typeof e.message === 'string' && e.message) || 'That didn\u2019t go through. Please try again.');
        });
      })
      /* Ghost couldn't be reached from this page: offer the sign-up on the main site. */
      .catch(function () { failed('That didn\u2019t go through from here.', true); });
  }

  /* ---- typefaces, and one rule for the page itself ----
     @font-face has to sit in the page, not in the shadow root. The last rule recolors the strip Mediavine adds under
     the footer on pages with ads ("Do Not Sell or Share My Personal Information"), as on the main site. */
  function pageStyles() {
    if (d.getElementById('tbi-footer-page')) return;
    var face = function (family, weight, bunny, file) {
      return '@font-face{font-family:"' + family + '";font-style:normal;font-weight:' + weight + ';font-display:swap;' +
        'src:url("https://fonts.bunny.net/' + bunny + '/files/' + bunny + '-latin-' + weight + '-normal.woff2") format("woff2"),' +
        'url("' + HERE + '/assets/fonts/' + file + '.woff2") format("woff2")}';
    };
    var s = d.createElement('style'); s.id = 'tbi-footer-page';
    s.textContent = face('TBI Footer Sans', 400, 'quattrocento-sans', 'quattrocento-sans-v21-latin-regular') +
      face('TBI Footer Sans', 700, 'quattrocento-sans', 'quattrocento-sans-v21-latin-700') +
      face('TBI Footer Serif', 600, 'playfair-display', 'playfair-display-v37-latin_latin-ext-600') +
      face('TBI Footer Serif', 700, 'playfair-display', 'playfair-display-v37-latin_latin-ext-700') +
      face('TBI Footer Serif', 800, 'playfair-display', 'playfair-display-v37-latin_latin-ext-800') +
      '#consumer-privacy-footer-wrapper{background:#1c1410!important}#consumer-privacy-footer-wrapper .consumer-privacy-btn{color:#fff!important}';
    d.head.appendChild(s);
  }

  function start() {
    if (d.getElementById('tbi-footer') || !d.body || !d.body.attachShadow) return;
    var city = whichCity(), host = d.createElement('div'), root = host.attachShadow({ mode: 'open' });
    host.id = 'tbi-footer'; host.setAttribute('data-city', city);
    pageStyles();
    root.innerHTML = '<style>' + CSS + '</style>' + HTML;
    all(root, '.logo a').forEach(function (a) { a.href = HOME[city]; a.querySelector('img').src = LOGO[city]; });
    if (city === 'la') all(root, '.widget_epcl_subscribe .widget-content > p').forEach(function (p) { p.innerHTML = LA_WORDS; });
    all(root, '.tbi-copyright').forEach(function (p) { p.textContent = '\u00a9 ' + new Date().getFullYear() + ' The Bold Italic. All rights reserved.'; });
    /* A page can set its own space above the band: data-gap="40" on the script tag, in pixels. */
    var gap = me && me.getAttribute('data-gap');
    if (gap !== null && gap !== '' && !isNaN(+gap)) root.querySelector('#footer').style.marginTop = (+gap) + 'px';
    var k = kept();
    drawLinks(root, k ? k.links : LINKS, city);
    if (!k || Date.now() - k.at > 864e5) refresh(function (links) { drawLinks(root, links, city); });
    all(root, 'form.subscribe-form').forEach(function (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); signUp(form, city); });
    });
    /* The pale dot that follows the pointer across the Submit button, the way the main site's theme does it. */
    all(root, '.epcl-button').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--x', (e.clientX - r.left - 10) + 'px'); b.style.setProperty('--y', (e.clientY - r.top - 10) + 'px');
      });
    });
    (d.getElementById('wrapper') || d.body).appendChild(host);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();

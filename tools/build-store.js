// Puts the ad store together from the pieces in /store. Run it after changing any of them:
//   node tools/build-store.js            writes assets/store/store.js, advertise.html and la-advertise.html
//   node tools/build-store.js --check    only says whether they're up to date
//
//   store/menu.html    the words and samples on the menu
//   store/style.css    how it all looks
//   store/app.js       order forms, receipts, approvals
//   store/header.css   the site header, for the private pages on events.thebolditalic.com
//   store/map.svg      the little map in the classified form
//
// thebolditalic.com/advertise is a Ghost page that only loads assets/store/store.js, so a push here updates it too.
// So does the Los Angeles one, thebolditalic.com/la-advertise.
// advertise.html is the shell around the private pages: receipts, approve buttons, writers' offers. la-advertise.html is the
// same shell under the Los Angeles header, which comes from la-disclosures.html (so run tools/build-la.js first if that changed).
// Both shells load assets/tbi-footer.js, which draws the site footer (the same one as thebolditalic.com) under the store.
const fs = require('fs'), path = require('path');
const at = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(at(f), 'utf8');
const swap = (text, mark, value) => { const n = text.split(mark).length - 1; if (n !== 1) throw new Error(`${mark} should appear once, found ${n}`); return text.split(mark).join(value); };
const tidy = s => s.replace(/<!--[\s\S]*?-->\s*/g, '').split('\n').map(l => l.trim()).filter(Boolean).join('\n');

let js = read('store/app.js');
js = swap(js, `'@@CSS@@'`, JSON.stringify(read('store/style.css').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.trim()).filter(Boolean).join('\n')));
js = swap(js, `'@@MENU@@'`, JSON.stringify(tidy(read('store/menu.html'))));
js = swap(js, `'@@MAPSVG@@'`, JSON.stringify(read('store/map.svg').trim()));
js = '/* Built by tools/build-store.js. Edit the files in /store, not this one. */\n' + js;

const shell = (src, city) => {
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const header = cut('  <!-- Social icons, used by both menus', '  <main class="tbi-disclosures">'), menuJs = src.slice(src.indexOf('// --- Mobile menu toggle'), src.lastIndexOf('</script>')).trim();
const vars = cut('    :root {', '    /* =============================================\n       TBI Events');
const laCss = city === 'la' ? (/<style>\n\s*\/\* LA edition[\s\S]*?<\/style>\n/.exec(src) || [''])[0] : '';
if (city === 'la' && !laCss) throw new Error('la-disclosures.html has no Los Angeles header styles');
const themes = (/<!-- TBI header themes [\s\S]*?<!-- \/TBI header themes -->\n/.exec(src) || [''])[0];   // the birds, the holidays and their colors (tools/headers/build.js puts them in the disclosures page)
const happy = (/<!-- TBI Happy 2027 [\s\S]*?<!-- \/TBI Happy 2027 -->\n/.exec(src) || [''])[0];   // the 2027 header (Jan. 1 to 3, 2027), for as long as the disclosures page carries it
return `<!DOCTYPE html>
<html lang="en">
<!-- Built by tools/build-store.js. These are the store's private pages: receipts, fixes, Saul's approve buttons and
     writers' offers${city === 'la' ? ', under the Los Angeles header' : ''}. The store itself lives at https://www.thebolditalic.com/${city === 'la' ? 'la-' : ''}advertise/ -->
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your order — The Bold Italic</title>
  <meta name="robots" content="noindex">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="icon" href="https://www.thebolditalic.com/favicon.png" type="image/png">
  <link rel="preconnect" href="https://fonts.bunny.net">
  <link data-tbi-store href="https://fonts.bunny.net/css?family=playfair-display:400,400i,700,800,800i,900,900i&display=swap" rel="stylesheet">
  <link href="https://fonts.bunny.net/css?family=quattrocento-sans:700&display=swap" rel="stylesheet">
  <script defer src="/assets/tbi-footer.js"${city === 'la' ? ' data-city="la"' : ''}></script>
  <style>
${vars}${read('store/header.css').trimEnd()}
    #tbi-store { min-height: 70vh; }
    @media (max-width: 991px) { #tbi-store { padding-top: 18px; } }
  </style>
${laCss}${themes}${happy}</head>
<body>
${header}  <main><div id="tbi-store"${city === 'la' ? ' data-city="la"' : ''}></div></main>
  <noscript><p style="max-width:640px;margin:0 auto;padding:30px 20px;font:17px/1.6 Georgia,serif">This page needs JavaScript. Email <a href="mailto:saul@thebolditalic.com">saul@thebolditalic.com</a> and he’ll help you out.</p></noscript>
  </div><!-- /#wrapper -->

<script>
${menuJs}
</script>
<script src="/assets/store/store.js"></script>
</body>
</html>
`;
};
const html = shell(read('disclosures.html'), 'sf'), la = shell(read('la-disclosures.html'), 'la');
if ((html + la).includes('tbi-disclosures')) throw new Error('the disclosures page leaked into the shell');
if (/TBI-Logo|VibrantSF5|tag\/i-love-san-francisco/.test(la) || !/TheBoldItalic_LA/.test(la)) throw new Error('la-advertise.html would still wear the San Francisco header');
new Function(js);
const want = { 'assets/store/store.js': js, 'advertise.html': html, 'la-advertise.html': la }, check = process.argv.includes('--check');
let stale = 0;
for (const [f, text] of Object.entries(want)) {
  const same = fs.existsSync(at(f)) && read(f) === text;
  if (check) { if (!same) stale++; console.log(`${f} ${same ? 'is up to date' : 'is out of date'}`); } else { fs.writeFileSync(at(f), text); console.log(`${f} written, ${text.length} characters`); }
}
process.exit(stale ? 1 : 0);

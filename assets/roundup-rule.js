/* The weekly-roundup rule, for the admin pages (admin.html, dashboard.html).
   The public calendars have the same two functions inside index.html (and la.html, built from it), so readers
   don't fetch one more file. Keep them word for word the same: tools/build-la.js stops if they differ.
   What the rule does is written up in index.html above its copy, and in MAINTENANCE.md under "Weekly roundups".

   roundupWeek(headline, when it was put in the box) gives { last: 'YYYY-MM-DD' or '', over: true/false }.
   last is '' when the headline is not a weekly roundup. */
(function () {
/* ROUNDUP RULE START */
function roundupWeek(title, published) {
  function day(d) { var g = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(d).forEach(function (x) { g[x.type] = x.value; });
    return g.year + '-' + g.month + '-' + g.day; }
  var none = { last: '', over: false };
  var t = String(title || '').toLowerCase(), week = /\bthis week/.test(t), todo = /^\s*what to do\b/.test(t);
  if (!week && !todo) return none;
  var mon = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?\\s+';
  var m = new RegExp('\\b' + mon + '(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*20\\d\\d)?\\s*(?:to|through|thru|and|&|-|\\u2013|\\u2014)\\s*' +
    '(?:[a-z]+day,?\\s+)?(?:' + mon + ')?(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?(?:,?\\s*(20\\d\\d))?').exec(t);
  var pub = new Date(published || NaN), pubDay = isNaN(pub) ? '' : day(pub), last = '';
  if (m) {
    var mm = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf((m[3] || m[1]).slice(0, 3)) / 3 + 1;
    var tail = '-' + ('0' + mm).slice(-2) + '-' + ('0' + m[4]).slice(-2), y = m[5] || pubDay.slice(0, 4);
    if (!y) return none;
    last = y + tail;
    if (!m[5] && last < pubDay) last = (+y + 1) + tail;
  } else if (week && todo && pubDay) {
    last = day(new Date(pub.getTime() + 6 * 864e5));
  }
  return { last: last, over: !!last && day(new Date()) > last };
}
function roundupIsOver(title, published) { return roundupWeek(title, published).over; }
/* ROUNDUP RULE END */
window.tbiRoundupWeek = roundupWeek;
})();

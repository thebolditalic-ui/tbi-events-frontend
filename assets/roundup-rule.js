/* The weekly-roundup rule, for the admin pages (admin.html, dashboard.html).
   The public calendars have the same two functions inside index.html (and la.html, built from it), so readers
   don't fetch one more file. Keep them word for word the same: tools/build-la.js stops if they differ.
   What the rule does is written up in index.html above its copy, and in MAINTENANCE.md under "Weekly roundups".

   roundupWeek(headline, when it was put in the box) gives { last: 'YYYY-MM-DD' or '', over: true/false }.
   last is '' when the headline is not a weekly roundup.
   roundupNow(...) finds the roundup that goes into box 1 by itself, and roundupTakesBox1(...) says whether it does. */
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
/* The roundup that belongs in box 1 right now, or null. Asks Ghost for the newest published stories whose headline
   starts "What to do" and says "this week", and takes the newest one whose week is not over. la = true looks only at
   Los Angeles stories (hidden tag #la), false only at the rest. If Ghost can't be reached the answer is null and the
   page carries on as if there were no roundup. */
function roundupNow(ghostUrl, ghostKey, la) {
  var url = ghostUrl + '/ghost/api/content/posts/?key=' + ghostKey +
    '&filter=' + encodeURIComponent("title:~^'What to do'+title:~'this week'+tag:" + (la ? '' : '-') + 'hash-la') +
    '&order=' + encodeURIComponent('published_at desc') + '&limit=5&fields=slug,title,url,feature_image,custom_excerpt,published_at';
  return fetch(url).then(function (resp) { return resp.json(); }).then(function (data) {
    var posts = (data && data.posts) || [];
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i], t = String(p.title || '').toLowerCase();
      if (!/^\s*what to do\b/.test(t) || !/\bthis week/.test(t)) continue;
      var wk = roundupWeek(p.title, p.published_at);
      if (wk.last && !wk.over) return { slug: p.slug, title: p.title, url: p.url, image: p.feature_image || '', excerpt: p.custom_excerpt || '', published: p.published_at, last: wk.last };
    }
    return null;
  }).catch(function () { return null; });
}
/* Does that roundup take box 1? picks = what is in the slots now, finished roundups already left out; each has
   slot, source_id, url and updated_at.
     'none'    no roundup is running
     'placed'  the roundup is already in a slot by hand: that arrangement stands
     'pick'    something was put in slot 1 after the roundup was published: that pick stands
     'auto'    the roundup takes box 1, and whatever is in slot 1 waits until the week is over */
function roundupTakesBox1(picks, roundup) {
  if (!roundup) return 'none';
  function bare(u) { return String(u || '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase(); }
  var one = null;
  for (var i = 0; i < (picks || []).length; i++) {
    var p = picks[i];
    if (p.source_id === roundup.slug || (p.url && bare(p.url) === bare(roundup.url))) return 'placed';
    if (+p.slot === 1) one = p;
  }
  if (one && new Date(one.updated_at).getTime() > new Date(roundup.published).getTime()) return 'pick';
  return 'auto';
}
/* END ROUNDUP RULE */
window.tbiRoundupWeek = roundupWeek;
window.tbiRoundupNow = roundupNow;
window.tbiRoundupTakesBox1 = roundupTakesBox1;
})();

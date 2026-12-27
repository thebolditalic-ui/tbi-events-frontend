
/* ============================================================
   §19 Los Angeles pages sign people up for Los Angeles (2026-12-27, round 82)
   ============================================================ */
/* The Los Angeles side has its own email list in Ghost: "The Bold Italic Los Angeles" (Settings, Newsletters; its address
   there is los-angeles). On every page that wears the Los Angeles header, this points each way of signing up at that list:

     THE SIGN-UP WINDOW is Ghost's own. "Get Our Newsletter", the floating Subscribe button, Subscribe in the phone menu,
     "Sign up" in the footer and "become a paid subscriber" under a story all open it. When a page loads, the window asks
     Ghost for the site's name and wording, the plans and the lists. Those three answers are changed on the way in: the
     name gets "Los Angeles" on the end, "San Francisco" and "SF" in the wording become "Los Angeles" and "LA", and the
     Los Angeles list is first and switched on while the main one is off. Nothing is written down here, so a new price,
     plan or sentence in Ghost shows up on both sides.

     THE NEWSLETTER BOX in the footer says it is for Los Angeles and signs people up for that list only.

     PEOPLE WHO ALREADY GET OUR EMAIL. Ghost sends them a sign-in link and ignores the list they asked for. So the link
     brings them back with "list=los-angeles" on the address, and that adds the list to their account, in whatever browser
     they open it. The emails they already get stay as they were.

     SIGNED-IN READERS get their own list of newsletters, with Los Angeles on top, instead of the sign-up window.

   A page is Los Angeles when its logo links to /la/, or when it was opened with "#la" on the end (About Us and the other
   pages both cities share; see assets/la-header.js in the tbi-events-frontend repo). San Francisco pages stop at the first
   line. The link to hand out is https://www.thebolditalic.com/la/#/portal/signup.
   The events and games sites have their own footer and menu; those are in that same repo.
   If the list gets a new name in Ghost, this follows. If its address there changes, change SLUG. To undo: delete this
   section, and the "Los Angeles" lines in partials/tbi/horoscope-signup.hbs. */
try {
(function () {
  var d = document;
  var shared = /(^| )tbi-la( |$)/.test(d.documentElement.className);   /* About Us and the like, opened from the Los Angeles side */
  if (!shared && !d.querySelector('#header .logo a[href$="/la/"]')) return;
  if (!window.fetch || !window.Response || !window.URLSearchParams) return;

  var SLUG = 'los-angeles', MAIN = 'default-newsletter', SIGNUP = '/la/#/portal/signup', PREFS = '#/portal/account/newsletters';
  var ghost = window.fetch, list = null, signedIn = !!d.querySelector('[data-members-signout]');
  var each = function (sel, f) { Array.prototype.forEach.call(d.querySelectorAll(sel), f); };
  var json = function (o) { return new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  function words(s) {
    return typeof s !== 'string' ? s : s.replace(/\bSan Franciscan(s?)\b/g, 'Angeleno$1').replace(/\bSan Francisco\b/g, 'Los Angeles').replace(/\bSF\b/g, 'LA');
  }

  /* ---- what the sign-up window hears from Ghost ---- */
  var change = {
    settings: function (j) {
      j.settings.title += ' Los\u00a0Angeles';   /* kept together, so a phone breaks the name before "Los" */
      j.settings.portal_signup_terms_html = words(j.settings.portal_signup_terms_html);
    },
    tiers: function (j) {
      j.tiers.forEach(function (t) { t.description = words(t.description); if (t.benefits) t.benefits = t.benefits.map(words); });
    },
    newsletters: function (j) {
      var la = j.newsletters.filter(function (n) { return n.slug === SLUG; })[0];
      if (!la) return;
      list = la; la.sort_order = -1;
      if (!signedIn) {   /* somebody new chooses between the two cities; a signed-in reader sees every list, as they are */
        j.newsletters = j.newsletters.filter(function (n) { return n === la || n.slug === MAIN; });
        j.newsletters.forEach(function (n) { n.subscribe_on_signup = n === la; });
      }
      each('#footer form[data-members-form="subscribe"]', function (form) {
        var i = form.querySelector('input[data-members-newsletter]') || form.appendChild(d.createElement('input'));
        i.type = 'hidden'; i.value = la.name; i.setAttribute('data-members-newsletter', '');
      });
    }
  };

  /* ---- coming back from the emailed link ---- */
  var q = new URLSearchParams(location.search), ours = q.get('list') === SLUG, back = ours && q.get('success') === 'true', joined = null;
  if (ours) {
    q.delete('list');
    if (back) q.set('action', 'signup');   /* so Ghost says "You've successfully subscribed to The Bold Italic Los Angeles", not "Success" or "signed in" */
    history.replaceState(history.state, '', location.pathname + (String(q) ? '?' + q : '') + location.hash);
  }
  /* Who is signed in, with the Los Angeles list added to their account if it wasn't there. Asked once per visit. */
  function join() {
    var ME = '/members/api/member/', from = d.querySelector('script[data-key][data-api]');
    return joined || (joined = Promise.all([
      ghost(ME, { credentials: 'same-origin' }).then(function (r) { return r.status === 200 ? r.json() : null; }),
      ghost(from.getAttribute('data-api').replace(/\/?$/, '/') + 'newsletters/?key=' + from.getAttribute('data-key') + '&filter=slug:' + SLUG).then(function (r) { return r.json(); })
    ]).then(function (got) {
      var m = got[0], la = got[1].newsletters[0], has = function (x) { return x.newsletters.some(function (n) { return n.id === la.id; }); };
      if (!m || !la || has(m)) return m;
      return ghost(ME, {
        method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newsletters: m.newsletters.map(function (n) { return { id: n.id }; }).concat({ id: la.id }) })
      }).then(function (r) { return r.json(); }).then(function (now) {
        if (!has(now)) throw new Error('not added');
        return now;
      });
    }));
  }

  window.fetch = function (input, init) {
    var url = String(input && input.url || input), how = init && init.method || 'GET';
    var asks = /\/ghost\/api\/content\/(settings|tiers|newsletters)\/\?/.exec(url), as = this, args = arguments;
    var plain = function () { return ghost.apply(as, args); };
    if (asks) return plain().then(function (r) {
      return !r.ok ? r : r.clone().json().then(function (j) { change[asks[1]](j); return json(j); }).catch(function () { return r; });
    });
    if (back && how === 'GET' && /\/members\/api\/member\/$/.test(url)) return join().then(function (m) { return m ? json(m) : plain(); }, function () {
      location.hash = PREFS;   /* it couldn't be added for them, so show them the switch */
      return plain();
    });
    if (list && how === 'POST' && /\/members\/api\/send-magic-link\/$/.test(url)) {
      try {
        var b = JSON.parse(init.body);
        if (b.emailType !== 'signin' && (b.newsletters || []).some(function (n) { return n.name === list.name; })) {
          var u = new URL(shared ? '/la/' : location.href, location.href);   /* a shared page opens with its San Francisco header next time, so from there the link goes to /la/ */
          u.hash = ''; ['action', 'success', 'stripe'].forEach(function (k) { u.searchParams.delete(k); });
          u.searchParams.set('list', SLUG); b.redirect = u.href;
          return ghost.call(as, input, Object.assign({}, init, { body: JSON.stringify(b) }));
        }
      } catch (e) {}
    }
    return plain();
  };

  /* ---- links and words on the page ---- */
  if (signedIn && location.hash === '#/portal/signup') location.hash = PREFS;   /* a link to the sign-up window, opened by somebody signed in: Ghost would only show them their account */
  each('a[href]', function (a) {
    var u; try { u = new URL(a.href); } catch (e) { return; }
    if (!/^(www\.)?thebolditalic\.com$/.test(u.hostname) && u.host !== location.host) return;
    if (u.pathname.replace(/\/$/, '') === '/subscribe' || (u.pathname === '/' && u.hash === '#/portal/signup')) a.setAttribute('href', signedIn ? PREFS : SIGNUP);
  });
  each('#footer .widget_epcl_subscribe .widget-content > p', function (p) {
    p.innerHTML = 'Los Angeles stories, maps and events in your inbox, plus <b>your horoscope</b> every Monday.';
  });
})();
} catch (e) { if (window.console && console.error) console.error('[tbi-site.js] section 19', e); }

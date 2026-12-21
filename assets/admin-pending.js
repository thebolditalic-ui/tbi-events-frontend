/* ============================================================
   Submissions waiting for Saul's answer.

   Shown in two places: the Dashboard (dashboard.html) and the admin Events page (admin.html).
   One file so the two can't drift apart.

   What counts as waiting: any store order whose status is "review". That is every free
   listing somebody sent in, and every paid ad once it's paid for. Nothing goes on the
   calendar, in an email or on social media until it's approved.

   Cost: it reads the store_orders table straight from Supabase with the signed-in session,
   and Approve / Decline go to the "store" function on Supabase, the same one the Orders tab
   uses. No Vercel function runs, and the photos come from Supabase storage, so this adds
   nothing to Vercel's CPU or request meters beyond loading this one small file.

   Use:  var pending = TBIPending({ sb: sb, url: SUPABASE_URL, host: element,
                                    onCount: function (n, list) {}, onChange: function (order, act) {} });
         pending.load();
   ============================================================ */
(function () {
  'use strict';
  var SITE = 'https://events.thebolditalic.com';
  var NAME = { listing: 'Free listing', classified: 'Classified', photo: 'Photo story', feature: 'Feature' };
  var CSS = ''
    + '.pq{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:13.5px;line-height:1.45;color:#2b2622}'
    + '.pq-empty{color:#8a8178;font-size:13px;padding:8px 0}'
    + '.pq-item{display:grid;grid-template-columns:92px minmax(0,1fr) auto;gap:14px;align-items:start;padding:14px 0;border-top:1px solid #ece6da}'
    + '.pq-item:first-child{border-top:0;padding-top:6px}'
    + '.pq-pic{display:block;width:92px;height:92px;border-radius:8px;background:#f1ebdf;overflow:hidden;border:1px solid #e2dacb}'
    + '.pq-pic img{display:block;width:100%;height:100%;object-fit:cover}'
    + '.pq-pic.none{display:flex;align-items:center;justify-content:center;color:#b3261e;font-size:11.5px;font-weight:600;text-align:center;padding:6px;box-sizing:border-box}'
    + '.pq-t{font-family:Georgia,serif;font-size:17px;line-height:1.25;color:#1a1a1a;margin:0 0 3px;overflow-wrap:anywhere}'
    + '.pq-k{display:inline-block;margin:0 6px 4px 0;padding:1px 8px;border-radius:20px;background:#FFD682;color:#1a1a1a;font-size:11px;font-weight:700;letter-spacing:.02em;white-space:nowrap}'
    + '.pq-k.paid{background:#a6e3a1}.pq-k.la{background:#cdd6f4}.pq-k.changed{background:#f4b8a4}'
    + '.pq-f{margin:0;color:#4a443d;overflow-wrap:anywhere}.pq-f b{font-weight:600;color:#1a1a1a}'
    + '.pq-f a{color:#1a1a1a}'
    + '.pq-warn{color:#8a5a00}'
    + '.pq-b{margin:6px 0 0;padding:8px 10px;border-radius:6px;background:#faf6ee;color:#2b2622;white-space:pre-line;overflow-wrap:anywhere;max-height:4.5em;overflow:hidden;cursor:pointer;position:relative}'
    + '.pq-b.open{max-height:none;cursor:default}'
    + '.pq-b:not(.open)::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1.4em;background:linear-gradient(rgba(250,246,238,0),#faf6ee)}'
    + '.pq-from{margin:6px 0 0;color:#8a8178;font-size:12.5px;overflow-wrap:anywhere}.pq-from a{color:#5d554c}'
    + '.pq-act{display:flex;flex-direction:column;gap:7px;min-width:132px}'
    + '.pq-btn{font:600 13px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:9px 14px;border-radius:8px;border:1px solid #1a1a1a;background:#fff;color:#1a1a1a;cursor:pointer;text-align:center;text-decoration:none;display:block;box-sizing:border-box}'
    + '.pq-btn:hover{background:#f4efe4}.pq-btn.go{background:#1a1a1a;color:#fff}.pq-btn.go:hover{background:#3a3430}'
    + '.pq-btn.no{border-color:#c9bfae;color:#5d554c}.pq-btn.sure{background:#b3261e;border-color:#b3261e;color:#fff}.pq-btn.sure:hover{background:#8f1e18}'
    + '.pq-btn[disabled]{opacity:.55;cursor:default}'
    + '.pq-link{font-size:12.5px;color:#5d554c;text-align:center}'
    + '.pq-why{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start;padding:10px 12px;border:1px solid #e2dacb;border-radius:8px;background:#fffdf8}'
    + '.pq-why label{flex:1 1 100%;font-weight:600;color:#1a1a1a}'
    + '.pq-why textarea{flex:1 1 260px;min-height:58px;box-sizing:border-box;padding:8px 10px;border:1px solid #c9bfae;border-radius:6px;font:inherit;resize:vertical}'
    + '.pq-why .pq-btn{flex:0 0 auto}'
    + '.pq-say{margin:0 0 10px;padding:9px 12px;border-radius:8px;background:#e7f6e5;border:1px solid #a6e3a1;color:#1a1a1a}'
    + '.pq-say.bad{background:#fdecea;border-color:#e3a6a1;color:#8f1e18}.pq-say a{color:inherit;font-weight:600}'
    + '.pq-err{grid-column:1/-1;margin:0;color:#b3261e;font-weight:600}'
    + '@media(max-width:700px){.pq-item{grid-template-columns:64px minmax(0,1fr)}.pq-pic{width:64px;height:64px}.pq-act{grid-column:1/-1;flex-direction:row;flex-wrap:wrap;min-width:0}.pq-act .pq-btn{flex:1 1 120px}.pq-link{flex:1 1 100%}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function usd(c) { var d = c / 100; return '$' + (d % 1 ? d.toFixed(2) : d.toLocaleString('en-US')); }
  function day(d) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) return '';
    var x = new Date(d + 'T12:00:00'), far = Math.abs(x - Date.now()) > 300 * 864e5;
    return x.toLocaleDateString('en-US', far ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function clock(t) {
    var m = /^(\d\d):(\d\d)/.exec(t || ''); if (!m) return '';
    var h = Number(m[1]), p = h >= 12 ? 'p.m.' : 'a.m.'; h = h % 12 || 12;
    return h + (m[2] === '00' ? '' : ':' + m[2]) + ' ' + p;
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 90) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' minutes ago';
    if (s < 86400) { var h = Math.round(s / 3600); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    var d = Math.round(s / 86400); return d + (d === 1 ? ' day ago' : ' days ago');
  }
  function safeUrl(u) { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } }
  function facts(o) {
    var d = o.details || {}, out = [];
    if (o.product === 'listing' || o.product === 'classified') {
      if (o.kind === 'place') { out.push('<b>Where</b> ' + esc(d.address || '')); if (d.map_name) out.push('<b>Map</b> ' + esc(d.map_name)); }
      else {
        var when = day(d.starts) + (d.ends ? ' to ' + day(d.ends) : '') + (d.time ? ', ' + clock(d.time) : '');
        out.push('<b>When</b> ' + esc(when));
        out.push('<b>Where</b> ' + esc([d.venue, d.address].filter(Boolean).join(', ')) + (d.address ? '' : ' <span class="pq-warn">(no address)</span>'));
        if (d.price) out.push('<b>Price</b> ' + esc(d.price));
      }
      var u = safeUrl(d.link);
      out.push(u ? '<b>Link</b> <a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</a>' : '<span class="pq-warn">No link, so the listing runs without a button.</span>');
      if (o.run_on && o.product === 'classified') out.push('<b>Email</b> ' + esc(day(o.run_on)));
    } else if (o.product === 'photo') {
      out.push('<b>Where</b> ' + esc(d.address || '')); if (o.run_on) out.push('<b>Week of</b> ' + esc(day(o.run_on)));
    } else if (o.product === 'feature') {
      out.push('<b>Where</b> ' + esc(d.where || '')); out.push('<b>Dates</b> ' + esc([d.d1_said, d.d2_said].filter(Boolean).join(' or '))); if (d.photographer) out.push('<b>Photographer</b> yes');
    }
    return out;
  }

  window.TBIPending = function (opt) {
    var host = opt.host, list = [], said = null, asking = null, busy = null;
    if (!document.getElementById('pq-css')) { var st = document.createElement('style'); st.id = 'pq-css'; st.textContent = CSS; document.head.appendChild(st); }
    host.classList.add('pq');

    function row(o) {
      var d = o.details || {}, la = d.city === 'la', paid = o.amount_cents > 0, pic = (o.photos || [])[0], words = d.blurb || d.story || d.notes || '';
      var kind = '<span class="pq-k' + (paid ? ' paid' : '') + '">' + esc(NAME[o.product] || o.product) + (paid ? ', ' + usd(o.amount_cents) + ' paid' : o.parent_id ? ', included' : '') + '</span>' + (la ? '<span class="pq-k la">Los Angeles</span>' : '') + (d.edits ? '<span class="pq-k changed" title="You approved an earlier version. That one stays up until you approve this.">They changed it</span>' : '')
        + (o.upgrade_of ? '<span class="pq-k" title="They sent this as a free listing first, then paid to make it a classified.">Upgrade of their free listing</span>' : '');
      var paidTwin = list.filter(function (x) { return x.upgrade_of === o.id; })[0];      // this free listing's paid version is waiting too
      var look = SITE + '/advertise/review?k=' + encodeURIComponent(o.saul_key) + (la ? '&city=la' : '');
      var h = '<div class="pq-item" data-id="' + esc(o.id) + '">'
        + (pic && pic.url ? '<a class="pq-pic" href="' + esc(pic.url) + '" target="_blank" rel="noopener" title="Open the photo"><img src="' + esc(pic.url) + '" alt="" loading="lazy"></a>' : '<span class="pq-pic none">No photo</span>')
        + '<div><h4 class="pq-t">' + esc(o.title) + '</h4>' + kind
        + facts(o).map(function (f) { return '<p class="pq-f">' + f + '</p>'; }).join('')
        + (paidTwin ? '<p class="pq-f pq-warn">They paid to make this one a classified. Approve the classified and this is settled with it.</p>' : '')
        + (words ? '<p class="pq-b" title="Click to read all of it">' + esc(words) + '</p>' : '')
        + '<p class="pq-from">From ' + esc(o.buyer_name) + ', <a href="mailto:' + esc(o.buyer_email) + '">' + esc(o.buyer_email) + '</a>, ' + esc(ago(o.created_at)) + '</p></div>'
        + '<div class="pq-act"><button type="button" class="pq-btn go" data-act="approve"' + (busy ? ' disabled' : '') + '>' + (busy === o.id + ':approve' ? 'One second…' : 'Approve') + '</button>'
        + '<button type="button" class="pq-btn no" data-act="ask-no"' + (busy ? ' disabled' : '') + '>' + (paid ? 'Decline and refund' : 'Decline') + '</button>'
        + '<a class="pq-link" href="' + esc(look) + '" target="_blank" rel="noopener">Look it over, or ask for a change</a></div>';
      if (asking === o.id) h += '<div class="pq-why"><label for="pq-note">' + (paid ? 'Decline it and refund ' + usd(o.amount_cents) + '?' : 'Decline it?') + ' A note is optional. It goes in the email they get.</label><textarea id="pq-note" placeholder="Why not, in a sentence"></textarea>'
        + '<button type="button" class="pq-btn sure" data-act="refund"' + (busy ? ' disabled' : '') + '>' + (busy === o.id + ':refund' ? 'One second…' : paid ? 'Yes, decline and refund' : 'Yes, decline it') + '</button><button type="button" class="pq-btn" data-act="never"' + (busy ? ' disabled' : '') + '>Never mind</button></div>';
      if (o._err) h += '<p class="pq-err">' + esc(o._err) + '</p>';
      return h + '</div>';
    }
    function draw() {
      var note = host.querySelector('#pq-note'), kept = note ? note.value : '';
      host.innerHTML = (said ? '<p class="pq-say' + (said.bad ? ' bad' : '') + '">' + said.html + '</p>' : '')
        + (list.length ? list.map(row).join('') : '<div class="pq-empty">Nothing is waiting. New submissions land here the moment they’re sent in.</div>');
      note = host.querySelector('#pq-note'); if (note && kept) note.value = kept;
    }
    async function load(quiet) {
      try {
        var r = await opt.sb.from('store_orders')
          .select('id,code,product,kind,title,buyer_name,buyer_email,details,photos,status,amount_cents,parent_id,upgrade_of,run_on,created_at,saul_key')
          .eq('status', 'review').order('created_at', { ascending: true }).limit(50);
        if (r.error) throw r.error;
        if (busy || (quiet && (asking || host.querySelector('.pq-b.open')))) return list.length;       // don't redraw under somebody's hands
        list = r.data || []; draw();
        if (opt.onCount) opt.onCount(list.length, list);
        return list.length;
      } catch (e) {
        if (!quiet) { host.innerHTML = '<div class="pq-empty">Couldn’t load submissions: ' + esc(e.message || e) + '</div>'; if (opt.onCount) opt.onCount(null, []); }
        return null;
      }
    }
    async function act(o, what, note) {
      busy = o.id + ':' + what; o._err = ''; draw();
      try {
        var s = await opt.sb.auth.getSession(), tok = s.data && s.data.session ? s.data.session.access_token : '';
        var r = await fetch(opt.url + '/functions/v1/store', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ a: 'admin.act', id: o.id, act: what, note: note || '' }) });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok) throw new Error(d.error || 'The store didn’t answer. Try again.');
        var la = (o.details || {}).city === 'la', url = d.event_slug ? SITE + '/' + (la ? 'la/' : '') + d.event_slug + '/' : '';
        said = { html: what === 'approve'
          ? 'Approved: ' + esc(o.title) + '.' + (url ? ' It’s on the ' + (la ? 'Los Angeles ' : '') + 'calendar. <a href="' + esc(url) + '" target="_blank" rel="noopener">See it</a>' : '')
          : 'Declined: ' + esc(o.title) + '.' + (o.amount_cents > 0 ? ' ' + usd(o.amount_cents) + ' is on its way back to them.' : '') };
        busy = null; asking = null;
        if (opt.onChange) opt.onChange(d, what);
        await load();
      } catch (e) {
        busy = null; o._err = e.message || String(e); draw();
        if (/already/.test(o._err)) load();                                    // answered somewhere else: show what's true now
      }
    }
    host.addEventListener('click', function (e) {
      var blurb = e.target.closest('.pq-b'); if (blurb) { blurb.classList.add('open'); return; }
      var b = e.target.closest('button[data-act]'); if (!b || busy) return;
      var item = b.closest('.pq-item'), o = list.filter(function (x) { return x.id === item.getAttribute('data-id'); })[0]; if (!o) return;
      var a = b.getAttribute('data-act');
      if (a === 'ask-no') { asking = o.id; said = null; draw(); var n = host.querySelector('#pq-note'); if (n) n.focus(); return; }
      if (a === 'never') { asking = null; draw(); return; }
      if (a === 'refund') return act(o, 'refund', (host.querySelector('#pq-note') || {}).value || '');
      if (a === 'approve') { asking = null; said = null; return act(o, 'approve'); }
    });
    return { load: load, count: function () { return list.length; } };
  };
})();

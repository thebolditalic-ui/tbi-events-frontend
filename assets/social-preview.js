/* ============================================================
   Bigger photos, and what a queued post will look like on each service.
   Used by the admin's Social page (social.html): Queue, Calendar, Staged and Compose.

   PHOTOS    Anything with data-zoom='["address", ...]' opens those photos large when clicked.
             data-at says which one to start on.

   PREVIEW   TBIPreview.open({ sb: sb, count: 12, at: 0,
                               post: function (i) { return a post_queue row; },
                               closed: function (i) {} });

   plan() works out what each service is sent. It copies the posting functions in Supabase, so
   change them together: dispatch (callPublish) picks the pictures and the link, and facebook,
   threads, bluesky, linkedin, substack, instagram and buffer (X) do the rest. tools/check-social-preview.js
   runs posts through both and lists any difference.

   The looks are measured from our own posts on 2026-12-26: which services crop a link's photo wide and
   which shrink it to a thumbnail, where the headline sits, and where Facebook folds the text.

   Link headlines and photos come from the Supabase function link-card, asked once per link, only
   when a preview is opened. Nothing here can post, save or change anything.
   ============================================================ */
(function () {
  'use strict';

  var NAMES = { facebook: 'Facebook', instagram: 'Instagram', threads: 'Threads', bluesky: 'Bluesky', x: 'X', substack: 'Substack', linkedin: 'LinkedIn' };
  var ORDER = Object.keys(NAMES);
  var COL_MIN = 300, COL_MAX = 400, GAP = 18;

  /* ---------- what each service is sent ---------- */
  function urls(a) { return Array.isArray(a) ? a.filter(function (u) { return typeof u === 'string' && u; }) : []; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function plan(post, ch) {
    var o = (post.options && typeof post.options === 'object') ? post.options : {};
    var text = post.text || '', link = post.link || '', shared = urls(post.image_urls);
    // text: the words shown. card: the link a card is drawn for. photos: pictures shown. cover: a photo that replaces the card's own.
    // comment: Facebook's first comment. notes: things worth knowing. fails: why the service would refuse the post.
    var p = { ch: ch, text: text, card: '', photos: [], cover: '', comment: '', story: false, notes: [], fails: '' };
    function pick(k) { var own = urls(o.images && o.images[k]); return own.length ? own : shared; }
    function withLink() { return link ? (text ? text + '\n\n' + link : link) : text; }
    function firstOnly(list) { if (list.length > 1) p.notes.push(NAMES[ch] + ' gets only the first of these ' + list.length + ' photos.'); return list.slice(0, 1); }

    if (ch === 'instagram') {
      p.story = !!o.ig_story;
      p.photos = pick(p.story ? 'instagram_story' : 'instagram');
      if (p.story) { p.text = ''; p.photos = p.photos.slice(0, 1); }
      if (link) p.notes.push('The link is left off this Instagram post.');
      if (!p.photos.length) p.fails = 'Instagram needs a photo.';
      else if (p.photos.length > 10) p.fails = 'Instagram takes 10 photos at most, and this has ' + p.photos.length + '.';
    } else if (ch === 'facebook') {
      p.photos = pick('facebook');
      p.comment = typeof o.first_comment === 'string' ? o.first_comment.trim() : '';
      if (!p.photos.length && !(o.fb_no_link && text)) p.card = link;
      if (link && !p.card && p.comment.indexOf(link) < 0) p.notes.push('The link is left off this Facebook post.');
    } else if (ch === 'threads') {
      p.photos = firstOnly(pick('threads'));
      if (p.photos.length) p.text = withLink(); else p.card = link;
      if (p.photos.length && p.text.length > 500 && text && text.length <= 500) { // the threads function tries again without the photo
        p.photos = []; p.text = text; p.card = link;
        p.notes = ['With its link in the words this is over Threads\u2019 500 characters, so it goes out without the photo.'];
      }
      if (p.text.length > 500) p.fails = 'Threads stops at 500 characters, and this has ' + p.text.length + '.';
    } else if (ch === 'bluesky') {
      var bs = pick('bluesky');
      if (bs.length > 4) p.notes.push('Bluesky gets only the first 4 of these ' + bs.length + ' photos.');
      p.photos = bs.slice(0, 4);
      if (p.photos.length) p.text = withLink(); else p.card = link;
      if (p.text.length > 300) {
        p.notes.push('Bluesky stops at 300 characters, so the last ' + (p.text.length - 300) + ' are cut off.');
        p.text = p.text.slice(0, 300);
      }
    } else if (ch === 'linkedin') {
      var li = pick('linkedin');
      if (link) { p.card = link; p.cover = li[0] || ''; } else p.photos = firstOnly(li);
      // LinkedIn reads these as formatting marks, and the linkedin function sends them as they are.
      var mark = /[()\[\]{}<>|*_~\\@]|#(?!\w)/.exec(text);
      if (mark) p.notes.push('LinkedIn may cut this post off at the \u201C' + mark[0] + '\u201D.');
    } else if (ch === 'substack') {
      p.card = link;
      if (pick('substack').length) p.notes.push('The queue doesn\u2019t send photos to Substack, so this goes out as words only.');
    } else if (ch === 'x') {
      p.photos = pick('x').filter(function (u) { return /^https?:\/\//.test(u); }).slice(0, 4);
      if (p.photos.length) { if (text.indexOf(link) < 0) p.text = withLink(); } else p.card = link;
      if (p.photos.length && !p.text) p.fails = 'X needs some words with a photo.';
    } else {
      p.fails = 'There\u2019s no preview for this service yet.';
    }
    if (post.video_url && !p.fails) p.notes.push('The queue doesn\u2019t send videos right now, so this goes out without it.');
    if (post.video_url && ch === 'instagram' && !p.photos.length) p.fails = 'The queue doesn\u2019t send videos right now, and Instagram needs a photo or a video.';
    if (!p.fails && !p.text && !p.card && !p.photos.length) p.fails = 'There\u2019s nothing to post.';
    return p;
  }

  /* ---------- where a service folds the text ---------- */
  // Facebook, on 24 of our own posts: with a photo or link card it folds at the first blank line or after
  // 168 characters, whichever comes first. Words-only posts get 438. X shows 280 characters.
  function fold(ch, text, media) {
    var gap = /\s*\n[\s\u2800]*\n/.exec(text), at = 0;
    if (ch === 'facebook') { at = media ? 168 : 438; if (media && gap && gap.index < at && text.length > at) at = gap.index; }
    else if (ch === 'instagram') { at = 125; var nl = text.indexOf('\n'); if (nl >= 0 && nl < at) at = nl; }
    else if (ch === 'linkedin') { // five lines, about 80 characters each on the website
      for (var n = 0; n < 5; n++) { var end = text.indexOf('\n', at); at = end >= 0 && end - at <= 80 ? end + 1 : at + 80; }
      while (at < text.length && /\s/.test(text.charAt(at - 1))) at--;
    }
    else if (ch === 'x') at = 280;
    return at && text.length > at ? at : 0;
  }
  var MORE = { facebook: ['\u2026 ', 'See more'], instagram: ['\u2026 ', 'more'], linkedin: ['', '\u2026more'], x: ['\u2026\n', 'Show more'] };

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bare(u) { return u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); }
  function host(u) { return bare(u).split(/[\/?#]/)[0].toLowerCase(); }
  function when(iso) {
    var d = new Date(iso); if (!iso || isNaN(d)) return '';
    var o = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleString([], o);
  }
  // Long addresses the way each service prints them: Facebook "https://site/the-first-few-words.../", X and Threads "site/the-first-f\u2026".
  function printed(ch, u) {
    var m = ch === 'facebook' && /^(https?:\/\/[^\/]+\/)(.{31,})$/.exec(u);
    if (m) return m[1] + m[2].slice(0, 25).replace(/-[^-]*$/, '') + '.../';
    if (ch !== 'x' && ch !== 'threads') return u;
    u = bare(u); return u.length > 27 ? u.slice(0, 26) + '\u2026' : u;
  }
  // Addresses, hashtags and handles in the color the service gives them. Facebook and LinkedIn don't turn a typed @name into
  // a link, and the bluesky and substack functions send hashtags and @names as plain words.
  var TAGS = { facebook: '#', linkedin: '#', instagram: '#@', threads: '#@', x: '#@' };
  function words(ch, text) {
    return esc(text).replace(/https?:\/\/[^\s<]+|(^|[^\w&\/])(#[A-Za-z]\w*|@[A-Za-z_]\w*(?:\.\w+)*)/g, function (all, before, tag) {
      if (tag) return (TAGS[ch] || '').indexOf(tag.charAt(0)) >= 0 ? before + '<span class="pv-a">' + tag + '</span>' : all;
      return '<span class="pv-a">' + printed(ch, all) + '</span>';
    });
  }
  function textHtml(p, media, cls, lead) {
    if (!p.text && !lead) return '';
    var at = fold(p.ch, p.text, media), m = MORE[p.ch] || [];
    return '<div class="pv-t' + (cls ? ' ' + cls : '') + '">' + (lead || '') + words(p.ch, at ? p.text.slice(0, at) : p.text)
      + (at ? '<span class="pv-cut">' + m[0] + '<button type="button" class="pv-more">' + m[1] + '</button></span><span hidden>' + words(p.ch, p.text.slice(at)) + '</span>' : '') + '</div>';
  }
  // Ghost keeps a 1,000-pixel copy of every photo. The preview uses that; the large view gets the original.
  function small(u) { return /\/content\/images\/(?!size\/)/.test(u) && /ghost\.io|thebolditalic\.com/.test(u) ? u.replace('/content/images/', '/content/images/size/w1000/') : u; }
  function pic(list, i, cls, ratio, inner) {
    return '<button type="button" class="pv-pic' + (cls ? ' ' + cls : '') + '"' + (ratio ? ' style="aspect-ratio:' + ratio + '"' : '') + ' data-zoom="' + esc(JSON.stringify(list)) + '" data-at="' + i + '" aria-label="See this photo larger">'
      + '<img src="' + esc(small(list[i])) + '" data-full="' + esc(list[i]) + '" alt="" referrerpolicy="no-referrer">' + (inner || '') + '</button>';
  }
  function photos(p, lo) { // lo: the tallest shape the service shows before it crops (width / height)
    var a = p.photos, n = a.length, i, h = '';
    if (!n) return '';
    if (n === 1) return '<div class="pv-photo" data-lo="' + lo + '">' + pic(a, 0, '', '4/5') + '</div>';
    for (i = 0; i < Math.min(n, p.ch === 'facebook' ? 5 : 4); i++) h += pic(a, i, '', '', i === 4 && n > 5 ? '<span class="pv-plus">+' + (n - 5) + '</span>' : '');
    return '<div class="pv-grid n' + Math.min(n, 5) + '">' + h + '</div>';
  }
  function icon(name, size) {
    var d = {
      heart: '<path d="M12 20.3C5.4 16 3 12.7 3 9.3 3 6.7 5 4.8 7.4 4.8c1.9 0 3.5 1.1 4.6 2.9 1.1-1.8 2.7-2.9 4.6-2.9C19 4.8 21 6.7 21 9.3c0 3.4-2.4 6.7-9 11z"/>',
      talk: '<path d="M12 4c-5 0-8.5 3.2-8.5 7.5 0 2 .8 3.8 2.1 5.1L4.8 20.5l4.2-1.7c1 .2 2 .3 3 .3 5 0 8.5-3.3 8.5-7.6S17 4 12 4z"/>',
      again: '<path d="M4 10V9a3 3 0 0 1 3-3h11M15 3l3 3-3 3M20 14v1a3 3 0 0 1-3 3H6M9 21l-3-3 3-3"/>',
      send: '<path d="M20.5 3.5 3.5 9.8l7 3.7 3.7 7zM10.5 13.5l4.5-4.5"/>',
      up: '<path d="M12 15V4M8 7.5 12 3.7l4 3.8M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/>',
      thumb: '<path d="M7.5 11 11 4c1.5 0 2.5 1.1 2.3 2.6L12.9 9.5h5.3c1.3 0 2.2 1.2 1.9 2.4l-1.5 6c-.2.9-1 1.6-2 1.6H7.5zM7.5 11H4v8.5h3.5"/>',
      over: '<path d="M13.5 5.5 20.5 12l-7 6.5v-3.8c-4.5 0-7.5 1.1-10 4 .8-5 4.3-8.7 10-9.2z"/>',
      keep: '<path d="M6.5 4h11v16L12 15.8 6.5 20z"/>',
      dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="2.6"/>',
      globe: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM3.5 12h17M12 3.5c2.5 2.3 3.7 5.2 3.7 8.5s-1.2 6.2-3.7 8.5c-2.5-2.3-3.7-5.2-3.7-8.5S9.5 5.8 12 3.5z"/>',
      left: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', shut: '<path d="M6 6l12 12M18 6 6 18"/>'
    }[name];
    return '<svg class="pv-i" viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" aria-hidden="true">' + d + '</svg>';
  }
  function icons(list) { return '<div class="pv-acts" aria-hidden="true">' + list.split(' ').map(function (n) { return n === '|' ? '<i></i>' : icon(n); }).join('') + '</div>'; }
  function face(size, square) { // the B from the Social page's own TBI_B_PATH
    return '<span class="pv-face' + (square ? ' sq' : '') + '" style="width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 1000 1000" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="' + (typeof TBI_B_PATH === 'string' ? TBI_B_PATH : '') + '"/></svg></span>';
  }

  /* ---------- link cards ---------- */
  var CARDS = {}; // address -> 'wait' (asked), 'bad' (no answer; asked again next time) or link-card's answer
  function full(u) { return /^https?:\/\/[^\s\/]+\.[^\s]+$/i.test(u); }
  function known(u) { return typeof CARDS[u] === 'object' ? CARDS[u] : null; }
  function look(sb, u) {
    if (CARDS[u] || !full(u)) return;
    CARDS[u] = 'wait';
    sb.functions.invoke('link-card', { body: { url: u } }).then(function (r) {
      CARDS[u] = (!r.error && r.data && r.data.ok) ? r.data : 'bad';
    }, function () { CARDS[u] = 'bad'; }).then(function () { if (dlg && dlg.open) paint(); });
  }
  function card(p) { // what the card shows on this service
    var c = known(p.card), own = c && (p.ch === 'x' ? c.x : p.ch === 'bluesky' ? c.bluesky : null) || {};
    return {
      wait: CARDS[p.card] === 'wait', url: p.card, host: c ? c.host : host(p.card),
      title: own.title || (c && c.title) || bare(p.card), desc: (own.description !== undefined ? own.description : c && c.description) || '',
      image: p.cover || own.image || (c && c.image) || ''
    };
  }
  function wide(c, ratio, inner) { return c.wait ? '<div class="pv-wait" style="aspect-ratio:' + ratio + '"></div>' : c.image ? pic([c.image], 0, '', ratio, inner) : ''; }
  function thumb(c, cls) { return c.wait ? '<div class="pv-wait ' + cls + '"></div>' : c.image ? pic([c.image], 0, cls) : ''; }
  function go(c, html, cls) { return '<a class="pv-go' + (cls ? ' ' + cls : '') + '" href="' + esc(c.url) + '" target="_blank" rel="noopener" title="Open the link">' + (c.wait ? '<span class="pv-line"></span><span class="pv-line s"></span>' : html) + '</a>'; }

  /* ---------- one drawing per service ---------- */
  var DRAW = {
    facebook: function (p) {
      var c = p.card && card(p), h = '<div class="pv-hd">' + face(40) + '<div><b>The Bold Italic</b><div class="pv-sub">Just now \u00B7 ' + icon('globe', 12) + '</div></div>' + icon('dots') + '</div>';
      h += textHtml(p, p.photos.length || p.card, 'pad') + photos(p, 0.8);
      if (c) h += wide(c, '1.91') + go(c, '<small>' + esc(c.host.toUpperCase()) + '</small><b>' + esc(c.title) + '</b>', 'bar');
      h += icons('thumb talk over');
      if (p.comment) {
        var link = (/https?:\/\/[^\s]+/.exec(p.comment) || [''])[0], k = link && card({ ch: 'facebook', card: link });
        h += '<div class="pv-first">' + face(32) + '<div><div class="pv-by"><b>The Bold Italic</b> \u00B7 Just now \u00B7 Author</div>' + words('facebook', p.comment)
          + (k ? '<div class="pv-mini">' + thumb(k, 'cube') + go(k, '<small>' + esc(k.host.toUpperCase()) + '</small><span>' + esc(k.title) + '</span>') + '</div>' : '') + '</div></div>';
      }
      return h;
    },
    instagram: function (p) {
      if (p.story) return '<div class="pv-story">' + (p.photos.length ? pic(p.photos, 0) : '') + '<div class="pv-bar"></div><div class="pv-who">' + face(28) + '<b>thebolditalic</b> now</div></div>';
      var n = p.photos.length;
      return '<div class="pv-hd">' + face(32) + '<b>thebolditalic</b>' + icon('dots') + '</div>'
        + (n ? '<div class="pv-photo" data-lo="0.75">' + pic(p.photos, 0, '', '4/5', n > 1 ? '<span class="pv-nth">1/' + n + '</span>' : '') + '</div>' : '')
        + (n > 1 ? '<div class="pv-pips">' + new Array(n + 1).join('<i></i>') + '</div>' : '') + icons('heart talk send | keep')
        + textHtml(p, true, 'pad', p.text ? '<b>thebolditalic</b> ' : '');
    },
    threads: function (p) {
      var c = p.card && card(p);
      return '<div class="pv-rail">' + face(36) + '<div><div class="pv-name"><b>thebolditalic</b><i>now</i>' + icon('dots') + '</div>' + textHtml(p) + photos(p, 0.75)
        + (c ? '<div class="pv-lk">' + wide(c, '2') + go(c, '<small>' + face(12) + esc(c.host) + '</small><span>' + esc(c.title) + '</span>') + '</div>' : '') + icons('heart talk again send') + '</div></div>';
    },
    bluesky: function (p) {
      var c = p.card && card(p);
      return '<div class="pv-rail">' + face(42) + '<div><div class="pv-name"><b>The Bold Italic</b><span>@thebolditalic.bsky.social</span><i>\u00B7 now</i></div>' + textHtml(p) + photos(p, 0.5)
        + (c ? '<div class="pv-lk">' + wide(c, '1.91') + go(c, '<b>' + esc(c.title) + '</b>' + (c.desc ? '<em>' + esc(c.desc) + '</em>' : '') + '<small>' + icon('globe', 12) + esc(p.card.split('/')[2] || '') + '</small>') + '</div>' : '') + icons('talk again heart | keep over dots') + '</div></div>';
    },
    x: function (p) {
      var c = p.card && card(p);
      return '<div class="pv-rail">' + face(40) + '<div><div class="pv-name"><b>The Bold Italic</b><span>@thebolditalic</span><i>\u00B7 now</i></div>' + textHtml(p) + photos(p, 0.75)
        + (c ? (c.wait || c.image ? '<div class="pv-lk">' + wide(c, '1.91', '<span class="pv-over">' + esc(c.title) + '</span>') + '</div>' + go(c, 'From ' + esc(c.host)) : '<div class="pv-lk">' + go(c, '<small>' + esc(c.host) + '</small><span>' + esc(c.title) + '</span>', 'in') + '</div>') : '')
        + icons('talk again heart keep up') + '</div></div>';
    },
    substack: function (p) {
      var c = p.card && card(p);
      return '<div class="pv-hd">' + face(36) + '<div><b>The Bold Italic</b> <span class="pv-sub">now</span><div class="pv-sub">@thebolditalic</div></div>' + icon('dots') + '</div>' + textHtml(p, false, 'pad')
        + (c ? '<div class="pv-lk">' + go(c, '<small>' + esc(c.host) + '</small><b>' + esc(c.title) + '</b>' + (c.desc ? '<em>' + esc(c.desc) + '</em>' : '')) + thumb(c, 'cube') + '</div>' : '') + icons('heart talk again up');
    },
    linkedin: function (p) {
      var c = p.card && card(p);
      return '<div class="pv-hd">' + face(44, true) + '<div><b>The Bold Italic</b><div class="pv-sub">now \u00B7 ' + icon('globe', 12) + '</div></div>' + icon('dots') + '</div>' + textHtml(p, false, 'pad') + photos(p, 0.8)
        + (c ? '<div class="pv-lk">' + thumb(c, 'slab') + go(c, '<b>' + esc(c.title) + '</b><small>' + esc(c.host) + '</small>') + '</div>' : '') + icons('thumb talk again send');
    }
  };

  /* ---------- things to know about the link itself ---------- */
  function linkNote(u, post, what) {
    if (!full(u)) return { bad: true, t: what + ' isn\u2019t a full web address. It needs https:// at the front.' };
    if (CARDS[u] === 'wait') return null;
    var c = known(u), s = c && c.story, goes = post.scheduled_at ? new Date(post.scheduled_at) : null;
    if (!c) return { bad: false, t: what + ' couldn\u2019t be read just now, so its card isn\u2019t shown.' };
    if (s && s.publishes_at) {
      if (goes && new Date(s.publishes_at) > goes) return { bad: true, t: what + ' goes to a story that publishes ' + when(s.publishes_at) + ', after this post. It won\u2019t open until then.' };
      return { bad: false, t: what + ' goes to a story that isn\u2019t out yet. It publishes ' + when(s.publishes_at) + (goes ? ', before this post.' : '.') };
    }
    if (s && s.status !== 'published') return { bad: true, t: what + ' goes to a story that\u2019s still a draft, so it won\u2019t open.' };
    if (c.live) return null;
    if (c.status === 404 || c.status === 410) return { bad: true, t: what + ' doesn\u2019t open. The page isn\u2019t there.' };
    if (!c.status) return { bad: true, t: what + ' doesn\u2019t open. Nothing answers at that address.' };
    return { bad: false, t: what + ' goes to a site that wouldn\u2019t let us read the page, so its card may look different.' };
  }

  /* ---------- the preview window ---------- */
  var dlg, S, cols = 0;
  function note(n) { return '<p class="pv-note' + (n.bad ? ' bad' : '') + '">' + esc(n.t) + '</p>'; }
  function paint() {
    var post = S.post(S.i) || {}, chans = (post.channels || []).map(function (c) { return c === 'twitter' ? 'x' : c; });
    chans = ORDER.filter(function (c) { return chans.indexOf(c) >= 0; }).concat(chans.filter(function (c) { return !NAMES[c]; }));
    var links = {}, tops = [], body = dlg.querySelector('.pv-body');
    var plans = chans.map(function (c) { return plan(post, c); });
    plans.forEach(function (p) {
      if (p.card) links[p.card] = 'The link';
      var m = p.comment && /https?:\/\/[^\s]+/.exec(p.comment); if (m && !links[m[0]]) links[m[0]] = 'The link in the first comment';
    });
    Object.keys(links).forEach(function (u) { look(S.sb, u); var n = linkNote(u, post, links[u]); if (n) tops.push(note(n)); });

    dlg.querySelector('.pv-when').textContent = when(post.scheduled_at) || 'Not scheduled yet';
    dlg.querySelector('.pv-count').textContent = S.count > 1 ? (S.i + 1).toLocaleString() + ' of ' + S.count.toLocaleString() : '';
    dlg.querySelector('[data-step="-1"]').disabled = S.i <= 0;
    dlg.querySelector('[data-step="1"]').disabled = S.i >= S.count - 1;
    dlg.classList.toggle('pv-solo', S.count < 2);

    body.innerHTML = (tops.join('') || '') + (plans.length ? '<div class="pv-cols"></div>' : '<p class="pv-note bad">No services are picked for this post.</p>');
    S.cards = plans.map(function (p) {
      var el = document.createElement('section'), notes = p.notes.slice();
      if (p.ch === 'bluesky' && p.card && known(p.card) && known(p.card).title.indexOf(card(p).title) === 0 && known(p.card).title !== card(p).title) notes.push('Bluesky\u2019s card cuts this headline off at the apostrophe.');
      el.className = 'pv-one';
      el.innerHTML = '<h3>' + (typeof chIcon === 'function' ? chIcon(p.ch) : '') + esc(NAMES[p.ch] || p.ch) + '</h3>'
        + (p.fails ? note({ bad: true, t: 'This won\u2019t post. ' + p.fails }) : '')
        + (DRAW[p.ch] ? '<div class="pv-card pv-' + p.ch + (p.fails ? ' off' : '') + '">' + DRAW[p.ch](p) + '</div>' : '')
        + notes.map(function (t) { return note({ t: t }); }).join('');
      return el;
    });
    cols = 0; arrange();
  }
  // One column per service while they fit side by side. On a narrower window the last ones go under the shortest columns.
  function arrange() {
    var wrap = dlg.querySelector('.pv-cols'), n = S.cards.length;
    dlg.style.setProperty('--pv-w', Math.max(1, n) * COL_MAX + (Math.max(1, n) - 1) * GAP + 40 + 'px');
    if (!wrap) return;
    var k = Math.max(1, Math.min(n, Math.floor((wrap.clientWidth + GAP) / (COL_MIN + GAP))));
    if (k === cols) return;
    cols = k; wrap.innerHTML = '';
    var c = []; for (var i = 0; i < k; i++) { c[i] = document.createElement('div'); c[i].className = 'pv-col'; wrap.appendChild(c[i]); }
    S.cards.forEach(function (el, i) { (i < k ? c[i] : c.reduce(function (a, b) { return b.offsetHeight < a.offsetHeight ? b : a; })).appendChild(el); });
  }
  function step(d) { var to = S.i + d; if (to < 0 || to >= S.count) return; S.i = to; dlg.querySelector('.pv-body').scrollTop = 0; paint(); }
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'pv'; dlg.setAttribute('aria-label', 'Preview of this post');
    // The arrows sit at the edges of the screen, so they stay put while the window changes size from post to post.
    dlg.innerHTML = '<div class="pv-box"><div class="pv-top"><div class="pv-title"><b class="pv-when"></b> <span class="pv-count"></span></div>'
      + '<button type="button" class="pv-b" data-shut aria-label="Close" title="Close">' + icon('shut') + '</button></div><div class="pv-body" tabindex="-1"></div></div>'
      + '<button type="button" class="pv-b l" data-step="-1" aria-label="Previous post" title="Previous post">' + icon('left', 24) + '</button><button type="button" class="pv-b r" data-step="1" aria-label="Next post" title="Next post">' + icon('right', 24) + '</button>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'), more = e.target.closest('.pv-more');
      if (e.target === dlg || e.target.closest('[data-shut]')) dlg.close();
      else if (b) step(+b.dataset.step);
      else if (more) { var cut = more.parentNode; cut.nextSibling.hidden = false; cut.remove(); }
    });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });
    dlg.addEventListener('close', function () { lock(); if (S.closed) S.closed(S.i); });
    dlg.addEventListener('load', sized, true); dlg.addEventListener('error', missing, true);
    window.addEventListener('resize', function () { if (dlg.open) arrange(); });
  }
  // A single photo takes its own shape, up to the tallest and widest the service shows.
  function sized(e) {
    var img = e.target, box = img.parentNode, lo = box.parentNode && box.parentNode.dataset && +box.parentNode.dataset.lo;
    if (lo && img.naturalWidth) box.style.aspectRatio = Math.max(lo, Math.min(1.91, img.naturalWidth / img.naturalHeight));
  }
  function missing(e) {
    var img = e.target, full = img.dataset && img.dataset.full; if (!full) return;
    if (img.getAttribute('src') !== full) img.src = full; else img.parentNode.classList.add('gone');
  }
  function lock() { document.documentElement.classList.toggle('pv-lock', !!document.querySelector('dialog.pv[open],dialog.pz[open]')); }
  function open(opt) {
    styles(); S = opt; S.i = opt.at || 0;
    Object.keys(CARDS).forEach(function (u) { if (CARDS[u] === 'bad') delete CARDS[u]; });
    if (!dlg) build();
    dlg.showModal(); lock(); dlg.querySelector('.pv-body').scrollTop = 0; paint(); dlg.querySelector('.pv-body').focus();
  }

  /* ---------- photos, large ---------- */
  var big, Z;
  function turn(d) { Z.i = (Z.i + d + Z.list.length) % Z.list.length; showBig(); }
  function showBig() {
    var u = Z.list[Z.i], many = Z.list.length > 1, stage = big.querySelector('.pz-stage');
    stage.innerHTML = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u) ? '<video src="' + esc(u) + '" controls autoplay playsinline></video>' : '<img src="' + esc(u) + '" alt="" referrerpolicy="no-referrer">';
    big.querySelector('.pz-n').textContent = many ? (Z.i + 1) + ' of ' + Z.list.length : '';
    big.classList.toggle('many', many);
  }
  function zoom(list, at) {
    if (!list.length) return;
    styles();
    if (!big) {
      big = document.createElement('dialog'); big.className = 'pz'; big.setAttribute('aria-label', 'Photo');
      big.innerHTML = '<div class="pz-stage" tabindex="-1" autofocus></div><button type="button" class="pz-b l" aria-label="Previous photo">' + icon('left', 26) + '</button><button type="button" class="pz-b r" aria-label="Next photo">' + icon('right', 26) + '</button><button type="button" class="pz-b x" aria-label="Close">' + icon('shut', 24) + '</button><span class="pz-n"></span>';
      document.body.appendChild(big);
      big.addEventListener('click', function (e) {
        if (e.target.closest('.pz-b.l')) turn(-1); else if (e.target.closest('.pz-b.r')) turn(1);
        else if (!e.target.closest('video')) big.close(); // the photo itself, the dark around it and the X all close it
      });
      big.addEventListener('keydown', function (e) { if (Z.list.length < 2) return; if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'ArrowRight') turn(1); });
      big.addEventListener('close', function () { big.querySelector('.pz-stage').innerHTML = ''; lock(); });
      big.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.parentNode.innerHTML = '<p>This photo didn\u2019t load.</p>'; }, true);
    }
    Z = { list: list, i: at || 0 }; showBig(); big.showModal(); lock();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-zoom]'); if (!t) return;
    e.preventDefault();
    try { zoom(JSON.parse(t.getAttribute('data-zoom')), +t.getAttribute('data-at') || 0); } catch (_e) { /* nothing to show */ }
  });

  /* ---------- looks ---------- */
  function styles() {
    if (document.getElementById('pv-css')) return;
    var s = document.createElement('style'); s.id = 'pv-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  var CSS = ''
    + '.pv-lock{overflow:hidden}'
    + 'dialog.pv{padding:0;border:0;background:none;max-width:none;max-height:none;margin:auto;overflow:visible;color:#1E1B1B;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
    + 'dialog.pv::backdrop{background:rgba(30,27,27,.62)}'
    + '.pv *{box-sizing:border-box}'
    + '.pv-box{display:flex;flex-direction:column;width:min(var(--pv-w,440px),100vw - 128px);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);background:#faf5eb;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
    + '.pv-top{display:flex;align-items:center;gap:6px;padding:10px 12px 10px 20px;background:#fff;border-bottom:1px solid #e0d8cc}'
    + '.pv-title{flex:1;min-width:0;font-size:15px}.pv-count{margin-left:6px;font-size:12.5px;color:#8a8178;white-space:nowrap}'
    + '.pv-b{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid #e0d8cc;border-radius:8px;background:#fff;color:#1E1B1B;cursor:pointer}'
    + '.pv-b:hover{background:#faf5eb}'
    + '.pv-b.l,.pv-b.r{position:fixed;top:calc(50% - 23px);width:46px;height:46px;border:0;border-radius:50%;box-shadow:0 2px 12px rgba(0,0,0,.3)}.pv-b.l{left:10px}.pv-b.r{right:10px}.pv-b:disabled{visibility:hidden}.pv-solo .pv-b.l,.pv-solo .pv-b.r{display:none}.pv-solo .pv-box{width:min(var(--pv-w,440px),100vw - 32px)}'
    + '.pv-body{overflow:auto;overscroll-behavior:contain;padding:18px 20px 22px;outline:0}'
    + '.pv-cols{display:flex;gap:' + GAP + 'px;justify-content:center;align-items:flex-start}'
    + '.pv-col{flex:1 1 0;min-width:0;max-width:' + COL_MAX + 'px;display:flex;flex-direction:column;gap:20px}'
    + '.pv-one h3{display:flex;align-items:center;gap:7px;margin:0 0 8px;font-size:13px;font-weight:600}.pv-one h3 .ch-ico{margin:0}.pv-one h3 .ch-ico svg{width:16px;height:16px}'
    + '.pv-note{margin:0 0 14px;padding:8px 12px;border:1px solid #ecd9ab;border-radius:8px;background:#fff6dd;font-size:13px;line-height:1.4}.pv-note.bad{border-color:#e9b9b3;background:#fdeeec}'
    + '.pv-one .pv-note{margin:8px 0 0}.pv-one h3+.pv-note{margin:0 0 8px}'
    // shared parts
    + '.pv-card{overflow:hidden;border:1px solid #e3ddd1;border-radius:12px;background:#fff;color:#0f1419;font-size:15px;line-height:20px;text-align:left;overflow-wrap:anywhere}.pv-card.off{opacity:.45}'
    + '.pv-card b{font-weight:600}.pv-i{flex:none;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}'
    + '.pv-face{flex:none;display:inline-block;overflow:hidden;border-radius:50%;background:#000;vertical-align:-2px}.pv-face.sq{border-radius:4px}.pv-face svg{display:block;width:100%;height:100%}'
    + '.pv-hd{display:flex;align-items:center;gap:10px;padding:12px 14px 8px}.pv-hd>div{flex:1;min-width:0}.pv-hd>b{flex:1}.pv-hd>.pv-i{align-self:flex-start;color:#65686c}'
    + '.pv-sub{color:#65686c;font-size:13px;line-height:16px}.pv-sub .pv-i{display:inline-block;vertical-align:-2px}'
    + '.pv-t{white-space:pre-wrap}.pv-t.pad{padding:2px 14px 12px}.pv-a{color:#0064d1}.pv-more{padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}'
    + '.pv-acts{display:flex;align-items:center;gap:20px;padding:10px 14px 12px;color:#65686c}.pv-acts i{flex:1}'
    + '.pv-pic{position:relative;display:block;width:100%;margin:0;padding:0;border:0;overflow:hidden;background:#e9e4da;font:inherit;cursor:zoom-in}.pv-pic img{display:block;width:100%;height:100%;object-fit:cover}'
    + '.pv-pic:focus-visible,.pv-b:focus-visible,.pv-more:focus-visible,.pv-go:focus-visible{outline:2px solid #5b7bd5;outline-offset:2px}.pv-pic:focus-visible{outline-offset:-3px}'
    + '.pv-pic.gone img{visibility:hidden}.pv-pic.gone::after{content:"Photo didn\\2019t load";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8a8178;font-size:12px;line-height:1.2}'
    + '.pv-grid{display:grid;grid-template-columns:1fr 1fr;gap:2px}.pv-grid .pv-pic{aspect-ratio:1}.pv-grid.n3 .pv-pic:first-child{grid-column:1/3;aspect-ratio:1.6}'
    + '.pv-x .pv-grid,.pv-bluesky .pv-grid{aspect-ratio:16/9;grid-auto-rows:minmax(0,1fr)}.pv-bluesky .pv-grid{aspect-ratio:2}.pv-bluesky .pv-grid.n4{aspect-ratio:1.5}.pv-x .pv-grid .pv-pic,.pv-bluesky .pv-grid .pv-pic{aspect-ratio:auto;height:100%}.pv-x .pv-grid.n3 .pv-pic:first-child,.pv-bluesky .pv-grid.n3 .pv-pic:first-child{grid-column:auto;grid-row:1/3}'
    + '.pv-facebook .pv-grid.n5{grid-template-columns:repeat(6,1fr)}.pv-facebook .pv-grid.n5 .pv-pic{grid-column:span 2}.pv-facebook .pv-grid.n5 .pv-pic:nth-child(-n+2){grid-column:span 3}'
    + '.pv-plus{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);color:#fff;font-size:24px}'
    + '.pv-go{display:block;min-width:0;color:inherit;text-decoration:none}@media(hover:hover){.pv-go:hover>b,.pv-go:hover>span{text-decoration:underline}}'
    + '.pv-go>b,.pv-go>span,.pv-go>em{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-style:normal}.pv-go small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#65686c}'
    + '.pv-wait,.pv-go .pv-line{background:linear-gradient(90deg,#efeade 25%,#f8f4ea 50%,#efeade 75%) 0 0/200% 100%;animation:pv-wait 1.2s linear infinite}.pv-go .pv-line{display:block;height:14px;margin:3px 0;border-radius:4px}.pv-go .pv-line.s{width:55%}'
    + '@keyframes pv-wait{to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.pv-wait,.pv-go .pv-line{animation:none}}'
    + '.pv-rail{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:14px}.pv-rail .pv-acts{justify-content:space-between;gap:0;padding:12px 0 0}.pv-rail .pv-acts i{flex:none;width:0}.pv-rail .pv-photo,.pv-rail .pv-grid,.pv-rail .pv-lk{margin-top:10px;overflow:hidden}'
    + '.pv-name{display:flex;gap:5px;color:#65686c}.pv-name b{flex:none;color:#0f1419}.pv-name span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pv-name i{flex:none;font-style:normal}.pv-name .pv-i{margin-left:auto}'
    // Facebook
    + '.pv-facebook .bar{padding:10px 14px 12px;background:#f0f2f5}.pv-facebook .bar small{font-size:13px;line-height:18px}.pv-facebook .bar b{font-size:16px}'
    + '.pv-first{display:flex;gap:8px;padding:10px 14px 14px;border-top:1px solid #e5e6e9}.pv-first>div{flex:1;min-width:0}.pv-by{color:#65686c;font-size:13px;line-height:17px}.pv-by b{color:#0f1419}'
    + '.pv-mini{display:flex;margin-top:8px;overflow:hidden;border:1px solid #ced0d4;border-radius:14px}.pv-mini .cube{flex:none;width:84px;height:84px}.pv-mini .pv-go{flex:1;padding:8px 12px}.pv-mini small{font-size:12px;line-height:16px}'
    // Instagram
    + '.pv-instagram{font-size:14px;line-height:18px}.pv-instagram .pv-acts{gap:16px;color:#0f1419;padding-bottom:8px}.pv-nth{position:absolute;top:12px;right:12px;padding:3px 9px;border-radius:12px;background:rgba(0,0,0,.65);color:#fff;font-size:12px}'
    + '.pv-pips{display:flex;justify-content:center;gap:4px;padding-top:10px}.pv-pips i{width:6px;height:6px;border-radius:50%;background:#c9c9c9}.pv-pips i:first-child{background:#0095f6}.pv-instagram .pv-more{color:#737373;font-weight:400}'
    + '.pv-story{position:relative;width:min(100%,270px);margin:14px auto;overflow:hidden;border-radius:12px;background:#111}.pv-story .pv-pic{aspect-ratio:9/16;background:#111}.pv-story .pv-pic img{object-fit:contain}.pv-bar{position:absolute;top:8px;left:8px;right:8px;height:2px;border-radius:2px;background:rgba(255,255,255,.8)}.pv-who{position:absolute;top:18px;left:10px;display:flex;align-items:center;gap:8px;color:#fff;font-size:13px;text-shadow:0 0 4px rgba(0,0,0,.6);pointer-events:none}'
    // Threads
    + '.pv-threads{line-height:21px}.pv-threads .pv-name{color:#8a8a8a}.pv-threads .pv-photo,.pv-threads .pv-lk{border:1px solid rgba(0,0,0,.13);border-radius:8px}.pv-threads .pv-lk .pv-go{padding:14px 16px}.pv-threads .pv-lk small{font-size:12px;line-height:17px;color:#8a8a8a}.pv-threads .pv-lk small .pv-face{margin-right:4px}.pv-threads .pv-rail .pv-acts{justify-content:flex-start;gap:18px;color:#0f1419}'
    // Bluesky
    + '.pv-bluesky .pv-a{color:#006aff}.pv-bluesky .pv-photo,.pv-bluesky .pv-grid,.pv-bluesky .pv-lk{border-radius:12px}.pv-bluesky .pv-lk{border:1px solid #d4dbe2}.pv-bluesky .pv-lk .pv-go{padding:8px 12px 8px}.pv-bluesky .pv-lk b{-webkit-line-clamp:3}.pv-bluesky .pv-lk em{margin-top:2px;font-size:13px;line-height:17px}.pv-bluesky .pv-lk small{display:flex;align-items:center;gap:4px;margin-top:6px;padding-top:6px;border-top:1px solid #e4e9ee;font-size:12px;line-height:15px}'
    // X
    + '.pv-x .pv-name b{font-weight:700}.pv-x .pv-a,.pv-x .pv-more{color:#1d9bf0;font-weight:400}.pv-x .pv-photo,.pv-x .pv-grid,.pv-x .pv-lk{border:1px solid #cfd9de;border-radius:16px}.pv-over{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 20px);padding:2px 8px;overflow:hidden;border-radius:4px;background:rgba(0,0,0,.77);color:#fff;font-size:13px;line-height:16px;text-overflow:ellipsis;white-space:nowrap}.pv-x .pv-go{margin-top:4px;color:#536471;font-size:13px;line-height:16px}.pv-x .pv-go.in{margin:0;padding:12px;color:#0f1419;font-size:15px;line-height:20px}'
    // Substack
    + '.pv-substack .pv-t{line-height:21px}.pv-substack .pv-lk{display:flex;align-items:center;gap:14px;margin:0 14px;padding:11px 12px;border:1px solid #e3e3e3;border-radius:12px}.pv-substack .pv-lk .pv-go{flex:1}.pv-substack .pv-lk b{font-weight:500}.pv-substack .pv-lk small,.pv-substack .pv-lk em{color:#777;font-size:13px;line-height:20px}.pv-substack .cube{flex:none;width:68px;height:68px;border-radius:8px}'
    // LinkedIn
    + '.pv-linkedin,.pv-linkedin .pv-hd b{font-size:14px}.pv-linkedin .pv-sub{font-size:12px}.pv-linkedin .pv-lk{display:flex;align-items:center;gap:12px;margin:0 14px;padding:11px;border:1px solid #e0e0e0;border-radius:8px}.pv-linkedin .pv-lk .pv-go{flex:1}.pv-linkedin .pv-lk b{line-height:18px}.pv-linkedin .pv-lk small{margin-top:3px;font-size:12px;line-height:15px}.pv-linkedin .slab{flex:none;width:120px;height:72px;border-radius:6px}.pv-linkedin .slab img{object-fit:contain}'
    // photos, large
    + 'dialog.pz{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:rgba(18,16,16,.93);color:#fff}dialog.pz::backdrop{background:none}'
    + '.pz-stage{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:24px;box-sizing:border-box;outline:0;cursor:zoom-out;font:15px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}.pz-stage img,.pz-stage video{max-width:100%;max-height:100%;border-radius:4px;box-shadow:0 10px 40px rgba(0,0,0,.5)}.pz-stage video{cursor:auto}.pz.many .pz-stage{padding:24px 76px 44px}'
    + '.pz-b{position:absolute;display:flex;align-items:center;justify-content:center;width:46px;height:46px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}.pz-b:hover{background:rgba(255,255,255,.28)}.pz-b.x{top:16px;right:16px}.pz-b.l,.pz-b.r{display:none;top:calc(50% - 23px)}.pz-b.l{left:16px}.pz-b.r{right:16px}.pz.many .pz-b{display:flex}.pz-n{position:absolute;left:0;right:0;bottom:14px;text-align:center;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;pointer-events:none}'
    + '@media(max-width:640px){.pv-box{width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0}dialog.pv{margin:0}.pv-solo .pv-box{width:100vw}.pv-top{padding-left:16px}.pv-title{padding-right:92px}.pv-count{display:block;margin:0}.pv-solo .pv-title{padding:0}.pv-b.l,.pv-b.r{top:10px;width:36px;height:36px;border:1px solid #e0d8cc;border-radius:8px;box-shadow:none}.pv-b.l{left:auto;right:98px}.pv-b.r{right:58px}.pv-body{padding:14px 14px 28px}.pz-stage{padding:0}.pz.many .pz-stage{padding:0 0 44px}.pz.many .pz-b.l,.pz.many .pz-b.r{top:auto;bottom:0;background:none}}';

  window.TBIPreview = { open: open, zoom: zoom, plan: plan };
})();

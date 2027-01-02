/* The change of name in Ghost itself (Saul, Jan. 1, 2027): the tag, the address, the old addresses, the menu, and the line that keeps Happy 2027
   off the page. Run right after theme round 126. Everything as it stood before is kept in window.__was. */
window.__cut = async function () {
  const H = { 'Accept-Version': 'v5.0' }, W = window.__was = {}, out = {};
  const api = async (p, o = {}) => { const r = await fetch('/ghost/api/admin/' + p, Object.assign({ credentials: 'include' }, o, { headers: Object.assign({}, H, o.headers || {}) })); if (!r.ok) throw new Error(p + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); return r; };
  const put = (p, b) => api(p, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const file = (p, name, text, field) => { const f = new FormData(); f.append(field, new File([text], name, { type: 'application/x-yaml' })); return api(p, { method: 'POST', body: f }); };
  const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('found ' + (s.split(a).length - 1) + ' times: ' + a.slice(0, 70)); return s.replace(a, () => b); };
  try {
    /* read and work everything out first, change nothing */
    const th = (await (await api('themes/')).json()).themes.find(t => t.active).name; if (!window.__dry && !/round126-frock-flock/.test(th)) throw new Error('the live theme is ' + th);
    const tag = W.tag = (await (await api('tags/slug/frock-watch/?include=count.posts')).json()).tags[0];
    const routes = W.routes = await (await api('settings/routes/yaml/')).text(), red = W.redirects = await (await api('redirects/download/')).text();
    const set = (await (await api('settings/?group=site,theme')).json()).settings, val = k => (set.find(s => s.key === k) || {}).value; W.navigation = val('navigation'); W.head = val('codeinjection_head');
    const routes2 = swap(routes, '  /frock-watch/:\n    template: tag-frock-watch\n    data: tag.frock-watch\n', '  /frock-flock/:\n    template: tag-frock-flock\n    data: tag.frock-flock\n');
    let red2 = swap(red, '  ^\\/tag\\/frock-watch(?:\\/page\\/[0-9]+)?\\/?$: /frock-watch/\n', '  ^\\/(?:tag\\/frock-(?:watch|flock)|frock-watch)(?:\\/page\\/[0-9]+)?\\/?$: /frock-flock/\n');
    red2 = swap(red2, '|a-dior-bag-by-the-artist-on-the-walls|frock-flock)\\/?$: /frock-watch/\n', '|a-dior-bag-by-the-artist-on-the-walls)\\/?$: /frock-flock/\n');
    if (red2.split('\n').length !== red.split('\n').length || /: \/frock-watch\//.test(red2)) throw new Error('redirects');
    const nav = JSON.parse(W.navigation), item = nav.filter(n => n.label === 'Frock Watch'); if (item.length !== 1) throw new Error('menu'); item[0].label = 'Frock Flock'; item[0].url = '/frock-flock/';
    const head2 = swap(swap(W.head, '/^\\/(horoscopes|frock-watch|tag\\/frock-watch)(\\/|$)/', '/^\\/(horoscopes|(tag\\/)?frock-(flock|watch))(\\/|$)/'), 'except the Horoscopes section and Frock Watch.', 'except the Horoscopes section and Frock Flock.');
    out.ready = { theme: th, stories: tag.count.posts, routes: [routes.length, routes2.length], redirects: [red.split('\n').length, red2.split('\n').length], head: [W.head.length, head2.length], left: (head2.match(/frock.?watch/gi) || []).length };
    if (window.__dry) return JSON.stringify(out);
    /* and now all of it, one right after the other */
    const t0 = performance.now();
    const t2 = (await (await put('tags/' + tag.id + '/', { tags: [{ name: 'Frock Flock', slug: 'frock-flock', meta_title: 'Frock Flock San Francisco - The Bold Italic', og_image: window.__share || tag.og_image, twitter_image: window.__share || tag.twitter_image, updated_at: tag.updated_at }] })).json()).tags[0];
    await file('settings/routes/yaml/', 'routes.yaml', routes2, 'routes'); await file('redirects/upload/', 'redirects.yaml', red2, 'redirects');
    await put('settings/', { settings: [{ key: 'navigation', value: JSON.stringify(nav) }, { key: 'codeinjection_head', value: head2 }] });
    out.seconds = Math.round((performance.now() - t0) / 100) / 10; out.tag = [t2.name, t2.slug, t2.description === tag.description];
    const r3 = await (await api('settings/routes/yaml/')).text(), d3 = await (await api('redirects/download/')).text(), s3 = (await (await api('settings/?group=site,theme')).json()).settings, v3 = k => s3.find(s => s.key === k).value;
    out.kept = { routes: r3 === routes2, redirects: d3.trim() === red2.trim(), head: v3('codeinjection_head') === head2, menu: JSON.parse(v3('navigation')).filter(n => n.label === 'Frock Flock' && /\/frock-flock\/$/.test(n.url)).length === 1 && JSON.parse(v3('navigation')).length === nav.length }; out.ok = Object.values(out.kept).every(Boolean);
  } catch (e) { out.error = String(e && e.message || e); }
  return JSON.stringify(out);
};

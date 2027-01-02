#!/usr/bin/env python3
"""Looks at the real site's header themes, today or on any other day. Changes nothing, and visitor counters are blocked.

  python3 check.py                                   what every kind of page prints: its city, the schedule, the default
  python3 check.py OUT home@1440 la@390:at=2027-02-08T12:00 games@1440:look=knit events@390:wk
                                                     pictures into the folder OUT, and which theme each page had on

  key@width, then any of:  at=DATE (San Francisco time)   look=THEME (the preview link)   wk (Safari's engine)
  Needs playwright, with Chrome at /usr/bin/google-chrome. Horoscopes (hz, hzla, hzday) and Frock Watch (frock) should always say "regular".
"""
import asyncio, concurrent.futures as cf, datetime as dt, json, os, random, re, sys, urllib.error, urllib.request
W, EV, GA = 'https://www.thebolditalic.com/', 'https://events.thebolditalic.com/', 'https://games.thebolditalic.com/'
U = {'home': W, 'la': W + 'la/', 'food': W + 'tag/food-and-drink/', 'lafood': W + 'la-food-and-drink/', 'story': W + 'my-weekend-with-odc-dance-downtown/', 'lastory': W + 'the-origin-of-hollyweirds-heroes/',
     'about': W + 'about/', 'aboutla': W + 'about/#la', 'missing': W + 'this-page-is-not-here-xyz/', 'author': W + 'author/saul-sugarman/', 'latag': W + 'tag/i-love-los-angeles/', 'adv': W + 'advertise/', 'ladv': W + 'la-advertise/',
     'hz': W + 'horoscopes/', 'hzla': W + 'horoscopes/la/', 'hzday': W + 'your-san-francisco-horoscope-january-1/', 'frock': W + 'frock-watch/',
     'events': EV, 'eventsla': EV + 'la', 'evdisc': EV + 'disclosures', 'evdiscla': EV + 'la/disclosures', 'games': GA, 'gamesla': GA + 'la/', 'tov': GA + 'this_old_victorian/', 'trolley': GA + 'trolley_problem/', 'laparking': GA + 'la/los-angeles-parking-game/'}
COUNTERS = re.compile(r'\.ghost/analytics|tbi-presence\.js|/presence(\?|$)|mediavine|googletagmanager|google-analytics|stripe|disqus|ghost-stats|doubleclick|/rest/v1/rpc|/api/track|banner-impression')
ON = "(document.documentElement.className.match(/(tbi-look|look-[\\w-]+|ny27[-a-z]*)/g)||['regular']).join(' ')"

def prints(k):
    u = U[k].split('#')[0]; r = urllib.request.Request(u + ('&' if '?' in u else '?') + 'v=%d' % random.randrange(10**8), headers={'User-Agent': 'Mozilla/5.0 Chrome/131'})
    try: x = urllib.request.urlopen(r, timeout=60); s, t = x.status, x.read().decode('utf8', 'replace')
    except urllib.error.HTTPError as e: s, t = e.code, e.read().decode('utf8', 'replace')
    m = re.search(r'id="tbi-looks-data" data-city="([^"]*)">([\s\S]*?)</script>', t)
    if not m: return k, s, 'themes built in, no schedule from Ghost (right for events and games)' if 'TBI header themes' in t else 'no themes (right for Horoscopes and Frock Watch)'
    try: d = json.loads(m[2]); return k, s, f"{m[1].strip()}, {len(d['run'])} runs, default {d['def']}"
    except Exception: return k, s, 'BROKEN SCHEDULE: ' + m[2][:80]

async def see(items, out):
    from playwright.async_api import async_playwright
    os.makedirs(out, exist_ok=True); sem = asyncio.Semaphore(4); px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'); px = {'server': px} if px else None
    async def one(b, key, w, o, name):
        async with sem:
            m = w < 768; c = await b.new_context(viewport={'width': w, 'height': 844 if m else 900}, device_scale_factor=2 if m else 1, is_mobile=m, has_touch=m, timezone_id='America/Los_Angeles')
            await c.route(COUNTERS, lambda r: r.abort()); g = await c.new_page()
            if 'at' in o:
                from zoneinfo import ZoneInfo
                await g.clock.install(time=dt.datetime.fromisoformat(o['at']).replace(tzinfo=ZoneInfo('America/Los_Angeles')))
            a, _, h = U[key].partition('#'); u = a + ('?look=' + o['look'] if 'look' in o else '') + ('#' + h if h else '')
            await g.goto(u, wait_until='domcontentloaded', timeout=60000)
            if 'at' in o: await asyncio.sleep(2); await g.clock.run_for(2500)
            await asyncio.sleep(3); await g.screenshot(path=f'{out}/{name}.png'); print(name.ljust(44), await g.evaluate(ON)); await c.close()
    async with async_playwright() as p:
        for wk in (False, True):
            it = [i for i in items if ('wk' in i[2]) == wk]
            if not it: continue
            b = await (p.webkit.launch(proxy=px) if wk else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], proxy=px))
            await asyncio.gather(*[one(b, *i) for i in it]); await b.close()

if len(sys.argv) < 3:
    with cf.ThreadPoolExecutor(6) as x:
        for r in x.map(prints, U): print(r[0].ljust(10), r[1], r[2])
else:
    L = []
    for a in sys.argv[2:]:
        k, *opt = re.split(r':(?!\d)', a); key, _, w = k.partition('@'); L.append((key, int(w or 1440), dict(x.split('=', 1) if '=' in x else (x, 1) for x in opt), re.sub(r'[^\w.-]', '-', a)))
    asyncio.run(see(L, sys.argv[1]))

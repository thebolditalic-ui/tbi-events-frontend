"""Ranks San Francisco's blocks by their steepest 100 feet (the steepest streets map, December 2026).
python3 steepest.py <folder> : the folder holds the four 1-meter ground height tiles the U.S. Geological Survey made in 2023 (x54y418, x54y419,
x55y418 and x55y419 of its San Francisco project, .tif, free from prd-tnm.s3.amazonaws.com), and gets streets.json, osm.json and ranked.json.
How it works: every named, public, drivable street in OpenStreetMap is joined end to end and walked a meter at a time; the height under each
step comes from the tiles; the steepest 30 meters (about 100 feet) in each city block counts. A jump of half a meter between two steps is a wall
or a stair, not a road, so those are dropped, along with tunnels, bridges, driveways and private roads.
Checked against the city's own figures (22nd and Filbert, 31.5 percent) and a street sign (24th at Grand View, 29 percent)."""
import json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np, pyproj, rasterio
from shapely.geometry import LineString, MultiLineString
from shapely.ops import linemerge
UA = {'User-Agent': 'TBI-maps/1.0 (https://www.thebolditalic.com; info@thebolditalic.com)'}; D = sys.argv[1] if len(sys.argv) > 1 else '.'
TO = pyproj.Transformer.from_crs(4326, 26910, always_xy=True); BACK = pyproj.Transformer.from_crs(26910, 4326, always_xy=True)
def keep(name, make):
    f = os.path.join(D, name)
    if not os.path.exists(f): json.dump(make(), open(f, 'w'))
    return json.load(open(f))
def city():          # the city's street segments, for block names
    out = []
    while len(out) % 5000 == 0:
        q = urllib.parse.urlencode({'$limit': 5000, '$offset': len(out), '$order': 'cnn', '$where': 'active=true', '$select': 'cnn,streetname,f_st,t_st,layer,analysis_neighborhood,line'})
        r = json.load(urllib.request.urlopen(urllib.request.Request('https://data.sf.gov/resource/3psu-pn9h.json?' + q, headers=UA), timeout=120)); out += r
        if not r: break
    return out
def osm():           # drivable streets
    q = '[out:json][timeout:170];(way["highway"~"^(residential|living_street|unclassified|tertiary|secondary|primary)$"](37.705,-122.518,37.812,-122.356););out tags geom;'
    for h in ('https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter') * 6:
        try: return json.load(urllib.request.urlopen(urllib.request.Request(h, data=urllib.parse.urlencode({'data': q}).encode(), headers=UA), timeout=200))['elements']
        except Exception as e: print(h, str(e)[:80]); time.sleep(8)
TILES = []
for t in ('x54y418', 'x54y419', 'x55y418', 'x55y419'):
    d = rasterio.open(os.path.join(D, t + '.tif')); a = d.read(1).astype('float32'); a[a < -1000] = np.nan; TILES.append((a, d.bounds.left, d.bounds.top))
def height(X, Y):
    out = np.full(len(X), np.nan)
    for a, left, top in TILES:
        c = X - left - .5; r = top - Y - .5; ok = (c >= 0) & (r >= 0) & (c < a.shape[1] - 1) & (r < a.shape[0] - 1) & np.isnan(out)
        if ok.any():
            i = np.floor(c[ok]).astype(int); j = np.floor(r[ok]).astype(int); x = c[ok] - i; y = r[ok] - j
            out[ok] = (a[j, i] * (1 - x) + a[j, i + 1] * x) * (1 - y) + (a[j + 1, i] * (1 - x) + a[j + 1, i + 1] * x) * y
    return out
def walk(line):      # a point and a height every meter
    x, y = map(np.array, TO.transform([p[0] for p in line], [p[1] for p in line])); s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
    q = np.linspace(0, s[-1], max(2, int(round(s[-1])) + 1)); X = np.interp(q, s, x); Y = np.interp(q, s, y); return q, height(X, Y), X, Y
SEG, GRID = [], {}
for s in keep('streets.json', city):
    if not s.get('line') or s['layer'] in ('FREEWAYS', 'PAPER', 'PAPER_FWYS', 'PAPER_WATER', 'PSEUDO'): continue
    c = [TO.transform(*p[:2]) for p in s['line']['coordinates']]
    for a, b in zip(c, c[1:]):
        SEG.append((a, b, s)); n = int(math.dist(a, b) // 25) + 1
        for i in range(n + 1): GRID.setdefault((int((a[0] + (b[0] - a[0]) * i / n) // 50), int((a[1] + (b[1] - a[1]) * i / n) // 50)), set()).add(len(SEG) - 1)
def block(x, y, name):   # the city block a point is on; a different street name counts as 25 meters farther
    best = None
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for k in GRID.get((int(x // 50) + dx, int(y // 50) + dy), ()):
                a, b, s = SEG[k]; vx, vy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / ((vx * vx + vy * vy) or 1)))
                d = math.hypot(a[0] + t * vx - x, a[1] + t * vy - y) + (0 if name.lower().split()[0] in s['streetname'].lower() else 25)
                if best is None or d < best[0]: best = (d, s)
    return best[1] if best else {}
if __name__ == '__main__':
    roads = {}
    for w in keep('osm.json', osm):
        t = w['tags']
        if t.get('name') and t.get('tunnel') not in ('yes', 'building_passage') and t.get('bridge') not in ('yes', 'viaduct') and t.get('access') not in ('private', 'no') and t.get('highway') != 'service' and len(w['geometry']) > 1:
            roads.setdefault(t['name'], []).append(LineString([(p['lon'], p['lat']) for p in w['geometry']]))
    found = {}
    for name, parts in roads.items():
        joined = linemerge(MultiLineString(parts)) if len(parts) > 1 else parts[0]
        for line in getattr(joined, 'geoms', [joined]):
            q, e, X, Y = walk(list(line.coords))
            if len(e) <= 30 or np.isnan(e).any(): continue
            smooth = np.convolve(np.pad(e, 2, mode='edge'), np.ones(5) / 5, mode='valid'); step = np.abs(np.diff(e)); g = np.abs(smooth[30:] - smooth[:-30]) / (q[30:] - q[:-30])
            while g.max() >= .165:
                i = int(np.argmax(g)); pct = round(100 * float(g[i]), 2); wall = step[i:i + 30].max() >= .5; g[max(0, i - 60):i + 61] = 0
                if wall: continue
                lng, lat = BACK.transform(X[i + 15], Y[i + 15]); s = block(X[i + 15], Y[i + 15], name)
                if s.get('layer') == 'PARKS_NPS_PRESIDIO' or pct <= found.get(s.get('cnn'), {'g': 0})['g']: continue
                found[s.get('cnn')] = dict(g=pct, name=name, f=s.get('f_st'), t=s.get('t_st'), nh=s.get('analysis_neighborhood'), lat=round(lat, 6), lng=round(lng, 6))
    R = sorted(found.values(), key=lambda o: -o['g']); json.dump(R, open(os.path.join(D, 'ranked.json'), 'w'))
    for i, o in enumerate(R[:25]): print(i + 1, o['g'], o['name'], '|', o['f'], '>', o['t'], '|', o['nh'])
    print(sum(o['g'] >= 25 for o in R), 'blocks at 25 percent or more;', sum(o['g'] >= 29.95 for o in R), 'at 30 or more')

"""Outlines for a map of areas (zip codes, neighborhoods): the "areas" part of a map card.
areas({name: shapely shape in lng/lat}, land=None) -> {name: {'area': text for the card, 'at': [lat, lng] for the pin}}
Neighbors are simplified together, so no gaps open up between them. land trims them to dry land.
Zip codes came from the Census (TIGERweb, layer "2020 Census ZIP Code Tabulation Areas"); dry land is the city's neighborhoods joined
together (data.sf.gov, j2bu-swwd). A hole in an area is written after it, with "!" in front.
Needs shapely 2.1 or newer."""
import math, shapely
from shapely.ops import polylabel
def encode(ring):
    out = ''; py = px = 0
    for x, y in ring:                                   # lng, lat in; lat first in the text, as Google does it
        for v, p in ((round(y * 1e5), py), (round(x * 1e5), px)):
            d = v - p; d = ~(d << 1) if d < 0 else d << 1
            while d >= 0x20: out += chr((0x20 | (d & 0x1f)) + 63); d >>= 5
            out += chr(d + 63)
        py, px = round(y * 1e5), round(x * 1e5)
    return out
def areas(shapes, land=None, detail=0.0006, smallest=2.2e-6):
    names = list(shapes); lat = shapely.union_all([shapes[n] for n in names]).centroid.y; k = math.cos(math.radians(lat)); parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
    g = [shapely.set_precision(shapes[n], 1e-7) for n in names]
    if land is not None: L = shapely.set_precision(land, 1e-7); g = [x.intersection(L) for x in g]
    flat = [shapely.transform(shapely.multipolygons(parts(x)), lambda c: c * [k, 1]) for x in g]; out = {}
    for n, x in zip(names, shapely.coverage_simplify(flat, detail)):
        ps = [p for p in parts(x) if p.area > smallest]; at = polylabel(max(ps, key=lambda p: p.area), 0.0002)
        out[n] = {'area': ' '.join('!'.join(encode([(a / k, b) for a, b in r.coords]) for r in [p.exterior, *p.interiors]) for p in ps), 'at': [round(at.y, 5), round(at.x / k, 5)]}
    return out

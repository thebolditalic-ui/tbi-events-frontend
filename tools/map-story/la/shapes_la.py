import json,urllib.request,urllib.parse,shapely,os,math
from shapely.geometry import shape; from shapely.ops import polylabel,transform
os.chdir('/home/claude/work/build/la/zips')
R=json.load(open('rank.json')); zs=R[:20]+['90212','90291','90069','90028','90014']
if not os.path.exists('zcta.json'):
    q={'where':"ZCTA5 IN ("+','.join("'%s'"%z for z in zs)+")",'outFields':'ZCTA5,AREALAND,AREAWATER','outSR':'4326','f':'geojson','returnGeometry':'true'}
    u='https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/1/query?'+urllib.parse.urlencode(q)
    d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'TBI-maps/1.0'}),timeout=90)); json.dump(d,open('zcta.json','w'))
d=json.load(open('zcta.json')); G={f['properties']['ZCTA5']:shape(f['geometry']) for f in d['features']}; print(len(G),set(zs)-set(G))
def enc(pts):
    out='';px=py=0
    for x,y in pts:
        for v,p in((round(y*1e5),py),(round(x*1e5),px)):
            d=v-p; d=~(d<<1) if d<0 else d<<1
            while d>=0x20: out+=chr((0x20|(d&0x1f))+63); d>>=5
            out+=chr(d+63)
        py,px=round(y*1e5),round(x*1e5)
    return out
k=math.cos(math.radians(34.05)); keys=sorted(G); sq=[transform(lambda x,y:(x*k,y),shapely.set_precision(G[z],1e-7)) for z in keys]; sq=[shapely.multipolygons([p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon']) for g in sq]
S=shapely.coverage_simplify(sq,0.0012); O={}; tot=n=0
for z,g in zip(keys,S):
    ps=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.area>4e-6]; lab=polylabel(max(ps,key=lambda p:p.area),0.0004); rings=[[(x/k,y) for x,y in p.exterior.coords] for p in ps]; e=' '.join(enc(r) for r in rings)
    O[z]={'area':e,'at':[round(lab.y,5),round(lab.x/k,5)],'n':sum(len(r) for r in rings)}; tot+=len(e); n+=O[z]['n']
json.dump(O,open('areas.json','w')); print('chars',tot,'points',n,{z:(o['n'],o['at']) for z,o in O.items()})

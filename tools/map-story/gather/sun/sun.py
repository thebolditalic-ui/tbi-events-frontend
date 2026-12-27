"""sun.py : when is a San Francisco patio in the sun? City building heights + sun position.
rows: name|lat|lng of a point ON the patio (or auto: open part of the lot at the address point)|date"""
import sys,json,math,urllib.request,urllib.parse,os,hashlib
from shapely.geometry import shape,Point,LineString
from shapely.ops import unary_union,transform
from shapely.prepared import prep
C='/home/claude/work/build/last21/suncache/'; os.makedirs(C,exist_ok=True)
def get(u):
    f=C+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    d=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=90).read()); json.dump(d,open(f,'w')); return d
def sod(ds,where,lim=5000): return get(f'https://data.sf.gov/resource/{ds}.json?$limit={lim}&$where='+urllib.parse.quote(where))
def sunpos(la,lo,doy,utc):
    g=2*math.pi/365*(doy-1+(utc-12)/24); eq=229.18*(0.000075+0.001868*math.cos(g)-0.032077*math.sin(g)-0.014615*math.cos(2*g)-0.040849*math.sin(2*g))
    dec=0.006918-0.399912*math.cos(g)+0.070257*math.sin(g)-0.006758*math.cos(2*g)+0.000907*math.sin(2*g)-0.002697*math.cos(3*g)+0.00148*math.sin(3*g)
    tst=utc*60+eq+4*lo; ha=math.radians(tst/4-180); L=math.radians(la)
    alt=math.asin(math.sin(L)*math.sin(dec)+math.cos(L)*math.cos(dec)*math.cos(ha)); az=math.atan2(-math.sin(ha),math.tan(dec)*math.cos(L)-math.sin(L)*math.cos(ha))
    return math.degrees(alt),(math.degrees(az)+360)%360
def study(name,la,lo,auto=True,doy=258,tz=-7,hours=(11,12,13,14,15,16,17,18),R=170,h0=1.2):
    kx=111320*math.cos(math.radians(la)); ky=110950; tr=lambda x,y,z=None:((x-lo)*kx,(y-la)*ky)
    B=[]
    for r in sod('ynuv-fyni',f'within_circle(shape,{la},{lo},{R})'):
        try: g=transform(tr,shape(r['shape'])); B.append((g.buffer(0),float(r.get('gnd_min_m') or 0),float(r.get('hgt_median_m') or 0),float(r.get('peak_1st_m') or 0),float(r.get('median_1st_m') or 0)))
        except Exception: pass
    allb=unary_union([b[0] for b in B]); p=Point(0,0); area=None
    if auto:
        P=[x for x in sod('acdm-wktn',f"intersects(shape,'POINT({lo} {la})')",20) if x.get('active') in (True,'true',None)]
        if P:
            lot=transform(tr,shape(P[0]['shape'])).buffer(0); op=lot.difference(allb).buffer(-1); area=op.area
            if op.area<8: op=None
        else: lot=op=None
    else: op=p.buffer(3).difference(allb); area=op.area
    if op is None or op.is_empty: return print(f'{name:22} no open ground on the lot',area)
    if op.geom_type!='Polygon': op=max(op.geoms,key=lambda q:q.area)
    x0,y0,x1,y1=op.bounds; n=max(1.5,((x1-x0)*(y1-y0)/60)**.5); pts=[]; y=y0+n/2
    while y<y1:
        x=x0+n/2
        while x<x1:
            if op.contains(Point(x,y)): pts.append((x,y))
            x+=n
        y+=n
    if not pts: q=op.representative_point(); pts=[(q.x,q.y)]
    near=sorted(B,key=lambda b:b[0].distance(op)); gz=near[0][1] if near else 0; out=[]
    for h in hours:
        alt,az=sunpos(la,lo,doy,h-tz)
        if alt<=1: out.append((h,0)); continue
        dx,dy=math.sin(math.radians(az)),math.cos(math.radians(az)); t=math.tan(math.radians(alt)); lit=0
        for x,y in pts:
            ray=LineString([(x,y),(x+dx*R,y+dy*R)]); ok=True
            for g,gn,hh,pk,md in B:
                if not g.intersects(ray): continue
                d=g.intersection(ray).distance(Point(x,y)); top=(md if md else gn+hh)
                if top-(gz+h0)>max(d,.3)*t: ok=False; break
            lit+=ok
        out.append((h,round(100*lit/len(pts))))
    q=op.representative_point(); print(f"{name:22} open {op.area:5.0f} m2 pts {len(pts):3} | "+' '.join(f"{(h if h<=12 else h-12)}{'a' if h<12 else 'p'}:{v:3}%" for h,v in out))
if __name__=='__main__':
    for l in sys.stdin:
        l=l.strip()
        if not l or l[0]=='#': continue
        f=l.split('|'); 
        try: study(f[0],float(f[1]),float(f[2]),auto=(len(f)<4 or f[3]!='p'))
        except Exception as e: print(f[0],'ERR',repr(e)[:120])

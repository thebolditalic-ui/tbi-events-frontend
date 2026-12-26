"""Routes for a map of hikes or walks: miles, feet of climbing, and the line to draw (made for the hiking map, December 2026).
Put net.json in the folder first: every walkable way in the city from OpenStreetMap, asked for with the query at the bottom of this file
(overpass.kumi.systems is often busy, so try a few times). The ground height comes from the four tiles that steepest.py uses.
hike([(lat, lng), ...], back=False) goes from point to point on foot, keeping to paths over streets. back=True means out and back.
Pick points that sit on the trail, draw the result and look at it before using it: a point off the trail sends the route somewhere silly.
Paths cut off from the rest (Yerba Buena Island) need ANY = True. Official lengths to compare with are on presidio.gov and sfrecpark.org.
Checked against the Presidio's own figure for the Ecology Trail (1.4 miles) and the city's for the Philosopher's Way (2.7)."""
import json,math,heapq,collections,os,sys
import numpy as np, pyproj, rasterio
D=(sys.argv[1] if len(sys.argv)>1 else '.')+'/'; TO=pyproj.Transformer.from_crs(4326,26910,always_xy=True); BACK=pyproj.Transformer.from_crs(26910,4326,always_xy=True)
net=json.load(open(D+'net.json'))['elements']
nodes={e['id']:(e['lat'],e['lon']) for e in net if e['type']=='node'}; ids=np.array(list(nodes)); la=np.array([nodes[i][0] for i in ids]); lo=np.array([nodes[i][1] for i in ids]); X,Y=TO.transform(lo,la); XY=dict(zip(ids.tolist(),zip(X.tolist(),Y.tolist())))
COST={'path':1,'footway':1,'steps':1,'track':1,'pedestrian':1,'bridleway':1,'cycleway':1.1,'living_street':1.3,'service':1.35,'residential':1.45,'unclassified':1.5,'tertiary':1.6,'secondary':1.8,'primary':2.0}
G=collections.defaultdict(list); names={}
for e in net:
    if e['type']!='way': continue
    t=e['tags']; c=COST.get(t['highway'],1.5); ns=e['nodes']
    if t.get('footway')=='crossing': c=1.05
    for a,b in zip(ns,ns[1:]):
        if a in XY and b in XY:
            d=math.dist(XY[a],XY[b]); G[a].append((b,d*c,d,e['id'])); G[b].append((a,d*c,d,e['id']))
    names[e['id']]=(t.get('name',''),t['highway'])
def big():
    seen=set(); best=[]
    for s0 in list(G):
        if s0 in seen: continue
        st=[s0]; comp=[]; seen.add(s0)
        while st:
            n=st.pop(); comp.append(n)
            for m,_,_,_ in G[n]:
                if m not in seen: seen.add(m); st.append(m)
        if len(comp)>len(best): best=comp
    return set(best)
MAIN=big()
gi=np.array([i for i in ids.tolist() if i in MAIN]); gx=np.array([XY[i][0] for i in gi]); gy=np.array([XY[i][1] for i in gi])
ai=np.array([i for i in ids.tolist() if i in G]); ax_=np.array([XY[i][0] for i in ai]); ay_=np.array([XY[i][1] for i in ai])
ANY=False
def near(p):
    x,y=TO.transform(p[1],p[0]); I,A,B=(ai,ax_,ay_) if ANY else (gi,gx,gy); k=int(np.argmin((A-x)**2+(B-y)**2)); return int(I[k]),math.hypot(A[k]-x,B[k]-y)
BAN=set()
def path(a,b):
    q=[(0,a)]; best={a:0}; prev={}
    while q:
        c,n=heapq.heappop(q)
        if n==b: break
        if n in BAN: continue
        if c>best[n]: continue
        for m,w,d,wid in G[n]:
            z=c+w
            if z<best.get(m,1e18): best[m]=z; prev[m]=(n,d,wid); heapq.heappush(q,(z,m))
    if b not in prev and a!=b: raise ValueError('no way')
    out=[b]; L=0; W=[]
    while out[-1]!=a: n,d,wid=prev[out[-1]]; L+=d; W.append((names[wid][0] or names[wid][1],d)); out.append(n)
    return out[::-1],L,W[::-1]
TILES=[]
def tiles():
    import glob
    for f in sorted(glob.glob(D+'x5*y4*.tif')):
        d=rasterio.open(f); TILES.append((d,d.bounds))
def height(xs,ys):
    if not TILES: tiles()
    out=np.full(len(xs),np.nan); xs=np.array(xs); ys=np.array(ys)
    for d,b in TILES:
        ok=(xs>b.left+1)&(xs<b.right-1)&(ys>b.bottom+1)&(ys<b.top-1)&np.isnan(out)
        if ok.any():
            v=np.array([z[0] for z in d.sample(list(zip(xs[ok],ys[ok])))],dtype='float64'); v[v<-100]=np.nan; out[ok]=v
    return out
def climb(pts):
    """feet up, with small bumps ignored"""
    P=[pts[0]]; S=[]
    for a,b in zip(pts,pts[1:]):
        n=max(1,int(math.dist(a,b)//5)); S+= [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    S.append(pts[-1]); h=height([s[0] for s in S],[s[1] for s in S]); ok=~np.isnan(h)
    if ok.sum()<3: return None,None,None
    h=np.interp(np.arange(len(h)),np.flatnonzero(ok),h[ok]); h=np.convolve(np.pad(h,3,mode='edge'),np.ones(7)/7,'valid')
    up=0; low=h[0]; top=h[0]; ref=h[0]; dirn=0
    ext=[h[0]]
    for v in h[1:]:       # keep only turns bigger than 3 meters
        if dirn>=0 and v>ext[-1]: ext[-1]=v; dirn=1
        elif dirn<=0 and v<ext[-1]: ext[-1]=v; dirn=-1
        elif dirn==1 and ext[-1]-v>3: ext.append(v); dirn=-1
        elif dirn==-1 and v-ext[-1]>3: ext.append(v); dirn=1
    e=[h[0]]+ext; up=sum(max(0,b-a) for a,b in zip(e,e[1:]))
    return up*3.28084,h.max()*3.28084,h.min()*3.28084
def hike(way,back=False):
    ns=[near(p) for p in way]; seq=[]; L=0; W=[]
    for (a,_),(b,_) in zip(ns,ns[1:]):
        p,l,w=path(a,b); seq+=p if not seq else p[1:]; L+=l; W+=w
    pts=[XY[n] for n in seq]; up,hi,lo_=climb(pts)
    if back: dn,_,_=climb(pts[::-1]); L*=2; up=(up or 0)+(dn or 0)
    m=[]; 
    for n,d in W:
        if m and m[-1][0]==n: m[-1][1]+=d
        else: m.append([n,d])
    return dict(miles=L/1609.344,climb=up,top=hi,low=lo_,line=[nodes[n] for n in seq],off=[round(x[1]) for x in ns],names=[f'{n} {d/1609.344:.2f}' for n,d in m if d>60])

def line(points, detail=4):
    """the text for the map card's "lines": points is [[lat, lng], ...], detail is how many meters it may drift"""
    from shapely.geometry import LineString
    x,y=TO.transform([p[1] for p in points],[p[0] for p in points]); g=LineString(list(zip(x,y))).simplify(detail); s=''; pa=po=0
    for X_,Y_ in g.coords:
        b,a=BACK.transform(X_,Y_); a=round(a*1e5); b=round(b*1e5)
        for v in (a-pa,b-po):
            v=~(v<<1) if v<0 else v<<1
            while v>=0x20: s+=chr((0x20|(v&0x1f))+63); v>>=5
            s+=chr(v+63)
        pa,po=a,b
    return s

"""The OpenStreetMap query for net.json:
[out:json][timeout:175][maxsize:900000000];
way["highway"~"^(path|footway|track|steps|pedestrian|cycleway|bridleway|residential|living_street|service|unclassified|tertiary|secondary|primary)$"]["foot"!~"^(no|private)$"]["access"!~"^(private|no)$"](37.703,-122.520,37.833,-122.355);
out body qt;
>;
out skel qt;
"""

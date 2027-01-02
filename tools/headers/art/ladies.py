import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *
rng=np.random.default_rng(3); sc=start()
# outlines: x from -.5 to .5 across, y from 0 (butt line minus one row) to 1 (lowest point)
def shape(k,n=18):
    a=np.linspace(0,np.pi,n)
    if k=='scale': return [(.5,-1.1)]+[(.5*math.cos(t),.55+.45*math.sin(t)) for t in a]+[(-.5,-1.1)]
    if k=='diamond': return [(.5,-1.1),(.5,.45),(0,1),(-.5,.45),(-.5,-1.1)]
    if k=='hex': return [(.5,-1.1),(.5,.52),(.22,1),(-.22,1),(-.5,.52),(-.5,-1.1)]
    if k=='square': return [(.5,-1.1),(.5,.92),(.44,1),(-.44,1),(-.5,.92),(-.5,-1.1)]
    if k=='ogee':
        t=np.linspace(0,1,10); r=[(.5-.5*(s*s*(3-2*s))*1.0,.42+.58*(s**1.0+.10*math.sin(2*math.pi*s))) for s in t]; return [(.5,-1.1)]+r+[(-x,y) for x,y in r[::-1][1:]]+[(-.5,-1.1)]
    if k=='cove':   # half-moons cut out between points
        r=[(.5-.17*(1-math.cos(s)) if 0 else .5*(1-s/(np.pi/2))**1,0) for s in (0,)]; b=np.linspace(0,np.pi/2,9); r=[(.5-.5*math.sin(s),1-.5*math.cos(s)) for s in b]; return [(.5,-1.1)]+[(x,y) for x,y in r]+[(-x,y) for x,y in r[::-1][1:]]+[(-.5,-1.1)]
    if k=='saw': return [(.5,-1.1),(.5,.5),(.0,1),(-.5,.5),(-.5,-1.1)]
def inset(P,d):   # pull an outline in by d px
    P=np.asarray(P); n=len(P); o=[]
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; e1=b-a; e2=c-b; n1=np.array([-e1[1],e1[0]])/(np.hypot(*e1)+1e-9); n2=np.array([-e2[1],e2[0]])/(np.hypot(*e2)+1e-9); m=n1+n2; m/=np.hypot(*m)+1e-9; o.append(b+m*d/max(.45,m@n1))
    return np.array(o)
V=[];F=[];C=[]
def shingle(cx,ytop,w,h,k,col,lo,hi,th=2.6):
    P=np.array([(x*w,y*h) for x,y in shape(k)]); A=.5*np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1]); s=1 if A>0 else -1
    Q=inset(P,.95*s); tilt=lambda y:(y/h)*3.1+rng.normal(0,.05); ro=rng.normal(0,.006); b=len(V); n=len(P); dz=rng.normal(0,.28); cc=np.clip(col*(1+rng.normal(0,.055))+rng.normal(0,.004,3),0,1)
    for ring,d in ((P,0),(P,th-.9),(Q,th)):
        for x,y in ring: V.append((X(min(max(cx+x-ro*y,lo),hi)),-(d+tilt(y)+dz)/U,Z(ytop+y+ro*x))); C.append(cc*(.80 if d==0 else 1.0 if d<th else 1.0))
    V.append((X(min(max(cx,lo+1),hi-1)),-(th+tilt(h*.1)+dz)/U,Z(ytop+h*.1))); C.append(cc); o=b+3*n
    for i in range(n):
        j=(i+1)%n
        for r in (0,1): a0,a1,b0,b1=b+r*n+i,b+r*n+j,b+(r+1)*n+i,b+(r+1)*n+j; F.append((a0,a1,b1)); F.append((a0,b1,b0))
        F.append((b+2*n+i,b+2*n+j,o))
names=['#D4573A','#E9AE3C','#6FA287','#0F4350','#8C7CC0','#58A0CF','#E98AA4']
ks=['hex','scale','ogee','scale','diamond','cove','square']
edges=[0,186,358,530,910,1082,1254,1440] if not cfg.get('phone') else [282,372,462,552,888,978,1068,1158]
for i in range(7):
    a,b=edges[i],edges[i+1]; base=lin(names[i]); wide=27. if i!=3 else 31.7; n=max(1,round((b-a)/wide)); w=(b-a)/n; row=24.5
    for r in range(9):
        y=203-row*(r+1); 
        for j in range(-1,n+1):
            cx=a+(j+.5+(r%2)*.5)*w
            if cx<a-1 or cx>b+1: continue
            shingle(cx,y,w-.9,row,ks[i],base,a+1,b-1)
pm=mat('paint',rough=.42,vcol='col',spec=.45,coat=.08); mesh('shingles',V,F,pm,C,smooth=False)
bk=mat('bk',lin('#1b1410'),1); mesh('bk',[[X(-60),.03,Z(-20)],[X(W+60),.03,Z(-20)],[X(W+60),.03,Z(182)],[X(-60),.03,Z(182)]],[[0,1,2,3]],bk)
# corner boards between the houses, each ending in a turned drop
cream=mat('cream',lin('#F6E9CC'),.4,spec=.45); gold=mat('gold',lin('#D9A441'),.25,1.)
def box(x0,x1,y0,y1,d0,d1,m,bv=.9):
    v=[(X(x),-d/U,Z(y)) for d in (d0,d1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]; f=[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]; o=mesh('b',v,f,m,smooth=False); q=o.modifiers.new('b','BEVEL'); q.width=bv/U; q.segments=2
def drop(x,y,m,s=1.0,d=8.):
    pr=[(0,0),(5.2,.2),(5.6,2.2),(3.4,3.6),(3.0,5.0),(5.9,8.6),(6.4,11.2),(5.0,14.6),(2.4,16.8),(1.5,18.0),(2.6,19.6),(1.6,21.6),(0,22)]; A=np.linspace(0,2*np.pi,33)[:-1]; V=[];F=[]
    for rr,h in pr:
        for t in A: V.append((X(x+rr*s*math.cos(t)),-(d+rr*s*math.sin(t))/U,Z(y+h*s)))
    for i in range(len(pr)-1):
        for j in range(32): F.append((i*32+j,i*32+(j+1)%32,(i+1)*32+(j+1)%32,(i+1)*32+j))
    o=mesh('drop',V,F,m); q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=1
for x in edges[1:-1]:
    box(x-7,x+7,-20,189,2,11.5,cream); box(x-3.2,x+3.2,-20,189,11,13,cream,.7); box(x-9,x+9,186,191.5,2,14,cream); drop(x,191.3,gold,.95,8.5)
sun((.62,.60,-.62),2.9,(1,.955,.89),2.2); area((-5,-8,4),(6,3),60,(.9,.95,1),(0,0,-1)); world((.84,.89,1),.42)
render()

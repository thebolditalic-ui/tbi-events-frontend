# an ugly sweater, stitch by stitch
import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
LA=cfg.get('city')=='la'; sc=start(); g=np.random.default_rng(14); cw,ch=8.,6.55; nc=int(W/cw)+4; nr=27; y0=-7.
A={}
A['car']="""
....WWWWWWWWWWWW....
..WWWWWWWWWWWWWWWW..
..G.G.GGGGGGGG.G.G..
..G.G.GYYGGYYG.G.G..
..G.G.GYYGGYYG.G.G..
..G.G.GGGGGGGG.G.G..
..GGGGGGGGGGGGGGGG..
..GWWWWWWWWWWWWWWG..
..GWGGWGGWWGGWGGWG..
..GGGGGGGGGGGGGGGG..
....WW........WW....
WWWWWWWWWWWWWWWWWWWW"""
A['house']="""
.....W.....
....WWW....
...WWWWW...
..WWGGGWW..
.WWWGYGWWW.
WWWWGGGWWWW
..WWWWWWW..
..WGGWGGW..
..WGYWYGW..
..WGGWGGW..
.WWWWWWWWW.
..WGGWWWW..
..WGGWYYW..
..WGGWYYW..
..WGGWWWW..
.WWWWWWWWW."""
A['sutro']="""
..W...W...W..
..W...W...W..
..W...W...W..
..WWWWWWWWW..
...W..W..W...
...W..W..W...
...WWWWWWW...
....W.W.W....
....W.W.W....
....WWWWW....
...W..W..W...
...W..W..W...
..WWWWWWWWW..
..W...W...W..
.W....W....W.
.W....W....W."""
A['crab']="""
.WW.........WW.
W..W.......W..W
W.WW.Y...Y.WW.W
.W...W...W...W.
..WWWWWWWWWWW..
.W.WWWWWWWWW.W.
W.WWWWWWWWWWW.W
..W.WWWWWWW.W..
.W..W.....W..W.
W..W.......W..W"""
A['tree']="""
....Y....
....G....
...GGG...
..GGWGG..
...GGG...
..GWGGG..
.GGGGWGG.
..GGGGG..
.GGWGGGG.
GGGGGWGGG
....W....
....W...."""
A['palm']="""
...GG...GG...
.GGGGG.GGGGG.
GG...GGG...GG
G..GGGWGGG..G
..GG..W..GG..
..G...W...G..
......W......
.....WW......
.....W.......
.....WW......
.....W.......
....WW.......
....W........
....WW.......
....W........
..WWWWWW....."""
A['board']="""
..Y..
.YYY.
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
YYPYY
.YPY.
..P.."""
A['low']="""
.......WWWWWWWW.......
......WYYWYYYYWW......
.....WYYYWYYYYYWW.....
PPPPPPPPPPPPPPPPPPPPPP
PWPPPPPPPPPPPPPPPPPPWP
PPPPPPPPPPPPPPPPPPPPPP
..PWWWP......PWWWPP...
...WGW........WGW.....
...WWW........WWW....."""
A['shade']="""
WWWWWWW.WWWWWWW
WPPPPPWWWPPPPPW
WPYPPPW.WPYPPPW
WPPPPPW.WPPPPPW
.WPPPW...WPPPW.
..WWW.....WWW.."""
A['donut']="""
...PPPPP...
..PPYPPPP..
.PPPPPPYPP.
PPYPWWWPPPP
PPPW...WPYP
PPPW...WPPP
PPYPWWWPPPP
.PPPPPPPYP.
..PPPYPPP..
...PPPPP..."""
def bridge(w=40,h=15):
    G=[['.']*w for _ in range(h)]; t1,t2=9,30
    for c in range(w): G[11][c]='W'
    for t in (t1,t2):
        for r in range(0,h): G[r][t]='W'; G[r][t+1+0]='W' if r in (0,3,6,9,11) else G[r][t+1]; G[r][t+2]='W'
    for c in range(w):
        if t1+2<c<t2: u=(c-(t1+t2+2)/2)/((t2-t1-2)/2); r=1+9*(1-u*u)
        elif c<t1: r=1+9*((t1-c)/9.)**1.0*1.0
        elif c>t2+2: r=1+9*((c-t2-2)/8.)
        else: continue
        r=int(round(min(r,10))); G[r][c]='W'
        if c%2==0:
            for k in range(r+1,11): G[k][c]='Y' if G[k][c]=='.' else G[k][c]
    return '\n'.join(''.join(r) for r in G)
A['bridge']=bridge()
pal={'.':'#B5122A','W':'#FFF3DC','G':'#0F6B3A','Y':'#F2B53A','P':'#F2B53A'} if not LA else {'.':'#0E7C86','W':'#FFF3DC','G':'#9BE06B','Y':'#FFD24A','P':'#FF4F93'}
grid=np.full((nr,nc),'.',dtype='<U1')
def place(n,c,bottom=19):
    L=[r for r in A[n].strip('\n').split('\n')]; top=bottom-len(L)+1
    for i,r in enumerate(L):
        for j,ch_ in enumerate(r):
            if ch_!='.' and 0<=top+i<nr and 0<=c+j<nc: grid[top+i,c+j]=ch_
PH=cfg.get('phone')
if PH:
    for n,c,b in ((('crab',57,13),('tree',111,14),('tree',46,14),('crab',125,13)) if not LA else (('donut',58,13),('shade',111,9),('board',50,16),('board',129,16))): place(n,c,b)
elif not LA:
    for n,c in (('sutro',3),('car',19),('house',42),('house',54),('bridge',115),('crab',158),('tree',174)): place(n,c)
else:
    for n,c in (('palm',3),('low',19),('board',44),('palm',52),('palm',114),('shade',130),('donut',148),('board',162),('palm',169)): place(n,c)
# snow and borders
for _ in range(150):
    r,c=g.integers(2,19),g.integers(0,nc)
    if (grid[max(0,r-1):r+2,max(0,c-1):c+2]=='.').all() and not (68<c<113 and r>7): grid[r,c]='W'
mid=lambda c:66<c<115
for c in range(nc):
    grid[0,c]='W'; grid[1,c]='G' if c%2 else 'W'
    k=c%6; grid[21+(0 if k in(0,) else 1 if k in(1,5) else 2 if k in(2,4) else 3),c]='W'
    if k==3: grid[21,c]='G' if not LA else 'P'
    if k==0: grid[24,c]='G' if not LA else 'P'
ym=mat('yarn',rough=.88,vcol='col',sheen=.55,spec=.2); T=np.linspace(0,1,9); sides=10; ang=np.arange(sides)*2*np.pi/sides
P=[];R=[];C=[]
def strand(cx,cy,s,col,lift=0.,sc_=1.,hh=9.9):
    w=3.55*sc_; x=cx+s*(w-3.05*sc_*T**1.15); y=cy-5.6+hh*T; d=lift+1.1+2.5*np.sin(np.pi*T)**.8; P.append(np.stack([X(x),-d/U,Z(y)],-1)); R.append(2.28*sc_*(.50+.50*np.sin(np.pi*np.clip(T*.94+.03,0,1))**.55)/U); C.append(np.tile(col,(9,1)))
jx=g.normal(0,.22,(nr+12,nc)); jy=g.normal(0,.20,(nr+12,nc)); yb=lambda x:.9*np.sin(x/83.)+.6*np.sin(x/31.+1)
for r in range(nr):
    for c in range(nc):
        col=lin(pal[grid[r,c]])*(1+g.normal(0,.05)); cx=(c-1.5)*cw+jx[r,c]; cy=y0+r*ch+jy[r,c]+yb((c-1.5)*cw)*r/nr
        for s in(-1,1): strand(cx,cy,s,col,lift=.6*np.sin(c*1.7+r*.6))
# ribbed hem
y1=y0+nr*ch; rib=['#0F5B33','#0F5B33','#FFF3DC','#0F5B33','#0F5B33','#0F5B33'] if not LA else ['#FF4F93','#FF4F93','#FFF3DC','#FF4F93','#FF4F93','#FF4F93']
for r in range(6):
    for c in range(nc):
        cx=(c-1.5)*cw; cy=y1+r*ch*.98+yb(cx)+ .5; col=lin(rib[r])*(1+g.normal(0,.05)); up=(c//2)%2==0
        if up:
            for s in(-1,1): strand(cx+(1.1 if c%2==0 else -1.1),cy,s,col,lift=4.2)
        else:
            for dy in(-2.0,1.2): x=cx+np.linspace(-4.6,4.6,9); d=-.8+1.7*np.cos(np.linspace(-1.4,1.4,9)); P.append(np.stack([X(x),-d/U,Z(cy+dy+1.5*np.cos(np.linspace(-1.4,1.4,9))*(-1))],-1)); R.append(np.full(9,1.75/U)); C.append(np.tile(col*.9,(9,1)))
for c in range(-1,int(W/5.4)+3):   # bound-off edge
    cx=c*5.4; cy=y1+6*ch*.98+yb(cx)-1.2; up=3.2 if int((cx/cw+1.5)//2)%2==0 else .8; t=np.linspace(0,1,9); P.append(np.stack([X(cx-3.6+7.4*t),-(up+1.6*np.sin(np.pi*t))/U,Z(cy+2.1-3.6*t)],-1)); R.append(2.05/U*(.6+.4*np.sin(np.pi*t))); C.append(np.tile(lin(rib[-1]),(9,1)))
P=np.array(P);R=np.array(R);C=np.array(C); V,F,cc=tubes(P,R,sides,.9,C,cap=False); n=len(P); tw=2*np.pi*(np.arange(sides)[None,None]/sides*1.0+T[None,:,None]*1.15+g.random((n,1,1))); ply=np.cos(3*tw-0).reshape(-1); cc=cc*(.86+.17*ply)[:,None]; ctr=np.repeat(P[:,:,None,:],sides,2).reshape(-1,3); V=ctr+(V-ctr)*(1+.085*ply)[:,None]; mesh('yarn',V,F,ym,np.clip(cc,0,1))
bk=mat('bk',lin(pal['.'])*.25,1); mesh('bk',[[X(-60),.02,Z(-20)],[X(W+60),.02,Z(-20)],[X(W+60),.02,Z(y1+34)],[X(-60),.02,Z(y1+34)]],[[0,1,2,3]],bk)
# wool fuzz
nf=46000; k=g.integers(0,n,nf); ti=g.integers(1,8,nf); base=P[k,ti]; a=g.uniform(0,6.28,nf); t=np.linspace(0,1,5); L=g.uniform(1.5,5.,nf); px=base[:,0:1]+np.cos(a)[:,None]*L[:,None]*t/U+g.normal(0,.004,(nf,1))*t**2; pz=base[:,2:3]+np.sin(a)[:,None]*L[:,None]*t/U-.006*t**2; pd=base[:,1:2]-(2.0+1.6*np.sin(np.pi*t*.8))/U; hair('fuzz',np.stack([px,np.broadcast_to(pd,px.shape),pz],-1),np.full((nf,5),.13/U),ym,np.repeat(np.clip(C[k,0]*1.25+.03,0,1)[:,None],5,1))
sun((.50,.62,-.60),3.3,(1,.95,.87),4); area((-5,-8,4),(6,3),65,(.9,.95,1),(0,0,-1)); world((.90,.93,1),.50); render()

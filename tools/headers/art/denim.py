import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *
rng=np.random.default_rng(7); sc=start()
p,q=3.15,3.6; last=185; top=-10
# two front pockets: the opening runs from the waist (top) out to the side seam, like a pair of jeans seen from the front
xl=np.linspace(28,418,500); curve=lambda x:np.where((x>=28)&(x<=418),150-168*(1-np.clip((418-x)/390,0,1)**2.3)**(1/1.9)+0*x,np.nan)
def pocket(x,y):   # >0 inside the pocket (behind), distance-ish in px below 0 on the front cloth
    a=np.where(x<W/2,x,W-x); c=150-168*np.clip(1-np.clip((418-a)/390,0,1)**2.3,0,1)**(1/1.9); inside=(a<418)&(y<c); return inside,np.where(a<430,y-c,99.)
def depth(x,y):    # page px toward the reader
    ins,d=pocket(x,y); e=np.where(ins,-2.6+1.2*np.exp(d/14),1.5*np.exp(-((d-2.5)/3.2)**2)); pk=1.1*np.exp(-((y-165)/5.5)**2)*0
    pu=.55*np.sin(x/7.3+2*np.sin(x/61))*np.exp(-((y-176)/11)**2)+.9*np.exp(-((y-176)/8)**2); return e+pu+1.3*np.sin(x/190+.6)*np.sin(y/95)
nw=int((W+40)/p); nf=int((last-top)/q); xs=-20+np.arange(nw)*p; yf=top+np.arange(nf)*q; s=4
indigo,mid,pale,raw=lin('#101a3c'),lin('#2d4b86'),lin('#8fabd8'),lin('#dfe4e4')
r1,r2,r3=(np.random.default_rng(i) for i in(1,2,3))
GX,GY=np.meshgrid(np.arange(-40,W+40,2.),np.arange(-20,240,2.)); WR=np.clip(.16+.13*vnoise(GX,GY,r1,190)+.08*vnoise(GX,GY,r2,46)+.07*vnoise(GX*3,GY*.5,r3,20)+.34*np.exp(-((GY-177)/7.5)**2)*(.6+.4*np.sin(GX/6.5+2*np.sin(GX/61))),0,1)
_,DD=pocket(GX,GY); WR=np.clip(WR+.42*np.exp(-((DD-2.5)/3.)**2),0,1)
from scipy.ndimage import map_coordinates
wear=lambda x,y:map_coordinates(WR,[(np.asarray(y)+20)/2.,(np.asarray(x)+40)/2.],order=1,mode='nearest')
k=nf*s; tt=np.arange(k)/s; J=np.arange(nf); h=.72
dl=np.where((np.arange(nw)[:,None]+J[None])%4!=0,1.,-1.); D=np.stack([np.interp(tt,J,r) for r in dl]); D=np.sign(D)*np.abs(D)**.8
wob=np.stack([np.interp(tt,np.arange(0,nf+6,6),rng.normal(0,.28,len(np.arange(0,nf+6,6)))) for _ in range(nw)]); xx=xs[:,None]+wob; yy=np.broadcast_to(top+tt*q,xx.shape)
Pw=np.stack([X(xx),-(D*h+depth(xx,yy))/U,Z(yy)],-1); sl=np.stack([1+.15*np.interp(tt,np.linspace(0,nf,9),rng.normal(0,1,9)) for _ in range(nw)]); Rw=1.64*sl/U
w=np.clip(wear(xx,yy)*(.35+.8*(D>0)*np.abs(np.sin(np.pi*(tt+.5))))+rng.normal(0,.05,(nw,1)),0,1)[...,None]; Cw=np.where(w<.5,indigo+(mid-indigo)*w*2,mid+(pale-mid)*(w*2-1))*(1+rng.normal(0,.11,(nw,1,1)))
V,F,C=tubes(Pw,Rw,6,.85,Cw,cap=False); cl=mat('cloth',rough=.9,vcol='col',sheen=.18,spec=.22); mesh('warp',V,F,cl,np.clip(C,0,1))
ki=nw*3; ti=np.arange(ki)/3; I=np.arange(nw); df=np.where((I[None]+J[:,None])%4!=0,-1.,.55); DF=np.stack([np.interp(ti,I,r) for r in df]); xf=np.broadcast_to(-20+ti*p,DF.shape); yy2=np.broadcast_to(yf[:,None],DF.shape)
Pf=np.stack([X(xf),-(DF*h+depth(xf,yy2))/U,Z(yy2)],-1); Cf=np.broadcast_to((raw*.55+lin('#4a669c')*.45)[None,None],(*DF.shape,3))*(.72+.25*wear(xf,yy2)[...,None]+rng.normal(0,.05,(nf,1,1)))
V,F,C=tubes(Pf,np.full(DF.shape,1.42/U),6,.8,Cf,cap=False); mesh('weft',V,F,cl,np.clip(C,0,1))
bk=mat('bk',lin('#070c1f'),1); mesh('bk',[[X(-60),.08,Z(-20)],[X(W+60),.08,Z(-20)],[X(W+60),.08,Z(last-5)],[X(-60),.08,Z(last-5)]],[[0,1,2,3]],bk)
# raw hem: long threads run on past the last cross thread, loosen, curl, split
def fray(n2,lo,hi,sh,rr,lay,blue,seed):
    g=np.random.default_rng(seed); m=28; t=np.linspace(0,1,m); src=g.integers(0,nw,n2); L=np.clip(g.gamma(sh,(hi-lo)/sh/1.9,n2)+lo,lo,hi*1.25); L*=1+.30*np.interp(xs[src],np.linspace(-20,W+20,70),g.normal(0,1,70)); L=np.clip(L,4,27); x0=xs[src]+g.normal(0,1.2,n2); c=g.normal(0,1,(n2,4))
    dx=(c[:,:1]*6*t**1.5+c[:,1:2]*3.6*np.sin(t*g.uniform(2,7.5,(n2,1))+g.uniform(0,6.3,(n2,1)))*t); dy=-(lay+c[:,2:3]*2.2*np.sin(t*g.uniform(1,5,(n2,1)))*t+g.uniform(0,2.,(n2,1)))
    P=np.stack([X(x0[:,None]+dx),dy/U,Z(last-5+L[:,None]*t*(1-.06*np.abs(c[:,3:4])*t))],-1); b=g.random((n2,1))<blue; c0=np.where(b,lin('#1d2f63')*(.7+.7*g.random((n2,1))),lin('#b9c4d6')*(.75+.3*g.random((n2,1)))); col=np.repeat(c0[:,None],m,1)*(1+.25*t[None,:,None]); hair('fray%d'%seed,P,np.repeat((g.uniform(*rr,n2)/U)[:,None],m,1)*(1-.35*t),cl,np.clip(col,0,1))
fray(nw*5,7,21,5,(.30,.55),.2,.55,11); fray(nw*3,9,27,4,(.34,.66),1.6,.72,12); fray(260,18,36,6,(.45,.8),2.4,.8,13)
for j,y in enumerate((188,191.5)):
    kk=1100; u=np.linspace(-20,W+20,kk); P=np.stack([X(u),np.full(kk,-(2.2+j)/U)+noise1(kk,rng,3,60)*.006,Z(y+noise1(kk,rng,5,46)*(1.3+j*1.3))],-1)[None]; V,F,C=tubes(P,np.full((1,kk),.85/U),6,1,np.tile(lin('#aeb9cc'),(1,kk,1))); mesh('loose',V,F,cl,C)
# copper-orange topstitching, along the hem and around both pockets
th=mat('thread',lin('#cf7420'),.5,sheen=.3)
def stitch(px,py,st=12.4,rr=1.6):   # along any line given in page px
    dd=np.concatenate([[0],np.cumsum(np.hypot(np.diff(px),np.diff(py)))]); n=int(dd[-1]/st); u=np.linspace(0,1,12); a=np.arange(n)[:,None]*st+u*st*.88; x=np.interp(a,dd,px); y=np.interp(a,dd,py)+rng.normal(0,.18,(n,1)); dip=3.0*np.sin(np.pi*u)**.45-1.1; P=np.stack([X(x),-(dip+depth(x,y))/U,Z(y)],-1); V,F,_=tubes(P,np.tile(rr/U*(.72+.28*np.sin(np.pi*u)),(n,1)),8); mesh('st',V,F,th)
u=np.linspace(-20,W+20,3000)
for y in (172.5,179.5): stitch(u,np.full(3000,float(y)))
a=np.linspace(28,417.5,3000); c=150-168*np.clip(1-np.clip((418-a)/390,0,1)**2.3,0,1)**(1/1.9); nx=np.gradient(c,a); ln=np.hypot(nx,1); nx,ny=-nx/ln,1/ln
for off in (6.5,13.5):
    for mir in (0,1): X0=a+nx*off; Y0=c+ny*off; ok=Y0<163; stitch(W-X0[ok] if mir else X0[ok],Y0[ok])
# copper rivets where the pockets end
cu=mat('copper',lin('#c9733f'),.28,1.)
def rivet(x,y,r=7.2):
    pr=[(0,2.6),(.16,2.5),(.24,1.5),(.40,1.3),(.55,1.7),(.74,2.3),(.90,2.0),(1,.7),(1.02,-1.5)]; A=np.linspace(0,2*np.pi,49)[:-1]; z0=float(depth(np.array(float(x)),np.array(float(y)))); V=[];F=[]
    for rr,hh in pr:
        for t in A: V.append((X(x+rr*r*math.cos(t)),-(hh*1.25+z0+1.2)/U,Z(y+rr*r*math.sin(t))))
    for i in range(len(pr)-1):
        for j in range(48): F.append((i*48+j,i*48+(j+1)%48,(i+1)*48+(j+1)%48,(i+1)*48+j))
    o=mesh('rivet',V,F,cu); sm=o.modifiers.new('s','SUBSURF'); sm.levels=sm.render_levels=2
for x,y in ((40,139),(404,22)): rivet(x,y); rivet(W-x,y)
sun((.5,.72,-.66),3.9,(1,.96,.91),4); area((-6,-7,3),(6,3),150,(.85,.92,1),(0,0,-1)); world((.72,.82,1),.5)
render()

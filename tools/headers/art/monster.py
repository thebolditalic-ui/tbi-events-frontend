import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
LA=cfg.get('city')=='la'; sc=start(); deep,mid,tip,iris=(('#8A2E04','#FF7410','#FFC56A','#B7E03A') if not LA else ('#35128A','#7C40F0','#CDB0FF','#FFC21F'))
fm=mat('fur',rough=.62,vcol='col',sheen=.35,spec=.25)
eyes=[(150,82,31),(232,62,17),(1196,66,24),(1262,100,34) if 0 else (1120,92,33)]; eyes=[(168,84,34,.12,.02),(268,56,20,.30,.16),(1182,82,34,-.22,.02),(1086,48,17,-.34,.10),(1382,58,22,-.45,.12)]
def layer(n,y0,y1,len0,len1,d0,bulge,seed,rad,bright,clump=11.):
    g=np.random.default_rng(seed); m=12; t=np.linspace(0,1,m); x=g.uniform(-40,W+40,n); y=g.uniform(y0,y1,n)
    keep=np.ones(n,bool)
    for ex,ey,er,_,_ in eyes: keep&=~((np.hypot(x-ex,(y-ey))<er*.86))
    x,y=x[keep],y[keep]; n=len(x); cx=np.round(x/clump+.5*(np.round(y/13)%2)+g.normal(0,.16,n))*clump; cy=np.round(y/13+g.normal(0,.16,n))*13; idx=((cx*7.3+cy*131.7)%4096).astype(int); G=np.random.default_rng(seed+50).normal(0,1,(4096,8)); gc=lambda s:G[idx,s]
    L=g.uniform(len0,len1,n)*(1+.18*gc(1)); ang=.24*gc(2)+g.normal(0,.10,n)+.16*np.sin(x/130+y/50)
    for ex,ey,er,_,_ in eyes:   # fur parts around the eyes
        dx,dy=x-ex,y-ey; r=np.hypot(dx,dy)+1e-6; f=np.exp(-((r-er)/(er*.55))**2); ang=ang+f*np.clip(np.arctan2(dx,np.maximum(dy,-r*.2)+r*.55),-1.25,1.25)*.9
    pull=(cx-x)*.55; dX=pull[:,None]*t**1.2+np.sin(ang)[:,None]*L[:,None]*t+2.0*np.sin(t*(2.2+.6*gc(4)[:,None])+gc(5)[:,None]*2)*t; dY=np.cos(ang)[:,None]*L[:,None]*(t-.04*t**2); dp=d0+bulge*np.sin(np.pi*np.clip(t*.92+.05,0,1))*(.75+.25*gc(6)[:,None])+g.uniform(0,3,n)[:,None]
    P=np.stack([X(x[:,None]+dX),-dp/U,Z(y[:,None]+dY)],-1); k=np.clip(t[None]*1.0+.10*gc(7)[:,None]+g.normal(0,.09,n)[:,None],0,1)[...,None]; c=np.where(k<.5,lin(deep)+(lin(mid)-lin(deep))*k*2,lin(mid)+(lin(tip)-lin(mid))*(k*2-1)**1.5)*bright*(1+g.normal(0,.09,n))[:,None,None]
    hair('f%d'%seed,P,(g.uniform(*rad,n)/U)[:,None]*(1-.6*t),fm,np.clip(c,0,1))
layer(60000,-40,152,24,38,2,9,1,(.30,.52),.74,13.); layer(80000,-40,150,24,38,9,12,2,(.22,.42),1.0,12.); layer(50000,-40,147,22,36,17,13,3,(.18,.34),1.12,10.)
layer(26000,128,151,20,31,21,12,4,(.20,.38),1.06,11.)
bk=mat('bk',lin(deep)*.35,1); mesh('bk',[[X(-60),.03,Z(-20)],[X(W+60),.03,Z(-20)],[X(W+60),.03,Z(168)],[X(-60),.03,Z(168)]],[[0,1,2,3]],bk)
# eyes
def sphere(x,y,d,r,m,nu=48,nv=30,col=None,sy=1.):
    th=np.linspace(0,np.pi,nv); ph=np.linspace(0,2*np.pi,nu+1)[:-1]; T,P=np.meshgrid(th,ph,indexing='ij'); V=np.stack([X(x+r*np.sin(T)*np.cos(P)),-(d+r*np.cos(T))/U,Z(y+r*np.sin(T)*np.sin(P)*sy)],-1).reshape(-1,3); F=[(i*nu+j,i*nu+(j+1)%nu,(i+1)*nu+(j+1)%nu,(i+1)*nu+j) for i in range(nv-1) for j in range(nu)]; c=None if col is None else col(T,P).reshape(-1,3); return mesh('sp',V,F,m,c)
em=mat('eye',rough=.12,vcol='col',spec=.7,coat=.9,coat_rough=.03); lid=mat('lid',lin(mid)*.55,.8,sheen=.4)
for ex,ey,er,lx,ly in eyes:
    def col(T,P,lx=lx,ly=ly):
        v=np.stack([np.sin(T)*np.cos(P),np.sin(T)*np.sin(P),np.cos(T)],-1); g=np.array([lx,ly,0.]); g[2]=math.sqrt(1-g@g); a=np.arccos(np.clip(v@g,-1,1)); u=np.cross([0,1,0],g); u/=np.linalg.norm(u); w_=np.cross(g,u); sx=np.abs(v@u); c=np.tile(lin('#FBF3DC'),(*T.shape,1)); vein=.5+.5*np.sin(P*17+4*np.sin(T*5)); c=c*(1-.18*np.clip((a-.75)/.6,0,1)*(.5+.5*vein))[...,None]; q=np.clip((a)/.62,0,1); ir=lin(iris)*(.45+.9*(1-np.abs(q-.55)*1.3)+.18*np.sin(P*36))[...,None]; c=np.where((a<.62)[...,None],ir,c); c=np.where((a>.58)[...,None]&(a<.66)[...,None],lin('#2b2a06')*.8,c); pup=(sx/.155)**2+(a/.54)**2<1; return np.where(pup[...,None],0.004,c)
    sphere(ex,ey,4+(34-er)*1.05,er,em,160,120,col)
    # heavy eyelid on top
    th=np.linspace(-.18,1.02 if er>25 else .70,16); ph=np.linspace(0,np.pi,40); T,P=np.meshgrid(th,ph,indexing='ij'); R=er*1.055; V=np.stack([X(ex-R*np.cos(P)),-(4+(34-er)*1.05+R*np.sin(P)*np.sin(T))/U,Z(ey-R*np.sin(P)*np.cos(T))],-1).reshape(-1,3); F=[(i*40+j,i*40+j+1,(i+1)*40+j+1,(i+1)*40+j) for i in range(15) for j in range(39)]; o=mesh('lid',V,F,lid); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=-.03
# teeth in the upper jaw
tm=mat('tooth',rough=.32,vcol='col',spec=.55,coat=.35,coat_rough=.2); g=np.random.default_rng(3); x=-14.; i=0
while x<W+20:
    big=(i%4==1); w=(g.uniform(20,25) if big else g.uniform(13,18)); L=(g.uniform(43,50) if big else g.uniform(30,37)); nv,nu=22,24; t=np.linspace(0,1,nv); a=np.linspace(0,2*np.pi,nu+1)[:-1]; T,A=np.meshgrid(t,a,indexing='ij'); r=w/2*(1-T**2.1)**.72*(1-.12*T); bend=g.normal(0,2.4)*T**2; cx=x+w/2; V=np.stack([X(cx+bend+r*np.cos(A)),-(7+r*.62*np.sin(A)+2*T)/U,Z(150+L*T)],-1).reshape(-1,3); F=[(p*nu+q,p*nu+(q+1)%nu,(p+1)*nu+(q+1)%nu,(p+1)*nu+q) for p in range(nv-1) for q in range(nu)]; c=(lin('#B9782A')+(lin('#FFEFC4')-lin('#B9782A'))*np.clip((T-.25)*2.2+.10+.1*np.sin(A*5),0,1)[...,None]).reshape(-1,3); mesh('tooth',V,F,tm,c); x+=w+g.uniform(1.5,5); i+=1
gum=mat('gum',lin('#7A1023'),.35,coat=.4); xs=np.linspace(-20,W+20,700); P=np.stack([X(xs),np.full(700,-3/U),Z(160+1.5*np.sin(xs/17.))],-1)[None]; V,F,_=tubes(P,np.full((1,700),8/U),14,.8); mesh('gum',V,F,gum)
sun((.42,.66,-.72),3.5,(1,.95,.86),3); area((-5,-8,4),(6,3),70,(.9,.93,1),(0,0,-1)); area((0,-6,-5),(10,2),45,((.55,.35,1) if not LA else (1,.5,.3)),(0,0,-1.5)); world((.86,.88,1),.66); render()

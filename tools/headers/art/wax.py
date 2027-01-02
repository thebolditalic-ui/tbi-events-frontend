# nine candles and the wax that ran down from them
import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
from scipy.ndimage import gaussian_filter,distance_transform_edt
LA=cfg.get('city')=='la'; sc=start(); g=np.random.default_rng(31); st=.7; PH=cfg.get('phone'); WD=560 if cfg.get('wide') else 0; XA,XB=-24-WD,W+24+WD; KN=(XB-XA)/1488.; x=np.arange(XA,XB,st); y=np.arange(40,226,st); GX,GY=np.meshgrid(x,y); ny,nx=GX.shape
cand=[104,222,340,458,982,1100,1218,1336] if not PH else [532,579,626,673,767,814,861,908]
def layer(top,base,n,lo,hi,wlo,whi,col,d0,seed,puff=6.5,wm=None):
    q=np.random.default_rng(seed); wob=np.interp(x,np.linspace(XA,XB,int(40*KN)),q.normal(0,2.2,int(40*KN))); wt=np.interp(x,np.linspace(XA,XB,int(60*KN)),q.normal(0,2.0,int(60*KN))); n=int(n*KN); M=(GY>top+wt)&(GY<base+wob); xs=np.linspace(XA+14,XB-14,n)+q.normal(0,((XB-XA)/n)*.28,n)
    for cx in xs:
        L=q.uniform(lo,hi)*(1.0 if q.random()<.75 else .45); w=q.uniform(wlo,whi)/2; yb=base+L; bend=q.normal(0,1.5); c=cx+bend*np.clip((GY-base)/max(L,1),0,1)**2; nw=w*(.74+.10*np.cos((GY-base)/9.)); M|=(np.abs(GX-c)<nw)&(GY>base-8)&(GY<yb); M|=((GX-c)**2+((GY-yb)*.86)**2)<(w*1.14)**2
    if wm is not None: M|=wm
    f=gaussian_filter(M.astype(float),3.0/st); M2=f>.5; ds=distance_transform_edt(M2)*st; h=puff*np.sqrt(np.clip(1-(1-np.clip(ds/9.,0,1))**2,0,1)); h=gaussian_filter(h,.9/st)+.5*gaussian_filter(q.normal(0,1,(ny,nx)),14/st)*14/st*.9
    # snap the outline so it stays smooth
    fy,fx=np.gradient(f,st); g2=fx**2+fy**2+1e-7; out_=(f<.5); mv=np.clip((.5-f)/g2,0,40); sx=np.clip(mv*fx,-1.6*st,1.6*st)*out_; sy=np.clip(mv*fy,-1.6*st,1.6*st)*out_; PX=GX+sx; PY=GY+sy; h=np.where(out_,0,h)
    i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1]; c4=np.stack([f[:-1,:-1],f[:-1,1:],f[1:,1:],f[1:,:-1]]); k=(c4.max(0)>.5)&(c4.min(0)>.12); F=np.stack([i,i+1,i+nx+1,i+nx],-1)[k]; V=np.stack([X(PX),-(d0+h)/U,Z(PY)],-1).reshape(-1,3); m=mat('wax%d'%seed,lin(col),.30,spec=.5,coat=.35,coat_rough=.15,sss=.35,sss_r=(.5,.7,1.),sss_s=.07); mesh('wax%d'%seed,V,F,m); return M2
Ca=('#BFD8FF','#4F86FF','#1E4BD0') if not LA else ('#D9C2FF','#8E62F0','#45209E')
foot=np.zeros_like(GX,bool)
for c in cand+[720]: foot|=((GX-c)/34.)**2+((GY-163)/15.)**2<1
layer(160,178,30,13,33,8,14,Ca[0],0,1,6.0); layer(158,172,26,8,25,9,15,Ca[1],6,2,6.5); layer(155,164,22,5,17,10,17,Ca[2],12.5,3,7.0,foot)
def candle(cx,y0,y1,r,col,seed):
    q=np.random.default_rng(seed); nv,nu=60,40; t=np.linspace(0,1,nv); a=np.linspace(0,2*np.pi,nu+1)[:-1]; T,Aa=np.meshgrid(t,a,indexing='ij'); rr=r*(1+.03*np.sin(T*22+q.uniform(0,6)))*np.where(T<.035,.35+.65*np.sqrt(np.clip(T/.035,0,1)),1)
    for _ in range(5):
        p=q.uniform(np.pi*1.08,np.pi*1.92); L=q.uniform(.18,.72); w=q.uniform(.24,.36); dd=np.abs(np.angle(np.exp(1j*(Aa-p)))); tp=np.clip((L-T)/.05,0,1)**.5; rr=rr+r*.26*np.exp(-(dd/w)**2)*tp*(1+.9*np.exp(-((T-L+.05)/.035)**2))
    V=np.stack([X(cx+rr*np.cos(Aa)),-7.5/U+rr*np.sin(Aa)/U,Z(y0+(y1-y0)*T)],-1).reshape(-1,3); F=[(i*nu+j,i*nu+(j+1)%nu,(i+1)*nu+(j+1)%nu,(i+1)*nu+j) for i in range(nv-1) for j in range(nu)]; V=np.vstack([V,[[X(cx),-7.5/U,Z(y0+.6)]]]); 
    m=mat('c%d'%seed,lin(col),.34,spec=.45,coat=.25,coat_rough=.2,sss=.45,sss_r=(1,.75,.5),sss_s=.09); mesh('c',V,F,m); V,F,_=tubes(np.array([[[X(cx+.6*math.sin(k)),-7.5/U,Z(y0+2-k*2.2)] for k in range(5)]]),np.full((1,5),.9/U),8); mesh('wick',V,F,mat('w',(.02,.015,.01),.9))
cc=('#F7F0DF','#7FB0FF') if not LA else ('#F7F0DF','#C39BFF')
TY,TS=(70,36) if not PH else (57,37)
for i,c in enumerate(cand): candle(c,TY,166,8.2 if not PH else 7.2,cc[i%2],40+i)
candle(720,TS,166,8.8 if not PH else 7.8,cc[0],60)
def pt(px,py,e,col,d=-22,r=.05):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); bpy.context.scene.collection.objects.link(o); o.location=(X(px),d/U,Z(py))
for c in cand: pt(c,TY-14,1.5,(1,.66,.32),-26); pt(c,TY-12,.35,(1,.7,.35),-9,.03)
pt(720,TS-14,1.5,(1,.66,.32),-26); pt(720,TS-12,.35,(1,.7,.35),-9,.03); area((-4,-9,4),(8,3),210,(.86,.92,1),(0,0,-1.6)); area((5,-9,2),(5,2),110,(1,.94,.86),(0,0,-1.5)); world((.62,.72,1),.62); render()

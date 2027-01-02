import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
rng=np.random.default_rng(9); sc=start(); red,white,blue=lin('#C4162A'),lin('#F4EFE4'),lin('#1C2F6B')
# pleated half fans, side by side; the middle one sits under the name
R=cfg.get('r',43.); step=2*R-1.5; y0=cfg.get('y0',167.); n=15; cl=mat('cl',rough=.72,vcol='col',sheen=.25,spec=.3); V=[];F=[];C=[];nn=0; cx=W/2-step*10
k=0
while cx<W+R*1.2:
    np_=n*2; sub=6; th=np.linspace(0,np.pi,np_*sub+1); rr=np.array([5,11,17.5,17.6,23,29.5,29.6,36,R-1.0,R]); TH,RR=np.meshgrid(th,rr,indexing='ij'); ph=TH/np.pi*np_; tri=np.abs(((ph)%2)-1); amp=(.8+5.6*(RR/R))*(1+.10*np.sin(ph*1.7+k)); dep=(k%2)*2.2+1.5+amp*tri**1.15-1.2*(1-tri)*(RR/R); w=1+.012*np.sin(ph*np.pi+.5)
    px=cx-np.cos(TH)*RR*w+rng.normal(0,.10,TH.shape); py=y0+np.sin(TH)*RR*w*1.0+1.2*(RR/R)*(tri-.5); V.append(np.stack([X(px),-dep/U,Z(py)],-1).reshape(-1,3)); c=np.where((RR<17.55)[...,None],blue,np.where((RR<29.55)[...,None],white,red))*(1+.05*(tri[...,None]-.5)); C.append(c.reshape(-1,3)); a,b=TH.shape; i=(np.arange((a-1)*b).reshape(a-1,b)[:,:-1]); F.append(np.stack([i,i+1,i+b+1,i+b],-1).reshape(-1,4)+nn); nn+=a*b; cx+=step; k+=1
o=mesh('fans',np.concatenate(V),np.concatenate(F),cl,np.concatenate(C)); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.006
# gold buttons and a cord along the top
au=mat('gold',lin('#E3A93C'),.25,1.); cx=W/2-step*10; pts=[]
while cx<W+R: pts.append((cx,y0+1)); cx+=step
domes(pts,5.6,au,9,.6); xs=np.linspace(-20,W+20,1500)
for of in (0,np.pi):
    th=np.linspace(0,1500,1500)+of; P=np.stack([X(xs),-(7+1.5*np.cos(th))/U,Z(y0-1.5+1.9*np.sin(th))],-1)[None]; Vv,Ff,_=tubes(P,np.full((1,1500),2.1/U),8); mesh('cord',Vv,Ff,au)
sun((.45,.62,-.62),3.2,(1,.96,.88),3); area((-5,-8,4),(6,3),60,(.9,.95,1),(0,0,-1)); world((.85,.90,1),.50); render()

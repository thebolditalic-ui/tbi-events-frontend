import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
rng=np.random.default_rng(21); sc=start()
LA=cfg.get('city')=='la'
body,dark,gold,fur1,fur2=(('#C81624','#7A0A14','#F2B632','#FFB515','#FFDC57') if not LA else ('#5A2AA8','#2E1266','#F2B632','#F3B43A','#FFEBB0'))
pal=mat('seq',lin(body),.20,1.0,vcol='col'); au=mat('gold',lin(gold),.24,1.); 
# sequin scales, overlapping like a fish, each rimmed in gold
SV=[];SF=[];SC=[];n0=0; A=np.linspace(0,2*np.pi,9)[:-1]
def disc(x,y,d,r,tx,ty,col):
    global n0
    c,s=np.cos(A),np.sin(A); px=np.r_[0,r*c]; py=np.r_[0,r*s]; h=np.r_[.55,0*c]; dep=d+h+px*tx+py*ty; SV.append(np.stack([X(x+px),-dep/U,Z(y+py)],-1)); SC.append(np.tile(col,(9,1))); SF.append(np.array([(0,i+1,(i+1)%8+1) for i in range(8)])+n0); n0+=9
sw,sh,row=90.,58.,40.
rowsY=[-40+row*i for i in range(6)]
tub=[]
for ri,y0 in enumerate(rowsY):
    for k in range(-1,int(W/sw)+2):
        cx=k*sw+(ri%2)*sw/2; base=(len(rowsY)-1-ri)*4.2
        f=lambda px,py:(np.hypot(px/(sw/2),np.maximum(py,0)/(sh)))  # 1 at the rim
        for gy in np.arange(-40,sh,4.3):
            for gx in np.arange(-sw/2,sw/2,4.7):
                x=gx+(int(gy/4.3)%2)*2.3+rng.normal(0,.35); y=gy+rng.normal(0,.35); q=f(x,y)
                if y0+y>185: continue
                if q>.985: continue
                d=base+13*(1-q**2.2)+ (y/sh)*4; t=rng.normal(0,.20,2); g=.86<q<.985; g2=.60<q<.68
                col=lin(gold) if (g or g2) and y>0 else (lin(body)*(1-.38*(q<.60 or y<0))*rng.uniform(.75,1.25) if True else 0); disc(cx+x,y0+y,d+rng.uniform(0,.5),3.1,t[0]-.12*x/(sw/2),t[1]+.25,np.clip(col,0,1))
        if ri==5: continue
        t=np.linspace(0,np.pi,40); P=np.stack([X(cx+np.cos(t)*sw/2*.985),-(np.full(40,base+2.6+1.4))/U,Z(y0+np.sin(t)*sh*.985)],-1); tub.append(P)
mesh('sequins',np.concatenate(SV),np.concatenate(SF),pal,np.concatenate(SC),smooth=False)
V,F,_=tubes(np.array(tub),np.full((len(tub),40),1.7/U),8,cap=False); mesh('braid',V,F,bump(au,160,.5,.01))
bk=mat('bk',lin(dark),.8); mesh('bk',[[X(-60),.10,Z(-20)],[X(W+60),.10,Z(-20)],[X(W+60),.10,Z(189)],[X(-60),.10,Z(189)]],[[0,1,2,3]],bk)
# the fur trim along the bottom: three thick layers, combed down, a little wild
fm=mat('fur',rough=.55,vcol='col',sheen=.5,spec=.35)
def fur(n,y0,y1,len0,len1,d0,d1,c0,c1,seed,rad=(.34,.62),spread=.34,clump=9.,curl=3.2):
    g=np.random.default_rng(seed); m=14; t=np.linspace(0,1,m); x=g.uniform(-30,W+30,n); y=g.uniform(y0,y1,n); cx=np.round(x/clump+g.normal(0,.18,n))*clump; gc=lambda s:np.random.default_rng(seed*7+s).normal(0,1,int((W+200)/clump)+40)[(cx/clump+15).astype(int)]
    L=g.uniform(len0,len1,n)*(1+.16*gc(1)); ang=spread*gc(2)+g.normal(0,.16,n); pull=(cx+gc(3)*3-x)*.62
    dx=pull[:,None]*t**1.1+np.sin(ang)[:,None]*L[:,None]*t+curl*np.sin(t*(3.1+gc(4)[:,None]*.5)+gc(5)[:,None])*t; dy=np.cos(ang)[:,None]*L[:,None]*(t-.05*t**2); dp=(g.uniform(d0,d1,n))[:,None]+11*np.sin(np.pi*np.clip(t*.9,0,1))*(.7+.3*gc(6)[:,None])
    P=np.stack([X(x[:,None]+dx),-dp/U,Z(y[:,None]+dy)],-1); k=np.clip(t[None]*1.05+g.normal(0,.12,n)[:,None],0,1)[...,None]; col=(lin(c0)+(lin(c1)-lin(c0))*k)*(1+g.normal(0,.10,n))[:,None,None]; hair('fur%d'%seed,P,(g.uniform(*rad,n)/U)[:,None]*(1-.55*t),fm,np.clip(col,0,1))
c0='#DE6F0C' if not LA else '#B9691F'
fur(20000,177,189,18,27,8,13,c0,fur1,1,(.28,.5)); fur(20000,174,184,18,28,14,21,'#F08A0E',fur1,2,(.28,.5)); fur(14000,172,179,15,26,20,27,fur1,fur2,3,(.26,.46))
# gold braid and pom-poms where the fur is sewn on
def ball(x,y,r,d,col,n=2600,seed=0):
    g=np.random.default_rng(seed); v=g.normal(0,1,(n,3)); v/=np.linalg.norm(v,axis=1,keepdims=True); v[:,2]=np.abs(v[:,2]); t=np.linspace(.15,1,5); P=np.stack([X(x+v[:,:1]*r*t),-(d+v[:,2:3]*r*t)/U,Z(y+v[:,1:2]*r*t+.9*t**2)],-1); P+=g.normal(0,.006,P.shape)*t[None,:,None]; c=lin(col)*(.55+.6*t)[None,:,None]*(1+g.normal(0,.12,n))[:,None,None]; hair('pom',P,np.full((n,5),.50/U)*(1-.3*t),fm,np.clip(c,0,1))
for i,x in enumerate(np.arange(45,W,90)):
    ball(x,177,10.0,25,('#E0182B' if not LA else '#7B3FD6'),seed=i)
    V,F=dome(x,177,4.,None,36,.9); mesh('bell',V,F,au)
P=np.stack([X(np.linspace(-20,W+20,1200)),np.full(1200,-25/U),Z(172+.5*np.sin(np.linspace(0,500,1200)))],-1)
for o in (-2.6,2.6):
    Q=P.copy(); th=np.linspace(0,1100,1200)+(0 if o<0 else np.pi); Q[:,2]+=1.9*np.sin(th)/U; Q[:,1]-=1.5*np.cos(th)/U; V,F,_=tubes(Q[None],np.full((1,1200),2.0/U),8); mesh('cord',V,F,au)

sys.path.insert(0,'/home/claude/work/art'); import env as E; g=E.make(floor=(.5,.1,.06),left=(1,.97,.92),right=(1,.88,.78),top=(1,.97,.92),base=(.20,.13,.11),key=.75); world(env=g,power=.85)
sun((.45,.72,-.60),2.4,(1,.95,.85),4); area((-5,-8,4),(6,3),80,(1,.96,.9),(0,0,-1))
render()

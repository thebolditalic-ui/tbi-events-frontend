import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
rng=np.random.default_rng(17); sc=start()
nr,ns=12,11; r=np.linspace(0.02,1,nr); s_=np.linspace(-1,1,ns); R,S=np.meshgrid(r,s_,indexing='ij'); A=np.abs(S)
hw=.54*R**.78*(1-R**7*.50); lu=R*(.87+.19*A*(1.75-A)); lv=S*hw; fold=.24*A*hw
mark=np.exp(-((R-(.50+.13*A))/.050)**2)*(1-.15*A); vein=.5+.5*np.cos((A*6.0-R*5.2)*2.4); rim=np.clip((A-.86)/.14,0,1)+np.clip((R-.95)/.05,0,1)
quad=np.array([(i*ns+j,i*ns+j+1,(i+1)*ns+j+1,(i+1)*ns+j) for i in range(nr-1) for j in range(ns-1)])
VV=[];FF=[];CC=[]; cnt=0
def clover(x,y,size,d,rot,leaves=3,tint=1.,hue=0.,tilt=(0,0)):
    global cnt
    for k in range(leaves):
        a=rot+k*2*np.pi/leaves+rng.normal(0,.10 if leaves==3 else .03); sz=size*rng.uniform(.92,1.06); cup=rng.uniform(.02,.20); u=lu*sz; v=lv*sz; h=fold*sz+(-cup*R**2+.10*R)*sz+rng.normal(0,.02)*sz*S
        ca,sa=math.cos(a),math.sin(a); px=x+u*ca-v*sa; py=y+u*sa+v*ca; dep=d+h+(px-x)*tilt[0]+(py-y)*tilt[1]+rng.uniform(0,1.2)
        g1,g2=lin('#1F7A2E'),lin('#4FB04A'); pale=lin('#BFE39A'); m=np.clip(.35+.55*R+.08*vein+rng.normal(0,.08)+hue,0,1)[...,None]; c=(g1+(g2-g1)*m)*(1-.16*rim[...,None]); c=c+(pale-c)*(mark*rng.uniform(.45,.9))[...,None]; c=c*tint*(1+rng.normal(0,.05))
        VV.append(np.stack([X(px),-dep/U,Z(py)],-1).reshape(-1,3)); CC.append(np.clip(c,0,1).reshape(-1,3)); FF.append(quad+cnt); cnt+=nr*ns
four=(1046,112) if not cfg.get('phone') else (866,34)
for layer,(d0,d1,step,tint,lo) in enumerate(((-34,-24,27,.38,172),(-20,-8,27,.66,180),(-4,9,29,1.,183))):
    ys=np.arange(-12,lo+1,step*.80)
    for iy,y0 in enumerate(ys):
        for x0 in np.arange(-30,W+40,step*1.06):
            x=x0+(iy%2)*step*.5+rng.normal(0,step*.20); y=y0+rng.normal(0,step*.17); 
            if layer==2 and math.hypot(x-four[0],y-four[1])<27: continue
            if y>lo-8: y=lo+rng.uniform(-9,4)
            clover(x,y,rng.uniform(17.5,25.5),rng.uniform(d0,d1),rng.uniform(0,6.28),tint=tint,hue=rng.normal(0,.10),tilt=(rng.normal(0,.13),rng.normal(-.05,.13)))
clover(four[0],four[1],25,13,.62,4,1.18,.22,(.0,-.08))
lf=mat('leaf',rough=.46,vcol='col',spec=.42,sheen=.10,sss=.10,sss_r=(.3,1,.1),sss_s=.06); mesh('clover',np.concatenate(VV),np.concatenate(FF),lf,np.concatenate(CC))
bk=mat('bk',lin('#06200d'),1); mesh('bk',[[X(-60),.42,Z(-20)],[X(W+60),.42,Z(-20)],[X(W+60),.42,Z(170)],[X(-60),.42,Z(170)]],[[0,1,2,3]],bk)
# a few white blossoms, small, so it reads as a real patch
bl=mat('bl',rough=.7,vcol='col',sheen=.2); BV=[];BF=[];BC=[];n0=0
for bx,by in (((118,70),(418,150),(498,34),(968,44),(1222,86),(1372,160),(266,24)) if not cfg.get('phone') else ((452,30),(560,150),(978,152),(1040,60),(400,96))):
    for i in range(46):
        t=math.acos(1-1.25*(i+.5)/46); ph=i*2.39996; rr=8.6; cx,cy,cz=bx+rr*math.sin(t)*math.cos(ph),by+rr*math.sin(t)*math.sin(ph),18+rr*math.cos(t)
        L=6.4; dv=np.array([math.sin(t)*math.cos(ph),math.sin(t)*math.sin(ph),math.cos(t)]); pts=[np.array([cx,cy,cz])+dv*q*L for q in (-.3,.2,.7,1.)]; rad=[1.0,1.5,1.25,.25]; w=np.stack([lin('#E9A9B4'),lin('#F4D9D6'),lin('#FFFDF6'),lin('#FFFFFF')])
        P=np.array([[X(p[0]),-p[2]/U,Z(p[1])] for p in pts])[None]; v,f,c=tubes(P,np.array(rad)[None]/U,6,1,w[None],cap=False); BV.append(v);BF.append(f+n0);BC.append(c);n0+=len(v)
mesh('blossom',np.concatenate(BV),np.concatenate(BF),bl,np.concatenate(BC))
sun((.55,.62,-.60),3.1,(1,.97,.86),3); area((-5,-8,4),(6,3),60,(.85,.95,1),(0,0,-1)); world((.78,.90,1),.50)
render()

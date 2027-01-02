import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
rng=np.random.default_rng(5); sc=start()
# eight tiers of feathers in the order of Gilbert Baker's first flag, 1978: hot pink, red, orange, yellow, green, turquoise, indigo, violet
cols=['#FF4FA8','#EE1126','#FF6F00','#FFCC00','#009B3A','#00B8C4','#3526B0','#9A12AE']
if cfg.get('city')=='la': cols=cols
fm=mat('f',rough=.62,vcol='col',sheen=.7,spec=.3); step=24.3; y00=-15
for ti,hexv in enumerate(cols):
    last=ti==7; base=lin(hexv); d0=4+(7-ti)*4.5; nf=int((W+60)/9.4); nb=235
    for lay in range(2 if not last else 3):
        g=np.random.default_rng(100*ti+lay); n=nf; x0=-30+np.arange(n)*9.4+g.normal(0,2.4,n)+lay*3.3; y0=y00+ti*step+g.normal(0,2.2,n)-lay*3.4; L=g.uniform(33,42,n)*(1.22 if last else 1.)*(1-.05*lay); ang=g.normal(0,.17,n); cv=g.normal(0,5.,n)
        u=g.uniform(.02,1,(n,nb)); side=np.where(g.random((n,nb))<.5,-1.,1.); sx=x0[:,None]+np.sin(ang)[:,None]*L[:,None]*u+cv[:,None]*u**2; sy=y0[:,None]+np.cos(ang)[:,None]*L[:,None]*u; sd=d0+lay*2.6+g.uniform(0,1.4,(n,1))+9*np.sin(np.pi*np.clip(u*.82,0,1))
        bl=(6.5+13.0*np.sin(np.pi*np.clip(u*.86+.10,0,1)))*g.uniform(.7,1.25,(n,nb)); m=7; t=np.linspace(0,1,m); a=ang[:,None]+side*(.98-.40*u+g.normal(0,.17,(n,nb))); curl=g.normal(0,.5,(n,nb))-side*.35
        aa=a[...,None]+curl[...,None]*t; seg=bl[...,None]/(m-1); px=sx[...,None]+np.concatenate([np.zeros((n,nb,1)),np.cumsum(np.sin(aa[...,1:])*seg,-1)],-1); py=sy[...,None]+np.concatenate([np.zeros((n,nb,1)),np.cumsum(np.cos(aa[...,1:])*seg,-1)],-1)+3.0*t**2; pd=sd[...,None]+(g.uniform(-.5,3.2,(n,nb))[...,None])*t
        P=np.stack([X(px),-pd/U,Z(py)],-1).reshape(-1,m,3); k=(.66+.58*t[None,None]+.34*u[...,None]-.10)*(1+g.normal(0,.13,(n,1,1)))*(1+g.normal(0,.07,(n,nb,1))); col=np.clip(base*k[...,None]+ (k[...,None]>1.05)*.05,0,1).reshape(-1,m,3)
        hair(f't{ti}_{lay}',P,np.tile((.185-.10*t)/U,(n*nb,1)),fm,col)
        q=np.linspace(0,.96,9); S=np.stack([X(x0[:,None]+np.sin(ang)[:,None]*L[:,None]*q+cv[:,None]*q**2),-(d0+lay*2.6+1.0+9*np.sin(np.pi*np.clip(q*.82,0,1))+0*x0[:,None])/U,Z(y0[:,None]+np.cos(ang)[:,None]*L[:,None]*q)],-1); hair(f's{ti}_{lay}',S,np.tile((.62-.42*q)/U,(n,1)),fm,np.tile(np.clip(base*1.25+.06,0,1),(n,9,1)))
for ti,hexv in enumerate(cols):
    y=y00+ti*step; m=mat('b%d'%ti,lin(hexv)*.34,1); mesh('bk',[[X(-60),.03-(7-ti)*.045,Z(y-6)],[X(W+60),.03-(7-ti)*.045,Z(y-6)],[X(W+60),.03-(7-ti)*.045,Z(y+(22 if ti<7 else 17))],[X(-60),.03-(7-ti)*.045,Z(y+(22 if ti<7 else 17))]],[[0,1,2,3]],m)
sun((.42,.70,-.68),3.5,(1,.97,.93),4); area((-5,-8,4),(6,3),75,(1,1,1),(0,0,-1)); world((.95,.96,1),.72)
render()

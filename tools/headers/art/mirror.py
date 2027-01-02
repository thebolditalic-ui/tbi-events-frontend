# a mirror ball up close, its last tiles hanging on strands
import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
from scipy.ndimage import gaussian_filter
LA=cfg.get('city')=='la'; sc=start(); g=np.random.default_rng(77)
m=mat('mir',(.93,.94,.96) if not LA else (1.,.79,.40),.035,1.); dk=mat('dk',(.012,.010,.016),.8)
V=[];F=[];n0=0
def tile(cx,cy,w,h,d,nx_,nz_,bev=.9,th=2.2):
    # a little square of glass with a cut edge, turned to face (nx_,nz_)
    global n0
    n=np.array([nx_,-1.,nz_]); n/=np.linalg.norm(n); r=np.cross([0,0,1.],n); r=-r/np.linalg.norm(r); u=np.cross(n,r); u=u if u[2]>0 else -u; c=np.array([X(cx),-d/U,Z(cy)])
    for (a,b,q) in ((w/2,h/2,0),(w/2,h/2,th-.7),(w/2-bev,h/2-bev,th)):
        for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1)): V.append(c+(r*sx*a+u*sy*b+n*q)/U)
    o=n0; F.extend([(o+8,o+9,o+10,o+11)]+[(o+4+i,o+4+(i+1)%4,o+8+(i+1)%4,o+8+i) for i in range(4)]+[(o+i,o+(i+1)%4,o+4+(i+1)%4,o+4+i) for i in range(4)]); n0+=12
tw=18.6; rows=10; cols=int(W/tw)+4; lat=np.linspace(.62,-.30,rows)
for r in range(rows):
    y=.4+r*tw-5; off=(r%2)*0
    for c in range(cols):
        x=W/2+(c-cols/2+.5)*tw+off; lon=(x-W/2)/(W/2)*.50; j=g.normal(0,.060,2); tile(x+g.normal(0,.25),y+g.normal(0,.25),tw-1.4,tw-1.4,2+g.normal(0,.25),math.sin(lon)+j[0],math.sin(lat[r])*.75+j[1])
last=.4+(rows-1)*tw-5+tw/2
mesh('bk',[[X(-60),.02,Z(-20)],[X(W+60),.02,Z(-20)],[X(W+60),.02,Z(last)],[X(-60),.02,Z(last)]],[[0,1,2,3]],dk)
# the strands
s=7.5; ns=156; pitch=W/ns; wires=[]   # thirteen scallops of twelve strands each
for k in range(ns):
    x=(k+.5)*pitch; cnt=int(round(1.6+2.6*math.sin(math.pi*((k%12)+.5)/12))); sw=g.normal(0,.006)
    for i in range(cnt): y=last+2.2+(i+.5)*(s+1.5); tile(x+sw*(y-last)*6,y+g.normal(0,.15),s,s,3+g.normal(0,.3),math.sin(g.uniform(-.75,.75)),g.normal(.05,.15),.5,1.5)
    wires.append([[X(x),-.02,Z(last-3)],[X(x+sw*cnt*40),-.02,Z(last+2+cnt*(s+1.5))]])
VV,FF,_=tubes(np.array(wires),np.full((ns,2),.35/U),5); mesh('wire',VV,FF,mat('wr',(.5,.5,.52),.3,1.)); mesh('tiles',np.array(V),np.array(F),m,smooth=False)
# the room it reflects: patches of dark and light, a wash of color, a lot of small spotlights
h_,w_=768,1536; yy,xx=np.mgrid[0:h_,0:w_]; q=np.random.default_rng(5); N=lambda sd,k:(lambda z:z/z.std())(gaussian_filter(np.random.default_rng(k).normal(0,1,(h_,w_)),sd,mode=('nearest','wrap')))
cols_=[(1,.80,.50),(1,.93,.82),(1,.22,.55),(.25,.62,1),(.62,.28,1),(1,.55,.18)] if not LA else [(1,.74,.34),(1,.90,.70),(1,.42,.20),(1,.25,.50),(.55,.25,1),(1,.62,.22)]
lum=.105*np.exp(1.15*N(46,1)+1.0*N(16,2)); hue=np.clip(.5+.30*N(70,3),0,1)[...,None]; c0,c1=(np.array([.70,.80,1.]),np.array([1.,.70,.86])) if not LA else (np.array([1.,.80,.50]),np.array([1.,.62,.62])); E_=(lum[...,None]*(c0*(1-hue)+c1*hue)).astype(np.float32)
for i in range(170):
    cx,cy=q.uniform(0,w_),h_*(.5+q.normal(0,.20)); rx,ry=q.uniform(5,22),q.uniform(5,20); p=q.uniform(1.,5.)*(1 if i%5 else 2.4); c=np.array(cols_[q.choice(6,p=[.24,.28,.15,.14,.10,.09])]); dx=np.minimum(np.abs(xx-cx),w_-np.abs(xx-cx)); E_+=((1.2-np.hypot(dx/rx,(yy-cy)/ry))>.3)[...,None]*c*p*.80
E_=gaussian_filter(E_,(2.2,2.2,0)); world(env=E_,power=float(cfg.get('pw',1.0))); area((-3,-9,4),(3,3),60,(1,.95,.9),(0,0,-1)); render()

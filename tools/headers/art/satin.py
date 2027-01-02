# draped satin: soft folds falling on a slant, lit like a shop window
import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
sys.path.insert(0,'/home/claude/work/art'); import env as E
from scipy.ndimage import gaussian_filter,zoom
sc=start(); rng=np.random.default_rng(int(cfg.get('seed',4))); st=2.; x=np.arange(-40,W+40+st,st); y=np.arange(-30,float(cfg.get('bottom',190))+st,st); GX,GY=np.meshgrid(x,y); h=np.zeros_like(GX)
def n2(cx,cy,seed):
    g=np.random.default_rng(seed); ny,nx=int((y[-1]-y[0])/cy)+5,int((x[-1]-x[0])/cx)+5; z=zoom(g.normal(0,1,(ny,nx)),(len(y)*1.4/(ny-3),len(x)*1.05/(nx-3)),order=3)[:len(y),:len(x)]; return z/np.std(z)
wp=n2(260,120,1)*26+n2(110,70,2)*8; u=(GX*.80+GY*1.15+wp)
def ridge(t,sharp): s=.5+.5*np.sin(t); return s**sharp
h+=17*ridge(u/47.,1.7)*(.55+.45*n2(300,140,3).clip(-1,1)); h+=8*ridge(u/21.+1.7*n2(200,110,4),1.5)*(.5+.5*n2(220,120,5).clip(-1,1)); h+=3.2*ridge(u/10.5+2*n2(150,90,6),1.4)*(.4+.6*n2(160,100,7).clip(0,1)); h+=6*n2(330,160,8)
h=gaussian_filter(h*1.55,1.3); V=np.stack([X(GX),-h/U,Z(GY)],-1).reshape(-1,3); ny,nx=GX.shape; i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1]; F=np.stack([i,i+1,i+nx+1,i+nx],-1).reshape(-1,4)
m=mat('satin',lin(cfg.get('col','#B80A26')),.33,metal=.62,spec=.6,aniso=.35); bump(m,260,.05,.004,2,(1,1,1)); mesh('s',V,F,m)
g=E.make(floor=(.30,.05,.06),left=(1,.98,.96),right=(1,.90,.90),top=(1,.98,.96),base=(.13,.09,.10),key=.60); g=gaussian_filter(g,(16,22,0),mode=('nearest','wrap','nearest')); world(env=g,power=1.0); area((-6,-6,5),(5,5),240,(1,.97,.95),(-1,0,-1)); area((6,-7,3),(3,5),90,(1,.86,.88),(2,0,-1)); render()

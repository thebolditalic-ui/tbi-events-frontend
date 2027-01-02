# pumpkin pie: smooth custard, pastry leaves, and a crimped crust for the edge
import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom
from PIL import Image,ImageDraw
LA=cfg.get('city')=='la'; sc=start(); st=.8; x=np.arange(-30,W+30,st); y=np.arange(-20,222,st); GX,GY=np.meshgrid(x,y); ny,nx=GX.shape; g=np.random.default_rng(6)
def nz(cx,cy,seed,oct=4):
    q=np.random.default_rng(seed); o=np.zeros((ny,nx)); a=1.
    for i in range(oct):
        ky,kx=int(242/cy*2**i)+4,int(1500/cx*2**i)+4; z=zoom(q.normal(0,1,(ky,kx)),((ny+6)/(ky-3),(nx+6)/(kx-3)),order=3)[:ny,:nx]; o+=a*z; a*=.55
    return o/o.std()
cust=(lin('#A8430F'),lin('#D2691B'),lin('#5F1F06')) if not LA else (lin('#4B1C6B'),lin('#7A3AA6'),lin('#260A3C'))
n1,n2,n3=nz(190,80,1),nz(34,26,2),nz(7,7,3); h=1.2*n1+.22*n2; c=cust[0]+(cust[1]-cust[0])*np.clip(.45+.22*n1+.12*n2,0,1)[...,None]
# little baked freckles and a darker ring near the crust
fre=np.clip(nz(5,5,8,2)-1.55,0,1)*.8; c=c*(1-.5*np.clip(fre,0,1))[...,None]; ring=np.exp(-((GY-168)/20)**2); c=c*(1-.42*ring)[...,None]+cust[2]*(.42*ring)[...,None]
# crust: a rolled rim, pinched on a slant
q=(GY-170)/35.; per=31.; ph=2*np.pi*(GX+13*q+1.6*nz(120,300,11,2))/per; fl=.5+.5*np.cos(ph); fl=fl**.72; outer=170+34+4.6*(fl*2-1)+1.1*nz(40,300,12,2); inner=170-2.6*(fl*2-1)+.9*nz(50,300,13,2); u=np.clip((GY-inner)/(outer-inner),0,1); dome_=np.clip(1-np.abs(2*u-1)**2.5,0,1)**.5; hc=dome_*(11.5+8.5*fl)+1.0*nz(13,10,14,3)*dome_*.55+.35*n3*dome_; cm=(GY>inner)
gold,brown,pale=lin('#D98F3E'),lin('#8A4A17'),lin('#F0C987'); bake=np.clip(.12+.62*fl*dome_+.16*nz(22,16,15,4)+.10*n3-.25*(u<.12),0,1); cc=np.where(bake[...,None]<.45,pale+(gold-pale)*(bake[...,None]/.45),gold+(brown-gold)*((bake[...,None]-.45)/.55)**1.1)
H=np.where(cm,np.maximum(h+1.,hc+1.5),h-2.2*np.exp(-np.clip(inner-GY,0,99)/3.)); C=np.where(cm[...,None],cc,c)
# pastry cut-outs laid on the custard
K=4; im=Image.new('L',(int(1500*K),int(242*K)),0); vi=Image.new('L',im.size,0); d=ImageDraw.Draw(im); dv=ImageDraw.Draw(vi); T=lambda px,py:((px+30)*K,(py+20)*K)
def oak(cx,cy,L,a):
    ca,sa=math.cos(a),math.sin(a); R=lambda s,v:T(cx+s*ca-v*sa,cy+s*sa+v*ca); up=[];dn=[]
    for s in np.linspace(0,1,90): w=(.34*math.sin(math.pi*min(1,s*.93+.05))**.8)*(1+.42*math.sin(s*math.pi*2*3.6-1.2))*L; up.append(R((s-.5)*L,-w)); dn.append(R((s-.5)*L,w))
    d.polygon(up+dn[::-1],fill=255); d.line([R(-.50*L,0),R(-.72*L,.02*L)],fill=255,width=int(3.4*K)); dv.line([R(-.55*L,0),R(.44*L,0)],fill=255,width=int(1.5*K))
    for s in (-.26,-.06,.14,.30):
        for sg in(-1,1): dv.line([R(s*L,0),R((s+.13)*L,sg*.25*L*(1.05-abs(s)))],fill=255,width=int(1.05*K))
def maple(cx,cy,L,a):
    P=[]; spec=[(0,1.),(16,.50),(27,.60),(38,.50),(52,.92),(63,.58),(74,.50),(88,.66),(104,.70),(122,.42),(150,.40),(172,.16)]
    for s in(1,-1):
        for an,r in (spec if s==1 else spec[::-1]): t=a-math.pi/2+s*math.radians(an); P.append(T(cx+math.cos(t)*r*L*.62,cy+math.sin(t)*r*L*.62))
    d.polygon(P,fill=255); t=a+math.pi/2; d.line([T(cx,cy),T(cx+math.cos(t)*L*.62,cy+math.sin(t)*L*.62)],fill=255,width=int(3.4*K))
    for an,r in ((0,.50),(52,.46),(-52,.46),(100,.34),(-100,.34)): t=a-math.pi/2+math.radians(an); dv.line([T(cx,cy+.08*L),T(cx+math.cos(t)*r*L,cy+math.sin(t)*r*L)],fill=255,width=int(1.3*K))
PH=cfg.get('phone')
for a in ((118,62,58,.35),(330,112,52,-.55),(1160,54,56,2.75),(1388,104,50,.9)) if not PH else ((462,30,50,.35),(912,140,40,-.5),(1046,90,48,.9)): oak(*a)
for a in ((222,74,66,-.28),(416,52,48,.5),(1046,104,52,-.45),(1262,76,64,.25)) if not PH else ((396,96,54,-.3),(528,142,40,.5),(976,30,54,.35)): maple(*a)
def rs(i): return np.array(i.resize((int(1500/st),int(242/st)),Image.LANCZOS)).astype(float)[:ny,:nx]/255
def pad(a): o=np.zeros((ny,nx)); o[:a.shape[0],:a.shape[1]]=a; return o
lm=gaussian_filter(pad(rs(im)),1.1); vm=gaussian_filter(pad(rs(vi)),.9); M=lm>.5; ds=distance_transform_edt(M)*st; hl=6.4*(1-np.exp(-ds/2.1))+.5*nz(20,16,21,3); hl=hl-3.0*np.clip(vm*1.6,0,1); bk2=np.clip(.16+.46*np.exp(-ds/2.6)+.15*nz(24,18,22,3)+.10*n3+.25*np.clip(vm*1.5,0,1),0,1)[...,None]; cl=np.where(bk2<.45,pale+(gold-pale)*(bk2/.45),gold+(brown-gold)*((bk2-.45)/.55))
H=np.where(M,np.maximum(h+hl+.6,h),H); C=np.where(M[...,None],cl,C); sk=np.clip(1-distance_transform_edt(~M)*st/3.4,0,1)*(~M)*(~cm); C=C*(1-.38*sk)[...,None]
i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1]; keep=((GY<outer)[:-1,:-1]|(GY<outer)[:-1,1:]); GY2=np.minimum(GY,outer); H=np.where(GY>=outer,1.2,H); F=np.stack([i,i+1,i+nx+1,i+nx],-1)[keep]; V=np.stack([X(GX),-H/U,Z(GY2)],-1).reshape(-1,3)
pa=(cm|M)[:-1,:-1][keep]; m1=mat('custard',rough=.24,vcol='col',spec=.5,coat=.35,coat_rough=.12,sss=.12,sss_r=(1,.35,.1),sss_s=.05); m2=mat('crust',rough=.50,vcol='col',spec=.4,coat=.22,coat_rough=.25); bump(m2,95,.35,.010,6); mesh('pie',V,F,[m1,m2],np.clip(C,0,1).reshape(-1,3),mi=pa.astype(int))
sun((.52,.55,-.66),3.0,(1,.94,.82),3); area((-5,-7,5),(5,4),120,(1,.97,.92),(0,0,-1)); area((5,-8,3),(1.6,5),60,(1,.95,.88),(2,0,-1)); world((1,.93,.85),.42); render()

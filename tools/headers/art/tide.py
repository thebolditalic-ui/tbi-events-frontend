import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
from scipy.spatial import cKDTree
S=2; W,H=1440,236; w,h=W*S,H*S; rng=np.random.default_rng(12)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32)/S
def fbm(cx,cy,oct=5,seed=0,gain=.5):
    g=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1.
    for i in range(oct):
        nx,ny=int(W/cx*2**i)+4,int(H/cy*2**i)+4; z=zoom(g.normal(0,1,(ny,nx)),((h+8*S)/(ny-3),(w+8*S)/(nx-3)),order=3,mode='nearest')[:h,:w] if nx<1500 else gaussian_filter(g.normal(0,1,(h,w)),S*cx/2**i/2.2)*6; o+=a*z[:h,:w]; a*=gain
    return o/np.std(o)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hx=lambda c:np.array([int(c[i:i+2],16) for i in(1,3,5)],np.float32)
# water: long swells running with the shore, smaller chop on top
w1=fbm(260,46,4,1); w2=fbm(60,14,4,2); w3=fbm(15,6,3,3); warp=fbm(150,60,3,4)
swell=np.sin((yy+14*warp+.05*(xx-700))/21.)*.55+.45*w1; hgt=swell*3.2+w2*1.3+w3*.42; gy,gx=np.gradient(gaussian_filter(hgt,S*.5)); sh=np.clip(.5-(gx*1.0+gy*1.55)*S*.55,0,1.25)
t=np.clip(yy/190+.06*w1,0,1)[...,None]; deep,mid,shal=hx('#0B3F4D'),hx('#15707A'),hx('#6CC3BC'); base=np.where(t<.55,deep+(mid-deep)*(t/.55),mid+(shal-mid)*((t-.55)/.45)); col=base*(.62+.62*sh[...,None]); col+=(ss(.86,1.15,sh)*.22)[...,None]*hx('#BFEFE8')
# a thicker, glassy back on the wave that is about to fold
# foam
dwx=fbm(46,40,4,7)*5.5+fbm(150,70,2,8)*9; dwy=fbm(46,34,4,9)*4.2+fbm(170,60,2,10)*7
edge=171+10*np.sin(xx/118+1.1*np.sin(xx/263+1))+6*fbm(130,400,3,21)*.8   # where the white water becomes solid
D=ss(-98,4,yy-edge+8*fbm(80,40,3,22))                                          # 0 clean water .. 1 solid
patch=ss(-.25,1.05,fbm(130,34,3,23)+2.3*(D-.40))
def lace(cell,ax,seed,wall,grow):
    # foam is what's left between round holes; the holes open up as the foam thins out toward the sea
    g=np.random.default_rng(seed); nx,ny=int(W/cell/ax)+6,int(H/cell)+6; px=(np.arange(nx)-2.5+.5*(np.arange(ny)[:,None]%2))*cell*ax+g.uniform(-.36,.36,(ny,nx))*cell*ax; py=(np.arange(ny)-2.5)[:,None]*cell+g.uniform(-.36,.36,(ny,nx))*cell; r=(g.uniform(.30,.60,px.size)*cell).astype(np.float32)
    T=cKDTree(np.c_[px.ravel()/ax,py.ravel()]); d,i=T.query(np.c_[((xx+dwx)/ax).ravel(),(yy+dwy).ravel()],k=4,workers=2); R=r[i]; sd=(R*(1.0+grow*(1-D.ravel()[:,None]))-d); hole=sd.max(1).reshape(h,w); e=(d[:,1]-d[:,0]).reshape(h,w); ww=wall*(.45+1.3*D); return np.maximum(ss(.9,-.7,hole),ss(ww,ww*.35,e)*.85)
L=np.maximum.reduce([lace(25,1.35,31,1.5,.62)*ss(.08,.42,patch),lace(11.5,1.25,32,.9,.50)*ss(.38,.80,patch),lace(5.4,1.15,33,.55,.42)*ss(.60,.97,patch)*.95])
brk=ss(-1.25,.15,fbm(20,13,4,34)+2.4*D-.30); L=L*brk; fizz=ss(.25,.9,lace(2.9,1.1,37,.3,.3)*.9)*ss(.62,.98,patch)*ss(.0,1.2,fbm(26,12,3,35)+1.4*D-.5)*.8
solid=ss(-3,9,yy-edge+7*fbm(20,13,5,36,.6)); foam=np.clip(np.maximum(np.maximum(L,fizz),solid),0,1); foam=gaussian_filter(foam,.42)
shd=gaussian_filter(np.roll(np.roll(foam,int(1.8*S),0),int(1.0*S),1),.9*S); col=col*(1-.50*(shd*(1-foam))[...,None])
# the white water itself: lumps with soft blue shade, fading into the plain white of the menu
lump=fbm(30,15,6,41,.62); ly,lx=np.gradient(gaussian_filter(lump*4.2+foam*2.0,S*.9)); fs=np.clip(.86-(lx+1.35*ly)*S*.30,.42,1.06); fade=ss(180,207,yy+4*fbm(50,20,2,42)); fs=fs*(1-fade)+fade*1.02
fc=np.minimum(hx('#7FB4BC')+(hx('#FFFFFF')-hx('#7FB4BC'))*np.clip((fs-.42)/.5,0,1)[...,None],255); a=foam[...,None]; col=col*(1-a)+fc*a; col=np.where(fade[...,None]>0,col*(1-fade[...,None])+255*fade[...,None],col)
# sun on the water
gl=fbm(1.9,1.0,2,51)*.9+w3*.55+sh*2.2; col+=(ss(3.9,4.7,gl)*(1-foam)*ss(150,30,yy))[...,None]*hx('#D9F5EE')*.75
im=Image.fromarray(np.clip(col,0,255).astype(np.uint8)).convert('RGBA')
# two surfers, from above, and a seal who has seen them
def surfer(cx,cy,ang,board='#F4E3B8',stripe='#D8452E',paddle=True,k=4,s=1.):
    n=int(70*S*k); I=Image.new('RGBA',(n,n),(0,0,0,0)); d=ImageDraw.Draw(I); c=n/2; u=S*k*s
    def el(x,y,a,b,f): d.ellipse((c+(x-a)*u,c+(y-b)*u,c+(x+a)*u,c+(y+b)*u),fill=f)
    pts=[(c+x*u,c+y*u) for x,y in [(17*np.sign(np.cos(t))*abs(np.cos(t))**.92,3.5*np.sign(np.sin(t))*abs(np.sin(t))**1.15) for t in np.linspace(0,6.283,90)]]; d.polygon(pts,fill=board); d.line((c-16*u,c,c+16*u,c),fill=stripe,width=int(1.0*u)); suit='#14181C'
    if paddle: d.line((c-12*u,c-1.2*u,c-3*u,c-.9*u),fill=suit,width=int(2.0*u)); d.line((c-12*u,c+1.2*u,c-3*u,c+.9*u),fill=suit,width=int(2.0*u)); el(-.5,0,5.6,2.6,suit); d.line((c+3.4*u,c-2*u,c+9.5*u,c-5.6*u),fill=suit,width=int(1.7*u)); d.line((c+3.0*u,c+2*u,c-2.8*u,c+6.2*u),fill=suit,width=int(1.7*u)); el(9.9,-5.9,1.0,1.0,'#E2AD88'); el(-3.3,6.6,1.0,1.0,'#E2AD88'); el(6.7,0,2.1,1.9,'#3A2418')
    else: d.line((c-3*u,c-5.6*u,c-1*u,c),fill=suit,width=int(1.9*u)); d.line((c-3*u,c+5.6*u,c-1*u,c),fill=suit,width=int(1.9*u)); el(-3.2,0,2.7,3.6,suit); d.line((c-2.4*u,c-3*u,c+1.6*u,c-1.9*u),fill=suit,width=int(1.5*u)); d.line((c-2.4*u,c+3*u,c+1.6*u,c+1.9*u),fill=suit,width=int(1.5*u)); el(-2.6,0,2.0,1.9,'#C98A3C')
    I=I.rotate(ang,resample=Image.BICUBIC).resize((n//k,n//k),Image.LANCZOS); al=I.split()[3]; sd=Image.new('RGBA',I.size,(4,34,42,0)); sd.putalpha(al.filter(ImageFilter.GaussianBlur(1.6*S)).point(lambda v:int(v*.62))); p=(int((cx+OX)*S-I.width/2),int(cy*S-I.height/2)); im.alpha_composite(sd,(p[0]+int(2.6*S),p[1]+int(3.6*S))); im.alpha_composite(I,p)
import sys
# the last of the foam thins out to nothing, so it sits on the white menu bar or on the cream page just the same
def fadeout(im):
    a=np.array(im).astype(np.float32); hh,ww=a.shape[:2]; g=np.random.default_rng(77); y=np.mgrid[0:hh,0:ww][0]/S
    n=sum(zoom(g.normal(0,1,(int(hh/S/c)+4,int(ww/S/c/1.8)+4)),((hh+8)/(int(hh/S/c)+1),(ww+8)/(int(ww/S/c/1.8)+1)),order=3)[:hh,:ww]*k for c,k in ((46,5.),(20,3.2),(9,2.2),(4,1.1))); e=y+n
    al=1-ss(190,206,e); holes=ss(.2,1.2,zoom(g.normal(0,1,(int(hh/S/5)+4,int(ww/S/8)+4)),((hh+8)/(int(hh/S/5)+1),(ww+8)/(int(ww/S/8)+1)),order=3)[:hh,:ww]+(e-196)/9); al=al*(1-.55*holes*ss(184,200,e)); a[...,3]=255*np.clip(al,0,1)*ss(214,206,y); return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
base=im.copy(); base.save('out/tide_base.png')
A=[(214,54,62,dict(paddle=False)),(1118,70,38,dict(board='#F7F4EA',stripe='#1F7F86')),(1188,38,72,dict(board='#F2B33D',stripe='#FFFFFF',paddle=False))]
OX=0
for a in A: surfer(*a[:3],**a[3])
fadeout(im.crop((0,0,2880,430))).save('out/tide.png')
# big screens: the same water, mirrored past the edges, with a few more people out on the sides
B=np.array(base); k=560*S; im=Image.fromarray(np.concatenate([B[:,:k][:,::-1],B,B[:,-k:][:,::-1]],1),'RGBA'); OX=560
for a in A+[(-196,40,28,dict(board='#F4E3B8',stripe='#1F7F86')),(-430,66,58,dict(board='#F7F4EA',stripe='#D8452E',paddle=False)),(1612,30,24,dict(board='#F4E3B8',stripe='#D8452E')),(1846,62,66,dict(board='#F2B33D',stripe='#1F7F86',paddle=False))]: surfer(*a[:3],**a[3])
fadeout(im.crop((0,0,im.width,430))).save('out/w/tide.png')
# phones: two of them, above the name
im=base.copy(); OX=0
surfer(604,24,62,paddle=False); surfer(912,26,40,'#F2B33D','#FFFFFF'); surfer(404,44,70,'#F7F4EA','#1F7F86',paddle=False); surfer(1040,60,30,'#F4E3B8','#D8452E')
fadeout(im.crop((377*S,0,1063*S,430))).save('out/m/tide.png')

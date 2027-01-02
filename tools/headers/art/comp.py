# puts a header picture behind the real logo, search button and menu, to judge it the way a reader would see it
import sys,json,numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy.ndimage import distance_transform_edt,gaussian_filter,map_coordinates
H='/home/claude/work/'
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def logo(city='sf',script='#FFF3D9',line='#FFCB5E',rim='#26030f',glow=.75,rimw=1.0,w=1080):
    src=H+f'live/img/logo-{city}.png'; im=Image.open(src).convert('RGBA'); a=np.array(im).astype(float); h0,w0=a.shape[:2]; al=a[...,3]/255; L=a[...,:3].mean(2)/255; ink=np.clip(1-L,0,1)*al; yy=np.arange(h0)[:,None]; sp=402
    s=np.clip((np.where(yy<sp,ink,0)-.12)/.76,0,1); c=np.where(yy>=sp,al,0); k=w/w0; rs=lambda m:np.array(Image.fromarray((m*255).clip(0,255).astype(np.uint8)).resize((w,int(h0*k)),Image.LANCZOS)).astype(float)/255
    S,C,A=rs(s),rs(c),rs(np.where(yy<sp,al,0)); g=lambda m,r:np.clip(r+.5-distance_transform_edt(m<.5),0,1); R=np.maximum(np.maximum(A,g(S,12*k*rimw)) if rimw else S*0,g(C,10.5*k*rimw) if rimw else C*0); G=np.clip(gaussian_filter(R,9)*glow,0,1)
    o=np.zeros((*S.shape,4)); rc=hexc(rim); alpha=np.maximum(R,G*.8); col=np.broadcast_to(rc,(*S.shape,3)).copy(); col=col*(1-S[...,None])+hexc(script)*S[...,None]; col=col*(1-C[...,None])+hexc(line)*C[...,None]; o[...,:3]=col; o[...,3]=np.maximum(alpha,np.maximum(S,C))*255
    return Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBA')
def shadow(im,dy=5,blur=5,op=.28,col=(30,14,10)):
    a=np.array(im)[...,3].astype(float)/255; k=im.width/1440; s=gaussian_filter(np.roll(a,int(dy*k),0),blur*k)*op; s[:int(dy*k)]=0; o=np.zeros((*a.shape,4)); o[...,:3]=col; o[...,3]=s*255; b=Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBA'); b.alpha_composite(im); return b
def page(art,out=None,y=0,bar=150,logo_im=None,city='sf',pool=None,sh=True,scale=1,search=True):
    im=art if isinstance(art,Image.Image) else Image.open(art).convert('RGBA'); w=1440*scale; im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    if sh: im=shadow(im,**(sh if isinstance(sh,dict) else {}))
    P=Image.new('RGBA',(w,305*scale),'#FFF6E6'); P.paste((255,255,255,255),(0,bar*scale,w,305*scale))
    m=Image.open(H+f'shots/hdr/{"la" if city=="la" else "sf"}.png').convert('RGBA').crop((0,212,1440,305)).resize((w,93*scale),Image.LANCZOS); P.paste(m,(0,212*scale))
    if pool: 
        cx,cy,rx,ry,c,op=pool; r=np.array(im).astype(float); yy,xx=np.mgrid[0:im.height,0:w]/float(scale); d=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); t=np.clip(1-d,0,1); t=(t*t*(3-2*t))*op; r[...,:3]=r[...,:3]*(1-t[...,None])+hexc(c)*t[...,None]; im=Image.fromarray(r.clip(0,255).astype(np.uint8),'RGBA')
    P.alpha_composite(im,(0,max(0,y*scale)),(0,max(0,-y*scale)))
    l=logo_im or logo(city); l=l.resize((340*scale,round(340*scale*l.height/l.width)),Image.LANCZOS); P.alpha_composite(l,(550*scale,55*scale))
    if search:
        s=Image.open(H+'shots/hdr/hz.png').convert('RGBA').crop((1274,125,1324,176)); mk=Image.new('L',s.size,0); ImageDraw.Draw(mk).ellipse((1,1,48,49),fill=255); s.putalpha(mk); s=s.resize((50*scale,51*scale),Image.LANCZOS); P.alpha_composite(s,(1274*scale,125*scale))
    P=P.convert('RGB'); 
    if out: P.save(out)
    return P

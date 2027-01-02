# the dark between the jaws; the lower teeth are the menu bar itself
import sys,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,distance_transform_edt
def go(art,out,deep=(20,2,8),red=(96,8,26),K=3):
    w,h=1440*K,232*K; g=np.random.default_rng(8); m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m); x=-10.; pts=[(-20*K,150*K)]
    top=[];
    while x<1460:
        b=g.random()<.3; W=g.uniform(19,24) if b else g.uniform(14,18); L=g.uniform(17,21) if b else g.uniform(10,14)
        for t in np.linspace(-1,1,25): top.append(((x+W/2+t*W/2)*K,(211-L*(1-abs(t)**2.5)**.66)*K))
        x+=W+g.uniform(1.5,4)
    d.polygon([(-20*K,150*K)]+top+[(1470*K,150*K)],fill=255); m=m.filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(.5*K)); a=np.array(m).astype(float)/255; yy=np.arange(h)[:,None]/K
    t=np.clip((yy-166)/42,0,1)[...,None]; c=np.array(deep)*(1-t)+np.array(red)*t; c=np.broadcast_to(c,(h,w,3)).copy(); o=Image.fromarray(np.dstack([c,a*255]).clip(0,255).astype(np.uint8),'RGBA')
    # a little roundness on the lower teeth
    inv=1-a; ds=distance_transform_edt(inv>.5)/K; sh=np.exp(-ds/2.6)*.34*(yy<214)*inv*np.clip((214-yy)/12,0,1); S=np.zeros((h,w,4)); S[...,:3]=(150,112,70); S[...,3]=sh*255; W_=Image.new('RGBA',(w,h),(0,0,0,0)); W_.alpha_composite(Image.fromarray(S.clip(0,255).astype(np.uint8),'RGBA')); W_.alpha_composite(o)
    f=Image.open(art).convert('RGBA').resize((w,h),Image.LANCZOS); fa=np.array(f)[...,3]/255.; s=gaussian_filter(np.roll(fa,int(4*K),0),3*K)*.6*a; q=np.zeros((h,w,4),np.uint8); q[...,3]=(s*255).astype(np.uint8); W_.alpha_composite(Image.fromarray(q,'RGBA')); W_.alpha_composite(f); W_.resize((2880,464),Image.LANCZOS).save(out)
if __name__=='__main__': go(*sys.argv[1:3])

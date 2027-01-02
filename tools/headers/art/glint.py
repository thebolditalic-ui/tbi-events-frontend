# a few sparkles on the brightest little mirrors
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,maximum_filter
def go(src,out,n=70,seed=4):
    im=Image.open(src).convert('RGBA'); a=np.array(im).astype(np.float32); L=a[...,:3].min(2)*(a[...,3]>200); g=np.random.default_rng(seed); k=im.width/1440; b=gaussian_filter(L,2.2*k); pk=np.argwhere((b==maximum_filter(b,int(34*k)))&(b>190)); g.shuffle(pk); o=np.zeros(L.shape,np.float32); cnt=0
    for y,x in pk:
        px,py=x/k,y/k
        if 500<px<940 and 40<py<178: continue
        s=g.uniform(9,20)*k*(1.7 if g.random()<.22 else 1); r=int(s*1.6); y0,y1,x0,x1=max(0,y-r),min(L.shape[0],y+r),max(0,x-r),min(L.shape[1],x+r); yy,xx=np.mgrid[y0:y1,x0:x1]; dx,dy=np.abs(xx-x),np.abs(yy-y); f=np.exp(-dx/(s*.30))*np.exp(-(dy/(.72*k))**2)+np.exp(-dy/(s*.30))*np.exp(-(dx/(.72*k))**2)+.55*np.exp(-np.hypot(dx,dy)**2/(2*(1.9*k)**2)); o[y0:y1,x0:x1]=np.maximum(o[y0:y1,x0:x1],f); cnt+=1
        if cnt>=n: break
    o=np.clip(o,0,1)[...,None]; a[...,:3]=a[...,:3]+(255-a[...,:3])*o; Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA').save(out); print(cnt,'glints')
if __name__=='__main__': go(*sys.argv[1:3])

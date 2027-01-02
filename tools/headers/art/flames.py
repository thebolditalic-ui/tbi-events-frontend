import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S=2; mode=sys.argv[4] if len(sys.argv)>4 else ''; X0,WW=(0,1440) if not mode else (-560,2560) if mode=='wide' else (377,686); w,h=WW*S,232*S; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)/S; xx=xx+X0
def hx(c): v=np.array([int(c[i:i+2],16)/255 for i in(1,3,5)],np.float32); return np.where(v>.04045,((v+.055)/1.055)**2.4,v/12.92)
def enc(l): l=np.clip(l,0,None); l=l/(1+l*.10); return (np.where(l>.0031308,1.055*np.clip(l,1e-9,None)**(1/2.4)-.055,l*12.92)*255).clip(0,255)
def go(art,out,la=False,lit=9):
    t=np.clip(yy/190,0,1)[...,None]; B=(hx('#050920')*(1-t)+hx('#15307E')*t) if not la else (hx('#0C0526')*(1-t)+hx('#33146B')*t); F=np.zeros((h,w,3),np.float32); G=np.zeros((h,w,3),np.float32); g=np.random.default_rng(2)
    for i,(cx,by,s) in enumerate([(c,67,1.) for c in (104,222,340,458,982,1100,1218,1336)]+[(720,33,1.06)] if mode!='phone' else [(c,54,.92) for c in (532,579,626,673,767,814,861,908)]+[(720,34,.96)]):
        H_=27*s*g.uniform(.94,1.08); lean=g.normal(0,1.6); u=(by-yy)/H_; c=cx+lean*np.clip(u,0,1)**1.6; wd=6.1*s*np.clip(np.sin(np.pi*np.clip(u*.93+.07,0,1)**.62),0,1)**1.15; d=(np.abs(xx-c)/np.maximum(wd,1e-3)); m=np.clip((1-d)*3.2,0,1)*(u>0)*(u<1); core=np.clip((1-d*1.7)*2.4,0,1)*(u>.10)*(u<.80); blue=np.exp(-((u-.06)/.10)**2)*np.clip(1-d*.9,0,1)
        F=np.maximum(F,(m[...,None]*hx('#FF9A22')*2.3+core[...,None]*hx('#FFF0B8')*3.6+blue[...,None]*hx('#5B8CFF')*.8)); r=np.hypot(xx-cx,(yy-(by-H_*.45))); G+=(np.exp(-(r/15)**2)*.80+np.exp(-(r/40)**2)*.15+np.exp(-(r/100)**1.5)*.030)[...,None]*hx('#FF8A2A')
    a=np.array(Image.open(art).convert('RGBA').resize((w,h),Image.LANCZOS)).astype(np.float32); al=a[...,3:]/255; top=yy[...,None]<170; base=enc(B+G); o=base*(1-al)+a[...,:3]*al; glow=enc(G*.35)*al; o=o+glow*.35; f=gaussian_filter(F,(.5*S,.5*S,0)); fa=np.clip(f.max(2,keepdims=True)*1.2,0,1); o=o*(1-fa)+enc(f)*fa; A=np.where(top,1.,al); Image.fromarray(np.dstack([o.clip(0,255),A*255]).astype(np.uint8),'RGBA').save(out)
if __name__=='__main__': go(sys.argv[1],sys.argv[2],len(sys.argv)>3 and sys.argv[3]=='la')

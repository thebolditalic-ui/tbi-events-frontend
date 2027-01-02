# sews the lace to the satin: thread relief, and a soft shadow on the cloth and on the menu
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def go(satin,lace,out,y=150,K=3,hi=(150,110,120),pool=None):
    s=Image.open(satin).convert('RGBA'); s=s.resize((1440*K,round(s.height*1440*K/s.width)),Image.LANCZOS); W=Image.new('RGBA',(1440*K,232*K),(0,0,0,0)); W.paste(s.crop((0,0,1440*K,186*K)),(0,0))
    l=np.array(Image.open(lace).convert('RGBA')).astype(float); a=l[...,3]/255; h=gaussian_filter(a,1.0*K/3); gy,gx=np.gradient(h); li=np.clip(-(gx*.7+gy*1.0)*2.3,-.5,1); c=l[...,:3]*(1+np.minimum(li,0)[...,None]*.6)+np.array(hi)*np.maximum(li,0)[...,None]*.95; L=Image.fromarray(np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),'RGBA')
    full=np.zeros((232*K,1440*K)); full[y*K:y*K+a.shape[0]]=a; sh=gaussian_filter(np.roll(np.roll(full,int(3.2*K),0),int(1.8*K),1),1.7*K)*.62; S=np.zeros((*full.shape,4)); S[...,:3]=(30,0,8); S[...,3]=np.clip(sh,0,1)*255*np.where(np.arange(232*K)[:,None]<186*K,1,.55); W.alpha_composite(Image.fromarray(S.astype(np.uint8),'RGBA')); W.alpha_composite(L,(0,y*K)); W=W.resize((2880,464),Image.LANCZOS); W.save(out)
if __name__=='__main__': go(*sys.argv[1:4])

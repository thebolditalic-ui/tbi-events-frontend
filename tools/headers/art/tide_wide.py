# big screens: water of its own past both edges, blended into the picture over 200 px, instead of a mirror image
import re,sys,numpy as np
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,zoom
src=open('tide.py').read(); core=src[:src.index("im=Image.fromarray(np.clip(col")]; rest=src[src.index("# two surfers"):src.index("base=im.copy()")]
core=core.replace("W,H=1440,236","W,H=760,236").replace(".05*(xx-700)",".05*(xx+OFF-700)").replace("np.sin(xx/118+1.1*np.sin(xx/263+1))","np.sin((xx+OFF)/118+1.1*np.sin((xx+OFF)/263+1))"); assert core.count('OFF')==3
_r=np.random.default_rng
def side(off,add):
    np.random.default_rng=lambda s=0:_r(s+add); g={'OFF':off,'__name__':'x'}; exec(core,g); np.random.default_rng=_r; return np.clip(g['col'],0,255)
B=np.array(Image.open('out/tide_base.png').convert('RGB')).astype(np.float32); S=2; k=560*S; f=200*S
L,R=side(-560,400),side(1240,900); O=np.zeros((B.shape[0],B.shape[1]+2*k,3),np.float32); O[:,k:k+B.shape[1]]=B; O[:,:k]=L[:,:k]; O[:,-k:]=R[:,-k:]
t=np.linspace(0,1,f)[None,:,None]; t=t*t*(3-2*t); O[:,k:k+f]=L[:,k:k+f]*(1-t)+B[:,:f]*t; O[:,-k-f:-k]=B[:,-f:]*(1-t)+R[:,:f]*t
im=Image.fromarray(O.clip(0,255).astype(np.uint8)).convert('RGBA'); OX=560
exec(rest)
A=[(214,54,62,dict(paddle=False)),(1118,70,38,dict(board='#F7F4EA',stripe='#1F7F86')),(1188,38,72,dict(board='#F2B33D',stripe='#FFFFFF',paddle=False))]
for a in A+[(-196,40,28,dict(board='#F4E3B8',stripe='#1F7F86')),(-430,66,58,dict(board='#F7F4EA',stripe='#D8452E',paddle=False)),(1612,30,24,dict(board='#F4E3B8',stripe='#D8452E')),(1846,62,66,dict(board='#F2B33D',stripe='#1F7F86',paddle=False))]: surfer(*a[:3],**a[3])
fadeout(im.crop((0,0,im.width,430))).save('out/w/tide.png')

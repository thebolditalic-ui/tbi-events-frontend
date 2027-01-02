"""The pearl strand for the line between the emerald header and the menu. Each pearl is shaded as a real sphere, lit from the upper left,
with the green of the gown in its top edge and the white of the menu in its lower edge. 4x size, clear background, tiling sideways."""
import numpy as np
from PIL import Image,ImageFilter
S=4; SS=3; K=S*SS
PAIR=38; N=6; W=PAIR*N; H=28; CY=12.2; R1=8.3; R2=6.0; RB=2.1
rng=np.random.default_rng(7)
def norm(v): v=np.array(v,float); return v/np.linalg.norm(v)
L=norm((-.46,-.62,.64)); V=np.array((0,0,1.)); HV=norm(L+V); L2=norm((.55,.35,.55))
def ball(img,cx,cy,r,kind,tint):
    for ox in (-W,0,W):
        x0=int((cx+ox-r-1)*K); x1=int((cx+ox+r+1)*K)+1; y0=max(0,int((cy-r-1)*K)); y1=int((cy+r+1)*K)+1
        a0,a1=max(0,x0),min(W*K,x1)
        if a1<=a0: continue
        X,Y=np.meshgrid((np.arange(a0,a1)+.5)/K-(cx+ox),(np.arange(y0,y1)+.5)/K-cy); x,y=X/r,Y/r; q=x*x+y*y; m=q<1; z=np.sqrt(np.clip(1-q,0,1))
        n=np.stack([x,y,z],-1); d=np.clip((n*L).sum(-1),0,1); h=np.clip((n*HV).sum(-1),0,1); f=(1-z)**2.2
        if kind=='pearl':
            dark,body,light=np.array((120,112,100.)),np.array((233,226,214.)),np.array((246,242,235.))
            t=np.clip(d*1.10+.07,0,1)[...,None]; c=np.where(t<.62,dark+(body-dark)*(t/.62)**.85,body+(light-body)*((t-.62)/.38))
            rose=np.exp(-((d-.50)/.20)**2)[...,None]; c=c+rose*np.array((6,-3,-1.))                         # a blush where the light turns
            up=np.clip(-y,0,1)[...,None]; dn=np.clip(y,0,1)[...,None]; F=f[...,None]
            c=c*(1-.55*F*up)+np.array((26,92,72.))*.55*F*up; c=c*(1-.78*F*dn)+np.array((252,247,238.))*.78*F*dn # the gown above, the menu below
            c=c*tint; c=c+(h**22*13)[...,None]; s=np.clip((h-.945)/.03,0,1)**1.4; c=c+(255-c)*(s*1.0)[...,None]
            g2=np.clip((n*norm(L2+V)).sum(-1),0,1)**40; c=c+(g2*16)[...,None]
        else:
            dark,body,light=np.array((92,58,12.)),np.array((222,176,82.)),np.array((255,236,178.)); t=np.clip(d*1.05+.06,0,1)[...,None]
            c=np.where(t<.6,dark+(body-dark)*(t/.6),body+(light-body)*((t-.6)/.4)); s=h[...,None]**30; c=c+(255-c)*s*.9
        reg=img[y0:y1,a0:a1]; reg[m]=np.concatenate([np.clip(c[m],0,255),np.full((m.sum(),1),255.)],1)
def strand(base,name):
    a=np.zeros((H*K,W*K,4)); yy=(np.arange(H*K)+.5)/K; a[yy>=CY,:,:3]=base; a[yy>=CY,:,3]=255
    im=Image.fromarray(a.astype('uint8'),'RGBA')
    P=[]
    for i in range(N): P+=[(i*PAIR+9.5,R1),(i*PAIR+28.5,R2)]
    sh=Image.new('L',(W*K*3,H*K),0); px=np.zeros((H*K,W*K*3),np.uint8); gy,gx=np.mgrid[0:H*K,0:W*K*3]
    for cx,r in P:
        for o in (0,W,2*W):
            X0,Y0=(cx+o+.9)*K,(CY+2.3)*K; rr=r*K; x0,x1=int(X0-rr)-2,int(X0+rr)+2; y0,y1=max(0,int(Y0-rr)),min(H*K,int(Y0+rr)+2); x0=max(0,x0)
            sub=px[y0:y1,x0:x1]; g=((gx[y0:y1,x0:x1]-X0)**2+(gy[y0:y1,x0:x1]-Y0)**2)<rr*rr; sub[g]=255
    bl=Image.fromarray(px).filter(ImageFilter.GaussianBlur(1.9*K)).crop((W*K,0,2*W*K,H*K)).point(lambda q:int(q*.46)); s=Image.new('RGBA',im.size,(12,20,14,0)); s.putalpha(bl); im.alpha_composite(s)
    a=np.asarray(im).astype(float).copy()
    a[int((CY-.35)*K):int((CY+.35)*K),:,:]=np.array((146,108,40,255.))                                           # the gold wire they hang on
    for i in range(N):
        for bx in (i*PAIR+9.5+R1+RB-.2,i*PAIR+28.5+R2+RB-.2,): ball(a,bx%W,CY,RB,'gold',1)
    for cx,r in P:
        t=1+rng.uniform(-.014,.014)+np.array((.011,-.004,-.010))*rng.uniform(-.6,1.1); ball(a,cx,CY+rng.uniform(-.18,.18),r,'pearl',t)
    out=Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA').resize((W*S,H*S),Image.LANCZOS); out.save(name,quality=92,method=6,alpha_quality=96); return out
for k,c in (('white',(255,255,255)),('cream',(255,246,230))):
    rng=np.random.default_rng(7); o=strand(np.array(c,float),f'pearls6-{k}.webp'); print(k,o.size)
print('tile',W,H)

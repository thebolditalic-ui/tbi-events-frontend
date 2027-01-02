# web copies of the art and of each logo, for the canvas
import sys; sys.path.insert(0,'/home/claude/work/hol')
from final import *
LAT={'lion':('#FFF6DF','#FFD257','#1a0636'),'valentine':('#FFF1F4','#FFD3DE','#4a0420'),'clover':('#FFFDEE','#FFD95C','#06260f'),'pride':('#FFFFFF','#FFF3C4','#24042c'),'fourth':('#FFF6E0','#FFD27A','#120828'),'halloween':('#FFF6E0','#FFE08A','#1a0838'),'pie':('#FFF8EA','#FFD98A','#1e0730'),'knit':('#FFF6E6','#FFE08A','#04343a'),'hanukkah':('#FFF8EA','#FFD98A','#0f0528'),'mirror':('#FFFFFF','#FFD98A','#1c0f08')}
LAP={'lion':P('#1c0840',.50),'valentine':P('#6a0a30',.35),'clover':P('#06260f',.38),'pride':P('#1c0424',.30),'fourth':None,'halloween':P('#1a0a40',.45),'pie':None,'knit':P('#04444c',.35),'hanukkah':None,'mirror':P('#140a06',.74)}
def prep(t,city,only=None):
    k,n,f,bar,l,pool,sh=t; sf='_la' if city=='la' and k not in('clover','pride') else ''
    if city=='la': l=LAT[k]; pool=LAP[k]
    im=Image.open(f'out/{f}{sf}.png').convert('RGBA'); w=2160; im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    if sh: im=shadow(im,4,4.5,.30)
    if pool:
        cx,cy,rx,ry,c,op=pool; r=np.array(im).astype(float); yy,xx=np.mgrid[0:im.height,0:w]/1.5; d=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); q=np.clip(1-d,0,1); q=(q*q*(3-2*q))*op; r[...,:3]=r[...,:3]*(1-q[...,None])+hexc(c)*q[...,None]; im=Image.fromarray(r.clip(0,255).astype(np.uint8),'RGBA')
    if k=='parrots': tp=Image.open('out/parrots_top.png').convert('RGBA').resize((2160,375),Image.LANCZOS)
    a=np.array(im)[...,3]; rows=np.where(a.max(1)>6)[0]; im=im.crop((0,0,w,min(im.height,rows[-1]+3)))
    im.save(f'web/{k}-{city}.webp',quality=82,method=6,alpha_quality=90)
    lg=Image.open(H+f'live/img/logo-{city}.png').convert('RGBA') if l is None else logo(city,*l); lg=lg.resize((720,round(720*lg.height/lg.width)),Image.LANCZOS); lg.save(f'web/{k}-logo-{city}.webp',quality=88,method=6)
    import os; print(k,city,im.size,os.path.getsize(f'web/{k}-{city}.webp')//1024,'KB',os.path.getsize(f'web/{k}-logo-{city}.webp')//1024,'KB'); return im.height/1.5
if __name__=='__main__':
    import json,os; HH=json.load(open('web/h.json')) if os.path.exists('web/h.json') else {}
    city=sys.argv[1]; ks=sys.argv[2:]
    for t in T:
        if (city=='la' and t[0] not in LAT) or (ks and t[0] not in ks): continue
        HH[f'{t[0]}-{city}']=round(prep(t,city),2)
    json.dump(HH,open('web/h.json','w'))
    if not ks or 'parrots' in ks: Image.open('out/parrots_top.png').convert('RGBA').crop((1640,40,1724,224)).save('web/parrot-top.webp',quality=92,method=6)

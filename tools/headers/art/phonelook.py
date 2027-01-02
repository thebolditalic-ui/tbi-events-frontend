# finished phone pictures the way they'd sit on a 390 and a 430 px phone
import sys; sys.path.insert(0,'/home/claude/work/hol')
from final import *
from web import LAT,LAP
K=.7
def phone(key,city='sf',w=390,S=2,src=None,dy=4,icon='#1E1B1B',pool='auto'):
    t={x[0]:x for x in T}[key]; k,n,f,bar,l,pl,sh=t; sf='_la' if city=='la' and k not in('clover','pride') else ''
    if city=='la': l=LAT[k]; pl=LAP[k]
    im=Image.open(src or f'out/m/{f}{sf}.png').convert('RGBA'); dw=round(686*K*S); im=im.resize((dw,round(im.height*dw/im.width)),Image.LANCZOS)
    o=Image.new('RGBA',(w*S,190*S),'#FFF6E6'); x=round(w*S/2-dw/2); im=im.crop((max(0,-x),dy*S,max(0,-x)+min(w*S,dw),im.height)); o.alpha_composite(im,(max(0,x),0))
    if pl:
        cx,cy,rx,ry,c,op=pl; r=np.array(o).astype(float); yy,xx=np.mgrid[0:o.height,0:o.width]/S; d=np.sqrt(((xx-w/2)/(rx*.66))**2+((yy-(cy*.66-4))/(ry*.66))**2); q=np.clip(1-d,0,1); q=(q*q*(3-2*q))*op; m=(r[...,:3]!=np.array([255,246,230])).any(-1); q=q*m; r[...,:3]=r[...,:3]*(1-q[...,None])+hexc(c)*q[...,None]; o=Image.fromarray(r.clip(0,255).astype(np.uint8),'RGBA')
    lg=Image.open(H+f'live/img/logo-{city}.png').convert('RGBA') if l is None else logo(city,*l); lg=lg.resize((round(212.5*S),round(212.5*S*lg.height/lg.width)),Image.LANCZOS); o.alpha_composite(lg,(round((w-212.5)/2*S),30*S))
    if key=='parrots': tp=Image.open('out/parrots_top.png').convert('RGBA').crop((1640,40,1724,224)).resize((round(26.25*S),round(57.5*S)),Image.LANCZOS); o.alpha_composite(tp,(round(((w-212.5)/2+168.75)*S),8*S))
    d=ImageDraw.Draw(o)
    for i in range(3): d.line((26*S,(54.5+i*9)*S,52*S,(54.5+i*9)*S),fill=icon,width=round(2.4*S))
    cx=(w-39)*S; d.ellipse((cx-19*S,47*S,cx+19*S,85*S),fill='#FFD682',outline='#5b4a20',width=S); return o.convert('RGB')
from PIL import ImageDraw
if __name__=='__main__':
    its=[a.split(':') for a in sys.argv[1:]]; s=Image.new('RGB',(1640,((len(its)+1)//2)*400),'#777')
    for i,(k,c,ic) in enumerate(its): s.paste(phone(k,c,390,2,icon='#'+ic).resize((780,380)),((i%2)*820+10,(i//2)*400+10))
    s.save('/home/claude/work/looks/v.png')

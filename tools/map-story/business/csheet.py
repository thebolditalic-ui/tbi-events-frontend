"""python3 csheet.py story [rows per sheet] : the candidate photos, one row per place, numbered"""
import sys,os,json
from PIL import Image,ImageDraw,ImageFont
import grab
B=grab.B; story=sys.argv[1]; per=int(sys.argv[2]) if len(sys.argv)>2 else 9; only=sys.argv[3].split(',') if len(sys.argv)>3 else None  # keys, or key@6 to start at photo 6
ST={o.split('@')[0]:int(o.split('@')[1]) if '@' in o else 0 for o in (only or [])}; only=list(ST) if only else None
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15); H=int(os.environ.get('H','128')); N=int(os.environ.get('N','8')); W=int(os.environ.get('W','190'))
ALL=grab.lst(story); ALL+=[[o,o,'',''] for o in (only or []) if o not in [x[0] for x in ALL]]
L=[x for x in ALL if os.path.exists(f'{B}cand/{story}/{x[0]}/meta.json') and (not only or x[0] in only)]; L=[x for x in L if json.load(open(f'{B}cand/{story}/{x[0]}/meta.json'))]
os.makedirs(B+'sheets',exist_ok=True); out=[]
for k in range(0,len(L),per):
    P=L[k:k+per]; s=Image.new('RGB',(N*(W+4),len(P)*(H+22)),'white'); g=ImageDraw.Draw(s)
    for r,x in enumerate(P):
        d=f'{B}cand/{story}/{x[0]}/'; n=len(json.load(open(d+'meta.json'))); y=r*(H+22); g.text((3,y+2),f'{x[0]}  {x[1]}  ({n})',fill='black',font=F)
        for i0 in range(min(n-ST.get(x[0],0),N)):
            i=i0; j=i0+ST.get(x[0],0)
            if not os.path.exists(f'{d}{j}.jpg'): continue
            im=Image.open(f'{d}{j}.jpg'); im.thumbnail((W,H)); s.paste(im,(i*(W+4),y+20)); g.rectangle([i*(W+4),y+20,i*(W+4)+20,y+37],fill='white'); g.text((i*(W+4)+3,y+20),str(j),fill='red',font=F)
    f=f'{B}sheets/{story}{os.environ.get("TAG","")}_{k//per}.jpg'; s.save(f,quality=80); out.append(f)
print('\n'.join(out))

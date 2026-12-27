"""big.py out story:key#i,i story:key#i ... : chosen candidate photos, larger, with labels (to write honest alt text)"""
import sys,os
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14); W=int(os.environ.get('W','330')); H=int(os.environ.get('H','250')); N=int(os.environ.get('N','5'))
T=[]
for a in sys.argv[2:]:
    s,r=a.split(':'); k,ii=r.split('#')
    for i in ii.split(','): T.append((s,k,int(i)))
R=(len(T)+N-1)//N; S=Image.new('RGB',(N*(W+6),R*(H+20)),'white'); g=ImageDraw.Draw(S)
for n,(s,k,i) in enumerate(T):
    x,y=(n%N)*(W+6),(n//N)*(H+20)
    try: im=Image.open(f'/home/claude/work/build/n20/cand/{s}/{k}/{i}.jpg').convert('RGB'); w0,h0=im.size; im.thumbnail((W,H)); S.paste(im,(x,y+18))
    except Exception as e: w0=h0=0
    g.text((x+2,y+1),f'{k} {i}  {w0}x{h0}',fill='black',font=F)
S.save(f'/home/claude/work/build/n20/sheets/{sys.argv[1]}.jpg',quality=82); print(sys.argv[1],S.size,len(T))

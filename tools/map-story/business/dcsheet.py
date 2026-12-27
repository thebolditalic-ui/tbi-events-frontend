"""python3 dcsheet.py out name name ... : the draft check pictures side by side"""
import sys,os
from PIL import Image,ImageDraw
out=sys.argv[1]; H=430; rows=[]
for n in sys.argv[2:]:
    ims=[]
    for s in ('1280_map','1280_a','390_map','390_b'):
        f=f'/tmp/{n}_{s}.jpg'
        if os.path.exists(f):
            i=Image.open(f).convert('RGB'); ims.append(i.resize((round(i.width*H/i.height),H)))
    w=sum(i.width+6 for i in ims); r=Image.new('RGB',(max(w,10),H+16),'white'); d=ImageDraw.Draw(r); d.text((3,2),n,fill='red'); x=0
    for i in ims: r.paste(i,(x,16)); x+=i.width+6
    rows.append(r)
W=max(r.width for r in rows); o=Image.new('RGB',(W,sum(r.height for r in rows)),'white'); y=0
for r in rows: o.paste(r,(0,y)); y+=r.height
o.save(out,quality=82); print(o.size)

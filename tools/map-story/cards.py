"""python3 cards.py <folder> <sheet.jpg> [columns] [width] : lays out the pictures from cards.js on one sheet"""
import sys,glob; from PIL import Image
d,out=sys.argv[1:3]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 5; W=int(sys.argv[4]) if len(sys.argv)>4 else 380
F=sorted(glob.glob(d+'/*.jpg')); I=[Image.open(f).convert('RGB') for f in F]; I=[i.resize((W,round(i.height*W/i.width))) for i in I]; rows=[I[k:k+cols] for k in range(0,len(I),cols)]
H=sum(max(x.height for x in r)+8 for r in rows); im=Image.new('RGB',(cols*(W+8),H),'#888'); y=0
for r in rows:
    for n,x in enumerate(r): im.paste(x,(n*(W+8),y))
    y+=max(x.height for x in r)+8
im.save(out,quality=78); print(im.size,len(I))

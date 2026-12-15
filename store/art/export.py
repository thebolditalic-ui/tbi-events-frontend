# Shrinks the drawings. The two on the page go to assets/store/; the storefronts and the telephone, which were on it briefly,
# go to unused/, which the site never serves.
from PIL import Image; import os
H=os.path.dirname(os.path.abspath(__file__))+'/'; O=H+'../../assets/store/'; U=H+'unused/'; os.makedirs(U,exist_ok=True)
for n in ('regular','italic','bold','bold-italic'):
    i=Image.open(f'{H}street-{n}.png').convert('RGB').resize((600,657),Image.LANCZOS); i.save(f'{U}street-{n}.webp',quality=80,method=6); print(n,os.path.getsize(f'{U}street-{n}.webp')//1024,'KB')
for n,w in (('mail',520),('phones',760),('call',460)):
    i=Image.open(f'{H}spot-{n}.png').convert('RGBA'); i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); f=f'{U if n=="call" else O}spot-{n}.webp'; i.save(f,quality=82,method=6); print(n,i.size,os.path.getsize(f)//1024,'KB')

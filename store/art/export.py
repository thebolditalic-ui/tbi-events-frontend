# Shrinks the drawings into assets/store/.
from PIL import Image; import os
H=os.path.dirname(os.path.abspath(__file__))+'/'; O=H+'../../assets/store/'
for n in ('regular','italic','bold','bold-italic'):
    i=Image.open(f'{H}street-{n}.png').convert('RGB').resize((600,657),Image.LANCZOS); i.save(f'{O}street-{n}.webp',quality=80,method=6); print(n,os.path.getsize(f'{O}street-{n}.webp')//1024,'KB')
for n,w in (('mail',520),('phones',760),('call',460)):
    i=Image.open(f'{H}spot-{n}.png').convert('RGBA'); i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); i.save(f'{O}spot-{n}.webp',quality=82,method=6); print(n,i.size,os.path.getsize(f'{O}spot-{n}.webp')//1024,'KB')

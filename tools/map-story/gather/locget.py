"""locget.py story "key|pk|title|by|year|imageurl" ... : save Library of Congress pictures (biggest jpg) into cand/story/key"""
import sys,os,io,json,time,urllib.request
from PIL import Image
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36'}
st=sys.argv[1]
for r in sys.argv[2:]:
    key,pk,title,by,yr,u=r.split('|'); d=f'/home/claude/work/build/n20/cand/{st}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'
    m=json.load(open(f)) if os.path.exists(f) else []; page=f'https://www.loc.gov/pictures/item/{pk}/'
    if any(x['page']==page for x in m): continue
    im=None
    for v in (u.replace('_150px.jpg','v.jpg').replace('r.jpg','v.jpg'),u.replace('_150px.jpg','r.jpg'),u):
        try: b=urllib.request.urlopen(urllib.request.Request(v,headers=UA),timeout=60).read(); im=Image.open(io.BytesIO(b)).convert('RGB'); break
        except Exception as e: print('  miss',v[-40:],repr(e)[:70]); time.sleep(2)
    if im is None: continue
    i=len(m); im.thumbnail((1800,1800)); im.save(f'{d}{i}.jpg',quality=90)
    m.append({'src':v,'page':page,'w':im.width,'h':im.height,'lic':'public domain','by':by+', Library of Congress' if by else 'Library of Congress','title':title[:80],'date':yr}); json.dump(m,open(f,'w')); print(key,i,im.size,title[:60]); time.sleep(1.5)

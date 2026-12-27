"""locpick.py story key:pk key:pk ... : save Library of Congress pictures by item number into cand/story/key (biggest jpg)"""
import sys,os,io,json,time,urllib.request
from PIL import Image
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36'}
def get(u,t=60): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
st=sys.argv[1]
for r in sys.argv[2:]:
    key,pk=r.split(':'); d=f'/home/claude/work/build/n20/cand/{st}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'
    m=json.load(open(f)) if os.path.exists(f) else []; page=f'https://www.loc.gov/pictures/item/{pk}/'
    if any(x['page']==page for x in m): print(key,'have it'); continue
    try: j=json.loads(get(page+'?fo=json'))
    except Exception as e: print(key,pk,'ERR',repr(e)[:80]); continue
    it=j.get('item',{}); res=j.get('resources') or [{}]; u=(res[0].get('large') or res[0].get('medium') or '')
    if u.startswith('//'): u='https:'+u
    title=it.get('title',''); by=(it.get('creator') or (it.get('creators') or [{}])[0].get('title','')).split(',')
    name=' '.join([by[1].strip() if len(by)>1 else '',by[0].strip()]).strip().replace(' M. ',' M. '); yr=str(it.get('date') or it.get('created_published') or '')[:40]
    rights=str(it.get('rights_information') or it.get('rights_advisory') or '')[:120]
    im=None
    for v in (u.replace('r.jpg','v.jpg'),u):
        try: im=Image.open(io.BytesIO(get(v,90))).convert('RGB'); break
        except Exception as e: err=repr(e)[:60]; time.sleep(6)
    if im is None: print(key,pk,'no picture',u,err); continue
    i=len(m); im.thumbnail((1800,1800)); im.save(f'{d}{i}.jpg',quality=90)
    m.append({'src':v,'page':page,'w':im.width,'h':im.height,'lic':'public domain','by':(name+', ' if name else '')+'Library of Congress','title':title[:140],'date':yr,'desc':rights}); json.dump(m,open(f,'w'))
    print(key,i,im.size,'|',name,'|',title[:90],'|',yr,'|',rights[:70]); time.sleep(4)

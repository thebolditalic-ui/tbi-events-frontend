"""python3 addfree.py story key minwidth "query" [page-part ...] : adds free Flickr photos whose page address contains one of the parts (smaller ones allowed)"""
import sys,os,json,io; sys.path.insert(0,'/home/claude/work/build'); import photos,grab; from PIL import Image
story,key,mn,q,*parts=sys.argv[1:]; mn=int(mn); d=f'{grab.B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []; have={x['page'] for x in m}; n0=len(m)
for r in photos.flickr(q):
    if not r['ok'] or r['page'] in have or r['w']<mn or not r.get('by') or (parts and not any(p in r['page'] for p in parts)): continue
    try: im=Image.open(io.BytesIO(photos.get(r['full'],binary=True))).convert('RGB')
    except Exception as e: continue
    im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':r['full'],'page':r['page'],'w':im.width,'h':im.height,'lic':r['lic'],'by':r['by'],'title':r['title'][:80]})
json.dump(m,open(f,'w')); print(key,n0,'>',len(m),[(i,x['title'][:30],x['w']) for i,x in enumerate(m)][n0:])

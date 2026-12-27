"""python3 free.py story "key|query|query" ... : adds photos we're free to use (Flickr, Wikimedia) to a place's candidates, with the credit they need"""
import sys,os,json,io; sys.path.insert(0,'..'); import photos,grab; from PIL import Image
def add(story,spec,lim=8):
    key,*qs=spec.split('|'); d=f'{grab.B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []; have={x['page'] for x in m}; n0=len(m)
    R=[]
    for q in qs:
        if q.startswith('@'): la,lo=q[1:].split(','); R+=photos.commons_geo(la,lo,90,30)
        elif q.startswith('c:'): R+=photos.commons(q[2:],12)  # Wikimedia Commons only when asked: it slows down when hurried
        else: R+=photos.flickr(q)[:20]
    for r in R:
        if len(m)-n0>=lim: break
        if not r['ok'] or r['w']<900 or r['page'] in have or not r.get('by') or 'aboutmytrip' in r['page'].lower() or 'san francisco public library' in (r['by'] or '').lower() or 'sfpl' in r['page']: continue
        u=r['full']
        if r['src']=='commons' and r['w']>1600: u=photos.commons_thumb(r) if hasattr(photos,'commons_thumb') else r['thumb'].replace('/480px-','/1280px-') if '/480px-' in r['thumb'] else r['full']
        b=photos.get(u,binary=True)
        try: im=Image.open(io.BytesIO(b)).convert('RGB')
        except Exception: continue
        have.add(r['page']); im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':u,'page':r['page'],'w':im.width,'h':im.height,'lic':r['lic'],'by':r['by'],'title':r['title'][:80],'date':r.get('date','')})
    json.dump(m,open(f,'w')); print('  ',key,n0,'>',len(m),[x.get('title','')[:26] for x in m[n0:]][:8])
if __name__=='__main__':
    for s in sys.argv[2:]: add(sys.argv[1],s)

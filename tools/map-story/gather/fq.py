"""gentle Flickr queue: one search a minute; stops asking for 20 minutes when it gets no answer. usage: fq.py story < lines 'key|query|max'"""
import sys,os,json,io,time,hashlib,urllib.request,urllib.parse,urllib.error
sys.path[:0]=['/home/claude/work/build/n20','/home/claude/work/build']; import photos; from PIL import Image
os.chdir('/home/claude/work/build/n20'); story=sys.argv[1]
def log(*a): print(time.strftime('%H:%M:%S'),*a); sys.stdout.flush()
def page(q):
    u='https://www.flickr.com/search/?text='+urllib.parse.quote(q)+'&license='+urllib.parse.quote('4,5,7,8,9,10,11,12'); f=photos.C+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f) and '"totalItems"' in open(f,errors='replace').read(): return True
    for t in range(4):
        try: h=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':photos.BR}),timeout=60).read().decode('utf8','replace')
        except Exception as e: h=''; log('  ',repr(e)[:60])
        if '"totalItems"' in h: open(f,'w').write(h); time.sleep(60); return True
        time.sleep(1200)
    return False
for l in sys.stdin:
    l=l.strip()
    if not l: continue
    key,q,n=(l.split('|')+['8'])[:3]; n=int(n)
    if not page(q): log('no',q); continue
    try: R=photos.flickr(q)
    except Exception as e: log('ERR',q,repr(e)[:80]); continue
    d=f'cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []; have={x['page'] for x in m}; n0=len(m)
    for r in R:
        if len(m)-n0>=n: break
        if not r['ok'] or r['w']<900 or r['page'] in have or not r.get('by'): continue
        try: im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(r['full'],headers={'User-Agent':photos.BR}),timeout=60).read())).convert('RGB')
        except Exception: continue
        time.sleep(1.5); have.add(r['page']); im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':r['full'],'page':r['page'],'w':im.width,'h':im.height,'lic':r['lic'],'by':r['by'],'title':r['title'][:100],'date':r.get('date',''),'desc':(r.get('desc') or '')[:300]})
    json.dump(m,open(f,'w')); log(key,'|',q,'|',len(R),'found',n0,'>',len(m),[x['title'][:30] for x in m[n0:]][:6])
log('FQ DONE')

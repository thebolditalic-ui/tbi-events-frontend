"""poolget.py story "key|regex|max" ... : save the best matches from the local pool of free photos into cand/story/key (adds, never replaces)"""
import sys,os,io,json,time,urllib.request
sys.path[:0]=['/home/claude/work/build','/home/claude/work/build/next40']; import photos,pool; from PIL import Image
st=sys.argv[1]
for spec in sys.argv[2:]:
    key,rx,mx=(spec.split('||')+['6'])[:3]; mx=int(mx); d=f'/home/claude/work/build/n20/cand/{st}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'
    m=json.load(open(f)) if os.path.exists(f) else []; have={x['page'] for x in m}; n0=len(m)
    for r in pool.find(rx,60):
        if len(m)-n0>=mx: break
        if r['page'] in have or not r.get('by'): continue
        try: b=urllib.request.urlopen(urllib.request.Request(r['full'],headers={'User-Agent':photos.BR}),timeout=40).read(); im=Image.open(io.BytesIO(b)).convert('RGB')
        except Exception as e: print('   miss',r['full'][:70],repr(e)[:60]); time.sleep(1); continue
        have.add(r['page']); i=len(m); im.thumbnail((1800,1800)); im.save(f'{d}{i}.jpg',quality=90)
        m.append({'src':r['full'],'page':r['page'],'w':im.width,'h':im.height,'lic':r['lic'],'by':r['by'],'title':(r['title'] or '')[:80],'date':r.get('date','')}); time.sleep(.4)
    json.dump(m,open(f,'w')); print(key,n0,'>',len(m),[x['title'][:40] for x in m[n0:]])

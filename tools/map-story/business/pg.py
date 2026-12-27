"""python3 pg.py story key [-f regex] pageurl ... : adds the pictures on a given page of a business's own site to that place's list (use when grab.py picked the wrong pages)"""
import sys,os,json,io,re; import grab; from PIL import Image,ImageOps
a=sys.argv[1:]; story,key=a[:2]; a=a[2:]; rx=None
if a[0]=='-f': rx=re.compile(a[1],re.I); a=a[2:]
d=f'{grab.B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []; have={re.sub(r'\?.*','',x['src']) for x in m}; n0=len(m)
for p in a:
    b=grab.get(p)
    if b.startswith(b'ERR '): print('  ',p,b.decode()[:70]); continue
    u,t,l=grab.urls(b,p); open(d+'text.txt','a').write('\n\n['+p+'] '+t)
    for x in u:
        k=re.sub(r'\?.*','',x)
        if k in have or (rx and not rx.search(x)) or len(m)-n0>=16: continue
        have.add(k); q=grab.get(x,25_000_000)
        if q.startswith(b'ERR ') or len(q)<18000: continue
        try: im=ImageOps.exif_transpose(Image.open(io.BytesIO(q))).convert('RGB')
        except Exception: continue
        w,h=im.size
        if w<640 or h<420 or not .45<w/h<2.9: continue
        im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':x,'page':p,'w':w,'h':h})
    print('  ',key,p[:80],'text',len(t),'now',len(m))
json.dump(m,open(f,'w'))

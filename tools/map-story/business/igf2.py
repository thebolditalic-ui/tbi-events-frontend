"""python3 igf2.py story key handle [max] : adds an Instagram account's recent photos to a place, even if it already has some"""
import sys,json,io,os,urllib.request; import ig,grab; from PIL import Image
story,k,h=sys.argv[1:4]; lim=int(sys.argv[4]) if len(sys.argv)>4 else 14
d=f'{grab.B}cand/{story}/{k}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []; have={x.get('code') for x in m}; full,P,par=ig.posts(h); n0=len(m)
for code,u in P:
    if code in have or len(m)-n0>=lim: continue
    try: im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':grab.UA}),timeout=30).read())).convert('RGB')
    except Exception: continue
    if im.width<600: continue
    w,hh=im.size; im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':f'https://www.instagram.com/{h}/','page':f'https://www.instagram.com/{h}/','code':code,'w':w,'h':hh,'ig':h})
json.dump(m,open(f,'w')); print(story,k,'@'+h,full[:30],n0,'>',len(m))

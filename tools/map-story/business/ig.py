"""python3 ig.py story [minHave] : for places with an Instagram name in column 4 (several guesses may be given), adds recent photos from the account's public embed page"""
import sys,os,re,json,time,io,urllib.request; import grab; from PIL import Image
B=grab.B; IGC=B+'cache/ig_'
def page(h):
    f=IGC+h+'.html'
    if os.path.exists(f): return open(f,encoding='utf8',errors='replace').read()
    for t in range(3):
        try:
            b=urllib.request.urlopen(urllib.request.Request(f'https://www.instagram.com/{h}/embed/',headers={'User-Agent':grab.UA}),timeout=30).read(); open(f,'wb').write(b); time.sleep(1.6); return b.decode('utf8','replace')
        except Exception as e: time.sleep(20*(t+1)); err=str(e)
    print('   blocked?',h,err[:60]); return ''
def posts(h):
    t=page(h).replace('\\\\\\"','”').replace('\\"','"').replace('\\\\/','/').replace('\\/','/').replace('\\\\u0026','&').replace('\\u0026','&'); n=re.search(r'"full_name":"(.*?)"',t); out=[]; seen=set()
    for m in re.finditer(r'"shortcode":"([\w-]+)".{0,600}?"display_url":"(https:[^"]+)"',t,re.S):
        k=re.sub(r'\?.*','',m.group(2))
        if k not in seen: seen.add(k); out.append((m.group(1),m.group(2).replace('\\','')))
    par=re.findall(r'"__typename":"Graph(?:Image|Sidecar|Video)","id":"\d+","shortcode":"([\w-]+)"',t); return (n.group(1) if n else ''),out,par
def add(story,key,name,hs,lim=12):
    d=f'{B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); m=json.load(open(d+'meta.json')) if os.path.exists(d+'meta.json') else []
    if any(x.get('ig') for x in m): return key,len(m),'(had)'
    for h in hs.split():
        full,P,par=posts(h)
        if not P: continue
        n0=len(m)
        for code,u in P[:22]:
            if len(m)-n0>=lim: break
            try: b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':grab.UA}),timeout=30).read(); im=Image.open(io.BytesIO(b)).convert('RGB')
            except Exception: continue
            w,hh=im.size
            if w<600: continue
            t=im.resize((48,48)).tobytes()
            if len(set((t[i]//24,t[i+1]//24,t[i+2]//24) for i in range(0,len(t),3)))<30: continue
            im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':f'https://www.instagram.com/{h}/','page':f'https://www.instagram.com/{h}/','code':code,'w':w,'h':hh,'ig':h}); time.sleep(.15)
        json.dump(m,open(d+'meta.json','w')); return key,len(m),f'@{h} "{full[:30]}" +{len(m)-n0}'
    return key,len(m),'no posts for '+hs
if __name__=='__main__':
    story=sys.argv[1]; mn=int(sys.argv[2]) if len(sys.argv)>2 else 5
    for x in grab.lst(story):
        if len(x)<4 or not x[3].strip(): continue
        f=f'{B}cand/{story}/{x[0]}/meta.json'
        if os.path.exists(f) and len(json.load(open(f)))>=mn: continue
        print('  ',*add(story,x[0],x[1],x[3]),flush=True)

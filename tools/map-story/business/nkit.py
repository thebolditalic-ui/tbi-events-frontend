"""Shared pieces for the maps whose photos come from the businesses themselves (Saul asks permission before anything runs).
   b = Book('sauna') ; b.add(cat,name,addr or (lat,lng),line,card,go,photo,*text) ; b.ph(key,i,alt,...) picks candidate i of a place"""
import sys,os,json,io,re,base64,hashlib,html
sys.path[:0]=['stories','..','.']
import kit,geo,urllib.request,urllib.parse
from PIL import Image,ImageOps
N=''; UP='up/'; os.makedirs(UP,exist_ok=True)
def census(a):
    f=N+'cache/cen_'+hashlib.md5(a.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    r=json.loads(urllib.request.urlopen('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?'+urllib.parse.urlencode({'address':a,'benchmark':'Public_AR_Current','format':'json'}),timeout=40).read())['result']['addressMatches']
    v=[r[0]['coordinates']['y'],r[0]['coordinates']['x']] if r else None; json.dump(v,open(f,'w')); return v
SUF={'st':'ST','street':'ST','ave':'AVE','avenue':'AVE','blvd':'BLVD','way':'WAY','dr':'DR','pl':'PL','ln':'LN','rd':'RD','ter':'TER','ct':'CT','aly':'ALY','plz':'PLZ','hwy':'HWY'}
_ov=None
def ovsf(street):
    """where the open list of Bay Area businesses puts this address"""
    global _ov
    import sqlite3
    if _ov is None: _ov=sqlite3.connect('ov/sf.db')
    w=street.replace('.','').replace("'",'%').split(); q=w[0]+' '+' '.join(w[1:-1] if len(w)>2 else w[1:])+'%'
    R=_ov.execute("select lat,lng from p where addr like ? and city like 'San Francisco%' order by conf desc limit 5",(q,)).fetchall()
    return list(R[0]) if R else None
def ll(a):
    if isinstance(a,(tuple,list)): return round(a[0],5),round(a[1],5)
    street,_,city=a.partition(','); city=city.strip()
    if not city or city.lower().startswith('san francisco'):
        w=street.replace('.','').split(); w[-1]=SUF.get(w[-1].lower(),w[-1]); q=' '.join(w)
        r=geo.eas(q)
        if r: return round(float(r[0]['latitude']),5),round(float(r[0]['longitude']),5)
        v=ovsf(street) or census(street+', San Francisco, CA')
    else: v=census(a)
    if not v: raise SystemExit('no location for '+a)
    return round(v[0],5),round(v[1],5)
def process(im,focus=.45,ratio=None,maxw=1200):
    im=ImageOps.exif_transpose(im).convert('RGB'); w,h=im.size; r=w/h
    want=ratio or (4/3 if r<1.22 else 16/9 if r>1.95 else None)
    if want:
        if r<want: nh=round(w/want); t=round((h-nh)*focus); im=im.crop((0,t,w,t+nh))
        else: nw=round(h*want); t=round((w-nw)*focus); im=im.crop((t,0,t+nw,h))
    if im.width>maxw: im=im.resize((maxw,round(im.height*maxw/im.width)),Image.LANCZOS)
    return im
class Book:
    def __init__(s,story): s.story=story; s.A=[]; s.P=[]; s.names={}; 
    def meta(s,key,story=None): return json.load(open(f'{N}cand/{story or s.story}/{key}/meta.json'))
    def ph(s,key,i,alt,cap='',by=None,page=None,focus=.45,ratio=None,story=None,box=None,trim=False):
        st=story or s.story; m=s.meta(key,st)[i]; f=f'{N}cand/{st}/{key}/{i}.jpg'; im=Image.open(f)
        if trim:
            bb=im.convert('L').point(lambda v:255 if v>28 else 0).getbbox(); im=im.crop(bb) if bb else im
        if box: W,H=im.size; im=im.crop((round(box[0]*W),round(box[1]*H),round(box[2]*W),round(box[3]*H)))
        im=process(im,focus,ratio); ig=m.get('ig')
        pg=page or (f"https://www.instagram.com/p/{m['code']}/" if m.get('code') else m['page'])
        if m.get('lic'):
            who=re.sub(r' from .*| - .*','',m['by']).strip(); return dict(im=im,w=im.width,h=im.height,alt=alt,cap=cap,by=by or who,page=m['page'],lic=m['lic'],src='free',biz=False,key=key,story=st)
        return dict(im=im,w=im.width,h=im.height,alt=alt,cap=cap,by=by,page=pg,lic='',src='own',biz=True,key=key,story=st,ig=ig or '',orig=m['src'])
    def free(s,r,alt,cap='',by=None,maxw=1280):
        """a photo found with photos.py (free license)"""
        return dict(src=r['full'],w=r['w'],h=r['h'],alt=alt,cap=cap,by=(by or r['by'].split(' from ')[0]).strip(),page=r['page'],lic=r['lic'])
    def add(s,cat,name,where,line,card,go,photo,*text,plain=False):
        la,lo=ll(where)
        if photo and photo.get('biz') and not photo.get('by'): photo['by']=name
        s.A.append(dict(cat=cat,name=name,la=la,lo=lo,line=line,card=card,go=go if go is not None else '',photo=photo,text=list(text),plain=plain))
    def build(s,groups,**k):
        """groups = [(h2, [cats] or fn, [intro])] ; k: title, slug, prefix, excerpt, metatitle, meta, tags, hero, intro, mapt, cats, note, outro, areas.."""
        secs=[]; spots=[]
        for h2,pick,*intro in groups:
            its=[a for a in s.A if not a['plain'] and (pick(a) if callable(pick) else a['cat'] in pick or a['name'] in pick)]
            sec={'h2':h2,'items':[{'name':a['name'],'line':a['line'],'photo':a['photo'],'text':a['text']} for a in its]}
            if intro: sec['intro']=intro[0]
            secs.append(sec)
            for a in its: spots.append([a['cat'],a['name'],a['la'],a['lo'],a['line'].split(' · ')[0] if k.get('shortline') else a['line'],a['card'],'',a['go']])
        n=len([a for a in s.A if not a['plain']]); assert len(spots)==n,(len(spots),n,[a['name'] for a in s.A if a['name'] not in [q[1] for q in spots]])
        pl=[a['name'] for a in s.A if a['plain']]
        for a in s.A:
            if a['plain']: spots.append([a['cat'],a['name'],a['la'],a['lo'],a['line'],a['card'],'',a['go']])
        mp=dict(title=k['mapt'],cats=k['cats'],spots=spots,note=k.get('note','')); mp.update(k.get('mapx',{}))
        s.st=dict(title=k['title'],slug=k['slug'],imgprefix=k['prefix'],excerpt=k['excerpt'],metatitle=k.get('metatitle') or k['title'],meta=k['meta'],tags=k['tags']+['Homepage Story','Maps','#read-next','#photo-permission'],hero=k['hero'],intro=k['intro'],map=mp,sections=secs,outro=k.get('outro',[]),plain=pl)
        return s.st
    def check(s):
        st=s.st; print(st['title'],'|',len(s.A),'places',kit.lint(st)); print('   title',len(st['title']),'meta',len(st['meta']),'metatitle',len(st['metatitle']),'excerpt',len(st['excerpt']))
        small=[(a['name'],a['photo']['w']) for a in s.A if a['photo'] and a['photo'].get('im') and a['photo']['w']<800]; 
        if small: print('   small photos',small)
        L=[len(re.sub('<[^>]+>','',' '.join(a['text'])).split()) for a in s.A if a['text']]; print('   words per place',min(L),sum(L)//len(L),max(L))
        d=[(a['name'],b['name']) for i,a in enumerate(s.A) for b in s.A[i+1:] if abs(a['la']-b['la'])<.00003 and abs(a['lo']-b['lo'])<.00003]
        if d: print('   same spot',d[:6])
    def pack(s,sheet=True):
        """one file with everything in it: the draft and its photos (own photos inside, free ones fetched by the browser)"""
        import copy; st={**s.st}; imgs=[]; perm=[]
        def put(p,name):
            q={k:v for k,v in p.items() if k!='im'}
            if 'storage.ghost.io' in p['src']: q['ghost']=p['src']; return q
            key=f'@@IMG{len(imgs)}@@'; o={'key':key,'name':kit.slugify(name)[:90]+'.jpg','url':p['src'] if not p.get('im') else ''}
            if p.get('im'):
                f=io.BytesIO(); p['im'].save(f,'WEBP',quality=80,method=5); o['data']=base64.b64encode(f.getvalue()).decode(); o['url']='own:'+hashlib.md5(f.getvalue()).hexdigest()
            imgs.append(o); q['ghost']=key; return q
        st['hero']=put(st['hero'],st['slug']+'-top'); st['sections']=[{**sec,'items':[{**it,'photo':put(it['photo'],st['imgprefix']+' '+it['name']) if it.get('photo') else None} for it in sec['items']]} for sec in st['sections']]
        h=st['hero']; post={'title':st['title'],'slug':st['slug'],'status':'draft','custom_excerpt':st['excerpt'],'meta_title':st['metatitle'],'meta_description':st['meta'],'tags':[{'name':t} for t in st['tags']],'feature_image':h['ghost'],'feature_image_alt':h['alt'][:180],'feature_image_caption':kit.caption(h),'visibility':'public'}
        d={'post':post,'lexical':kit.lexical(st),'images':imgs}; t=json.dumps(d,ensure_ascii=False)
        parts=[]; name=s.story
        if len(t)<3_600_000: open(f'{UP}{name}.json','w').write(t); parts=[f'{name}.json']
        else:
            big=[o for o in imgs if o.get('data')]; chunk=[]; size=0; k=0
            for o in big:
                if size+len(o['data'])>3_400_000: open(f'{UP}{name}.p{k}.json','w').write(json.dumps({'data':{x['key']:x['data'] for x in chunk}})); parts.append(f'{name}.p{k}.json'); k+=1; chunk=[]; size=0
                chunk.append(o); size+=len(o['data'])
            open(f'{UP}{name}.p{k}.json','w').write(json.dumps({'data':{x['key']:x['data'] for x in chunk}})); parts.append(f'{name}.p{k}.json')
            for o in imgs: o.pop('data',None)
            open(f'{UP}{name}.json','w').write(json.dumps(d,ensure_ascii=False)); parts.append(f'{name}.json')
        for a in s.A+([{'name':'(top photo)','photo':s.st['hero']}]):
            p=a['photo']
            if p and p.get('biz'): perm.append({'story':st['title'],'place':a['name'] if a['name']!='(top photo)' else next((x['name'] for x in s.A if x['photo'] and x['photo'].get('key')==p['key']),p['by']),'by':p['by'],'page':p['page'],'ig':p['ig'],'key':p['key'],'st':p['story'],'top':a['name']=='(top photo)'})
        json.dump(perm,open(f'{N}perm_{name}.json','w')); print('packed',[(p,round(os.path.getsize(UP+p)/1e6,2)) for p in parts],len(imgs),'photos,',len({x['place'] for x in perm}),'to ask'); return parts
    def look(s,cols=6,W=300):
        """a quick sheet of the photos as they will be cropped"""
        from PIL import ImageDraw,ImageFont; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13); L=[a for a in s.A if a['photo'] and a['photo'].get('im')]; H=round(W*.8); R=(len(L)+cols-1)//cols; o=Image.new('RGB',(cols*(W+6),R*(H+20)),'white'); g=ImageDraw.Draw(o)
        for i,a in enumerate(L): im=a['photo']['im'].copy(); im.thumbnail((W,H)); x,y=i%cols*(W+6),i//cols*(H+20); g.text((x+2,y+2),f"{a['name'][:34]} {a['photo']['w']}x{a['photo']['h']}",fill='black',font=F); o.paste(im,(x,y+18))
        f=f'{N}sheets/look_{s.story}.jpg'; o.save(f,quality=82); print(f,o.size)
def fl(r,cap,alt): return dict(src=r['full'],w=r['w'],h=r['h'],alt=alt,cap=cap,by=re.sub(r' from .*| - .*','',r['by']).strip(),page=r['page'],lic=r['lic'])
GHI='https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/images/'
def ours(f,w,h,alt,by='The Bold Italic',page='',cap='',lic='',kind=''):
    """a picture already in our own archive: f = path after content/images/"""
    return dict(src=GHI+f,w=w,h=h,alt=alt,cap=cap,by=by,page=page,lic=lic,biz=False,key='',story='',kind=kind)

# Finds photos TBI may use: flickr('words') or flickr('', extra='&lat=37.78&lon=-122.42&radius=0.1&has_geo=1'), commons('words').
# Each result says who took it, its license, its page and whether it is ok to use. sheet(list, 'out.jpg') lays them out to look at.
# Wikimedia limits this machine; when commons() comes back empty, ask its API from a browser tab on commons.wikimedia.org instead.
import json,re,urllib.request,urllib.parse,time,hashlib,os,html,sys
C=os.path.dirname(os.path.abspath(__file__))+'/cache/'
UA='TBI-maps/1.0 (https://www.thebolditalic.com; info@thebolditalic.com)'; BR='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
def get(u,ua=UA,tries=7,binary=False,wait=2,ok404=False):
    f=C+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f): return open(f,'rb').read() if binary else open(f,encoding='utf8',errors='replace').read()
    for t in range(tries):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':ua}),timeout=60); b=r.read(); open(f,'wb').write(b); return b if binary else b.decode('utf8','replace')
        except urllib.error.HTTPError as e:
            if e.code in(429,503): time.sleep(min(60,int(e.headers.get('retry-after') or 5)+wait*t)); continue
            if e.code==404: return None
            time.sleep(3)
        except Exception as e: time.sleep(3+t*2)
    return None
strip=lambda s:html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',s or ''))).strip()
OKL=re.compile(r'^(CC0|CC BY(-SA)?( \d\.\d)?( \w+)?$|CC BY(-SA)? |Public domain|PD|No restrictions)',re.I)
def _commons(pages):
    out=[]
    for p in sorted(pages.values(),key=lambda x:x.get('index',0)):
        if not p.get('imageinfo'): continue
        i=p['imageinfo'][0]; m=i.get('extmetadata',{}); v=lambda k:strip(m.get(k,{}).get('value',''))
        lic=v('LicenseShortName')
        if not re.match(r'image/(jpeg|png|webp|tiff)',i.get('mime','')) or i['width']<700: continue
        out.append({'src':'commons','title':p['title'][5:],'w':i['width'],'h':i['height'],'lic':lic,'ok':bool(re.match(r'(CC0|CC BY(-SA)?\b(?!-N)|Public domain|PD|No restrictions)',lic,re.I)) and 'NC' not in lic and 'ND' not in lic,'licurl':m.get('LicenseUrl',{}).get('value',''),'by':v('Artist')[:90],'credit':v('Credit')[:90],'date':v('DateTimeOriginal')[:16],'desc':v('ImageDescription')[:260],'page':i['descriptionurl'],'full':i['url'],'thumb':i.get('thumburl') or i['url'],'lat':None})
    return out
def commons(q,n=12):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrnamespace':6,'gsrlimit':n,'gsrsearch':q+' filetype:bitmap','prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':480})
    d=json.loads(get(u) or '{}'); return _commons(d.get('query',{}).get('pages',{}))
def commons_geo(lat,lng,r=60,n=20):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'geosearch','ggsnamespace':6,'ggslimit':n,'ggscoord':f'{lat}|{lng}','ggsradius':r,'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':480})
    d=json.loads(get(u) or '{}'); return _commons(d.get('query',{}).get('pages',{}))
FL={'4':'CC BY 2.0','5':'CC BY-SA 2.0','7':'No known restrictions','8':'US government','9':'CC0','10':'Public domain','11':'CC BY 4.0','12':'CC BY-SA 4.0'}
def _walk(o):
    if isinstance(o,dict):
        yield o
        for v in o.values(): yield from _walk(v)
    elif isinstance(o,list):
        for v in o: yield from _walk(v)
def flickr(q,lic='4,5,7,8,9,10,11,12',extra=''):
    u='https://www.flickr.com/search/?text='+urllib.parse.quote(q)+'&license='+urllib.parse.quote(lic)+extra
    h=get(u,BR); 
    if not h: return []
    m=re.search(r'modelExport:\s*(\{.*?\}),\s*\n\s*auth',h,re.S)
    if not m: return []
    try: d=json.loads(m.group(1))
    except Exception as e: return []
    out=[]; seen=set()
    for o in _walk(d):
        if 'sizes' in o and 'license' in o and 'id' in o and o['id'] not in seen:
            s=o['sizes']; s=s.get('data',s); best=None; th=None
            for k,x in s.items():
                x=x.get('data',x) if isinstance(x,dict) else {}
                if not x.get('url'): continue
                w=int(x.get('width') or 0); uu=('https:' if x['url'].startswith('//') else '')+x['url']
                if not best or w>best[0]: best=(w,int(x.get('height') or 0),uu)
                if 300<=w<=520 and (not th or w>th[0]): th=(w,uu)
            if not best: continue
            seen.add(o['id']); L=str(o['license'])
            out.append({'src':'flickr','title':strip(o.get('title')),'w':best[0],'h':best[1],'lic':FL.get(L,L),'ok':L in FL,'by':o.get('realname') or o.get('username') or o.get('ownerNsid'),'date':str(o.get('dateTaken') or '')[:10],'desc':strip(str(o.get('description') or ''))[:260],'page':'https://www.flickr.com/photos/'+str(o.get('pathAlias') or o.get('ownerNsid'))+'/'+str(o['id'])+'/','full':best[2],'thumb':(th or (0,best[2]))[1]})
    return out
def sheet(items,path,cols=4,cw=330,ch=248,start=0):
    from PIL import Image,ImageDraw,ImageFont; import io
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12); rows=(len(items)+cols-1)//cols; im=Image.new('RGB',(cols*cw,max(1,rows)*(ch+46)),'white'); d=ImageDraw.Draw(im)
    for n,x in enumerate(items):
        X,Y=(n%cols)*cw,(n//cols)*(ch+46)
        try:
            b=get(x['thumb'],BR if x['src']=='flickr' else UA,binary=True); t=Image.open(io.BytesIO(b)).convert('RGB'); t.thumbnail((cw-6,ch)); im.paste(t,(X+3,Y))
        except Exception as e: d.text((X+5,Y+80),'no picture '+str(e)[:30],fill='red',font=f)
        d.rectangle((X+3,Y,X+40,Y+20),fill='black'); d.text((X+8,Y+3),str(n+start),fill='white',font=f)
        d.text((X+5,Y+ch+2),(('' if x['ok'] else 'NO ')+x['lic']+' '+x['date'][:10]+' '+str(x['w'])+' '+x['by'])[:52],fill='black' if x['ok'] else 'red',font=f); d.text((X+5,Y+ch+17),x['title'][:52],fill='#333',font=f); d.text((X+5,Y+ch+31),x.get('for','')[:52],fill='#06c',font=f)
    im.save(path,quality=82)
if __name__=='__main__':
    for q in sys.argv[1:]:
        a=commons(q,8); b=flickr(q); print(q,'| commons',len(a),[x['lic'] for x in a][:5],'| flickr',len(b),[(x['title'][:30],x['lic'],x['w'],x['by']) for x in b[:4]])

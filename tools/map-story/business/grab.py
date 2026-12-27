"""python3 grab.py story : for every place in lists/<story>.txt ('key|name|site[ site ...]') opens the business's own pages, keeps its biggest photos
   (cand/<story>/<key>/N.jpg, meta.json says where each came from) and the page text (text.txt)"""
import sys,os,re,json,hashlib,html,io,urllib.request,urllib.parse,ssl,threading
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
from PIL import Image,ImageOps
Image.MAX_IMAGE_PIXELS=200_000_000
B=''; UA='Mozilla/5.0 (compatible; TBI-maps/1.0; +https://www.thebolditalic.com/about/)'
def get(u,n=12_000_000):
    f=B+'cache/'+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f): return open(f,'rb').read()
    try:
        p=urllib.parse.urlsplit(u); u2=urllib.parse.urlunsplit((p.scheme,p.netloc.encode('idna').decode(),urllib.parse.quote(p.path,safe="/%:@!$&'()*+,;=~-._"),urllib.parse.quote(p.query,safe="=&%/:+,;@?~-._!$'()*"),''))
        r=urllib.request.urlopen(urllib.request.Request(u2,headers={'User-Agent':UA,'Accept':'text/html,image/avif;q=0,image/webp,image/*,*/*;q=0.8','Accept-Language':'en-US,en'}),timeout=25); b=r.read(n)
    except Exception as e: b=b'ERR '+str(e)[:90].encode()
    open(f,'wb').write(b); return b
BADN=re.compile(r'logo|icon|favicon|sprite|badge|award|michelin|yelp|tripadvisor|opentable|resy|doordash|grubhub|ubereats|placeholder|spinner|loading|pixel|avatar|banner-ad|payment|visa|amex|flag|map[-_.]|gift.?card|qr[-_]?code|signature|menu.*\.(png)|\.svg|\.gif',re.I)
def big(u):
    u=html.unescape(u).strip()
    if 'squarespace' in u: return re.sub(r'\?.*$','',u)+'?format=1500w'
    m=re.search(r'(https?://static\.wixstatic\.com/media/[^/?"\']+)',u)
    if m: return m.group(1)
    if 'cdn.shopify' in u or '/cdn/shop/' in u: return re.sub(r'_(\d+x\d*|x\d+|small|medium|large|grande|compact|master)(@\dx)?(?=\.(jpe?g|png|webp))','',re.sub(r'([?&])(width|height|crop)=[^&]*','',u))
    if 'getbento' in u: return re.sub(r'\?.*$','',u)+'?w=1600&fit=max&auto=compress,format'
    if re.search(r'-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp)$)',u): return re.sub(r'-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp)$)','',u)
    if 'popmenucloud' in u or 'imgix' in u: return re.sub(r'\?.*$','',u)
    return u
def num(x):
    m=re.match(r'\d+(\.\d+)?',x[-1]) if len(x)>1 else None; return float(m.group(0)) if m else 0
def urls(b,base):
    s=BeautifulSoup(b,'lxml'); out=[]
    for m in s.select('meta[property="og:image"],meta[name="twitter:image"],meta[property="og:image:secure_url"]'): out.append(m.get('content') or '')
    for t in s.find_all(['img','source','div','a','section','figure','span','li','video']):
        for a in ('srcset','data-srcset','data-lazy-srcset'):
            if t.get(a):
                c=[x.strip().split(' ') for x in t[a].split(', ') if x.strip()]; c=sorted(c,key=num); out.append(c[-1][0] if c else '')
        for a in ('src','data-src','data-lazy-src','data-image','data-original','data-bg','data-background','data-background-image','data-lazy','data-large_image','data-full','poster','data-image-src'):
            if t.name=='a': break
            if isinstance(t.get(a),str): out.append(t[a])
        if t.name=='a' and re.search(r'\.(jpe?g|png|webp)(\?|$)',t.get('href') or '',re.I): out.append(t['href'])
        for m in re.findall(r'url\((?:&quot;|["\'])?([^)"\']+)',t.get('style') or ''): out.append(m)
    t=b.decode('utf8','replace').replace('\\/','/').replace('\\u002F','/')
    out+=re.findall(r'https?://static\.wixstatic\.com/media/[\w~%.\-]+?\.(?:jpe?g|png|webp)',t)+re.findall(r'https?://images\.squarespace-cdn\.com/content/[^"\'\\ )<&?]+',t)+[('https:' if x.startswith('//') else '')+x for x in re.findall(r'(?:https?:)?//[^"\'\\ )<&]+?/cdn/shop/files/[^"\'\\ )<&?]+?\.(?:jpe?g|png|webp)',t)]+re.findall(r'https?://[^"\'\\ )<]+?\.(?:jpe?g|webp)(?=["\'\\ )<?])',t)
    seen=[]; S=set()
    for u in out:
        u=u.strip()
        if not u or u.startswith('data:'): continue
        u=big(urllib.parse.urljoin(base,u)); k=re.sub(r'\?.*','',u)
        if k in S or BADN.search(k.split('/')[-1]) or not u.startswith('http'): continue
        S.add(k); seen.append(u)
    for x in s(['script','style','noscript','svg','nav']): x.decompose()
    txt=re.sub(r'\s+',' ',s.get_text(' ')).strip(); links=[(urllib.parse.urljoin(base,a.get('href')),a.get_text(' ',strip=True).lower()) for a in BeautifulSoup(b,'lxml').find_all('a',href=True)]
    return seen,txt,links
WANT=re.compile(r'about|story|gallery|photo|visit|location|contact|menu|our-|space|hours|class|workshop|history|cafe|store|shop$|bakery|faq|info',re.I)
def place(story,key,name,sites):
    try: return _place(story,key,name,sites)
    except Exception as e: return key,0,'FAILED '+repr(e)[:80]
def _place(story,key,name,sites):
    d=f'{B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True)
    if os.path.exists(d+'meta.json') and not os.environ.get('AGAIN'): return key,len(json.load(open(d+'meta.json'))),'(had)'
    I=[]; T=[]; err=[]
    for site in sites:
        if re.search(r'\.(jpe?g|png|webp)(\?|$)',site,re.I): I.append((site,site)); continue
        b=get(site)
        if b.startswith(b'ERR '): err.append(b.decode()[:60]); continue
        u,t,l=urls(b,site); I+=[(x,site) for x in u]; T.append('['+site+'] '+t)
        host=urllib.parse.urlsplit(site).netloc.replace('www.',''); more=[]
        for h,x in l:
            p=urllib.parse.urlsplit(h)
            if host in p.netloc and WANT.search(p.path+' '+x) and not re.search(r'\.(pdf|jpe?g|png)$|#|cart|account|login|blog/|product|/events?/|tel:|mailto:|gift|career|job',h,re.I):
                h=h.split('#')[0].split('?')[0]
                if h not in more and h.rstrip('/')!=site.rstrip('/'): more.append(h)
        more.sort(key=lambda h:(0 if re.search(r'about|story|history',h,re.I) else 1 if re.search(r'gallery|photo|space|visit|location',h,re.I) else 2,len(h)))
        for h in more[:6]:
            b=get(h)
            if b.startswith(b'ERR ') or b[:4]==b'%PDF': continue
            u,t,_=urls(b,h); I+=[(x,h) for x in u]; T.append('['+h+'] '+t)
    open(d+'text.txt','w').write('\n\n'.join(T))
    seen=set(); meta=[]; tried=0
    for u,pg in I:
        k=re.sub(r'\?.*','',u)
        if k in seen: continue
        seen.add(k); tried+=1
        if tried>46 or len(meta)>=14: break
        b=get(u,25_000_000)
        if b.startswith(b'ERR ') or len(b)<25000: continue
        try:
            im=Image.open(io.BytesIO(b)); im=ImageOps.exif_transpose(im)
            if im.mode in('RGBA','LA','P'):
                a=im.convert('RGBA'); 
                if a.getextrema()[3][0]<250: continue
                im=a
            im=im.convert('RGB')
        except Exception: continue
        w,h=im.size
        if w<760 or h<480 or not .5<w/h<2.7: continue
        t=im.resize((48,48)).tobytes(); c=len(set((t[i]//24,t[i+1]//24,t[i+2]//24) for i in range(0,len(t),3)))
        if c<26: continue
        im.thumbnail((1800,1800)); n=len(meta); im.save(f'{d}{n}.jpg',quality=90); meta.append({'src':u,'page':pg,'w':w,'h':h})
    json.dump(meta,open(d+'meta.json','w')); return key,len(meta),' '.join(err)
def lst(story): return [l.rstrip('\n').split('|') for l in open(f'{B}lists/{story}.txt') if l.strip() and not l.startswith('#')]
if __name__=='__main__':
    os.makedirs(B+'cache',exist_ok=True)
    for story in sys.argv[1:]:
        L=[x for x in lst(story) if len(x)>2 and x[2].strip()]
        with ThreadPoolExecutor(8) as ex: R=list(ex.map(lambda x:place(story,x[0],x[1],x[2].split()),L))
        print(story,len(R),'places;',' '.join(f'{k}:{n}{" "+e if e else ""}' for k,n,e in R))

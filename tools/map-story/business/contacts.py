"""python3 contacts.py : for every business whose photos are in perm_*.json, finds the email, contact page and Instagram on its own website -> contacts.json"""
import json,glob,re,html,ssl,urllib.request,collections,sys
from urllib.parse import urlparse,urljoin
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36','Accept':'text/html,*/*;q=.8'}
rows=[]
for f in sorted(glob.glob('perm_*.json')): rows+=[dict(x,f=f[5:-5]) for x in json.load(open(f))]
site={}   # story/key -> website from the lists
for f in glob.glob('lists/*.txt'):
    st=f[6:-4]
    for l in open(f,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)>=3:
            u=[x for x in p[2].split() if x.startswith('http')]
            if u: site[(st,p[0])]=u[0]
own=collections.OrderedDict()
for x in rows:
    o=own.setdefault(x['by'],{'web':'','ig':''}); n=urlparse(x['page']).netloc
    if x['ig']: o['ig']=x['ig']
    if 'instagram.com' not in n and 'thebolditalic' not in n: o['web']=f'https://{n}/'; o['pg']=x['page']
    elif not o['web'] and (x['st'],x['key']) in site: o['web']=site[(x['st'],x['key'])]; o['guess']=True
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20,context=ssl.create_default_context()); return r.geturl(),r.read(1_500_000).decode('utf8','ignore')
    except Exception as e: return u,''
BAD=re.compile(r'sentry|wixpress|example|\.png|\.jpg|\.webp|\.gif|@2x|godaddy|squarespace|yourdomain|domain\.com|email\.com|bentobox|getbento|user@|name@|wordpress|schema|shopify\.com|toasttab|popmenu|latofonts|typemade|impallari|pixelspread|indiantype|sansoxygen|rfuenzalida|tipografia|@sentry|cloudfl',re.I)
def mails(h):
    h=html.unescape(h); out=[]
    for m in re.findall(r'mailto:([^"\'?>\s]+)',h)+re.findall(r'[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,6}',re.sub(r'<script.*?</script>|<style.*?</style>','',h,flags=re.S)):
        m=urllib.request.unquote(m).strip().strip('.').lower()
        if '@' in m and not BAD.search(m) and m not in out and len(m)<60: out.append(m)
    # Cloudflare-protected addresses
    for c in re.findall(r'data-cfemail="([0-9a-f]+)"',h):
        k=int(c[:2],16); m=''.join(chr(int(c[i:i+2],16)^k) for i in range(2,len(c),2)).lower()
        if '@' in m and m not in out: out.append(m)
    return out
def igs(h):
    c=collections.Counter(x.lower() for x in re.findall(r'instagram\.com/([A-Za-z0-9_.]{2,30})',html.unescape(h).replace('\\/','/')) if x.lower() not in ('p','reel','explore','accounts','stories','reels','tv','embed.js','static','web','developer','about'))
    return [a for a,_ in c.most_common(3)]
def one(it):
    k,o=it; r=dict(o); 
    if not o['web']: return k,r
    u,h=get(o['web']); r['up']=bool(h); em=mails(h); ig=igs(h); cp=''
    L=re.findall(r'<a[^>]+href="([^"#]+)"[^>]*>(.*?)</a>',h,re.S)
    for a,t in L:
        if re.search(r'contact',a+' '+re.sub('<[^>]+>','',t),re.I) and not a.startswith(('mailto','tel','javascript')): cp=urljoin(u,html.unescape(a)); break
    if cp:
        u2,h2=get(cp); em+= [m for m in mails(h2) if m not in em]; ig=ig or igs(h2)
        if not h2: cp=''
    r.update(email=em[:3],contact=cp,igs=ig); return k,r
with ThreadPoolExecutor(14) as ex: res=dict(ex.map(one,own.items()))
json.dump(res,open('contacts.json','w'),ensure_ascii=False,indent=0)
print(len(res),'owners; website up',sum(1 for r in res.values() if r.get('up')),'; with email',sum(1 for r in res.values() if r.get('email')),'; contact page',sum(1 for r in res.values() if r.get('contact')),'; Instagram',sum(1 for r in res.values() if r.get('ig') or r.get('igs')))
print('nothing:',[k for k,r in res.items() if not (r.get('email') or r.get('contact') or r.get('ig') or r.get('igs'))])

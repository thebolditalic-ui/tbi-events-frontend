"""second pass: the owners contacts_la.py found nothing for, with the picture collector's own fetcher, plus their saved pages"""
import json,re,glob,os,html,sys
sys.argv=['x']; import grab
src=open('contacts_la.py').read(); env={}
exec(src[:src.index("with ThreadPoolExecutor")],env)
C=json.load(open('contacts_la.json')); L={}
for f in glob.glob('lists/la*.txt'):
    for l in open(f,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)>=3: L[(f[6:-4],p[0])]=p
rows=[]
for f in sorted(glob.glob('perm_la*.json')):
    if 'late' not in f: rows+=json.load(open(f))
def posts(h):
    f=f'cache/ig_{h}.html'
    if not os.path.exists(f): return 0
    t=open(f,errors='replace').read(); return t.count('shortcode')
from urllib.parse import urljoin
def fix(k,r):
    x=[y for y in rows if y['by']==k][0]; p=L.get((x['st'],x['key'])) or ['','','','']
    U=[]; pg=x['page'] if 'instagram' not in x['page'] and 'thebolditalic' not in x['page'] and not re.search(r'cloudinary|squarespace|wixstatic|getbento|shopify|sanity',x['page']) else ''
    for u in [pg,r.get('web')]+(p[2].split() if len(p)>2 else []):
        if u and u not in U: U.append(u)
    em=list(r.get('email') or []); ig=list(r.get('igs') or []); cp=r.get('contact') or ''
    for u in U[:4]:
        b=grab.get(u)
        if b.startswith(b'ERR'): continue
        h=b.decode('utf8','replace'); r['web']=r.get('web') or u; r['up']=True
        em+=[m for m in env['mails'](h) if m not in em]; ig+=[i for i in env['igs'](h) if i not in ig]
        if not cp:
            for a,t in re.findall(r'<a[^>]+href="([^"#]+)"[^>]*>(.*?)</a>',h,re.S):
                if re.search(r'contact',a+' '+re.sub('<[^>]+>','',t),re.I) and not a.startswith(('mailto','tel','javascript')): cp=urljoin(u,html.unescape(a)); break
            if cp:
                b2=grab.get(cp)
                if b2.startswith(b'ERR'): cp=''
                else: h2=b2.decode('utf8','replace'); em+=[m for m in env['mails'](h2) if m not in em]; ig+=[i for i in env['igs'](h2) if i not in ig]
        if em or ig: break
    t=''; 
    try: t=open(f"cand/{x['st']}/{x['key']}/text.txt",errors='replace').read()
    except Exception: pass
    em+=[m for m in env['mails'](t) if m not in em]
    if not ig: ig=[h for h in (p[3].split() if len(p)>3 else []) if posts(h)>0]
    r.update(email=em[:3],igs=ig[:3],contact=cp); return r
todo=[k for k,r in C.items() if not (r.get('email') or r.get('ig') or r.get('igs'))]
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(6) as ex:
    for k,r in zip(todo,ex.map(lambda k:fix(k,C[k]),todo)): C[k]=r; print(k,'|',r.get('email'),r.get('igs'),r.get('contact')[:60],r.get('web'))
json.dump(C,open('contacts_la.json','w'),ensure_ascii=False,indent=0)

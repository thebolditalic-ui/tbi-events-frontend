"""python3 pricescan.py "Name|street or city" ... : finds a restaurant's own site in the open places list and says which of its pages list prices"""
import sys,re,html,sqlite3,urllib.parse as U,concurrent.futures as F; sys.path.insert(0,'/home/claude/work/build/n20')
import grab
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db',check_same_thread=False)
cols=[r[1] for r in c.execute('pragma table_info(p)')]
def find(q):
    n,h=(q.split('|')+[''])[:2]; r=c.execute("select name,addr,city,web,status,lat,lng from p where name like ? and (addr like ? or city like ?) and web<>'' order by conf desc limit 1",('%'+re.sub(r"['’& ]",'%',n)+'%','%'+h+'%','%'+h+'%')).fetchone(); return r
def text(b):
    if b[:4]==b'%PDF':
        import subprocess,tempfile; f=tempfile.NamedTemporaryFile(suffix='.pdf'); f.write(b); f.flush(); return subprocess.run(['pdftotext','-layout',f.name,'-'],capture_output=True,text=True).stdout
    return html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<(script|style).*?</\1>',' ',b.decode('utf8','replace'),flags=re.S)))
def prices(t): return len(re.findall(r'\$ ?\d{1,2}(?:\.\d\d)?\b|\b\d{1,2}\.\d\d\b|\| ?\d{1,2}\b',t))
def one(q):
    r=find(q)
    if not r: return q,None,[]
    w=(r[3] or '').split(' ')[0].strip('|,;'); out=[]
    try: b=grab.get(w)
    except Exception as e: return q,r,[str(e)[:50]]
    if b.startswith(b'ERR'): return q,r,[b.decode()[:50]]
    out.append((prices(text(b)),w)); t=b.decode('utf8','replace'); L=[]
    for h in re.findall(r'href="([^"]+)"',t):
        h=U.urljoin(w,h.replace('&amp;','&')).split('#')[0]
        if re.search(r'menu|\.pdf|dinner|food',h,re.I) and not re.search(r'\.(css|js|png|jpe?g|svg|webp|ico)|instagram|facebook|doordash|ubereats|grubhub|gift',h,re.I): L.append(h)
    for h in list(dict.fromkeys(L))[:5]:
        try: x=grab.get(h)
        except Exception: continue
        if not x.startswith(b'ERR'): out.append((prices(text(x)),h))
    return q,r,sorted(out,key=lambda z:-z[0] if isinstance(z,tuple) else 0)[:2]
if __name__=='__main__':
    with F.ThreadPoolExecutor(8) as ex:
        for q,r,o in ex.map(one,sys.argv[1:]): print(q,'|',(r[0],r[1],r[2],r[4]) if r else 'not in the list','|',o)

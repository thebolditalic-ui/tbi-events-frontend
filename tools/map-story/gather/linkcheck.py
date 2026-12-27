import json,urllib.request,urllib.error,re,ssl
from concurrent.futures import ThreadPoolExecutor
L=json.load(open('/tmp/links.json')); U=[u for u in L if not re.search(r'flickr\.com|instagram\.com|inaturalist|loc\.gov|creativecommons|propublica',u)]
H={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36','Accept':'text/html,*/*'}
def f(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=25); b=r.read(60000).decode('utf8','replace'); return u,r.status,r.geturl(),re.sub(r'\s+',' ',(re.search(r'(?is)<title[^>]*>(.*?)</title>',b) or [0,''])[1])[:70]
    except urllib.error.HTTPError as e: return u,e.code,'',''
    except Exception as e: return u,0,repr(e)[:80],''
with ThreadPoolExecutor(10) as x: R=list(x.map(f,U))
json.dump(R,open('/tmp/linkres.json','w'))
print(len(R))
for u,s,g,t in R:
    if s!=200 and s not in (403,429,405,406): print(s,u,g,L[u])

# Library of Congress prints and photographs (public domain mostly). loc.py "query" ["query2" ...]
import sys,json,urllib.request,urllib.parse,time,re
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126 Safari/537.36'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
for q in sys.argv[1:]:
    try:
        d=json.loads(get('https://www.loc.gov/pictures/search/?q='+urllib.parse.quote(q)+'&fo=json&c=40'))
    except Exception as e:
        print('##',q,'ERR',e); time.sleep(5); continue
    r=d.get('results',[])
    print('##',q,len(r))
    for x in r:
        print('  ',x.get('pk'),'|',x.get('title','')[:110],'|',(x.get('creator') or '')[:40],'|',x.get('created_published_date','')[:30],'|',x['image'].get('full','')[:120])
    time.sleep(2)

import json,urllib.request,urllib.parse,sys,os
sys.path.insert(0,'.')
def soda(ds,**k):
    out=[]; off=0
    while True:
        u=f'https://data.sf.gov/resource/{ds}.json?'+urllib.parse.urlencode({**{'$'+a:b for a,b in k.items()},'$limit':50000,'$offset':off}); r=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'TBI-maps/1.0'}),timeout=120).read()); out+=r
        if len(r)<50000: return out
        off+=50000
if __name__=='__main__':
    m=json.loads(urllib.request.urlopen('https://data.sf.gov/resource/tvy3-wexg.json?$limit=1',timeout=60).read()); print('inspections',list(m[0].keys()))
    b=json.loads(urllib.request.urlopen('https://data.sf.gov/resource/g8m3-pdis.json?$limit=1',timeout=60).read()); print('businesses',list(b[0].keys()))
    for q in ('legacy business registry','registered business locations','health inspection'):
        r=json.loads(urllib.request.urlopen('https://data.sf.gov/api/catalog/v1?'+urllib.parse.urlencode({'q':q,'limit':6,'domains':'data.sf.gov','search_context':'data.sf.gov'}),timeout=60).read()); print(q,[(x['resource']['id'],x['resource']['name'][:60],x['resource']['updatedAt'][:10]) for x in r['results']])

import json,urllib.request,urllib.parse
UA={'User-Agent':'TBI-maps/1.0 (hello@thebolditalic.com)'}
def g(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90))
u='https://api.censusreporter.org/1.0/data/show/latest?table_ids=B19013,B01003,B25003,B25064,B25077,B01002,B19001&geo_ids=860%7C05000US06037'
try:
    d=g(u); json.dump(d,open('acs.json','w')); print(d['release'],len(d['data']))
except Exception as e: print('ERR',e, getattr(e,'read',lambda:b'')()[:400])

import json,urllib.request,urllib.parse,time,os,io
from PIL import Image
UA='TBI-maps/1.0 (https://www.thebolditalic.com; info@thebolditalic.com)'
def get(u,b=False):
    r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=60).read(); return r if b else json.loads(r)
out=[];seen=set()
for lic in ('cc-by','cc0','cc-by-sa'):
    for pg in (1,2):
        d=get('https://api.inaturalist.org/v1/observations?'+urllib.parse.urlencode(dict(taxon_name='Jacaranda',lat=34.05,lng=-118.25,radius=70,photo_license=lic,per_page=200,page=pg))); time.sleep(1.2)
        for o in d['results']:
            for p in o['photos']:
                if p['id'] in seen or (p.get('license_code') or '') not in ('cc-by','cc0','cc-by-sa'): continue
                seen.add(p['id']); out.append(dict(pid=p['id'],lic=p['license_code'],url=p['url'].replace('square','original'),dim=p.get('original_dimensions'),who=(o['user'].get('name') or o['user']['login']),login=o['user']['login'],loc=o.get('location'),place=o.get('place_guess'),date=o.get('observed_on'),oid=o['id'],attr=p.get('attribution')))
        if len(d['results'])<200: break
print(len(out)); os.makedirs('inat',exist_ok=True)
for x in out:
    f=f"inat/{x['pid']}.jpg"
    if os.path.exists(f): continue
    try:
        im=Image.open(io.BytesIO(get(x['url'].replace('original','large'),True))).convert('RGB'); im.save(f,quality=88); time.sleep(.7)
    except Exception as e: print(x['pid'],repr(e)[:80])
json.dump(out,open('inat.json','w'))
import collections; print(collections.Counter(x['lic'] for x in out),collections.Counter((x['date'] or '')[5:7] for x in out))

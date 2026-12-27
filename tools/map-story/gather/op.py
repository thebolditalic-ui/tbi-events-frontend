import sys,json,urllib.request,urllib.parse
q=sys.argv[1]
for h in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'):
    try:
        r=urllib.request.Request(h,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'TBI map research'}); d=json.loads(urllib.request.urlopen(r,timeout=60).read())
        for e in d['elements']:
            t=e.get('tags',{}); c=e.get('center',e); print(round(c.get('lat',0),5),round(c.get('lon',0),5),t.get('name') or t.get('inscription','')[:50],'|',{k:v for k,v in t.items() if k in('historic','tomb','memorial','cemetery','landuse','tourism','wikipedia','natural','leisure')})
        break
    except Exception as e: print(h,repr(e)[:120])

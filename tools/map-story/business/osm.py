import json,urllib.request,urllib.parse,sys,hashlib,os,time
UA='TBI-maps/1.0 (https://www.thebolditalic.com; info@thebolditalic.com)'
def q(s):
    f='cache/osm_'+hashlib.md5(s.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    for t in range(6):
        for h in ('https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'):
            try:
                d=json.loads(urllib.request.urlopen(urllib.request.Request(h,data=urllib.parse.urlencode({'data':s}).encode(),headers={'User-Agent':UA}),timeout=50).read()); json.dump(d,open(f,'w')); return d
            except Exception as e: err=(h,str(e)[:80])
        print(err,file=sys.stderr); time.sleep(4)
    return {'elements':[]}
if __name__=='__main__':
    names=sys.argv[1:]
    s='[out:json][timeout:40];('+''.join(f'nwr["name"~"{n}",i](37.70,-122.52,37.835,-122.35);' for n in names)+');out center tags 60;'
    for e in q(s)['elements']:
        t=e['tags']; la=e.get('lat') or e['center']['lat']; lo=e.get('lon') or e['center']['lon']; print(round(la,5),round(lo,5),t.get('name'),'|',{k:v for k,v in t.items() if k in('addr:street','addr:housenumber','website','leisure','club','building','amenity','start_date','sport')})

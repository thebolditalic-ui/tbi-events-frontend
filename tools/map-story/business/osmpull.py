import sys,json; sys.path.insert(0,'.'); import osm
BOX={'sf':'37.70,-122.52,37.835,-122.355','eb':'37.72,-122.33,37.92,-122.16'}
K='["name"]'
for n,b in BOX.items():
    out=[]
    for sel in ('["amenity"~"restaurant|cafe|bar|pub|fast_food|food_court|ice_cream|nightclub|cinema|theatre|arts_centre|public_bath|marketplace|library"]','["shop"]','["leisure"~"sauna|spa|garden|park|swimming_area|fitness_centre|pitch|dance"]','["tourism"]','["craft"]','["historic"]'):
        d=osm.q(f'[out:json][timeout:90];nwr{K}{sel}({b});out center tags;')['elements']; print(n,sel[:30],len(d),flush=True)
        for e in d:
            t=e['tags']; la=e.get('lat') or e.get('center',{}).get('lat'); lo=e.get('lon') or e.get('center',{}).get('lon')
            if la: out.append({'n':t['name'],'la':round(la,6),'lo':round(lo,6),'t':{k:v for k,v in t.items() if k!='name'}})
    json.dump(out,open(f'osm_{n}.json','w')); print(n,'total',len(out))

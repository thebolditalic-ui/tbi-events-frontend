"""Two lookups that don't need anybody's permission.
url(name, width) and page(name): the address of a Wikimedia Commons picture and of its page, worked out from the file name (Wikimedia
limits this kind of machine, so asking its API from here usually fails). Widths that work: 500, 960, 1280, 1920.
eas(address): map coordinates from the city's own address file (data.sf.gov, 3mea-di5p, public domain). Use it for every pin."""
import hashlib,urllib.parse
def url(name,width=None):
    n=name.replace(' ','_'); m=hashlib.md5(n.encode()).hexdigest(); q=urllib.parse.quote(n,safe="()!',*~.-_")
    if not width: return f'https://upload.wikimedia.org/wikipedia/commons/{m[0]}/{m[:2]}/{q}'
    base='https://thumb.wikimedia.org/wikipedia/commons/'
    if n.lower().endswith(('.tif','.tiff')): return f'{base}thumb/{m[0]}/{m[:2]}/{q}/lossy-page1-{width}px-{q}.jpg'
    return f'{base}thumb/{m[0]}/{m[:2]}/{q}/{width}px-{q}'
def page(name): return 'https://commons.wikimedia.org/wiki/File:'+urllib.parse.quote(name.replace(' ','_'),safe="()!',*~.-_")

import json,urllib.request,urllib.parse,sys,hashlib,os,time
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cache','geo_')
def eas(addr):
    a=addr.upper().replace('.','').strip(); f=C+hashlib.md5(a.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    q=urllib.parse.urlencode({'$limit':3,'$select':'address,latitude,longitude,nhood,zip_code','$where':"address = '%s'"%a.replace("'","''")})
    r=json.loads(urllib.request.urlopen('https://data.sf.gov/resource/3mea-di5p.json?'+q,timeout=40).read()); json.dump(r,open(f,'w')); time.sleep(.15); return r
if __name__=='__main__':
    for a in sys.argv[1:]:
        r=eas(a); print(a,'|',[(x['address'],round(float(x['latitude']),5),round(float(x['longitude']),5),x.get('nhood'),x.get('zip_code')) for x in r])

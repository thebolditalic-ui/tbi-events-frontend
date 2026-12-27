"""map coordinates from the city's own address file (data.sf.gov 3mea-di5p, public domain)"""
import json,urllib.request,urllib.parse,sys,hashlib,os,time
C='cache/geo_'
def eas(addr):
    a=addr.upper().replace('.','').strip(); f=C+hashlib.md5(a.encode()).hexdigest()
    if os.path.exists(f): return json.load(open(f))
    q=urllib.parse.urlencode({'$limit':3,'$select':'address,latitude,longitude,nhood,zip_code','$where':"address = '%s'"%a.replace("'","''")})
    r=json.loads(urllib.request.urlopen('https://data.sf.gov/resource/3mea-di5p.json?'+q,timeout=40).read()); json.dump(r,open(f,'w')); time.sleep(.15); return r
if __name__=='__main__':
    for a in sys.argv[1:]:
        r=eas(a); print(a,'|',[(x['address'],round(float(x['latitude']),5),round(float(x['longitude']),5),x.get('nhood'),x.get('zip_code')) for x in r])

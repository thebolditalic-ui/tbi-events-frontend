"""python3 look.py "name" "name|street" ... : what the city's inspections (last visit), business records (open or closed) and open map data say"""
import json,re,sys,unicodedata
D=''
def load(f): return json.load(open(D+f))
DPH=load('dph.json'); BIZ=load('biz.json'); OSM=load('osm_sf.json')+load('osm_eb.json')
def nz(s): return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower().replace("'",'').replace('’','')).encode('ascii','ignore').decode()).strip()
for r in (DPH,BIZ,OSM):
    for x in r: x['z']=nz(x['n'])
def find(q,k=4):
    n,_,st=q.partition('|'); z=nz(n); st=st.upper(); w=z.split(); pat=re.compile(r'\b'+r'\w*\s+'.join(map(re.escape,w))+r'\w*')
    def hit(r,addr): return [x for x in r if (pat.search(x['z']) and (not st or st in addr(x).upper()))]
    d=sorted(hit(DPH,lambda x:x['a']),key=lambda x:x['last'],reverse=True)[:k]; b=sorted(hit(BIZ,lambda x:x['a']),key=lambda x:(x['e']!='',x['s']))[:k]
    o=hit(OSM,lambda x:x['t'].get('addr:housenumber','')+' '+x['t'].get('addr:street',''))[:k]; return d,b,o
if __name__=='__main__':
    for q in sys.argv[1:]:
        d,b,o=find(q); print('##',q)
        for x in d: print('   insp',x['last'],x['n'][:34],'|',x['a'][:34],x['la'] and round(x['la'],5),x['lo'] and round(x['lo'],5))
        for x in b[:3]: print('   biz ',x['s'][:7],'closed '+x['e'] if x['e'] else 'open',x['n'][:34],'|',x['a'][:34])
        for x in o[:3]: t=x['t']; print('   osm ',x['n'][:34],'|',t.get('addr:housenumber',''),t.get('addr:street',''),x['la'],x['lo'],t.get('website',t.get('contact:website','')),t.get('contact:instagram',''))

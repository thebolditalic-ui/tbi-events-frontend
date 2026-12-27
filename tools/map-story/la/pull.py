import urllib.request,urllib.parse,json,csv,collections
B='https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Environmental_Health_Restaurant_and_Market_Inventory_1001/FeatureServer/0/query?'
from concurrent.futures import ThreadPoolExecutor
def q(off):
    for t in range(4):
        try: return json.loads(urllib.request.urlopen(B+urllib.parse.urlencode(dict(where='1=1',outFields='FACILITY_ID,FACILITY_NAME,PE_DESCRIPTION,FACILITY_ADDRESS,FACILITY_CITY,FACILITY_ZIP,LATITUDE,LONGITUDE',resultOffset=off,resultRecordCount=1000,orderByFields='ObjectId',returnGeometry='false',f='json')),timeout=120).read())['features']
        except Exception as e: err=e
    raise err
with ThreadPoolExecutor(6) as ex: R=[f['attributes'] for L in ex.map(q,range(0,42000,1000)) for f in L]
last={}
for x in csv.DictReader(open('insp.csv',encoding='utf-8-sig',errors='replace')):
    d=x['ACTIVITY DATE'].strip(); d=d[6:10]+'-'+d[:2]+'-'+d[3:5]; k=x['FACILITY ID']
    if k not in last or d>last[k][0]: last[k]=(d,x['PROGRAM STATUS'],x['GRADE'],x['FACILITY NAME'],x['FACILITY ADDRESS'],x['FACILITY CITY'],x['FACILITY ZIP'])
D={}
for a in R:
    k=a['FACILITY_ID']; D[k]=dict(n=a['FACILITY_NAME'],a=a['FACILITY_ADDRESS'],c=a['FACILITY_CITY'],z=a['FACILITY_ZIP'],la=a['LATITUDE'],lo=a['LONGITUDE'],p=a['PE_DESCRIPTION'],last=last.get(k,('','','' ))[0],st=last.get(k,('','INVENTORY',''))[1],inv=1)
for k,v in last.items():
    if k not in D: D[k]=dict(n=v[3],a=v[4],c=v[5],z=v[6],la=None,lo=None,p='',last=v[0],st=v[1],inv=0)
json.dump(list(D.values()),open('dph.json','w')); print(len(R),len(last),len(D),collections.Counter(x['inv'] for x in D.values()), max(x['last'] for x in D.values()))

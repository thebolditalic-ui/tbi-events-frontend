import json; from pull import soda
r=soda('tvy3-wexg',select='dba,street_address_clean,street_address,latitude,longitude,permit_type,facility_rating_status,max(inspection_date) as last',group='dba,street_address_clean,street_address,latitude,longitude,permit_type,facility_rating_status'); print('inspection rows',len(r))
d={}
for x in r:
    k=(x.get('dba','').upper().strip(),(x.get('street_address_clean') or x.get('street_address') or '').upper().strip())
    if k not in d or x['last']>d[k]['last']: d[k]=x
o=[{'n':k[0],'a':k[1],'la':float(v['latitude']) if v.get('latitude') else None,'lo':float(v['longitude']) if v.get('longitude') else None,'last':v['last'][:10],'pt':v.get('permit_type'),'st':v.get('facility_rating_status')} for k,v in d.items()]; json.dump(o,open('dph.json','w')); print('facilities',len(o)); import collections; print(collections.Counter(x['pt'] for x in o).most_common(12))
b=soda('g8m3-pdis',select='dba_name,full_business_address,dba_start_date,dba_end_date,location_start_date,location_end_date,location',where="city='San Francisco' AND (location_end_date is null OR location_end_date>'2019-01-01')"); print('business rows',len(b))
json.dump([{'n':(x.get('dba_name') or '').upper(),'a':(x.get('full_business_address') or '').upper(),'s':(x.get('location_start_date') or '')[:10],'e':(x.get('location_end_date') or x.get('dba_end_date') or '')[:10],'p':(x.get('location') or {}).get('coordinates')} for x in b],open('biz.json','w'))

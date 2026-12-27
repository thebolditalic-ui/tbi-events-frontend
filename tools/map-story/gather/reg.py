"""reg.py 'number street' ... : who the city says does business at an address now (San Francisco business registry)"""
import sys,json,urllib.request,urllib.parse
for a in sys.argv[1:]:
    w=f"upper(full_business_address) like '{a.upper()}%'"
    u='https://data.sf.gov/resource/g8m3-pdis.json?'+urllib.parse.urlencode({'$where':w,'$select':'dba_name,full_business_address,location_start_date,location_end_date,administratively_closed,dba_end_date','$order':'location_start_date desc','$limit':'14'})
    try: R=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))
    except Exception as e: print('ERR',a,repr(e)[:90]); continue
    print('##',a); 
    for r in R: print('   ',r.get('dba_name','')[:44],'|',(r.get('location_start_date') or '')[:10],'>',(r.get('location_end_date') or r.get('dba_end_date') or 'open')[:10],(r.get('administratively_closed') or '')[:30])

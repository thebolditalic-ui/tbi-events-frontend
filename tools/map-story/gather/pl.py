# pl.py <saved places json> [regex]  : short lines from a places_search result; with regex, shows review bits that match
import json,sys,re
d=json.loads(open(sys.argv[1]).read()); rx=re.compile(sys.argv[2],re.I) if len(sys.argv)>2 else None
if isinstance(d,dict): d=[{'text':json.dumps(d)}]
for part in d:
    try: p=json.loads(part['text'])
    except Exception: print(part.get('text','')[:300]); continue
    for x in p.get('places',[]):
        h=x.get('usual_weekday_hours') or x.get('weekday_hours') or []
        hs=' '.join(a.replace('\u202f','').replace('\u2009','').split(': ',1)[0][:2]+':'+a.replace('\u202f','').replace('\u2009','').split(': ',1)[1] for a in h)
        print('*',x['name'],'|',x['address'].replace(', USA',''),'|',round(x['latitude'],5),round(x['longitude'],5),'|',x.get('rating'),x.get('rating_count'),'|',hs or 'NO HOURS',x.get('business_status',''))
        if rx:
            for r in x.get('reviews',[]):
                m=rx.search(r)
                if m: print('      ~',re.sub(r'\s+',' ',r[max(0,m.start()-90):m.end()+130]))

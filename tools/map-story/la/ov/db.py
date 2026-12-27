import json,sqlite3
d=json.load(open('la_places.json')); c=sqlite3.connect('la.db'); c.execute('drop table if exists p'); c.execute('create table p(name,cat,conf real,web,soc,phone,addr,city,zip,lat real,lng real,status,alt)')
R=[]
for x in d:
    a=(x['addresses'] or [{}])[0] or {}; b=x['bbox']; tx=x['taxonomy'] or {}
    R.append(((x['names'] or {}).get('primary'),x['basic_category'],x['confidence'],' '.join(x['websites'] or []),' '.join(x['socials'] or []),' '.join(x['phones'] or []),a.get('freeform'),a.get('locality'),a.get('postcode'),round((b['ymin']+b['ymax'])/2,6),round((b['xmin']+b['xmax'])/2,6),x['operating_status'],' '.join((tx.get('hierarchy') or [])+(tx.get('alternates') or []))))
c.executemany('insert into p values(?,?,?,?,?,?,?,?,?,?,?,?,?)',R); c.execute('create index n on p(name collate nocase)'); c.commit(); print(c.execute('select status,count(*) from p group by 1').fetchall())

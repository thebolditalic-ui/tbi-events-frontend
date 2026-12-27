"""python3 q.py sf|la "cat regex" "name regex" [city/addr regex] [min conf] : places from the open list, one short line each"""
import sys,sqlite3,re
w,cr,nr=sys.argv[1:4]; ar=sys.argv[4] if len(sys.argv)>4 else ''; mc=float(sys.argv[5]) if len(sys.argv)>5 else .5
c=sqlite3.connect({'sf':'/home/claude/work/build/next40/ov/sf.db','la':'/home/claude/work/build/la/ov/la.db'}[w])
def ig(s): return ' '.join('@'+m for m in re.findall(r'instagram\.com/([\w.]+)',s or ''))
seen=set(); n=0
for r in c.execute("select name,cat,conf,web,soc,addr,city,status,alt,zip from p where name is not null order by name"):
    if (r[2] or 0)<mc or r[7]=='permanently_closed': continue
    if w=='sf' and not (r[6] or '').lower().startswith('san francisco') and ar!='*': continue
    hay=(r[1] or '')+' '+(r[8] or '')
    if (cr and re.search(cr,hay,re.I)) or (nr and re.search(nr,r[0],re.I)):
        if ar and ar!='*' and not re.search(ar,(r[5] or '')+' '+(r[6] or '')+' '+(r[9] or ''),re.I): continue
        k=(r[0].lower(),(r[5] or '')[:8])
        if k in seen: continue
        seen.add(k); n+=1; web=re.sub(r'https?://(www\.)?','',(r[3] or '').split(' ')[0]).split('?')[0].rstrip('/')[:38]
        print(f"{r[0][:34]}|{(r[5] or '')[:22]}|{'' if w=='sf' and ar!='*' else (r[6] or '')[:12]}|{web} {ig(r[4])}")
print('#',n)

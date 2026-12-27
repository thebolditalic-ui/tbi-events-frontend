"""python3 pincheck.py story ... : compares every pin with the open places list by name (and street number); shows the ones more than 200 m apart"""
import sys,re,os,importlib,math,io,contextlib,sqlite3,unicodedata
sys.path.insert(0,'/home/claude/work/stories'); os.chdir('/home/claude/work/stories')
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db')
def n(s): return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',(s or '').replace("'",'').replace('’','')).encode('ascii','ignore').decode().lower()).strip()
def gap(a,b): return math.hypot(a[0]-b[0],(a[1]-b[1])*math.cos(math.radians(a[0])))*111320
for s in sys.argv[1:]:
    f=io.StringIO()
    with contextlib.redirect_stdout(f): m=importlib.import_module(s)
    mv=[l.strip() for l in f.getvalue().split('\n') if 'pin moved' in l]; k=0
    for a in m.b.A:
        p=(a['la'],a['lo']); w=[x for x in n(a['name']).split() if x not in ('the','and','restaurant','cafe','la','los','angeles','of','at','museum','bar')][:2] or n(a['name']).split()[:2]
        num=re.match(r'(\d+)',a['go'] or ''); num=num.group(1) if num else ''
        q=c.execute("select name,addr,lat,lng,status,conf from p where lower(replace(name,'''','')) like ? limit 400",('%'+'%'.join(w)+'%',)).fetchall()
        R=[r for r in q if num and (r[1] or '').startswith(num+' ')] or []
        if not R: continue
        R.sort(key=lambda r:gap(p,(r[2],r[3]))); d=gap(p,(R[0][2],R[0][3]))
        if d>200: k+=1; print(f"{s}: {a['name']} ours {p} list {(round(R[0][2],5),round(R[0][3],5))} {d:.0f} m | {R[0][0]} | {R[0][1]}")
    print(f'== {s}: {len(m.b.A)} places, {k} apart; moved earlier: {len(mv)}'); [print('      ',x) for x in mv]

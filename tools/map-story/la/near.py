"""python3 near.py meters "Name|street" ... : what's next door (open places list)"""
import sqlite3,sys,math
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db'); D=float(sys.argv[1])
for a in sys.argv[2:]:
    n,_,s=a.partition('|'); r=c.execute("select name,lat,lng,addr from p where name like ? and addr like ? order by conf desc",('%'+n+'%','%'+s+'%')).fetchone()
    print('##',a,r)
    if not r: continue
    la,lo=r[1],r[2]; k=math.cos(math.radians(la)); d=D/111320
    q=[(math.hypot((x[4]-la),(x[5]-lo)*k)*111320,x) for x in c.execute("select name,cat,conf,addr,lat,lng,status from p where lat between ? and ? and lng between ? and ? and conf>.88 and status='open'",(la-d,la+d,lo-d/k,lo+d/k))]
    print('   ',' ; '.join('%s [%s %s %dm]'%(x[0],(x[1] or '').replace('_',' '),x[3],m) for m,x in sorted(q,key=lambda z:z[0]) if m<=D)[:1300])

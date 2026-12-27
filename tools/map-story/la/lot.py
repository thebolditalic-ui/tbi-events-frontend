"""python3 lot.py "123|Main St|City" ... : who else shares the address (the rest of the strip mall)"""
import sqlite3,sys,re
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db')
for a in sys.argv[1:]:
    n,s,ct=(a.split('|')+['',''])[:3]; print('##',a)
    q=c.execute("select name,cat,conf,addr,status,lat,lng from p where addr like ? and addr like ? and city like ? order by conf desc",(n+' %','%'+s+'%','%'+ct+'%')).fetchall()
    print('   ',' ; '.join('%s [%s %.2f%s]'%(r[0],(r[1] or '').replace('_',' '),r[2] or 0,'' if r[4]=='open' else ' '+str(r[4])) for r in q if (r[2] or 0)>.75)[:1500])

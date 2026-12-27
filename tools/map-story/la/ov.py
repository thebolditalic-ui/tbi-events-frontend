"""python3 ov.py "Name" "Name|street or city" ... : open places list (Overture, Dec 2026): name, address, website, socials, open/closed
   python3 ov.py -c category "text" [city] : by category"""
import sys,sqlite3
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db')
def show(r): print('  %s | %s | %s, %s %s | %.5f,%.5f | %s %.2f | %s | %s'%(r[0],r[1],r[6],r[7],r[8],r[9],r[10],r[11],r[2] or 0,(r[3] or '')[:90],(r[4] or '')[:90]))
if sys.argv[1]=='-c':
    q=c.execute('select * from p where (cat like ? or alt like ?) and name like ? and (city like ? or ?="") order by conf desc limit 60',('%'+sys.argv[2]+'%','%'+sys.argv[2]+'%','%'+sys.argv[3]+'%','%'+(sys.argv[4] if len(sys.argv)>4 else '')+'%',sys.argv[4] if len(sys.argv)>4 else ''))
    for r in q: show(r)
else:
    for a in sys.argv[1:]:
        n,_,w=a.partition('|'); print('#',a)
        for r in c.execute('select * from p where name like ? and (addr like ? or city like ? or zip like ?) order by conf desc limit 6',('%'+n+'%',)+('%'+w+'%',)*3): show(r)

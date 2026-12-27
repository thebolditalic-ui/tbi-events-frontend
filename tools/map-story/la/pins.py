"""python3 pins.py story ... : compares every pin with where the Census geocoder puts the Directions address, and with the open places list"""
import sys,importlib,math,io,contextlib,sqlite3,re
sys.path.insert(0,'/home/claude/work/stories'); import nkit
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db')
def d(a,b): return math.hypot(a[0]-b[0],(a[1]-b[1])*math.cos(math.radians(a[0])))*111320
for s in sys.argv[1:]:
    with contextlib.redirect_stdout(io.StringIO()): m=importlib.import_module(s)
    bad=0; n=0
    for a in m.b.A:
        if a['plain']: continue
        n+=1; go=re.sub(r',? (#|Suite|Ste|Unit|Berth) ?[\w-]+','',a['go'] or ''); p=(a['la'],a['lo']); v=None
        if re.match(r'\d',go):
            try: v=nkit.census(go)
            except Exception as e: v=None
        num=re.match(r'(\d+)',go); o=None
        if num:
            w=re.sub(r'^\d+ ((N|S|E|W) )?','',go).split(',')[0].split(' ')[0]
            r=c.execute("select lat,lng from p where addr like ? and addr like ? and lat between ? and ? and lng between ? and ? order by conf desc limit 1",(num.group(1)+' %','%'+w+'%',p[0]-.5,p[0]+.5,p[1]-.6,p[1]+.6)).fetchone()
            Z=c.execute("select lat,lng,city from p where addr like ? and addr like ? order by conf desc limit 6",(num.group(1)+' %','%'+w+'%')).fetchall()
            if Z: o=min(((z[0],z[1]) for z in Z),key=lambda z:d(z,p))
        dv=d(p,v) if v else None; do=d(p,o) if o else None
        if (dv is None and (do is None or do>150)) or (dv is not None and dv>220): bad+=1; print('  %s | %s | %s | pin %s | census %s (%s) | open list %s (%s)'%(s,a['name'],go,p,v and (round(v[0],5),round(v[1],5)),dv and round(dv),o,do and round(do)))
    print(s,n,'places,',bad,'to look at')

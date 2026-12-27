import sys,warnings,io,contextlib,re; warnings.filterwarnings('ignore')
import sun
H=[12+i/2 for i in range(0,16)]
for l in sys.stdin:
    l=l.strip()
    if not l or l[0]=='#': continue
    f=l.split('|'); b=io.StringIO()
    def fmt(h): return h
    with contextlib.redirect_stdout(b):
        try: sun.study(f[0],float(f[1]),float(f[2]),auto=(len(f)<4 or f[3]!='p'),hours=H)
        except Exception as e: print('ERR',e)
    t=b.getvalue(); v=[int(x) for x in re.findall(r':\s*(\d+)%',t)]
    lit=[h for h,x in zip(H,v) if x>=50]; c=lambda h: f"{int(h-12) or 12}:{'30' if h%1 else '00'}"
    print(f"{f[0]:24}", 'sun '+c(lit[0])+' to '+c(lit[-1]) if lit else 'NONE', v)

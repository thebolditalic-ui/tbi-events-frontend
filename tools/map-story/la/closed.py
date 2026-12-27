"""python3 closed.py story ... : is any place on a list named in the 2025 and 2026 closure round-ups?"""
import re,glob,sys; sys.path.insert(0,'/home/claude/work/build/n20'); import grab
T={f.split('/')[-1]:open(f).read() for f in glob.glob('/home/claude/work/build/la/closures/*.txt')}; seen=set()
for st in sys.argv[1:]:
    for x in grab.lst(st):
        n=re.sub(r'^The ','',x[1]); n=re.escape(n).replace("'","['’]?").replace(r'\&','(?:&|and)')
        if x[1] in seen or len(x[1])<4: continue
        seen.add(x[1]); k=0
        for f,t in T.items():
            m=re.search(r'\b'+n,t,re.I)
            if m and k<2: k+=1; print(st,x[0],'|',x[1],'|',f[:40],'…',t[max(0,m.start()-70):m.end()+120])

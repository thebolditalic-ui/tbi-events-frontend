"""said.py story regex [max] [key,key] : what each place's own site and Instagram say that matches (one line per place, from saved pages)"""
import re,os,sys
sys.path.insert(0,'/home/claude/work/build/n20'); os.chdir('/home/claude/work/build/n20'); import caps
st,rx=sys.argv[1],re.compile(sys.argv[2]); mx=int(sys.argv[3]) if len(sys.argv)>3 else 3; only=sys.argv[4].split(',') if len(sys.argv)>4 else None
A,B=(int(x) for x in os.environ.get('AB','80,150').split(','))
for l in open(f'lists/{st}.txt'):
    if not l.strip(): continue
    k,n,s,ig=(l.rstrip('\n').split('|')+['','',''])[:4]
    if only and k not in only: continue
    out=[]; seen=set()
    f=f'cand/{st}/{k}/text.txt'
    if os.path.exists(f):
        t=re.sub(r'\s+',' ',open(f,errors='replace').read()); last=-999
        for m in rx.finditer(t):
            if m.start()-last<200: continue
            last=m.start(); x=t[max(0,m.start()-A):m.end()+B]
            if x[:50] in seen: continue
            seen.add(x[:50]); out.append('site: '+x)
            if len(out)>=mx: break
    n1=0
    for h in ig.split():
        try: C=caps.caps(h)
        except Exception: continue
        for c in C:
            m=rx.search(c)
            if m and n1<mx: n1+=1; out.append(f'@{h}: '+c[max(0,m.start()-A):m.end()+B])
    print('##',k,'|',n,'|','(nothing)' if not out else ''); [print('   ',o) for o in out]

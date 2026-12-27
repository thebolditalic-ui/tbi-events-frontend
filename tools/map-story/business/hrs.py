"""python3 hrs.py story key,key [regex] [n] [width]: short looks at the hours (or anything else) on each place's own saved pages"""
import sys,re
st,ks=sys.argv[1:3]; rx=sys.argv[3] if len(sys.argv)>3 and sys.argv[3]!='-' else r'(?i)\b(sun(day)?s?|mon(day)?|daily|open|hours)\b[^.]{0,60}\d{1,2}(:\d\d)? ?[ap]\.?m'; n=int(sys.argv[4]) if len(sys.argv)>4 else 2; w=int(sys.argv[5]) if len(sys.argv)>5 else 170
for k in ks.split(','):
    try: t=re.sub(r'\s+',' ',open(f'/home/claude/work/build/n20/cand/{st}/{k}/text.txt').read())
    except Exception: print('##',k,'-'); continue
    H=[]; out=[]
    for m in re.finditer(rx,t):
        if H and m.start()-H[-1]<w: continue
        s=t[max(0,m.start()-30):m.start()+w]
        if any(s[30:90]==o[30:90] for o in out): continue
        H.append(m.start()); out.append(s)
        if len(out)>=n: break
    print('##',k,len(t),' … '.join(out))

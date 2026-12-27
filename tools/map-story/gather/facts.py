"""python3 facts.py story key,key [regex] : the telling sentences from each place's own site"""
import sys,re,os
st,ks=sys.argv[1:3]; rx=re.compile(sys.argv[3] if len(sys.argv)>3 else r'(?i)since|founded|started|opened|established|19\d\d|200\d|201\d|founder|father|mother|family|invented|original|first|recipe|named|chef|brother|sister|hours|open ',re.I)
D=f'/home/claude/work/build/n20/cand/{st}/'
for k in (ks.split(',') if ks!='*' else sorted(os.listdir(D))):
    f=D+k+'/text.txt'
    if not os.path.exists(f): print('==',k,'(no text)'); continue
    t=re.sub(r'\s+',' ',open(f,errors='replace').read()); S=re.split(r'(?<=[.!?])\s+|(?= [A-Z][A-Z ]{12,})',t); out=[]; seen=set()
    for s in S:
        s=s.strip()
        if 25<len(s)<330 and rx.search(s) and s[:40] not in seen and not re.search(r'(?i)cookie|privacy|javascript|browser|checkout|shipping',s): seen.add(s[:40]); out.append(s[:260])
    print('==',k,'|',' ~ '.join(out[:int(os.environ.get('N','7'))]))

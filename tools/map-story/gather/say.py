"""say.py story key 'regex' n [key 'regex' n ...] : a stretch of a site's own words, starting at the first match"""
import re,sys
st=sys.argv[1]; A=sys.argv[2:]
for i in range(0,len(A),3):
    k,rx,n=A[i],A[i+1],int(A[i+2])
    try: s=re.sub(r'\s+',' ',open(f'/home/claude/work/build/n20/cand/{st}/{k}/text.txt',errors='replace').read())
    except Exception: print('##',k,'(no text)'); continue
    m=re.search(rx,s); j=m.start() if m else 0; print('##',k,'' if m else '(no match)',s[max(0,j-60):j+n])

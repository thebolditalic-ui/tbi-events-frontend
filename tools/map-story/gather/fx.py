"""python3 fx.py story <<< 'old ||| new' lines : exact text swaps in a story script, then rebuild + pack"""
import sys,subprocess
k=sys.argv[1]; p=f'/home/claude/work/stories/{k}.py'; s=open(p).read(); bad=0
for l in sys.stdin.read().split('\n'):
    if '|||' not in l: continue
    a,b=[x.strip(' ') for x in l.split('|||')]; n=s.count(a)
    if n<1: print('!! not found:',a[:80]); bad+=1; continue
    if n>1: print('.. ',n,'times:',a[:60])
    s=s.replace(a,b)
open(p,'w').write(s); r=subprocess.run(['python3',p],capture_output=True,text=True,cwd='/home/claude/work/stories'); print('\n'.join(l for l in (r.stdout+r.stderr).split('\n') if 'pin ' not in l)[-1500:])

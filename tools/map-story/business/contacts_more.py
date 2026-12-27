"""python3 contacts40.py sf|la story... : emails, contact pages and Instagram for the photo owners of the newer drafts that contacts.json / contacts_la.json don't have yet -> contacts40_sf.json / contacts40_la.json"""
import sys,json,os,glob
city=sys.argv[1]; ST=sys.argv[2:]; src=open('contacts.py').read()
src=src.replace("sorted(glob.glob('perm_*.json'))",repr([f'perm_{s}.json' for s in ST]))
a,b=src.split("with ThreadPoolExecutor(14) as ex:")
env={}; exec(a,env); own=env['own']; known={}
for f in ('contacts.json','contacts_la.json','contacts40_sf.json','contacts40_la.json'):
    if os.path.exists(f):
        for k,v in json.load(open(f)).items():
            if v.get('email') or v.get('ig') or v.get('igs') or v.get('contact'): known.setdefault(k,v)
out=f'contacts40_{city}.json'; R=json.load(open(out)) if os.path.exists(out) else {}
todo={k:o for k,o in own.items() if k not in known}; print(len(own),'owners,',len(todo),'new')
for k in own:
    if k in known: R[k]=known[k]
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(10) as ex:
    for k,r in ex.map(env['one'],todo.items()): R[k]=r
json.dump(R,open(out,'w'),ensure_ascii=False,indent=0)
print('email',sum(1 for r in R.values() if r.get('email')),'contact',sum(1 for r in R.values() if r.get('contact')),'ig',sum(1 for r in R.values() if r.get('ig') or r.get('igs')),'of',len(R)); print('nothing:',[k for k,r in R.items() if not (r.get('email') or r.get('contact') or r.get('ig') or r.get('igs'))])

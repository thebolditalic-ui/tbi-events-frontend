"""python3 la.py "name" "name|street" ... : what Los Angeles County's restaurant list says: address, pin, last inspection, still on the list or not"""
import json,re,sys,unicodedata
def nz(s): return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower().replace("'",'').replace('’','')).encode('ascii','ignore').decode()).strip()
D=json.load(open('/home/claude/work/build/la/dph.json'))
for x in D: x['q']=nz(x['n'] or '')
def find(q,k=6):
    n,_,st=q.partition('|'); z=nz(n); st=st.upper().strip(); w=z.split()
    if not w: return []
    pat=re.compile(r'\b'+r'\w*\s+'.join(map(re.escape,w))); h=[x for x in D if pat.search(x['q']) and (not st or st in (x['a']+' '+x['c']).upper())]
    if not h: z2=z.replace(' ',''); h=[x for x in D if len(z2)>5 and z2 in x['q'].replace(' ','') and (not st or st in (x['a']+' '+x['c']).upper())]
    return sorted(h,key=lambda x:(-x['inv'],x['last']),reverse=False)[::1][:k] if len(h)<=k else sorted(h,key=lambda x:(x['inv'],x['last']),reverse=True)[:k]
if __name__=='__main__':
    for a in sys.argv[1:]:
        H=find(a); print('##',a,'' if H else '-- nothing')
        for x in H: print('  ',('open ' if x['inv'] else 'GONE ')+x['last'],'|',x['n'][:40],'|',x['a'],'|',x['c'],x['z'][:5] if x['z'] else '','|',round(x['la'],5) if x['la'] else '',round(x['lo'],5) if x['lo'] else '')

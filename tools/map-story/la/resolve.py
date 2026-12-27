"""python3 resolve.py cands/<story>.txt : for lines  key|Name|street or zip hint|website(optional)|ig(optional)
prints one line each: open list + county list, and writes ../n20/lists/<story>.txt with the website filled in"""
import sys,sqlite3,json,re,unicodedata
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db')
F=json.load(open('/home/claude/work/build/la/dph.json')); F=F if isinstance(F,list) else list(F.values())
def n(s): s=unicodedata.normalize('NFKD',s or '').encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+',' ',s).strip()
for _f in F: _f['q']=n(_f['n'])
def cty(name,hint):
    a=n(name); h=n(hint); out=[]
    for f in F:
        b=f['q']
        if not b: continue
        if (a in b or (len(b)>5 and b in a)):
            ad=n(f['a'])+' '+n(f['c'])+' '+str(f['z'])
            if not h or h in ad: out.append(f)
    return out
print(list(F[0].keys())) if '-k' in sys.argv else None
for fn in [x for x in sys.argv[1:] if not x.startswith('-')]:
    st=fn.split('/')[-1][:-4]; L=[]; print('=====',st)
    for l in open(fn):
        l=l.strip()
        if not l or l[0]=='#': continue
        k,name,hint,web,ig=(l.split('|')+['']*5)[:5]
        q=name.replace("'","%").replace('’','%').replace('&','%').replace(' ','%')
        r=c.execute('select * from p where name like ? and (addr like ? or city like ? or zip like ?) order by (name not like ?),(name not like ?),(status="permanently_closed"),(web=""),conf desc limit 3',('%'+q+'%',)+('%'+hint+'%',)*3+(q,q+'%')).fetchall()
        d=cty(name,hint); d=sorted(d,key=lambda f:(-f['inv'],f['last']))[:2]
        o=r[0] if r else None
        w=web or (o[3].split()[0] if o and o[3] else '')
        soc=' '.join(re.findall(r'instagram\.com/([A-Za-z0-9_.]+)',(' '.join(x[4] or '' for x in r)))) if r else ''
        print(k,'|',name,'| ',('%s=%s, %s %s | %s %.2f | %s'%(o[0][:24],(o[6] or '')[:26],(o[7] or '')[:14],(o[8] or '')[:5],{'permanently_closed':'CLOSED',None:'?'}.get(o[11],o[11]),o[2] or 0,w[:60])) if o else 'NONE '+w[:60],'| CO:',' / '.join('%s %s %.26s, %.24s %.14s'%('open' if f['inv'] else 'GONE',f['last'],f['n'],f['a'],f['c']) for f in d) or '-')
        L.append('|'.join([k,name,w,(ig+' '+soc).strip()]))
    open('/home/claude/work/build/n20/lists/%s.txt'%st,'w').write('\n'.join(L)+'\n')

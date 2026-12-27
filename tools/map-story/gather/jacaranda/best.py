import json,re,math,collections
R=json.load(open('jac.json')); P=[]
for f in R['la']:
    t=f['attributes']['TOOLTIP']; m=re.search(r'Location: (.*?)\\n',t); loc=(m[1] if m else '').upper()
    m=re.match(r'(\d+)?\s*(.*?)\s*-\s*[A-Z]+\d+',loc); st=(m[2] if m else loc).strip(); no=int(m[1]) if m and m[1] else None
    if f.get('geometry'): P.append(('LA',st,no,f['geometry']['y'],f['geometry']['x']))
for f in R['pas']:
    a=f['attributes']
    if a['Status_Text']!='Active': continue
    P.append(('Pasadena',' '.join(x for x in (a['Street_Direction'],a['Street_Name'],a['Street_Type']) if x),a['Address'],f['geometry']['y'],f['geometry']['x']))
for f in R['cty']:
    a=f['attributes']
    if a['Status']!='Active': continue
    P.append((a['COMMUNITY'] or 'County',a['PROPSTREET'] or '',a['ADDRESS'],f['geometry']['y'],f['geometry']['x']))
for f in R['bh']:
    a=f['attributes']; P.append(('Beverly Hills',a['OnStreet'] or a['Street'],a['OnAddress'],f['geometry']['y'],f['geometry']['x']))
print(len(P),collections.Counter(p[0] for p in P).most_common(12))
G=collections.defaultdict(list)
for p in P: G[(p[0],p[1])].append(p)
out=[]
def d(a,b): return math.hypot((a[3]-b[3])*111320,(a[4]-b[4])*111320*math.cos(math.radians(34.05)))
for k,v in G.items():
    if len(v)<25 or not k[1]: continue
    best=None
    for c in v:
        n=[x for x in v if d(c,x)<=400]          # within 400 m either way = a half mile stretch
        if best is None or len(n)>len(best): best=n
    la=sum(x[3] for x in best)/len(best); lo=sum(x[4] for x in best)/len(best); nos=sorted(x[2] for x in best if x[2])
    out.append((len(best),len(v),k,round(la,5),round(lo,5),nos[:1],nos[-1:]))
out.sort(reverse=True); json.dump(out,open('best.json','w'))
for o in out[:70]: print(o)

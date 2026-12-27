"""python3 lunch.py zip ... : for each zip code, restaurants whose own site posts prices, with a few lunch-like lines (writes lunch.json)"""
import sys,re,json,sqlite3,urllib.parse as U,concurrent.futures as F,collections; sys.path.insert(0,'/home/claude/work/build/n20'); sys.path.insert(0,'/home/claude/work/build/la')
import grab; from pricescan import text,prices
c=sqlite3.connect('/home/claude/work/build/la/ov/la.db'); dom=lambda w:U.urlparse(w if '//' in w else 'http://'+w).netloc.lower().replace('www.','')
cnt=collections.Counter(dom(r[0]) for r in c.execute("select web from p where web<>''")); BAD=re.compile('facebook|instagram|yelp|doordash|grubhub|ubereats|toasttab|square|clover|google|tripadvisor|opentable')
IT=re.compile(r"((?:Turkey|Club|Caesar|Cobb|Chopped|Chinese Chicken|Burger|Cheeseburger|Tuna|BLT|Chicken Salad|French Dip|Grilled Cheese|McCarthy|Croque|Lobster Roll|Omelet)[^$\d\[\]]{0,140}?)\$? ?(\d{1,2}(?:\.\d\d)?)\b")
def cand(z): 
    L=[]
    for n,a,w,cf,st in c.execute("select name,addr,web,conf,status from p where zip like ? and web<>'' and conf>.85 and (cat like '%restaurant%' or cat like '%cafe%' or cat like '%coffee%' or cat like '%bar%' or cat like '%deli%' or cat like '%food%' or cat like '%bakery%') order by conf desc",(z+'%',)):
        w=w.split(' ')[0]; d=dom(w)
        if BAD.search(d) or cnt[d]>5 or st=='permanently_closed' or d in [x[3] for x in L]: continue
        L.append((n,a,w,d))
    return L[:26]
def one(x):
    n,a,w,d=x
    try: b=grab.get(w)
    except Exception: return None
    if b.startswith(b'ERR'): return None
    T=[(w,text(b))]; t=b.decode('utf8','replace'); L=[]
    for h in re.findall(r'href="([^"]+)"',t):
        h=U.urljoin(w,h.replace('&amp;','&')).split('#')[0]
        if re.search(r'menu|\.pdf|lunch|food|dine',h,re.I) and not re.search(r'\.(css|js|png|jpe?g|svg|webp|ico|woff2?)|instagram|facebook|doordash|ubereats|grubhub|gift|mailto|tel:',h,re.I): L.append(h)
    for h in list(dict.fromkeys(L))[:4]:
        try: y=grab.get(h)
        except Exception: continue
        if not y.startswith(b'ERR'): T.append((h,text(y)))
    T.sort(key=lambda q:-prices(q[1])); u,s=T[0]; s=re.sub(r'\s+',' ',s); it=[(re.sub(r'\s+',' ',m.group(1))[:110],m.group(2)) for m in IT.finditer(s)]
    return dict(n=n,a=a,u=u,p=prices(s),it=it[:5]) if prices(s)>=8 else None
if __name__=='__main__':
    O={}
    for z in sys.argv[1:]:
        with F.ThreadPoolExecutor(10) as ex: O[z]=[r for r in ex.map(one,cand(z)) if r]
        print(z,len(O[z]),[(r['n'],r['p']) for r in O[z]][:9],flush=True); json.dump(O,open('/home/claude/work/build/la/zips/lunch.json','w'))

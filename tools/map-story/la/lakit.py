"""nkit for the Los Angeles edition: #la instead of the San Francisco homepage tags, and the house note says Los Angeles first"""
from nkit import *
import nkit,kit,math as _m
kit.SIG[0]=kit.SIG[0].replace('about San Francisco and the Bay Area','about Los Angeles, San Francisco, and the Bay Area')
def _gap(a,b): return _m.hypot(a[0]-b[0],(a[1]-b[1])*_m.cos(_m.radians(a[0])))*111320
def fixpin(a):
    """the county's list has some wild coordinates, so every pin is compared with the Census geocoder's answer for the Directions address"""
    go=re.sub(r',? (#|Suite|Ste|Unit|Berth) ?[\w-]+','',a['go'] or '')
    if not re.match(r'\d',go): return
    try: v=nkit.census(go)
    except Exception: return
    if not v or _gap((a['la'],a['lo']),v)<=220: return
    c=_s.connect('/home/claude/work/build/la/ov/la.db'); num=go.split(' ')[0]; w=re.sub(r'^\d+ ((N|S|E|W) )?','',go).split(',')[0].split(' ')[0]
    Z=[(z[0],z[1]) for z in c.execute("select lat,lng from p where addr like ? and addr like ? order by conf desc limit 30",(num+' %','%'+w+'%'))]; Z=[z for z in Z if _gap(z,v)<500]
    p=Z[0] if Z else tuple(v)
    if _gap((a['la'],a['lo']),p)<=60: return
    print('   pin moved:',a['name'],(a['la'],a['lo']),'->',(round(p[0],5),round(p[1],5)),'%d m'%_gap((a['la'],a['lo']),p)); a['la'],a['lo']=round(p[0],5),round(p[1],5)
class Book(nkit.Book):
    def build(s,groups,**k):
        for a in s.A:
            if not a['plain']: fixpin(a)
        st=super().build(groups,**k); drop={'Homepage Story','Maps','#read-next','#photo-permission'}
        t=['Los Angeles']+[x for x in k['tags'] if x!='Los Angeles' and x not in drop]+['#la','Maps']
        if any(a['photo'] and a['photo'].get('biz') for a in s.A) or (st['hero'] or {}).get('biz'): t.append('#photo-permission')
        st['tags']=t; return st
T='https://www.thebolditalic.com/'
def g(street,city='Los Angeles',z=''): return f'{street}, {city}, CA {z}'.strip()
import sqlite3 as _s, json as _j, unicodedata as _u
_c=None; _F=None
def _n(s): return re.sub(r'[^a-z0-9]+',' ',_u.normalize('NFKD',(s or '').replace("'",'').replace('’','')).encode('ascii','ignore').decode().lower()).strip()
def at(name,hint=''):
    """where a place is: Los Angeles County's restaurant list first, then the open places list. hint = part of the street or city"""
    global _c,_F
    if _F is None:
        _F=_j.load(open('/home/claude/work/build/la/dph.json'))
        for f in _F: f['q']=_n(f['n']); f['ad']=_n((f['a'] or '')+' '+(f['c'] or '')+' '+str(f['z'] or ''))
        _c=_s.connect('/home/claude/work/build/la/ov/la.db')
    a=_n(name); h=_n(hint); L=[f for f in _F if a in f['q'] and (not h or h in f['ad']) and f['inv'] and f['la']]
    if L: L.sort(key=lambda f:(f['q']!=a,len(f['q']))); return round(L[0]['la'],5),round(L[0]['lo'],5)
    q=re.sub(r"['’& ]",'%',name); r=_c.execute("select lat,lng,name,addr,status from p where name like ? and (addr like ? or city like ?) order by (name not like ?),(status='permanently_closed'),conf desc limit 1",('%'+q+'%','%'+hint+'%','%'+hint+'%',q)).fetchone()
    if not r: raise SystemExit('no pin for '+name+' | '+hint)
    print('   pin from the open list:',name,'->',r[2],'|',r[3],'|',r[4]); return round(r[0],5),round(r[1],5)

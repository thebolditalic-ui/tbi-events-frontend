"""Places in Los Angeles County from the open Overture Maps release (websites, socials, open/closed)."""
import re,io,sys,json,time,urllib.request,concurrent.futures as cf
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
REL='release/2026-12-16.0/theme=places/type=place/'
B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
BOX=(-118.95,33.60,-117.60,34.83)
x=urllib.request.urlopen(B+'?list-type=2&prefix='+REL,timeout=60).read().decode()
keys=re.findall(r'<Key>([^<]+\.parquet)</Key>',x); sizes=[int(s) for s in re.findall(r'<Size>(\d+)</Size>',x)]
class H(io.RawIOBase):
    def __init__(s,u,n): s.u=u; s.n=n; s.p=0; s.got=0
    def readable(s): return True
    def seekable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def read(s,n=-1):
        if n is None or n<0: n=s.n-s.p
        if n==0: return b''
        for t in range(6):
            try:
                r=urllib.request.Request(s.u,headers={'Range':'bytes=%d-%d'%(s.p,min(s.n,s.p+n)-1)}); d=urllib.request.urlopen(r,timeout=90).read(); break
            except Exception as e: err=e; time.sleep(1+t)
        else: raise err
        s.p+=len(d); s.got+=len(d); return d
    def readinto(s,b): d=s.read(len(b)); b[:len(d)]=d; return len(d)
def one(i):
    f=H(B+keys[i],sizes[i]); p=pq.ParquetFile(f,pre_buffer=False); m=p.metadata; names=[m.row_group(0).column(c).path_in_schema for c in range(m.num_columns)]
    ix={k:names.index('bbox.'+k) for k in ('xmin','xmax','ymin','ymax')}; hit=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g); s={k:r.column(ix[k]).statistics for k in ix}
        if s['xmin'].min<=BOX[2] and s['xmax'].max>=BOX[0] and s['ymin'].min<=BOX[3] and s['ymax'].max>=BOX[1]: hit.append(g)
    out=[]
    for g in hit:
        cols=[c for c in ('id','names','categories','basic_category','taxonomy','confidence','websites','socials','phones','addresses','bbox','operating_status','brand') if c in p.schema_arrow.names]
        t=p.read_row_group(g,columns=cols); b=t['bbox'].combine_chunks()
        X=pc.struct_field(b,'xmin'); Y=pc.struct_field(b,'ymin')
        k=pc.and_(pc.and_(pc.greater(X,BOX[0]),pc.less(X,BOX[2])),pc.and_(pc.greater(Y,BOX[1]),pc.less(Y,BOX[3])))
        t=t.filter(k); out+=t.to_pylist()
    return i,m.num_row_groups,len(hit),len(out),f.got>>20,out
rows=[]
with cf.ThreadPoolExecutor(4) as ex:
    for i,n,h,c,mb,o in ex.map(one,range(len(keys))): print(i,'groups',n,'hit',h,'rows',c,'MB',mb,flush=True); rows+=o
json.dump(rows,open('la_places.json','w')); print(len(rows))

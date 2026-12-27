import json,time; exec(open('pull.py').read().split('rows=[]')[0])
import pyarrow.parquet as pq
i=1; f=H(B+keys[i],sizes[i]); p=pq.ParquetFile(f,pre_buffer=False); m=p.metadata; names=[m.row_group(0).column(c).path_in_schema for c in range(m.num_columns)]
ix={k:names.index('bbox.'+k) for k in ('xmin','xmax','ymin','ymax')}; hit=[]
for g in range(m.num_row_groups):
    r=m.row_group(g); s={k:r.column(ix[k]).statistics for k in ix}
    if s['xmin'].min<=BOX[2] and s['xmax'].max>=BOX[0] and s['ymin'].min<=BOX[3] and s['ymax'].max>=BOX[1]: hit.append(g)
off=[(min((m.row_group(g).column(c).dictionary_page_offset or m.row_group(g).column(c).data_page_offset) for c in range(m.num_columns)), sum(m.row_group(g).column(c).total_compressed_size for c in range(m.num_columns))) for g in hit]
print(len(hit),hit[0],hit[-1],sum(n for _,n in off)>>20,'MB',flush=True)
# fetch each group whole (one request each), then read from memory
class S(H):
    pass
cache={}
def get(j):
    a,n=off[j]
    for t in range(6):
        try: return j,urllib.request.urlopen(urllib.request.Request(B+keys[i],headers={'Range':'bytes=%d-%d'%(a,a+n-1)}),timeout=120).read()
        except Exception as e: err=e; time.sleep(1+t)
    raise err
with cf.ThreadPoolExecutor(6) as ex:
    for j,d in ex.map(get,range(len(hit))): cache[j]=d
print('got',time.process_time(),flush=True)
real=H.read
def read(s,n=-1):
    if n is None or n<0: n=s.n-s.p
    for j,(a,k) in enumerate(off):
        if a<=s.p and s.p+n<=a+k: d=cache[j][s.p-a:s.p-a+n]; s.p+=n; return d
    return real(s,n)
H.read=read
out=[]; cols=[c for c in ('id','names','categories','basic_category','taxonomy','confidence','websites','socials','phones','addresses','bbox','operating_status','brand') if c in p.schema_arrow.names]; print(cols,flush=True)
for g in hit:
    t=p.read_row_group(g,columns=cols); b=t['bbox'].combine_chunks(); X=pc.struct_field(b,'xmin'); Y=pc.struct_field(b,'ymin')
    t=t.filter(pc.and_(pc.and_(pc.greater(X,BOX[0]),pc.less(X,BOX[2])),pc.and_(pc.greater(Y,BOX[1]),pc.less(Y,BOX[3])))); out+=t.to_pylist()
json.dump(out,open('la_places.json','w')); print(len(out))

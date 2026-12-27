import re,sys,json; exec(open('pull.py').read().split('def one(i)')[0])
import threading
def hits(i):
    f=H(B+keys[i],sizes[i]); p=pq.ParquetFile(f,pre_buffer=False); m=p.metadata; names=[m.row_group(0).column(c).path_in_schema for c in range(m.num_columns)]
    ix={k:names.index('bbox.'+k) for k in ('xmin','xmax','ymin','ymax')}; hit=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g); s={k:r.column(ix[k]).statistics for k in ix}
        if s['xmin'].min<=BOX[2] and s['xmax'].max>=BOX[0] and s['ymin'].min<=BOX[3] and s['ymax'].max>=BOX[1]: hit.append((g,r.num_rows,r.total_byte_size>>20,[round(v,2) for v in (s['xmin'].min,s['ymin'].min,s['xmax'].max,s['ymax'].max)]))
    print(i,m.num_row_groups,sizes[i]>>20,'MB hits',hit[:40],flush=True)
for i in range(len(keys)): hits(i)

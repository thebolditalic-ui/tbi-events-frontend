import sys,warnings; warnings.filterwarnings('ignore')
from sun import *
for l in sys.stdin:
    l=l.strip()
    if not l: continue
    n,la,lo=l.split('|')[:3]; la=float(la); lo=float(lo); kx=111320*math.cos(math.radians(la)); ky=110950; tr=lambda x,y,z=None:((x-lo)*kx,(y-la)*ky)
    B=unary_union([transform(tr,shape(r['shape'])).buffer(0) for r in sod('ynuv-fyni',f'within_circle(shape,{la},{lo},170)')])
    print('##',n)
    for x in sod('acdm-wktn',f"within_circle(shape,{la},{lo},45)",60):
        if x.get('active') in (False,'false'): continue
        op=transform(tr,shape(x['shape'])).buffer(0).difference(B).buffer(-1)
        if op.area<30: continue
        if op.geom_type!='Polygon': op=max(op.geoms,key=lambda q:q.area)
        c=op.representative_point(); print(f"   {x.get('blklot')} {x.get('from_address_num')}-{x.get('to_address_num')} {x.get('street_name')} open {op.area:5.0f} m2 at {la+c.y/ky:.5f},{lo+c.x/kx:.5f}  ({c.x:.0f} m east, {c.y:.0f} m north)")

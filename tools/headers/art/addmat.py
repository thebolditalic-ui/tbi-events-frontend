# small material helpers shared by several headers
from hb import *
def mottle(m,amount=.18,scale=(6,6,.8),detail=5,dark=(.35,.2,.18)):
    # uneven paint / baked / aged colour: multiplies the base colour by a stretched noise
    nt=m.node_tree; b=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; I=b.inputs['Base Color']; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Detail'].default_value=detail; nz.inputs['Scale'].default_value=1.
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; rp=nt.nodes.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value=.45; rp.inputs['From Max'].default_value=.75; rp.inputs['To Min'].default_value=0; rp.inputs['To Max'].default_value=amount
    nt.links.new(tc.outputs['Object'],mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'],nz.inputs['Vector']); nt.links.new(nz.outputs[0],rp.inputs['Value'])
    fac=[s for s in mx.inputs if s.name=='Factor' and s.type=='VALUE'][0]; A=[s for s in mx.inputs if s.name=='A' and s.type=='RGBA'][0]; B=[s for s in mx.inputs if s.name=='B' and s.type=='RGBA'][0]; out=[s for s in mx.outputs if s.type=='RGBA'][0]
    if I.is_linked: nt.links.new(I.links[0].from_socket,A)
    else: A.default_value=I.default_value
    B.default_value=(*dark,1); nt.links.new(rp.outputs[0],fac); nt.links.new(out,I); return m
def bump(m,scale=40,strength=.2,dist=.01,detail=4,stretch=(1,1,1)):
    nt=m.node_tree; b=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=detail; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=strength; bp.inputs['Distance'].default_value=dist
    nt.links.new(tc.outputs['Object'],mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'],nz.inputs['Vector']); nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal']); return m
def prism(P2,y0,y1,m,bev=.6,cap=True):
    # P2: cross-section in (x px, depth px toward reader), run from y0 to y1 down the page
    P=np.asarray(P2,float); n=len(P); V=[(X(x),-d/U,Z(y)) for y in (y0,y1) for x,d in P]; F=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=mesh('p',V,F,m,smooth=False); import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.faces.new([bm.verts[n+i] for i in range(n)]); bm.faces.new([bm.verts[i] for i in range(n)][::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev/U; q.segments=2; q.limit_method='ANGLE'
    return o
def boxx(x0,x1,y0,y1,d0,d1,m,bev=.6): return prism([(x0,d0),(x1,d0),(x1,d1),(x0,d1)],y0,y1,m,bev)
def dome(x,y,r,m,base=0,h=.55,n=20,k=6):
    V=[];F=[]; A=np.linspace(0,2*np.pi,n+1)[:-1]
    for i in range(k):
        t=i/(k-1)*np.pi/2; rr=r*math.cos(t)
        for a in A: V.append((X(x+rr*math.cos(a)),-(base+r*h*1.6*math.sin(t))/U,Z(y+rr*math.sin(a))))
    for i in range(k-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    return V,F
def domes(pts,r,m,base=0,h=.55):
    V=[];F=[]
    for x,y in pts:
        v,f=dome(x,y,r,m,base,h); o=len(V); V+=v; F+=[tuple(o+i for i in q) for q in f]
    return mesh('rivets',V,F,m)

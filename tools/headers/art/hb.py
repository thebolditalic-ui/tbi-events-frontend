# shared bits for the header pictures: a flat stage where 100 page pixels = 1 unit, x right, z up, the camera looks along +y
import bpy,sys,json,math,time,numpy as np
from mathutils import Vector
U=100.
cfg=dict(w=1440,h=232,scale=.75,samples=24,out='/home/claude/work/hol/out/t.png',bounces=4,view='AgX',look='AgX - Medium High Contrast',exp=0.,crop=None)
for a in sys.argv[1:]:
    if '=' in a:
        k,v=a.split('=',1)
        try: cfg[k]=json.loads(v)
        except Exception:
            try: cfg[k]=float(v)
            except ValueError: cfg[k]=v
W,H=cfg['w'],cfg['h']
def X(px): return (np.asarray(px,float)-W/2)/U
def Z(py): return -np.asarray(py,float)/U
def lin(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]); return np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=cfg['samples']; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.max_bounces=cfg['bounces']; c.diffuse_bounces=min(3,cfg['bounces']); c.glossy_bounces=min(4,cfg['bounces']); c.transparent_max_bounces=8; c.caustics_reflective=False; c.caustics_refractive=False
    r.film_transparent=True; sc.view_settings.view_transform=cfg['view']
    try: sc.view_settings.look=cfg['look'] if cfg['view']=='AgX' else 'None'
    except Exception: pass
    sc.view_settings.exposure=cfg['exp']; return sc
def mat(name,col=(1,1,1),rough=.6,metal=0.,vcol=None,sheen=0.,coat=0.,coat_rough=.1,sss=0.,sss_r=(1,.4,.25),sss_s=.05,aniso=0.,spec=.5,emit=None,emit_s=0.,alpha=1.,trans=0.):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]; I=b.inputs
    I['Base Color'].default_value=(*col,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Specular IOR Level'].default_value=spec
    I['Sheen Weight'].default_value=sheen; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=coat_rough; I['Anisotropic'].default_value=aniso; I['Transmission Weight'].default_value=trans
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=sss_r; I['Subsurface Scale'].default_value=sss_s
    if emit is not None: I['Emission Color'].default_value=(*emit,1); I['Emission Strength'].default_value=emit_s
    if vcol:
        n=nt.nodes.new('ShaderNodeVertexColor') if hasattr(bpy.types,'ShaderNodeVertexColor') else nt.nodes.new('ShaderNodeAttribute')
        if n.bl_idname=='ShaderNodeVertexColor': n.layer_name=vcol
        else: n.attribute_name=vcol
        nt.links.new(n.outputs['Color'],I['Base Color'])
        if emit=='v': nt.links.new(n.outputs['Color'],I['Emission Color']); I['Emission Strength'].default_value=emit_s
    return m
def mesh(name,V,F,m,col=None,smooth=True,mi=None):
    V=np.asarray(V,np.float32); F=np.asarray(F,np.int32); k=F.shape[1]; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32))
    try: me.polygons.foreach_set('loop_total',np.full(len(F),k,np.int32))
    except Exception: pass
    me.update(calc_edges=True)
    ms=m if isinstance(m,(list,tuple)) else [m]
    for x in ms: me.materials.append(x)
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',np.full(len(F),bool(smooth)))
    if col is not None:
        a=me.color_attributes.new('col','FLOAT_COLOR','POINT'); c=np.ones((len(V),4),np.float32); c[:,:3]=col; a.data.foreach_set('color',c.ravel())
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def tubes(P,R,sides=6,flat=1.,col=None,cap=True):
    # P: n,k,3 centre lines; R: n,k radii; returns verts, quads, colours per vertex
    P=np.asarray(P,float); n,k,_=P.shape; T=np.gradient(P,axis=1); T/=np.linalg.norm(T,axis=2,keepdims=True)+1e-9
    up=np.array([0,-1.,0]); S=np.cross(T,up); S/=np.linalg.norm(S,axis=2,keepdims=True)+1e-9; N=np.cross(S,T)
    a=np.arange(sides)*2*np.pi/sides; R=np.asarray(R,float)
    if cap: R=R.copy(); R[:,-1]*=.15; R[:,0]*=.6
    V=P[:,:,None,:]+R[:,:,None,None]*(np.cos(a)[None,None,:,None]*S[:,:,None,:]+flat*np.sin(a)[None,None,:,None]*N[:,:,None,:])
    idx=np.arange(n*k*sides).reshape(n,k,sides); A=idx[:,:-1,:]; B=np.roll(A,-1,2); C=idx[:,1:,:]; D=np.roll(C,-1,2)
    F=np.stack([A,B,D,C],-1).reshape(-1,4); c=None if col is None else np.repeat(np.asarray(col)[:,:,None,:],sides,2).reshape(-1,3)
    return V.reshape(-1,3),F,c
def hair(name,P,R,m,col=None):
    # P: n,k,3; R: n,k ; drawn as curves, light on memory
    P=np.asarray(P,np.float32); n,k,_=P.shape; h=bpy.data.hair_curves.new(name); h.add_curves([k]*n); h.attributes['position'].data.foreach_set('vector',P.reshape(-1))
    a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(R,np.float32).reshape(-1))
    if col is not None: a=h.attributes.new('col','FLOAT_COLOR','POINT'); c=np.ones((n*k,4),np.float32); c[:,:3]=np.asarray(col).reshape(-1,3); a.data.foreach_set('color',c.ravel())
    h.materials.append(m); o=bpy.data.objects.new(name,h); bpy.context.scene.collection.objects.link(o); return o
def area(loc,size,power,col,target,spread=180):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; l.spread=math.radians(spread); o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sun(d,power,col=(1,1,1),angle=3):
    l=bpy.data.lights.new('s','SUN'); l.energy=power; l.color=col; l.angle=math.radians(angle); o=bpy.data.objects.new('s',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler(); return o
def world(col=(1,1,1),power=.4,env=None):
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=[n for n in nt.nodes if n.type=='BACKGROUND'][0]; bg.inputs[1].default_value=power; bg.inputs[0].default_value=(*col,1)
    if env is not None:
        im=bpy.data.images.new('e',env.shape[1],env.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; b=np.ones((*env.shape[:2],4),np.float32); b[...,:3]=env; im.pixels.foreach_set(b.ravel()); im.update(); te=nt.nodes.new('ShaderNodeTexEnvironment'); te.image=im; nt.links.new(te.outputs[0],bg.inputs[0])
def render():
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; WW=W+1120 if cfg.get('wide') else W; c.ortho_scale=WW/U; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=(0,-14,-H/2/U); o.rotation_euler=(math.pi/2,0,0); sc.camera=o
    r=sc.render; r.resolution_x=WW; r.resolution_y=H; r.resolution_percentage=int(round(cfg['scale']*100)); r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=cfg['out']
    if cfg['crop']: a,b=cfg['crop']; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=a/WW; r.border_max_x=b/WW; r.border_min_y=0; r.border_max_y=1
    t=time.time(); bpy.ops.render.render(write_still=True); print('SECS',round(time.time()-t,1),cfg['out'])
def noise1(n,rng,oct=4,base=3):
    x=np.linspace(0,1,n); y=np.zeros(n)
    for o in range(oct): f=base*2**o; k=int(f)+3; y+=np.interp(x*f,np.arange(k),rng.normal(0,1,k))/2**o
    return y
def vnoise(x,y,rng,cell):
    # smooth 2-d value noise at the points x,y (page pixels)
    gx=np.asarray(x)/cell; gy=np.asarray(y)/cell; ox,oy=np.floor(gx.min())-1,np.floor(gy.min())-1; G=rng.normal(0,1,(int(gy.max()-oy)+4,int(gx.max()-ox)+4)); a=gx-ox; b=gy-oy; i=np.floor(a).astype(int); j=np.floor(b).astype(int); u=a-i; v=b-j; u=u*u*(3-2*u); v=v*v*(3-2*v)
    return (G[j,i]*(1-u)+G[j,i+1]*u)*(1-v)+(G[j+1,i]*(1-u)+G[j+1,i+1]*u)*v

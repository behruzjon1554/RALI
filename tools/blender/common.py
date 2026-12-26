import bpy, bmesh, math, numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color=(.8,.8,.8), rough=.5, metal=0., emis=None, alpha=1., tex=None, spec=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emis:
        b.inputs['Emission Color'].default_value = (*emis, 1); b.inputs['Emission Strength'].default_value = 1
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex, check_existing=True)
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    m.use_backface_culling = False
    return m

def obj_from(name, verts, faces, mats=None, fmat=None, uvs=None, smooth=True, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,v)) for v in verts], [], [tuple(int(i) for i in f) for f in faces]); 
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for m in (mats or []): me.materials.append(m)
    if fmat is not None:
        for p, k in zip(me.polygons, fmat): p.material_index = int(k)
    for p in me.polygons: p.use_smooth = smooth
    if uvs is not None:
        l = me.uv_layers.new(name='UVMap')
        for loop in me.loops: l.data[loop.index].uv = uvs[loop.vertex_index]
    me.validate(); me.update()
    if parent: o.parent = parent
    return o

def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

def modapply(o, type_, **kw):
    m = o.modifiers.new(type_, type_)
    for k, v in kw.items(): setattr(m, k, v)
    act(o); bpy.ops.object.modifier_apply(modifier=m.name)

def fix_normals(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

def autosmooth(o, deg=35):
    act(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def box(name, size, loc, m, bevel=.01, seg=2, rot=(0,0,0), parent=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges)+list(bm.verts), offset=min(bevel, min(size)*.49), segments=seg, affect='EDGES', profile=.6)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    autosmooth(o, 40); return o

def cyl(name, r, depth, loc, m, rot=(0,0,0), seg=24, bevel=.0, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    if bevel:
        es=[e for e in bm.edges if any(len(f.verts)>4 for f in e.link_faces)]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=2, affect='EDGES', profile=.6)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; autosmooth(o, 40); return o

def torus(name, R, r, loc, m, rot=(0,0,0), seg=40, rs=10, arc=2*math.pi, a0=0, sq=1.):
    vs, fs = [], []; closed = abs(arc-2*math.pi) < 1e-6
    n = seg if closed else seg+1
    for i in range(n):
        a = a0+arc*i/seg
        for j in range(rs):
            b = 2*math.pi*j/rs; rr = R+r*math.cos(b)
            vs.append((rr*math.cos(a), rr*math.sin(a), r*sq*math.sin(b)))
    for i in range(seg):
        for j in range(rs):
            a=i*rs+j; b=i*rs+(j+1)%rs; c=((i+1)%n)*rs+(j+1)%rs; d=((i+1)%n)*rs+j
            fs.append((a,d,c,b))
    o = obj_from(name, vs, fs, [m]); o.location=loc; o.rotation_euler=rot; return o

def crom(P, n):
    """dense catmull-rom through points P (k,3); returns n samples per span"""
    P=np.asarray(P,float); k=len(P); out=[]
    ext=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for i in range(k-1):
        p0,p1,p2,p3=ext[i],ext[i+1],ext[i+2],ext[i+3]
        for s in range(n):
            t=s/n; out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    out.append(P[-1]); return np.array(out)

def tube(name, pts, radii, m, seg=12, n=6, cap=True, flat=None, smooth_path=True, fmat=None, mats=None):
    """loft along path. radii: scalar or per-point (rx,ry) ; flat unused"""
    pts=np.asarray(pts,float); k=len(pts)
    R=np.array([[r,r] if np.isscalar(r) else r for r in (radii if hasattr(radii,'__len__') else [radii]*k)],float)
    if smooth_path and k>2 or n>1 and k>1:
        Pd=crom(pts,n) if k>1 else pts; Rd=crom(np.c_[R,np.zeros(k)],n)[:,:2]
    else: Pd,Rd=pts,R
    vs=[];fs=[];T=np.gradient(Pd,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
    up=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0])
    u=np.cross(T[0],up); u/=np.linalg.norm(u)
    for i,(p,t) in enumerate(zip(Pd,T)):
        u=u-t*np.dot(u,t); u/=np.linalg.norm(u)+1e-9; v=np.cross(t,u)
        for j in range(seg):
            a=2*math.pi*j/seg; vs.append(p+u*math.cos(a)*Rd[i][0]+v*math.sin(a)*Rd[i][1])
    M=len(Pd); fm=[]
    for i in range(M-1):
        for j in range(seg):
            fs.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j)); fm.append(fmat(i/(M-1),j/seg) if fmat else 0)
    if cap:
        for i,rev in ((0,True),(M-1,False)):
            c=len(vs); vs.append(Pd[i]+T[i]*(1 if i else -1)*min(Rd[i])*.35)
            for j in range(seg):
                f=(i*seg+j,i*seg+(j+1)%seg,c); fs.append(f[::-1] if rev else f); fm.append(fmat(i/(M-1),j/seg) if fmat else 0)
    o=obj_from(name,vs,fs,mats or [m],fm); fix_normals(o); return o

def join(name, objs, parent=None):
    objs=[o for o in objs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if len(objs)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name=name; o.data.name=name
    if parent: o.parent=parent
    return o

def set_origin(o, p):
    p=Vector(p); o.data.transform(Matrix.Translation(-p)); o.location=Vector(o.location)+p

def preview(path, cam, look, lens=35, res=(960,540), samples=24, sun=(.6,.25,-.9), ortho=None):
    sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.device='CPU'
    sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=path; sc.render.image_settings.file_format='PNG'
    c=bpy.data.objects.get('pcam') or bpy.data.objects.new('pcam',bpy.data.cameras.new('pcam'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    c.data.lens=lens; c.data.clip_start=.01; c.location=cam; c.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); sc.camera=c
    if ortho: c.data.type='ORTHO'; c.data.ortho_scale=ortho
    else: c.data.type='PERSP'
    if not bpy.data.objects.get('psun'):
        s=bpy.data.objects.new('psun',bpy.data.lights.new('psun','SUN')); s.data.energy=4; s.data.angle=.02; sc.collection.objects.link(s)
        s.rotation_euler=Vector(sun).to_track_quat('-Z','Y').to_euler()
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.62,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
    sc.view_settings.view_transform='AgX'
    bpy.ops.render.render(write_still=True)
def clean_preview():
    for n in ('pcam','psun','pfloor'):
        o=bpy.data.objects.get(n)
        if o: bpy.data.objects.remove(o)

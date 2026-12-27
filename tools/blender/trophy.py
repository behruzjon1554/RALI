# Trophy truck (Baja uslubidagi cho'l pikapi) -> trophy.glb. Salon va ekipaj car.glb dan (kabinaga ko'tariladi).
# Brend/logotip yo'q. Ishlatish: python trophy.py <car.glb> <tex> <chiqish.glb> [preview]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import json, struct
CAR=sys.argv[1]; TEX=sys.argv[2]; OUT=sys.argv[3]; PREV=sys.argv[4] if len(sys.argv)>4 else None
reset(); bpy.ops.import_scene.gltf(filepath=CAR)
with open(CAR,'rb') as f: f.read(12); L=struct.unpack('<I',f.read(4))[0]; f.read(4); J=json.loads(f.read(L))
for gm in J.get('materials',[]):
    m=bpy.data.materials.get(gm['name']); pb=gm.get('pbrMetallicRoughness',{})
    if not m or not m.use_nodes: continue
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b: continue
    for k in ('Base Color','Roughness','Metallic'):
        for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
    b.inputs['Base Color'].default_value=(*pb.get('baseColorFactor',[1,1,1,1])[:3],1); b.inputs['Roughness'].default_value=pb.get('roughnessFactor',1); b.inputs['Metallic'].default_value=pb.get('metallicFactor',1)
for n in ('body','exterior','glass','glass_front','banner','lamp_glass','lights_front','lights_rear','wheel'):
    o=bpy.data.objects.get(n)
    if o: bpy.data.objects.remove(o)
for n in ('interior','driver_body','codriver_body'):
    o=bpy.data.objects[n]; bm=bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.70,0),plane_no=(0,-1,0),clear_outer=True)
    bm.to_mesh(o.data); bm.free()
O=Vector((0,.05,.50))     # three.js da (0, .50, -.05)
for o in bpy.data.objects:
    if o.parent is None and o.name not in ('arm_fore','arm_upper','hand'): o.location=o.location+O
for n in ('paint','banner','glass_front','glass','lamp_glass','lamp_front','lamp_rear'):
    m=bpy.data.materials.get(n)
    if m and m.users==0: bpy.data.materials.remove(m)
    elif m: m.name=n+'_car'
paint=mat('paint',(1,1,1),.28,tex=TEX+'/trophy_livery_prev.png'); paint.node_tree.links.remove(paint.node_tree.nodes['Principled BSDF'].inputs['Alpha'].links[0])
black=mat('trim',(.018,.019,.021),.55); cabin=mat('cab_in',(.10,.105,.11),.8); glass=mat('glass',(.03,.045,.05),.04,alpha=.32); glassf=mat('glass_front',(.03,.045,.05),.04,alpha=.12)
chrome=mat('chrome',(.75,.76,.78),.18,1.); metal=mat('metal',(.32,.33,.35),.4,.9); rubber=mat('rubber',(.022,.021,.020),.92); rim=mat('rim_b',(.06,.06,.065),.45,.6)
lampg=mat('lamp_glass',(.85,.9,.95),.08,alpha=.35); lampf=mat('lamp_front',(1,.98,.92),.3,emis=(1,.96,.85)); lampr=mat('lamp_rear',(.55,.01,.01),.2,emis=(.9,.02,.01)); amber=mat('amber',(.9,.35,.02),.2)
redm=mat('trim_red',(.55,.02,.02),.22); banner=mat('banner',(1,1,1),.4,tex=TEX+'/banner.png'); frame=mat('frame',(.05,.055,.06),.6,.3); spring=mat('spring',(.75,.08,.05),.35,.4)
def uv_paint(o):
    me=o.data; m=o.matrix_world; uvl=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n=(m.to_3x3()@p.normal).normalized(); ax=max(range(3),key=lambda i:abs(n[i]))
        def f(v):
            x,y,z=v
            if ax==0: return (20+(2.75-y)*256,20+(1.95-z)*256) if n.x<0 else (20+(y+2.75)*256,380+(1.95-z)*256)
            if ax==1: return (20+(1.15-x)*256,740+(1.95-z)*256) if n.y>0 else (640+(x+1.15)*256,740+(1.95-z)*256)
            return (1450+(x+1.15)*128,20+(2.75-y)*128) if n.z>0 else (1800+(x+1.15)*40,1800+(2.75-y)*40)
        for li in p.loop_indices:
            u,v=f(m@me.vertices[me.loops[li].vertex_index].co); uvl.data[li].uv=(u/2048,1-v/2048)
def prism(name,prof,x0,x1,ms,bev=.07,seg=3):
    n=len(prof); vs=[(x0,y,z) for y,z in prof]+[(x1,y,z) for y,z in prof]; fs=[list(range(n))[::-1],list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=obj_from(name,vs,fs,ms,smooth=False); fix_normals(o); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=seg,affect='EDGES',profile=.6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
# ---------- kapot + kabina: bitta profil ----------
CAB=prism('cab',[(-.75,.72),(2.55,.72),(2.80,.86),(2.80,1.06),(2.62,1.20),(1.05,1.42),(.15,1.98),(-.70,1.98),(-.75,1.92)],-.90,.90,[paint,cabin],.08)
modapply(CAB,'SOLIDIFY',thickness=.035,offset=-1,material_offset=1,material_offset_rim=1)
for c,s in (((0,.62,1.70),(1.52,.80,.46)),((0,-.16,1.69),(2.2,.92,.42)),((0,-.78,1.79),(1.2,.3,.22))):
    k=box('cut',s,c,black,.05,3); modapply(CAB,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT'); bpy.data.objects.remove(k)
# ---------- qanotlar (keng, bo'rtiq), kuzov devorlari ----------
def fender(x,y,r,w,a0,a1,zc,m,th=.05):
    vs=[];fs=[];N=22
    for i in range(N+1):
        a=a0+(a1-a0)*i/N
        for xx in (x-w/2,x+w/2):
            for rr in (r,r+th): vs.append((xx,y+rr*math.cos(a),zc+rr*math.sin(a)))
    for i in range(N):
        b=i*4; c=b+4; fs+=[(b+1,b+3,c+3,c+1),(b,c,c+2,b+2),(b,b+1,c+1,c),(b+2,c+2,c+3,b+3)]
    o=obj_from('fend',vs,fs,[m]); fix_normals(o); return o
pp=[CAB]
for sx in (-1,1):
    pp.append(fender(sx*.98,1.5,.60,.44,math.radians(-5),math.radians(185),.50,paint,.06)); pp.append(fender(sx*.98,-1.5,.60,.44,math.radians(-5),math.radians(185),.50,paint,.06))
    pp.append(box('bedw',(.06,1.40,.50),(sx*.95,-1.75,1.05),paint,.02,2)); pp.append(box('sill',(.06,1.70,.22),(sx*.93,.15,.82),paint,.02,2))
    pp.append(box('fside',(.06,.75,.40),(sx*.93,2.25,.95),paint,.02,2))
BODY=join('body',pp); uv_paint(BODY)
ext=[]
ext.append(box('bedf',(1.84,1.9,.04),(0,-1.70,.82),frame,.01,1)); ext.append(box('frame',(1.0,5.4,.14),(0,0,.62),frame,.02,1))
ext.append(box('grille',(1.62,.10,.38),(0,2.80,.94),black,.03,2)); ext.append(box('bump',(1.9,.16,.12),(0,2.86,.70),black,.03,2)); ext.append(box('skid',(1.3,1.0,.04),(0,2.25,.52),metal,.02,1,rot=(math.radians(-12),0,0)))
ext.append(box('rbar',(1.95,.10,.10),(0,-2.62,.92),black,.02,1)); ext.append(box('rbar2',(1.95,.08,.08),(0,-2.62,1.28),black,.02,1))
for sx in (-1,1):
    # old osma: yuqori/pastki richaglar, prujinali amortizator
    for z0,z1 in ((.80,.64),(.52,.40)):
        ext.append(tube('arm',[(sx*.30,1.75,z0),(sx*.84,1.5,z1)],.025,black,8,1)); ext.append(tube('arm',[(sx*.30,1.25,z0),(sx*.84,1.5,z1)],.025,black,8,1))
    ext.append(tube('shk',[(sx*.70,1.5,.55),(sx*.48,1.42,1.18)],.045,metal,10,1)); ext.append(tube('spr',[(sx*.66,1.49,.65),(sx*.52,1.44,1.05)],.07,spring,12,1))
    # orqa: uzun bo'ylama richag va 2 ta amortizator
    ext.append(tube('tarm',[(sx*.42,.20,.55),(sx*.86,-1.5,.46)],.04,black,8,1))
    for dy in (-.18,.18): ext.append(tube('rshk',[(sx*.70,-1.5+dy,.55),(sx*.62,-1.1+dy,1.22)],.045,metal,10,1)); ext.append(tube('rspr',[(sx*.69,-1.46+dy,.66),(sx*.63,-1.17+dy,1.10)],.07,spring,12,1))
    # kuzov karkasi (yuk qismi)
    ext.append(tube('cg',[(sx*.72,-.72,1.96),(sx*.74,-1.8,1.62),(sx*.78,-2.55,1.30)],.035,black,10,4))
    ext.append(tube('ms',[(sx*.88,.95,1.50),(sx*1.05,.98,1.58)],.015,black,6,1)); ext.append(box('mir',(.04,.12,.09),(sx*1.07,.98,1.60),black,.015,1))
    ext.append(box('hl',(.30,.05,.12),(sx*.70,2.79,1.10),black,.02,1))
ext.append(tube('cgx',[(-.74,-1.8,1.62),(.74,-1.8,1.62)],.03,black,8,1)); ext.append(tube('cgx2',[(-.78,-2.55,1.30),(.78,-2.55,1.30)],.03,black,8,1))
ext.append(box('lbar',(1.55,.09,.09),(0,.18,2.06),black,.02,1)); ext.append(tube('ant',[(.6,-.6,1.98),(.6,-.6,3.3)],.006,black,6,1,cap=False))
ext.append(tube('exh',[(.45,-2.0,.62),(.45,-2.66,.72)],.05,chrome,12,1))
LF=[]; LG=[]
for x in (-.6,-.2,.2,.6): LF.append(cyl('lb',.06,.02,(x,.235,2.06),lampf,rot=(math.pi/2,0,0),seg=18))
LF.append(box('gbar',(1.30,.03,.05),(0,2.855,.86),lampf,.01,1))
for sx in (-1,1): LF.append(box('hlb',(.26,.02,.08),(sx*.70,2.82,1.10),lampf,.01,1)); LG.append(box('hlg',(.30,.02,.12),(sx*.70,2.835,1.10),lampg,.01,1))
LR=[box('tl',(.20,.04,.10),(sx*.80,-2.68,1.16),lampr,.01,1) for sx in (-1,1)]+[box('tla',(.08,.04,.10),(sx*.62,-2.68,1.16),amber,.01,1) for sx in (-1,1)]
EXT=join('exterior',ext); LFo=join('lights_front',LF); LGo=join('lamp_glass',LG); LRo=join('lights_rear',LR)
# ---------- oynalar ----------
yz=lambda z:1.05-(z-1.42)/.56*.90-.02
GF=obj_from('glass_front',[(-.74,yz(1.49),1.49),(.74,yz(1.49),1.49),(.74,yz(1.91),1.91),(-.74,yz(1.91),1.91)],[(0,1,2,3)],[glassf],uvs=[(0,0),(1,0),(1,1),(0,1)])
G=[obj_from('gs',[(sx*.875,-.60,1.49),(sx*.875,.28,1.49),(sx*.875,.28,1.89),(sx*.875,-.60,1.89)],[(0,1,2,3)],[glass]) for sx in (-1,1)]
G.append(obj_from('gr',[(-.58,-.74,1.69),(.58,-.74,1.69),(.58,-.74,1.89),(-.58,-.74,1.89)],[(0,1,2,3)],[glass])); GL=join('glass',G)
BN=obj_from('banner',[(-.70,yz(1.80)-.02,1.80),(.70,yz(1.80)-.02,1.80),(.70,yz(1.90)-.02,1.90),(-.70,yz(1.90)-.02,1.90)],[(0,1,2,3)],[banner],uvs=[(1,0),(0,0),(0,1),(1,1)])
# ---------- g'ildirak ----------
def rev(name,pts,m,seg=48):
    vs=[];fs=[];n=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(n-1): q=i*n+j; w=((i+1)%seg)*n+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
Rw=.52
wh=[rev('ty',[(-.17,.27),(-.18,.32),(-.19,.40),(-.18,.455),(-.16,.472),(0,.474),(.16,.472),(.18,.455),(.19,.40),(.18,.32),(.17,.27)],rubber,60)]
for i in range(24):
    a=2*math.pi*i/24
    for sx in (-1,1):
        aa=a+(.5 if sx>0 else 0)*2*math.pi/24; wh.append(box('lug',(.13,.11,.03),(sx*.095,.474*math.cos(aa),.474*math.sin(aa)),rubber,.008,1,rot=(aa-math.pi/2,0,math.radians(22*sx))))
wh.append(rev('ri',[(-.15,.27),(-.14,.28),(-.10,.255),(.10,.25),(.14,.27),(.155,.285),(.165,.275),(.16,.26),(.14,.24),(.12,.22),(-.10,.23)],rim,48))
wh.append(rev('dsk',[(.10,.23),(.12,.20),(.13,.10),(.14,.07),(.14,.0)],rim,36))
for i in range(16): a=2*math.pi*i/16; wh.append(cyl('bolt',.010,.02,(.165,.268*math.cos(a),.268*math.sin(a)),chrome,rot=(0,math.pi/2,0),seg=6))
for i in range(6): a=2*math.pi*(i+.5)/6; wh.append(cyl('hole',.035,.03,(.125,.16*math.cos(a),.16*math.sin(a)),frame,rot=(0,math.pi/2,0),seg=12))
wh.append(cyl('hub',.07,.08,(.16,0,0),redm,rot=(0,math.pi/2,0),bevel=.01,seg=20)); wh.append(cyl('disc',.20,.03,(-.07,0,0),metal,rot=(0,math.pi/2,0),seg=32))
WH=join('wheel',wh); WH.scale=(1.06,1.097,1.097); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); WH.location=(.95,1.5,Rw)
# kuzovda zaxira g'ildirak (yotiq)
SP=WH.copy(); SP.data=WH.data.copy(); bpy.context.scene.collection.objects.link(SP); SP.location=(0,-1.85,1.05); SP.rotation_euler=(0,math.pi/2,0); EXT2=join('exterior',[EXT,SP])
def ao(objs,ext_objs,maxd=.5,ns=36):
    bpy.context.view_layer.update(); V=[];F=[]
    for o in ext_objs:
        m=o.matrix_world; k=len(V); V+=[m@v.co for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons]
    t=BVHTree.FromPolygons(V,F); g=np.random.default_rng(2).normal(size=(ns,3)); g/=np.linalg.norm(g,axis=1)[:,None]; dirs=[Vector(x) for x in g]
    for o in objs:
        m=o.matrix_world; m3=m.to_3x3(); me=o.data
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT'); me.color_attributes.active_color=ca
        for i,v in enumerate(me.vertices):
            n=(m3@v.normal).normalized(); p=m@v.co+n*.006; s=0.;w=0.
            for d in dirs:
                c=d.dot(n)
                if c<=.05: continue
                w+=c; h=t.ray_cast(p,d,maxd)
                if h[0] is not None: s+=c*(1-(h[3]/maxd))**.7
            a=.25+.75*(1-s/max(w,1e-6)); ca.data[i].color_srgb=(a**.75,)*3+(1,)
ao([BODY,EXT2],[BODY,EXT2]); ao([WH],[WH],.12)
for o in(LFo,LRo):
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','POINT'); [setattr(d,'color_srgb',(1,1,1,1)) for d in ca.data]
print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'})
if PREV:
    ex=[]
    for x,y in((-.95,1.5),(.95,-1.5),(-.95,-1.5)):
        w=WH.copy(); bpy.context.scene.collection.objects.link(w); w.location=(x,y,Rw); w.rotation_euler=(0,0,math.pi if x<0 else 0); ex.append(w)
    fl=obj_from('pfloor',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],[mat('fl',(.55,.42,.28),.9)])
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(9,0,1)
    for n,(cam,look,l) in enumerate((((5.5,6.5,2.2),(0,0,1.0),40),((-5.8,-6.8,2.4),(0,-.3,1.0),40),((-9,0,1.3),(0,0,1.0),40),((-.25,-.31,1.725),(-.1,3.0,1.45),17))):
        bpy.data.objects['driver_helmet'].hide_render= n==3
        preview(PREV+f'/p{n}.png',cam,look,l,(960,540),12,sun=(-.5,-.55,-.8))
    clean_preview(); [bpy.data.objects.remove(o) for o in ex]
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False,use_selection=False)

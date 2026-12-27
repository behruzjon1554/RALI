# Ralli-reyd yuk mashinasi -> truck.glb. Salon va ekipaj car.glb dan olinadi (kabina ichiga ko'tariladi),
# kuzov, kabina, yuk qutisi, g'ildiraklar shu yerda yasaladi. Brend/logotip yo'q, faqat LOKDRIFT.
# Ishlatish: python truck.py <car.glb> <tex papka> <chiqish.glb> [preview papka]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
CAR=sys.argv[1]; TEX=sys.argv[2]; OUT=sys.argv[3]; PREV=sys.argv[4] if len(sys.argv)>4 else None
reset(); bpy.ops.import_scene.gltf(filepath=CAR)
# import materiallarning asosiy rangini (baseColorFactor) qaytaramiz: aks holda eksportda oq bo'lib qoladi
import json, struct
with open(CAR,'rb') as f: f.read(12); L=struct.unpack('<I',f.read(4))[0]; f.read(4); J=json.loads(f.read(L))
for gm in J.get('materials',[]):
    m=bpy.data.materials.get(gm['name']); pb=gm.get('pbrMetallicRoughness',{})
    if not m or not m.use_nodes: continue
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b: continue
    for k in ('Base Color','Roughness','Metallic'):
        for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
    b.inputs['Base Color'].default_value=(*pb.get('baseColorFactor',[1,1,1,1])[:3],1); b.inputs['Roughness'].default_value=pb.get('roughnessFactor',1); b.inputs['Metallic'].default_value=pb.get('metallicFactor',1)
# mashina tashqi qismlari kerak emas
for n in ('body','exterior','glass','glass_front','banner','lamp_glass','lights_front','lights_rear','wheel'):
    o=bpy.data.objects.get(n)
    if o: bpy.data.objects.remove(o)
# salonni kabina orqa devorida kesamiz (orqa o'rindiqlar kerak emas)
for n in ('interior','driver_body','codriver_body'):
    o=bpy.data.objects[n]; bm=bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.72,0),plane_no=(0,-1,0),clear_outer=True)
    bm.to_mesh(o.data); bm.free()
O=Vector((0,2.0,1.05))     # three.js da (0, 1.05, -2.0)
for o in bpy.data.objects:
    if o.parent is None and o.name not in ('arm_fore','arm_upper','hand'): o.location=o.location+O
# ---------- materiallar ----------
for n in ('paint','banner','glass_front','glass','lamp_glass','lamp_front','lamp_rear'):
    m=bpy.data.materials.get(n)
    if m and m.users==0: bpy.data.materials.remove(m)
    elif m: m.name=n+'_car'
paint=mat('paint',(1,1,1),.28,tex=TEX+'/truck_livery_prev.png'); paint.node_tree.links.remove(paint.node_tree.nodes['Principled BSDF'].inputs['Alpha'].links[0])
black=mat('trim',(.018,.019,.021),.55); cabin=mat('cab_in',(.10,.105,.11),.8); glass=mat('glass',(.03,.045,.05),.04,alpha=.32); glassf=mat('glass_front',(.03,.045,.05),.04,alpha=.12)
chrome=mat('chrome',(.75,.76,.78),.18,1.); metal=mat('metal',(.32,.33,.35),.4,.9); rubber=mat('rubber',(.022,.021,.020),.92); rim=mat('rim_t',(.80,.80,.78),.38,.3)
lampg=mat('lamp_glass',(.85,.9,.95),.08,alpha=.35); lampf=mat('lamp_front',(1,.98,.92),.3,emis=(1,.96,.85)); lampr=mat('lamp_rear',(.55,.01,.01),.2,emis=(.9,.02,.01)); amber=mat('amber',(.9,.35,.02),.2)
redm=mat('trim_red',(.55,.02,.02),.22); mirror=mat('mirror',(.9,.92,.95),.02,1.); banner=mat('banner',(1,1,1),.4,tex=TEX+'/banner.png'); frame=mat('frame',(.05,.055,.06),.6,.3); yel=mat('yellow',(.9,.62,.02),.4)
# ---------- UV: bo'yoq atlasi (truck_livery.py bilan bir xil) ----------
def uv_paint(o,kind):
    me=o.data; m=o.matrix_world; uvl=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); pi=[i for i,mm in enumerate(me.materials) if mm and mm.name=='paint']
    for p in me.polygons:
        n=(m.to_3x3()@p.normal).normalized(); ax=max(range(3),key=lambda i:abs(n[i]))
        def f(v):
            x,y,z=v
            if kind=='cab':
                if ax==0: return (660+(3.15-y)*256 if n.x<0 else 1200+(y-1.1)*256, 900+(2.85-z)*256)
                if ax==1: return (20+(1.2-x)*256,900+(2.85-z)*256) if n.y>0 else (1760+(x+1.2)*100,1500+(2.85-z)*100)
                return (1440+(x+1.2)*128,450+(3.15-y)*128) if n.z>0 else (1760+(x+1.2)*60,1700+(3.15-y)*60)
            if ax==0: return (20+(.95-y)*256,20+(2.75-z)*256) if n.x<0 else (20+(y+3.2)*256,450+(2.75-z)*256)
            if ax==1: return (1100+(x+1.22)*256,20+(2.75-z)*256) if n.y<0 else (1760+(x+1.22)*80,1500+(2.75-z)*80)
            return (1100+(x+1.22)*128,450+(.95-y)*128) if n.z>0 else (1760+(x+1.22)*40,1800+(.95-y)*40)
        for li in p.loop_indices:
            u,v=f(m@me.vertices[me.loops[li].vertex_index].co); uvl.data[li].uv=(u/2048,1-v/2048)
# ---------- kabina: yon profil (y,z) X bo'ylab cho'zilgan, ichi bo'sh, oynalar kesilgan ----------
def prism(name,prof,x0,x1,ms,bev=.07):
    n=len(prof); vs=[(x0,y,z) for y,z in prof]+[(x1,y,z) for y,z in prof]; fs=[list(range(n))[::-1],list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    o=obj_from(name,vs,fs,ms,smooth=False); fix_normals(o); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=3,affect='EDGES',profile=.6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
CAB=prism('cab',[(1.1,1.05),(3.15,1.05),(3.17,1.6),(3.12,1.95),(2.97,2.65),(2.86,2.85),(1.1,2.85)],-1.2,1.2,[paint,cabin])
modapply(CAB,'SOLIDIFY',thickness=.04,offset=-1,material_offset=1,material_offset_rim=1)
def cutter(c,s,b=.06): o=box('cut',s,c,black,b,3); return o
for c,s in (((0,3.1,2.30),(2.1,.9,.66)),((0,2.27,2.335),(2.9,1.15,.56))):
    k=cutter(c,s); modapply(CAB,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT'); bpy.data.objects.remove(k)
uv_paint(CAB,'cab'); autosmooth(CAB,32)
# ---------- yuk qutisi ----------
BOX=box('cargo',(2.44,4.15,1.6),(0,-1.125,1.95),paint,.06,3); uv_paint(BOX,'box')
# qovurg'alar, tom bortigi
ext=[]
for y in (-.95+.0,-2.35):
    for sx in (-1,1): ext.append(box('rib',(.035,.06,1.5),(sx*1.235,y,1.95),frame,.01,1))
ext.append(box('rail',(2.30,.05,.05),(0,.85,2.80),frame,.01,1)); ext.append(box('rail2',(2.30,.05,.05),(0,-3.1,2.80),frame,.01,1))
for sx in (-1,1): ext.append(box('railL',(.05,3.95,.05),(sx*1.15,-1.125,2.80),frame,.01,1))
# ---------- shassi, bamperlar, qanotlar ----------
for sx in (-1,1): ext.append(box('rail',(.16,6.4,.26),(sx*.48,-.12,.86),frame,.02,1))
for y in (2.9,1.0,-.9,-2.9): ext.append(box('cross',(1.0,.12,.16),(0,y,.86),frame,.01,1))
ext.append(box('bumper',(2.46,.34,.42),(0,3.30,.80),black,.05,2)); ext.append(box('skid',(1.7,.9,.05),(0,3.05,.52),metal,.02,1,rot=(math.radians(-14),0,0)))
for sx in (-1,1): ext.append(box('hook',(.08,.16,.10),(sx*.65,3.50,.72),redm,.015,1))
ext.append(box('rbump',(2.44,.22,.30),(0,-3.30,.95),black,.04,2))
for sx in (-1,1): ext.append(box('flap',(.46,.03,.55),(sx*1.0,-2.62,.62),rubber,.01,1)); ext.append(box('flapf',(.46,.03,.45),(sx*1.0,1.30,.72),rubber,.01,1))
def fender(x,y,r,w,a0,a1,z=0):
    vs=[];fs=[];N=20
    for i in range(N+1):
        a=a0+(a1-a0)*i/N
        for xx in (x-w/2,x+w/2):
            for rr in (r,r+.05): vs.append((xx,y+rr*math.cos(a),.62+z+rr*math.sin(a)))
    for i in range(N):
        b=i*4; c=b+4
        fs+=[(b+1,b+3,c+3,c+1),(b,c,c+2,b+2),(b,b+1,c+1,c),(b+2,c+2,c+3,b+3)]
    o=obj_from('fend',vs,fs,[black]); fix_normals(o); return o
for sx in (-1,1): ext.append(fender(sx*1.02,2.0,.70,.52,math.radians(15),math.radians(165))); ext.append(fender(sx*1.02,-2.0,.70,.52,math.radians(20),math.radians(160)))
# yoqilg'i baki, zinapoya, egzoz, havo olgich, oyna ko'zgular, quyosh to'sqich
for sx in (-1,1):
    ext.append(cyl('tank',.27,1.1,(sx*.92,.15,.78),chrome,rot=(math.pi/2,0,0),seg=24,bevel=.03))
    for z in (.70,1.0): ext.append(box('step',(.30,.40,.04),(sx*1.12,2.45,z),metal,.01,1))
    ext.append(tube('marm',[(sx*1.18,3.0,2.30),(sx*1.38,3.06,2.42),(sx*1.48,2.98,2.50)],.022,black,8,3))
    ext.append(box('mhouse',(.07,.18,.34),(sx*1.50,2.95,2.45),black,.03,2))
ext.append(tube('exh',[(-1.12,1.0,1.2),(-1.12,1.0,2.2),(-1.12,1.0,2.95)],.07,chrome,14,2)); ext.append(cyl('exhc',.085,.10,(-1.12,1.0,2.98),black,seg=16))
ext.append(tube('snork',[(1.26,1.25,1.65),(1.26,1.25,2.6),(1.26,1.3,3.02),(1.20,1.55,3.08)],.075,black,14,3))
ext.append(box('visor',(2.36,.30,.05),(0,3.0,2.82),black,.02,1,rot=(math.radians(-8),0,0)))
ext.append(box('hatch',(.7,.7,.06),(0,2.0,2.88),black,.03,2)); ext.append(tube('ant',[(.9,1.3,2.85),(.9,1.3,3.9)],.006,black,6,1,cap=False))
# grill (3D panjaralar) va old chiroqlar
for k in range(6): ext.append(box('gr',(1.68,.03,.035),(0,3.175,1.70-k*.09),frame,.008,1))
LF=[];LG=[]
for sx in (-1,1):
    for x in (.95,.62):
        LF.append(cyl('hl',.095,.04,(sx*x,3.48,.86),lampf,rot=(math.pi/2,0,0),seg=24)); LG.append(cyl('hlg',.11,.05,(sx*x,3.495,.86),lampg,rot=(math.pi/2,0,0),seg=24))
        ext.append(cyl('hlr',.125,.08,(sx*x,3.45,.86),chrome,rot=(math.pi/2,0,0),seg=24))
# tomdagi chiroq qatori
ext.append(box('lbar',(1.9,.10,.10),(0,2.82,3.0),black,.02,1))
for x in (-.75,-.25,.25,.75):
    ext.append(cyl('lb',.10,.10,(x,2.88,3.0),black,rot=(math.pi/2,0,0),seg=20)); LF.append(cyl('lbl',.085,.02,(x,2.935,3.0),lampf,rot=(math.pi/2,0,0),seg=20))
LR=[box('tl',(.26,.04,.12),(sx*.95,-3.42,.98),lampr,.01,1) for sx in (-1,1)]+[box('tla',(.12,.04,.12),(sx*.70,-3.42,.98),amber,.01,1) for sx in (-1,1)]
EXT=join('exterior',ext); LFo=join('lights_front',LF); LGo=join('lamp_glass',LG); LRo=join('lights_rear',LR)
BODY=join('body',[CAB,BOX])
# ---------- oynalar, lenta ----------
yz=lambda z:3.12-(z-1.95)/.70*.15-.02
GF=obj_from('glass_front',[(-1.06,yz(1.975),1.975),(1.06,yz(1.975),1.975),(1.06,yz(2.625),2.625),(-1.06,yz(2.625),2.625)],[(0,1,2,3)],[glassf],uvs=[(0,0),(1,0),(1,1),(0,1)])
G=[]
for sx in (-1,1): G.append(obj_from('gs',[(sx*1.185,1.71,2.065),(sx*1.185,2.84,2.065),(sx*1.185,2.84,2.605),(sx*1.185,1.71,2.605)],[(0,1,2,3)],[glass]))
GL=join('glass',G)
BN=obj_from('banner',[(-.98,yz(2.50)-.02,2.50),(.98,yz(2.50)-.02,2.50),(.98,yz(2.615)-.02,2.615),(-.98,yz(2.615)-.02,2.615)],[(0,1,2,3)],[banner],uvs=[(1,0),(0,0),(0,1),(1,1)])
# ---------- g'ildirak (o'ng tomonga qaragan, o'q +X) ----------
def rev(name,pts,m,seg=48):
    vs=[];fs=[];n=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(n-1): q=i*n+j; w=((i+1)%seg)*n+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
Rw=.62
wh=[rev('ty',[(-.20,.40),(-.215,.44),(-.225,.52),(-.215,.585),(-.19,.605),(0,.607),(.19,.605),(.215,.585),(.225,.52),(.215,.44),(.20,.40)],rubber,64)]
for i in range(22):  # yirik protektor (V shakl)
    a=2*math.pi*i/22
    for sx in (-1,1):
        aa=a+(.5 if sx>0 else 0)*2*math.pi/22
        wh.append(box('lug',(.15,.13,.035),(sx*.11,.607*math.cos(aa),.607*math.sin(aa)),rubber,.008,1,rot=(aa-math.pi/2,0,math.radians(18*sx))))
wh.append(rev('ri',[(-.17,.40),(-.16,.41),(-.12,.38),(.10,.37),(.14,.39),(.165,.41),(.175,.40),(.17,.385),(.15,.36),(.12,.34),(-.12,.35)],rim,48))
wh.append(rev('dsk',[(.10,.34),(.12,.30),(.13,.16),(.15,.12),(.15,.0)],rim,40))
for i in range(8): a=2*math.pi*(i+.5)/8; wh.append(cyl('hole',.045,.03,(.125,.23*math.cos(a),.23*math.sin(a)),frame,rot=(0,math.pi/2,0),seg=14))
wh.append(cyl('hub',.11,.10,(.18,0,0),metal,rot=(0,math.pi/2,0),bevel=.015,seg=24))
for i in range(10): a=2*math.pi*i/10; wh.append(cyl('nut',.016,.03,(.235,.08*math.cos(a),.08*math.sin(a)),chrome,rot=(0,math.pi/2,0),seg=6))
wh.append(tube('ctis',[(.24,0,0),(.30,0,.03),(.30,0,.22)],.012,metal,6,2)); wh.append(cyl('drum',.30,.12,(-.06,0,0),frame,rot=(0,math.pi/2,0),seg=32))
WH=join('wheel',wh); WH.location=(1.0,2.0,Rw)
# zaxira g'ildirak kabina orqasida
SP=WH.copy(); SP.data=WH.data.copy(); bpy.context.scene.collection.objects.link(SP); SP.location=(0,1.02,1.90); SP.rotation_euler=(0,0,math.pi/2); EXT2=join('exterior',[EXT,SP])
# ---------- AO -> vertex rang ----------
def ao(objs,ext_objs,maxd=.6,ns=36):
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
ao([BODY,EXT2],[BODY,EXT2]); ao([WH],[WH],.15)
for o in(LFo,LRo):
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','POINT'); [setattr(d,'color_srgb',(1,1,1,1)) for d in ca.data]
print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'})
if PREV:
    ex=[]
    for x,y in((-1.0,2.0),(1.0,-2.0),(-1.0,-2.0)):
        w=WH.copy(); bpy.context.scene.collection.objects.link(w); w.location=(x,y,Rw); w.rotation_euler=(0,0,math.pi if x<0 else 0); ex.append(w)
    fl=obj_from('pfloor',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],[mat('fl',(.55,.42,.28),.9)])
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(9,0,1)
    for n,(cam,look,l) in enumerate((((6.5,8.0,3.0),(0,0,1.4),40),((-7.0,-8.5,3.2),(0,-.5,1.5),40),((-11,0,1.8),(0,0,1.5),40),((-.25,1.64,2.275),(-.1,4.5,1.95),17))):
        bpy.data.objects['driver_helmet'].hide_render= n==3
        preview(PREV+f'/t{n}.png',cam,look,l,(960,540),12,sun=(-.5,-.55,-.8))
    clean_preview(); [bpy.data.objects.remove(o) for o in ex]
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False,use_selection=False)

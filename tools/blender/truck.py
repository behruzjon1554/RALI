# Ralli-reyd yuk mashinasi -> truck.glb. Salon va ekipaj car.glb dan olinadi (kabina ichiga ko'tariladi),
# kuzov, kabina, yuk qutisi, g'ildiraklar shu yerda yasaladi. Brend/logotip yo'q, faqat LOKDRIFT.
# Ishlatish: python truck.py <car.glb> <tex papka> <chiqish.glb> [preview papka]
import sys, os; H0=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H0,H0+'/../fleet']
from common import *
from sculpt import Sculpt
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
BS=open(H0+'/../fleet/build.py').read(); seg_=lambda a,b: BS[BS.index(a):BS.index(b)]
H_=dict(fy=3.19,ry=1.12,hw=1.19,hz=2.0,hx=1.0,R=.62,ww=.44,A=3.06,Bt=2.84,P=1.78,Ct=1.34,D=1.20,win=[(1.80,2.80),(1.42,1.68)],zb=[(1.12,1.03),(3.19,1.03)],W=[(1.12,1.17),(1.6,1.19),(2.6,1.19),(3.19,1.13)],zs=[(1.12,1.93),(3.19,1.90)],zc=[(1.12,1.97),(1.20,1.98),(3.06,1.97),(3.19,1.94)],
  roof=[(1.34,2.83),(1.9,2.87),(2.5,2.87),(2.84,2.84)],gw=1.15,gt=1.07,rw=1.0,zt=-.10,nose=dict(r=.13,p=3.4,lean=.05,bow=.10),tail=dict(r=.05,p=5,lean=0,bow=0),fF=dict(b=.03,c=0,s=.7),fR=dict(b=0,c=0,s=.1))
SC=Sculpt(H_,3,4); G=SC.G; I,J=G.shape[:2]; vs=[];fs=[];fm=[];gv=[]; dark=mat('dark',(.008,.008,.009),.35); bez=mat('bezel',(.03,.031,.034),.22,.3)
for s in(1,-1):
    o=len(vs); vs+=[tuple(G[i,j]*np.array([s,1,1])) for i in range(I) for j in range(J)]
    for i in range(I-1):
        for j in range(J-1):
            r=SC.region(i,j); f=(o+i*J+j,o+i*J+j+1,o+(i+1)*J+j+1,o+(i+1)*J+j); f=f if s>0 else f[::-1]
            if r>=2: gv.append((f,r))
            else: fs.append(f); fm.append(r)
exec(seg_('def clean(o):','BOD=clean('))
CAB=clean(obj_from('cab',vs,fs,[paint,dark,cabin],fm)); GLS=clean(obj_from('g0',vs,[f for f,r in gv],[glass],[0]*len(gv)))
for o_ in(CAB,GLS):
    c0=Vector((0,2.1,1.9)); 
    if sum((p.center-c0).dot(p.normal)*p.area for p in o_.data.polygons)<0: o_.data.flip_normals()
bpy.context.view_layer.update(); T0=BVHTree.FromPolygons([v.co.copy() for v in CAB.data.vertices]+[v.co.copy() for v in GLS.data.vertices],[list(p.vertices) for p in CAB.data.polygons]+[[len(CAB.data.vertices)+i for i in p.vertices] for p in GLS.data.polygons])
def hit(o,d): h=T0.ray_cast(Vector(o),Vector(d).normalized()); return h[0],h[1]
modapply(CAB,'SOLIDIFY',thickness=.035,offset=-1,material_offset=2,material_offset_rim=1); k=cyl('arch',.74,4,(0,2.0,.62),dark,rot=(0,math.pi/2,0),seg=48); modapply(CAB,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT'); bpy.data.objects.remove(k)
uv_paint(CAB,'cab'); autosmooth(CAB,38)
# ---------- yuk qutisi ----------
BOX=box('cargo',(2.44,4.15,1.6),(0,-1.125,1.95),paint,.13,6); uv_paint(BOX,'box')
# qovurg'alar, tom bortigi
ext=[]
for y in (-.95+.0,-2.35):
    for sx in (-1,1): ext.append(box('rib',(.035,.06,1.5),(sx*1.235,y,1.95),frame,.01,1))
ext.append(box('rail',(2.30,.05,.05),(0,.85,2.80),frame,.01,1)); ext.append(box('rail2',(2.30,.05,.05),(0,-3.1,2.80),frame,.01,1))
for sx in (-1,1): ext.append(box('railL',(.05,3.95,.05),(sx*1.15,-1.125,2.80),frame,.01,1))
# ---------- shassi, bamperlar, qanotlar ----------
for sx in (-1,1): ext.append(box('rail',(.16,6.4,.26),(sx*.48,-.12,.86),frame,.02,1))
for y in (2.9,1.0,-.9,-2.9): ext.append(box('cross',(1.0,.12,.16),(0,y,.86),frame,.01,1))
ext.append(box('skid',(1.7,.9,.05),(0,3.05,.52),metal,.02,1,rot=(math.radians(-14),0,0)))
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
    ext.append(tube('marm',[(sx*1.12,2.98,2.02),(sx*1.34,3.06,2.10),(sx*1.42,3.02,2.30)],.022,black,8,3))
    ext.append(box('mhouse',(.07,.18,.34),(sx*1.42,3.0,2.30),black,.05,4))
ext.append(tube('exh',[(-1.12,1.0,1.2),(-1.12,1.0,2.2),(-1.12,1.0,2.95)],.07,chrome,14,2)); ext.append(cyl('exhc',.085,.10,(-1.12,1.0,2.98),black,seg=16))
ext.append(tube('snork',[(1.26,1.25,1.65),(1.26,1.25,2.6),(1.26,1.3,3.02),(1.20,1.55,3.08)],.075,black,14,3))
ext.append(tube('visor',[(-1.02,2.90,2.80),(-.5,3.02,2.80),(.5,3.02,2.80),(1.02,2.90,2.80)],[(.10,.018)]*4,black,10,4))
ext.append(box('hatch',(.7,.7,.06),(0,2.0,2.88),black,.03,2)); ext.append(tube('ant',[(.9,1.3,2.85),(.9,1.3,3.9)],.006,black,6,1,cap=False))
# panjara, farlar, choklar (yuzaga yotqizilgan)
exec(seg_('def lay(','def lamp(')); exec(seg_('# choklar va qirralar',"d0,d1=DT['door']"))
LF=[];LG=[]; FD=Vector((0,-1,0)); RV=Vector((1,0,0)); F0=Vector((0,3.2,0)); tr=lambda x,z0,z1,x1: [(-x,z1),(x,z1),(x1,z0),(-x1,z0)]
for P_,m_,of in((tr(.80,1.32,1.80,.72),bez,.006),(tr(.76,1.35,1.77,.69),dark,.012)): ext.append(lay(spl(P_,4),F0,FD,RV,m_,of,.06))
for k in range(5): z=1.40+k*.08; ext.append(lay([(-.70,z+.012),(.70,z+.012),(.70,z-.012),(-.70,z-.012)],F0,FD,RV,bez,.024,.08))
ext.append(lay(spl(tr(1.02,1.06,1.24,.96),3),F0,FD,RV,black,.008,.07))
for a_ in(((.86,1.62),(1.06,1.60),(1.07,1.34),(.86,1.32)),):
    both(ext,lay(grow(spl(a_),1.16),F0,FD,RV,dark,.006)); both(ext,lay(spl(a_),F0,FD,RV,bez,.011))
    for z in(1.54,1.41): both(ext,lay(circ(.965,z,.062),F0,FD,RV,chrome,.016)); both(LF,lay(circ(.965,z,.050),F0,FD,RV,lampf,.021))
    both(LF,lay([(.875,1.605),(1.055,1.590),(1.055,1.578),(.875,1.592)],F0,FD,RV,lampf,.018)); both(LG,lay(spl(a_),F0,FD,RV,lampg,.034))
seam([(1.80,1.92),(1.80,1.40),(1.74,1.10)],'S',dark,.006,.002); seam([(2.92,1.90),(2.94,1.55),(2.86,1.30)],'S',dark,.006,.002)
for s_ in(-1,1):
    h_,_=hit((3*s_,1.92,1.80),(-s_,0,0)); ext.append(box('hnd',(.03,.17,.03),(s_*(abs(h_.x)+.012),1.93,1.80),black,.012,3))
for x in(-.5,.5):
    for dx in(-.10,.10): ext.append(tube('wip',[(x+dx-.20,3.18,2.00),(x+dx+.18,3.06,2.10)],.010,black,6,2))
bz=[]
for t in np.linspace(-1,1,17): a_=max(0,abs(t)-.80)/.20; bz.append((t*1.22,3.40-.34*a_**2,.82))
ext.append(tube('bmp',bz,[(.13,.19)]*17,black,14,2)); ext.append(tube('bmpp',[(p[0]*.985,p[1]+.105,p[2]+.02) for p in bz[2:-2]],[(.035,.10)]*13,metal,10,2))
for sx in(-1,1):
    for x in(.44,.74): LF.append(cyl('hl',.075,.03,(sx*x,3.545-(x-.4)*.05,.84),lampf,rot=(math.pi/2,0,0),seg=24)); ext.append(torus('hr',.082,.014,(sx*x,3.555-(x-.4)*.05,.84),chrome,rot=(math.pi/2,0,0),seg=24,rs=6))
# tomdagi chiroq qatori
ext.append(box('lbar',(1.9,.10,.10),(0,2.82,3.0),black,.02,1))
for x in (-.75,-.25,.25,.75):
    ext.append(cyl('lb',.10,.10,(x,2.88,3.0),black,rot=(math.pi/2,0,0),seg=20)); LF.append(cyl('lbl',.085,.02,(x,2.935,3.0),lampf,rot=(math.pi/2,0,0),seg=20))
LR=[box('tl',(.26,.04,.12),(sx*.95,-3.42,.98),lampr,.01,1) for sx in (-1,1)]+[box('tla',(.12,.04,.12),(sx*.70,-3.42,.98),amber,.01,1) for sx in (-1,1)]
EXT=join('exterior',ext); LFo=join('lights_front',LF); LGo=join('lamp_glass',LG); LRo=join('lights_rear',LR)
BODY=join('body',[CAB,BOX])
# ---------- oynalar, lenta ----------
exec(seg_("    me=GLS.data; ws=","    for x,a in((-.40,.06)").replace('\n    ','\n').strip())
GL=GLo; GF=GFo
# ---------- g'ildirak (o'ng tomonga qaragan, o'q +X) ----------
def rev(name,pts,m,seg=48):
    vs=[];fs=[];n=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(n-1): q=i*n+j; w=((i+1)%seg)*n+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
Rw=.62; R=.62; X=['beadlock']; ID='truck'; tyre=mat('tyre',(.020,.020,.021),.86); rimm=mat('rim_tr',(.74,.74,.73),.32,.6); refl=mat('refl',(.62,.64,.67),.16,.9); redm=mat('trim_red',(.55,.02,.02),.22)
exec(seg_("w2=H_['ww']/2;","WH=join('wheel',wh)"))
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
ao([BODY,EXT2],[BODY,EXT2],.6,26); ao([WH],[WH],.15)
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

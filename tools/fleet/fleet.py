# Bitta sozlamadan (fleet_cfg.py) ralli transporti yasaydi -> <id>.glb. Salon/ekipaj car.glb dan.
# Ishlatish: python fleet.py <car.glb> <tex papka> <chiqish papka> <id> [preview papka]
import sys, os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); sys.path.insert(0,H+'/../blender')
from common import *
from fleet_cfg import FLEET
import json, struct
CAR,TEX,OUTD,ID=sys.argv[1:5]; PREV=sys.argv[5] if len(sys.argv)>5 else None; C=FLEET[ID]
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
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,C['cut'],0),plane_no=(0,-1,0),clear_outer=True); bm.to_mesh(o.data); bm.free()
O=Vector((0,C['O'][0],C['O'][1]))
for o in bpy.data.objects:
    if o.parent is None and o.name not in ('arm_fore','arm_upper','hand'): o.location=o.location+O
for n in ('paint','banner','glass_front','glass','lamp_glass','lamp_front','lamp_rear'):
    m=bpy.data.materials.get(n)
    if m and m.users==0: bpy.data.materials.remove(m)
    elif m: m.name=n+'_car'
paint=mat('paint',(1,1,1),.28,tex=f'{TEX}/{ID}_livery_prev.png'); paint.node_tree.links.remove(paint.node_tree.nodes['Principled BSDF'].inputs['Alpha'].links[0])
black=mat('trim',(.018,.019,.021),.55); cabin=mat('cab_in',(.10,.105,.11),.8); glass=mat('glass',(.03,.045,.05),.04,alpha=.32); glassf=mat('glass_front',(.03,.045,.05),.04,alpha=.12)
chrome=mat('chrome',(.75,.76,.78),.18,1.); metal=mat('metal',(.32,.33,.35),.4,.9); rubber=mat('rubber',(.022,.021,.020),.92); rim=mat('rim_'+ID,C['rim'],.38,.4)
lampg=mat('lamp_glass',(.85,.9,.95),.08,alpha=.35); lampf=mat('lamp_front',(1,.98,.92),.3,emis=(1,.96,.85)); lampr=mat('lamp_rear',(.55,.01,.01),.2,emis=(.9,.02,.01)); amber=mat('amber',(.9,.35,.02),.2)
redm=mat('trim_red',(.55,.02,.02),.22); banner=mat('banner',(1,1,1),.4,tex=TEX+'/banner.png'); frame=mat('frame',(.05,.055,.06),.6,.3)
fy,ry,zb,zt,hw,P,W=C['fy'],C['ry'],C['zb'],C['zt'],C['hw'],C['P'],C['W']; ZT=zt+.15; RG=C['reg']; R=C['R']; hx,hz=C['hx'],C['hz']
def uv_paint(o):
    me=o.data; m=o.matrix_world; uvl=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n=(m.to_3x3()@p.normal).normalized(); ax=max(range(3),key=lambda i:abs(n[i]))
        def f(v):
            x,y,z=v
            if ax==0: return (RG['L'][0]+(fy-y)*P,RG['L'][1]+(ZT-z)*P) if n.x<0 else (RG['Rr'][0]+(y-ry)*P,RG['Rr'][1]+(ZT-z)*P)
            if ax==1: return (RG['F'][0]+(W/2-x)*P,RG['F'][1]+(ZT-z)*P) if n.y>0 else (RG['Bk'][0]+(x+W/2)*P,RG['Bk'][1]+(ZT-z)*P)
            return (RG['T'][0]+(x+W/2)*P/2,RG['T'][1]+(fy-y)*P/2) if n.z>0 else (1900+(x+W/2)*20,1900+(fy-y)*20)
        for li in p.loop_indices:
            u,v=f(m@me.vertices[me.loops[li].vertex_index].co); uvl.data[li].uv=(u/2048,1-v/2048)
# ---------- kuzov ----------
def chaikin(P,it=2,zf=None):   # burchaklarni yumaloqlash (pastki to'g'ri chiziq saqlanadi)
    for _ in range(it):
        Q=[]; n=len(P)
        for i in range(n):
            a,b=P[i],P[(i+1)%n]
            if a[1]<=zb+.02 and b[1]<=zb+.02: Q+= [a]; continue
            Q+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        P=Q
    return P
prof=chaikin(C['prof'],3); n=len(prof); vs=[(-hw,y,z) for y,z in prof]+[(hw,y,z) for y,z in prof]
fs=[list(range(n))[::-1],list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
BOD=obj_from('body0',vs,fs,[paint,cabin],smooth=False); fix_normals(BOD)
bm=bmesh.new(); bm.from_mesh(BOD.data); bm.edges.ensure_lookup_table(); ed=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(28)]; bmesh.ops.bevel(bm,geom=ed,offset=.13,segments=6,affect='EDGES',profile=.5,clamp_overlap=True); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(BOD.data); bm.free()
zbelt=zb+(zt-zb)*.55
def taper(x,y,z):
    t=min(1,max(0,(z-zbelt)/max(.1,zt-zbelt))); k=1-C['tt']*t*t
    a=min(1,max(0,(y-(fy-.55))/.55)); b=min(1,max(0,((ry+.45)-y)/.45)); k*=1-C['nt']*a*a-C['nt']*.6*b*b; return k
for v in BOD.data.vertices: v.co.x*=taper(*v.co)
if not C.get('open'): modapply(BOD,'SOLIDIFY',thickness=.035,offset=-1,material_offset=1,material_offset_rim=1)
cut=[]
for sz in (-1,1): cut.append(cyl('arch',R+.07,2*hw+.6,(0,sz*hz,R),black,rot=(0,math.pi/2,0),seg=32))
for (c,s) in C['win']: cut.append(box('cut',s,c,black,.05,3))
for k in cut:
    n0=len(BOD.data.polygons); bk=BOD.data.copy(); modapply(BOD,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT')
    if len(BOD.data.polygons)<n0*.5:   # EXACT ba'zan bo'sh natija beradi: FLOAT bilan qayta
        BOD.data=bk; modapply(BOD,'BOOLEAN',operation='DIFFERENCE',object=k,solver='FLOAT')
    print('CUT',k.name,n0,len(BOD.data.polygons)); bpy.data.objects.remove(k)
def arc(name,x,y,r,w,a0,a1,zc,m,th=.05,N=22):
    vs=[];fs=[]
    for i in range(N+1):
        a=a0+(a1-a0)*i/N
        for xx in (x-w/2,x+w/2):
            for rr in (r,r+th): vs.append((xx,y+rr*math.cos(a),zc+rr*math.sin(a)))
    for i in range(N):
        b=i*4; c=b+4; fs+=[(b+1,b+3,c+3,c+1),(b,c,c+2,b+2),(b,b+1,c+1,c),(b+2,c+2,c+3,b+3)]
    o=obj_from(name,vs,fs,[m]); fix_normals(o); return o
pp=[BOD]; ext=[]
for sx in (-1,1):
    for sz in (-1,1):
        wx=hw*taper(hw,sz*hz,R+.2)
        if C['flare']>.02: pp.append(arc('flare',sx*(wx+C['flare']/2-.03),sz*hz,R+.08,C['flare']+.06,math.radians(-8),math.radians(188),R,paint,.05))
        ext.append(arc('liner',sx*(wx-.16),sz*hz,R+.075,.34,math.radians(-5),math.radians(185),R,black,.02))
BODY=join('body',pp); uv_paint(BODY); autosmooth(BODY,42)
# ---------- bamperlar, panjara, chiroqlar ----------
fz=[z for y,z in prof if y>=fy-.15]; rz=[z for y,z in prof if y<=ry+.15]; fzt,rzt=max(fz),max(rz); hzf=zb+(fzt-zb)*.62; hzr=zb+(rzt-zb)*.66
ext.append(box('fbump',(2*hw*.96,.14,.20),(0,fy+.02,zb+.14),black,.04,2)); ext.append(box('rbump',(2*hw*.96,.14,.20),(0,ry-.02,zb+.14),black,.04,2))
ext.append(box('grille',(hw*.9,.04,(fzt-zb)*.28),(0,fy+.005,zb+(fzt-zb)*.42),frame,.02,1))
LF=[];LG=[];LR=[]
for sx in (-1,1):
    LF.append(box('hl',(hw*.42,.03,.15),(sx*hw*.58,fy+.012,hzf),lampf,.03,2)); LG.append(box('hlg',(hw*.46,.03,.18),(sx*hw*.58,fy+.02,hzf),lampg,.04,2)); ext.append(box('hlr',(hw*.50,.03,.22),(sx*hw*.58,fy+.004,hzf),black,.04,2))
    LR.append(box('tl',(hw*.32,.03,.10),(sx*hw*.62,ry-.012,hzr),lampr,.02,1)); LR.append(box('tla',(hw*.10,.03,.10),(sx*hw*.34,ry-.012,hzr),amber,.01,1))
    ext.append(box('mir',(.05,.14,.09),(sx*(hw+.06),C['ws'][0][0]-.15 if C['ws'] else .7,(C['ws'][0][1]+.12) if C['ws'] else 1.05),black,.02,1))
E=C['extra']; roofz=max(z for y,z in prof if -.5<y<.5) if any(-.5<y<.5 for y,z in prof) else zt
def zat(y):  # profil ustki chizig'i
    top=[(py,pz) for py,pz in prof if pz>zb+.2]; best=None
    for (y0,z0),(y1,z1) in zip(top,top[1:]):
        if min(y0,y1)<=y<=max(y0,y1) and abs(y1-y0)>1e-6: z=z0+(z1-z0)*(y-y0)/(y1-y0); best=z if best is None else max(best,z)
    return best if best is not None else zt
if 'wing' in E or 'wingbig' in E:
    big='wingbig' in E; wy=ry+.12; z0=zat(ry+.35); zw=z0+(.30 if big else .10)
    ext.append(box('wing',(2*hw*.92,.30,.03),(0,wy,zw),black,.01,1,rot=(math.radians(-8),0,0)))
    for sx in (-1,1):
        ext.append(box('wep',(.03,.36,.16),(sx*hw*.93,wy,zw-.02),black,.01,1)); ext.append(box('wst',(.04,.10,zw-z0+.05),(sx*hw*.45,wy+.05,(zw+z0)/2-.02),black,.01,1))
if 'lip' in E: ext.append(box('lip',(2*hw*.85,.18,.03),(0,ry+.12,zat(ry+.12)+.03),black,.01,1))
if 'scoop' in E: ext.append(box('scoop',(.42,.40,.10),(0,-.15,roofz+.03),black,.04,3))
if 'splitter' in E: ext.append(box('split',(2*hw*1.0,.25,.03),(0,fy+.05,zb+.03),black,.01,1))
if 'louver' in E:
    for k in range(6): ext.append(box('lv',(hw*1.2,.04,.025),(0,ry+.55+k*.16,zat(ry+.55+k*.16)+.012),black,.008,1))
if 'mudflap' in E:
    for sx in (-1,1):
        for sz in (-1,1): ext.append(box('flap',(.30,.02,.22),(sx*hx,sz*hz+R+.10,max(.12,zb-.02)),rubber,.01,1))
if 'lights4' in E:
    ext.append(box('lbar',(hw*1.5,.05,.05),(0,fy+.06,hzf+.18),black,.01,1))
    for x in (-.45,-.15,.15,.45): ext.append(cyl('sp',.085,.06,(x*hw*1.6,fy+.08,hzf+.18),black,rot=(math.pi/2,0,0),seg=18)); LF.append(cyl('spl',.072,.02,(x*hw*1.6,fy+.115,hzf+.18),lampf,rot=(math.pi/2,0,0),seg=18))
if 'lightpod' in E:
    ext.append(box('pod',(1.3,.14,.10),(0,C['ws'][1][0]-.05,roofz+.07),black,.03,2))
    for x in (-.45,-.15,.15,.45): LF.append(box('pl',(.22,.02,.07),(x,C['ws'][1][0]+.025,roofz+.07),lampf,.01,1))
if 'sump' in E: ext.append(box('sump',(2*hw*.75,1.0,.04),(0,fy-.6,zb-.02),metal,.02,1,rot=(math.radians(-6),0,0)))
if 'roofrack' in E:
    for sx in (-1,1): ext.append(box('rr',(.04,1.6,.04),(sx*hw*.72,-.5,roofz+.10),black,.01,1))
    for y in (.2,-.5,-1.2): ext.append(box('rx',(2*hw*.72,.04,.04),(0,y,roofz+.10),black,.01,1))
if 'bullbar' in E:
    ext.append(tube('bb',[(-hw*.8,fy+.10,zb+.1),(-hw*.8,fy+.16,hzf+.25),(hw*.8,fy+.16,hzf+.25),(hw*.8,fy+.10,zb+.1)],.03,black,10,2))
if 'snorkel' in E: ext.append(tube('sn',[(hw+.04,1.25,.75),(hw+.04,1.05,1.2),(hw+.02,.72,1.55),(hw-.05,.60,1.72)],.055,black,12,3))
if 'rearcage' in E:
    for sx in (-1,1): ext.append(tube('rc',[(sx*hw*.70,-.62,zat(-.62)),(sx*hw*.74,-1.6,zat(-1.0)+.1),(sx*hw*.78,ry+.10,zb+.45)],.03,black,10,4))
    ext.append(tube('rcx',[(-hw*.76,ry+.25,zb+.5),(hw*.76,ry+.25,zb+.5)],.03,black,8,1))
if C.get('open'):
    rz2=1.72
    for sx in (-1,1):
        ext.append(tube('cg',[(sx*hw*.78,.62,.95),(sx*hw*.72,.32,rz2)],.032,black,10,1)); ext.append(tube('cg',[(sx*hw*.80,-.68,.95),(sx*hw*.74,-.62,rz2)],.032,black,10,1))
        ext.append(tube('cgt',[(sx*hw*.72,.32,rz2),(sx*hw*.74,-.62,rz2)],.032,black,8,1)); ext.append(tube('net',[(sx*hw*.80,.4,1.08),(sx*hw*.80,-.5,1.08)],.02,black,6,1))
    for y in (.32,-.62): ext.append(tube('cgx',[(-hw*.72,y,rz2),(hw*.72,y,rz2)],.032,black,8,1))
if 'roof' in E: ext.append(box('roofp',(2*hw*.74,1.0,.03),(0,-.15,1.74),black,.01,1))
# ---------- oynalar ----------
GL=[]; GFo=None; BN=None
if C['ws']:
    (y0,z0),(y1,z1)=C['ws']; zl,zh=z0+.06,z1-.04; yat=lambda z:y0+(y1-y0)*(z-z0)/(z1-z0)-.015; wl=hw*taper(hw,yat(zl),zl)-.12; wh=hw*taper(hw,yat(zh),zh)-.12
    GFo=obj_from('glass_front',[(-wl,yat(zl),zl),(wl,yat(zl),zl),(wh,yat(zh),zh),(-wh,yat(zh),zh)],[(0,1,2,3)],[glassf],uvs=[(0,0),(1,0),(1,1),(0,1)])
    zb1=zh-.10; BN=obj_from('banner',[(-wh,yat(zb1)-.02,zb1),(wh,yat(zb1)-.02,zb1),(wh,yat(zh)-.02,zh),(-wh,yat(zh)-.02,zh)],[(0,1,2,3)],[banner],uvs=[(1,0),(0,0),(0,1),(1,1)])
    for (c,s) in C['win'][1:]:
        if s[0]>1.8:
            zm=c[2]; xg=hw*taper(hw,c[1],zm)-.02
            for sx in (-1,1): GL.append(obj_from('gs',[(sx*xg,c[1]-s[1]/2+.03,c[2]-s[2]/2+.02),(sx*xg,c[1]+s[1]/2-.03,c[2]-s[2]/2+.02),(sx*xg,c[1]+s[1]/2-.03,c[2]+s[2]/2-.02),(sx*xg,c[1]-s[1]/2+.03,c[2]+s[2]/2-.02)],[(0,1,2,3)],[glass]))
        else: GL.append(obj_from('gr',[(-s[0]/2+.03,c[1],c[2]-s[2]/2+.02),(s[0]/2-.03,c[1],c[2]-s[2]/2+.02),(s[0]/2-.03,c[1],c[2]+s[2]/2-.02),(-s[0]/2+.03,c[1],c[2]+s[2]/2-.02)],[(0,1,2,3)],[glass]))
else:   # ochiq: ko'rinmas old oyna (kod uchun kerak)
    GFo=obj_from('glass_front',[(-.6,.66,1.0),(.6,.66,1.0),(.6,.66,1.01),(-.6,.66,1.01)],[(0,1,2,3)],[glassf],uvs=[(0,0),(1,0),(1,1),(0,1)])
    BN=obj_from('banner',[(-.7,.33,1.62),(.7,.33,1.62),(.7,.33,1.70),(-.7,.33,1.70)],[(0,1,2,3)],[banner],uvs=[(1,0),(0,0),(0,1),(1,1)])
if not GL: GL.append(obj_from('gnone',[(0,0,-1),(.01,0,-1),(.01,.01,-1)],[(0,1,2)],[glass]))
GLo=join('glass',GL)
# ---------- g'ildirak ----------
def rev(name,pts,m,seg=48):
    vs=[];fs=[];k=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(k-1): q=i*k+j; w=((i+1)%seg)*k+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
w2=C['ww']/2; ri=R*.64
wh=[rev('ty',[(-w2*.92,ri),(-w2,ri+R*.08),(-w2*1.04,R*.80),(-w2,R*.94),(-w2*.86,R*.99),(0,R),(w2*.86,R*.99),(w2,R*.94),(w2*1.04,R*.80),(w2,ri+R*.08),(w2*.92,ri)],rubber,56)]
NL=26 if C['tread']=='rally' else 20
for i in range(NL):
    a=2*math.pi*i/NL
    for q,sx in enumerate((-1,0,1) if C['tread']=='rally' else (-1,1)):
        aa=a+(q%2)*.5*2*math.pi/NL; sz=(w2*.55,R*.13,R*.045) if C['tread']=='rally' else (w2*.75,R*.24,R*.07)
        wh.append(box('lug',sz,(sx*w2*(.62 if C['tread']=='rally' else .5),R*.995*math.cos(aa),R*.995*math.sin(aa)),rubber,.006,1,rot=(aa-math.pi/2,0,math.radians(14*sx))))
wh.append(rev('ri',[(-w2*.85,ri),(-w2*.8,ri*1.03),(-w2*.6,ri*.95),(w2*.55,ri*.93),(w2*.8,ri*1.0),(w2*.88,ri*1.04),(w2*.92,ri*1.0),(w2*.88,ri*.95),(w2*.7,ri*.88),(-w2*.6,ri*.9)],rim,40))
for i in range(6):
    a=2*math.pi*i/6; ca,sa=math.cos(a),math.sin(a); wh.append(tube('spk',[(w2*.55,ri*.18*ca,ri*.18*sa),(w2*.62,ri*.55*ca,ri*.55*sa),(w2*.55,ri*.92*ca,ri*.92*sa)],[(ri*.10,ri*.06),(ri*.08,ri*.05),(ri*.11,ri*.06)],rim,8,3))
wh.append(cyl('hub',ri*.22,w2*.6,(w2*.5,0,0),rim,rot=(0,math.pi/2,0),bevel=.008,seg=20)); wh.append(cyl('hc',ri*.12,.02,(w2*.82,0,0),redm,rot=(0,math.pi/2,0),seg=16))
wh.append(cyl('dsc',ri*.68,.02,(-w2*.2,0,0),metal,rot=(0,math.pi/2,0),seg=32))
WH=join('wheel',wh); WH.location=(hx,hz,R)
sp=[]
def spare(loc,rot): s=WH.copy(); s.data=WH.data.copy(); bpy.context.scene.collection.objects.link(s); s.location=loc; s.rotation_euler=rot; sp.append(s)
if 'spare1' in E: spare((0,ry+.55,zat(ry+.55)+C['ww']/2+.02),(0,math.pi/2,0))
if 'spare2' in E: spare((-.45,ry+.80,zat(ry+.8)+C['ww']/2+.02),(0,math.pi/2,0)); spare((.45,ry+.80,zat(ry+.8)+C['ww']/2+.02),(0,math.pi/2,0))
if 'spareback' in E: spare((0,ry-.15,(zb+zt)/2+.05),(0,0,math.pi/2))
EXT=join('exterior',ext+sp); LFo=join('lights_front',LF); LGo=join('lamp_glass',LG); LRo=join('lights_rear',LR)
def ao(objs,ext_objs,maxd=.45,ns=32):
    bpy.context.view_layer.update(); V=[];F=[]
    for o in ext_objs:
        m=o.matrix_world; k=len(V); V+=[m@v.co for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons]
    t=BVHTree.FromPolygons(V,F); g=np.random.default_rng(2).normal(size=(ns,3)); g/=np.linalg.norm(g,axis=1)[:,None]; dirs=[Vector(x) for x in g]
    for o in objs:
        m=o.matrix_world; m3=m.to_3x3(); me=o.data
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT'); me.color_attributes.active_color=ca
        for i,v in enumerate(me.vertices):
            nn=(m3@v.normal).normalized(); p=m@v.co+nn*.006; s=0.;w=0.
            for d in dirs:
                c=d.dot(nn)
                if c<=.05: continue
                w+=c; h=t.ray_cast(p,d,maxd)
                if h[0] is not None: s+=c*(1-(h[3]/maxd))**.7
            a=.25+.75*(1-s/max(w,1e-6)); ca.data[i].color_srgb=(a**.75,)*3+(1,)
ao([BODY,EXT],[BODY,EXT]); ao([WH],[WH],.10)
for o in(LFo,LRo):
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','POINT'); [setattr(d,'color_srgb',(1,1,1,1)) for d in ca.data]
print('TRIS',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
if PREV:
    ex=[]
    for x,y in((-hx,hz),(hx,-hz),(-hx,-hz)):
        w=WH.copy(); bpy.context.scene.collection.objects.link(w); w.location=(x,y,R); w.rotation_euler=(0,0,math.pi if x<0 else 0); ex.append(w)
    obj_from('pfloor',[(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],[mat('fl',(.55,.42,.28),.9)])
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(9,0,1)
    k=C['L']/4.2
    preview(f'{PREV}/{ID}_a.png',(4.6*k,5.4*k,1.9*k),(0,0,.7*k),40,(640,360),10,sun=(-.5,-.55,-.8))
    preview(f'{PREV}/{ID}_b.png',(-4.8*k,-5.6*k,2.0*k),(0,-.2,.7*k),40,(640,360),10,sun=(-.5,-.55,-.8))
    clean_preview(); [bpy.data.objects.remove(o) for o in ex]
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUTD}/{ID}.glb',export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False,use_selection=False)

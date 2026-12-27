# Ralli transporti -> <id>.glb: uzluksiz egri kuzov (sculpt.py + shapes.py), detallar (details.py), salon/ekipaj car.glb dan.
# Ishlatish: python build.py <car.glb> <tex papka> <chiqish papka> <id> [preview papka]
import sys, os; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); sys.path.insert(0,H+'/../blender')
from common import *
from fleet_cfg import FLEET
from shapes import SH
from details import D as DET
from sculpt import Sculpt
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
        n=(m.to_3x3()@p.normal).normalized(); ax=0 if abs(n.x)>.60 else 2 if abs(n.z)>abs(n.y) else 1
        def f(v):
            x,y,z=v
            if ax==0: return (RG['L'][0]+(fy-y)*P,RG['L'][1]+(ZT-z)*P) if n.x<0 else (RG['Rr'][0]+(y-ry)*P,RG['Rr'][1]+(ZT-z)*P)
            if ax==1: return (RG['F'][0]+(W/2-x)*P,RG['F'][1]+(ZT-z)*P) if n.y>0 else (RG['Bk'][0]+(x+W/2)*P,RG['Bk'][1]+(ZT-z)*P)
            return (RG['T'][0]+(x+W/2)*P/2,RG['T'][1]+(fy-y)*P/2) if n.z>0 else (1900+(x+W/2)*20,1900+(fy-y)*20)
        for li in p.loop_indices:
            u,v=f(m@me.vertices[me.loops[li].vertex_index].co); uvl.data[li].uv=(u/2048,1-v/2048)

mirror=mat('mirror',(.9,.92,.95),.02,1.); H_,DT=SH[ID],DET[ID]; X=DT['extra']; dark=mat('dark',(.008,.008,.009),.35); bez=mat('bezel',(.03,.031,.034),.22,.3); refl=mat('refl',(.62,.64,.67),.16,.9); tyre=mat('tyre',(.020,.020,.021),.86); rimm=mat('rim_'+ID,DT['rim'],.34,.55); cali=mat('caliper',(.75,.05,.03),.4); carb=mat('carbon',(.028,.03,.033),.34,.25)
RV=Vector((1,0,0))
# ---------- kuzov ----------
SC=Sculpt(H_,3,3); G=SC.G; I,J=G.shape[:2]; vs=[];fs=[];fm=[];gv=[]
for s in(1,-1):
    o=len(vs); vs+=[tuple(G[i,j]*np.array([s,1,1])) for i in range(I) for j in range(J)]
    for i in range(I-1):
        for j in range(J-1):
            r=SC.region(i,j)
            if r<0: continue
            f=(o+i*J+j,o+i*J+j+1,o+(i+1)*J+j+1,o+(i+1)*J+j); f=f if s>0 else f[::-1]
            if r>=2: gv.append((f,r))
            else: fs.append(f); fm.append(r)
def clean(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0003); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
BOD=clean(obj_from('b0',vs,fs,[paint,dark,cabin],fm)); GLS=clean(obj_from('g0',vs,[f for f,r in gv],[glass],[0]*len(gv))) if gv else None
def orient(o):  # tashqariga qaragan bo'lsin
    c=Vector((0,0,.9)); k=sum((p.center-c).dot(p.normal)*p.area for p in o.data.polygons)
    if k<0: o.data.flip_normals()
orient(BOD); GLS and orient(GLS)
bpy.context.view_layer.update(); T0=BVHTree.FromPolygons([v.co.copy() for v in BOD.data.vertices]+[v.co.copy() for v in (GLS.data.vertices if GLS else [])],[list(p.vertices) for p in BOD.data.polygons]+[[len(BOD.data.vertices)+i for i in p.vertices] for p in (GLS.data.polygons if GLS else [])])
def hit(o,d): h=T0.ray_cast(Vector(o),Vector(d).normalized()); return h[0],h[1]
modapply(BOD,'SOLIDIFY',thickness=.03,offset=-1,material_offset=2,material_offset_rim=1,use_quality_normals=True)
RA=H_['arch']
for y in(-hz,hz):
    k=cyl('arch',RA,2*hw+1.6,(0,y,R),dark,rot=(0,math.pi/2,0),seg=56); n0=len(BOD.data.polygons); bk=BOD.data.copy(); modapply(BOD,'BOOLEAN',operation='DIFFERENCE',object=k,solver='EXACT')
    if len(BOD.data.polygons)<n0*.4: print('BOOL-FAIL'); BOD.data=bk; modapply(BOD,'BOOLEAN',operation='DIFFERENCE',object=k,solver='FLOAT')
    bpy.data.objects.remove(k)
pp=[BOD]; ext=[]; LF=[]; LG=[]; LR=[]
# arka labi: yuza bo'ylab, silliq bo'rtma + qora ichki qoplama
lp=H_['lip']; black_lip=ID in('trophy','raid','buggy','ssv','jeep')
for y in(-hz,hz):
    for s in(-1,1):
        N=44; vs=[];fs=[]; good=[]
        for i in range(N+1):
            a=math.radians(-28+236*i/N); row=[]
            for dr,dx in((-.012,-.05),(-.012,.012+lp*.5),(.012,.016+lp*.6),(.045,.010+lp*.25),(.075,-.004)):
                rr=RA+dr; yy=y+rr*math.cos(a); zz=R+rr*math.sin(a); h,_=hit((s*3,y+(RA+.05)*math.cos(a) if dr<.03 else yy,R+(RA+.05)*math.sin(a) if dr<.03 else zz),(-s,0,0))
                row.append((s*(abs(h.x)+dx),yy,zz) if h and abs(h.x)>hw*.72 else None)
            good.append(all(row)); vs+=[q or (0,0,-5) for q in row]
        for i in range(N):
            if good[i] and good[i+1]:
                for k in range(4): q=i*5+k; fs.append((q,q+1,q+6,q+5))
        if fs: o=clean(obj_from('lip',vs,fs,[black if black_lip else paint])); orient_=sum(p.normal.x*s for p in o.data.polygons); (orient_<0) and o.data.flip_normals(); (ext if black_lip else pp).append(o)
        vs=[];fs=[]; xo=hw*.97; xi=max(.42,hx-H_['ww']*.5-.16)
        for i in range(N+1):
            a=math.radians((-30+240*i/N) if R<.36 else (12+156*i/N))
            for x in(xo,xi): vs.append((s*x,y+(RA+.004)*math.cos(a),R+(RA+.004)*math.sin(a)))
        for i in range(N): q=i*2; fs.append((q,q+1,q+3,q+2))
        if ID!='trophy' and ID!='ssv': ext.append(obj_from('liner',vs,fs,[dark]))
BODY=join('body',pp); autosmooth(BODY,40); uv_paint(BODY)
# ---------- yuzaga yotqizilgan detallar ----------
def lay(poly,o0,D_,R_,m,off,step=.04,name='lay'):   # poly: (a,z); nuqta = o0 + R_*a + z
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((p[0],p[1],0)) for p in poly]); bmesh.ops.triangulate(bm,faces=[f])
    for _ in range(4):
        e=[e for e in bm.edges if e.calc_length()>step]
        if not e: break
        bmesh.ops.subdivide_edges(bm,edges=e,cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces)
    bad=[]
    for v in bm.verts:
        o=Vector(o0)+Vector(R_)*v.co.x+Vector((0,0,v.co.y))-Vector(D_)*1.2; h,n=hit(o,D_)
        if h is None: bad.append(v); continue
        if n.dot(Vector(D_))>0: n=-n
        v.co=h+n*off
    if bad: bmesh.ops.delete(bm,geom=bad,context='VERTS')
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if sum(p.normal.dot(Vector(D_))*p.area for p in me.polygons)>0: me.flip_normals()
    for p in me.polygons: p.use_smooth=True
    return o
def mir(o):
    c=o.copy(); c.data=o.data.copy(); bpy.context.scene.collection.objects.link(c); c.data.transform(c.matrix_world); c.matrix_world=Matrix(); c.data.transform(Matrix.Diagonal((-1,1,1,1))); c.data.flip_normals(); return c
def both(L_,o): L_.append(o); bpy.context.view_layer.update(); L_.append(mir(o))
def spl(P_,n=5,closed=True):   # burchaklari yumaloq kontur
    P_=[np.array(p,float) for p in P_]; out=[]; N=len(P_)
    for i in range(N):
        a,b,c=P_[i-1],P_[i],P_[(i+1)%N]; la,lc=np.linalg.norm(a-b),np.linalg.norm(c-b); r=min(la,lc)*.30; p0=b+(a-b)/la*r; p2=b+(c-b)/lc*r
        for k in range(n+1): t=k/n; out.append(tuple((1-t)**2*p0+2*t*(1-t)*b+t*t*p2))
    return out
def grow(P_,k): c=np.mean(np.array(P_),0); return [tuple(c+(np.array(p)-c)*np.array((k,k) if np.isscalar(k) else k)) for p in P_]
def circ(cx,cz,r,n=22): return [(cx+r*math.cos(2*math.pi*i/n),cz+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def fr(sg,th): t=math.radians(th); return Vector((-math.sin(t),-sg*math.cos(t),0)),Vector((math.cos(t),-sg*math.sin(t),0)) if sg>0 else Vector((math.cos(t),math.sin(t),0))
def frame_(sg,th):   # proyeksiya: a=0 -> x=0 da, old/orqa tekislikda
    Dv,Rr_=fr(sg,th); return Vector((0,fy if sg>0 else ry,0)),Dv,Rr_
def pt(p,sg,th):   # (x,z) nuqtani qiya tekislikka: x proyeksiya masofasi
    return (p[0]*math.cos(math.radians(th))+ (0),p[1])
def lamp(sg,c):
    th=c.get('th',0); o0,Dv,Rr_=frame_(sg,th); m0=lampf if sg>0 else lampr; LL=LF if sg>0 else LR; k=c.get('k','l'); P_=c.get('p'); q=lambda L_: [pt(p,sg,th) for p in L_]
    if P_:
        S_=spl(q(P_)); both(ext,lay(grow(S_,(1.07,1.14)),o0,Dv,Rr_,dark,.004)); both(ext,lay(S_,o0,Dv,Rr_,bez if k in('led','l','round2','twin') else refl,.007)) 
    if k in('proj','led'):
        A=np.array(q(P_)); x0,x1=A[:,0].min(),A[:,0].max(); zz=lambda x: np.interp(x,*zip(*sorted((p[0],p[1]) for p in A)))
        up=[p for p in A if p[1]>=zz(p[0])-.02]
        # projektorlar: kontur markazi bo'ylab
        def mid(x):
            lo,hi=9,-9; n=len(A)
            for i in range(n):
                a,b=A[i],A[(i+1)%n]
                if (a[0]-x)*(b[0]-x)<=0 and abs(a[0]-b[0])>1e-6: z=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); lo=min(lo,z);hi=max(hi,z)
            return lo,hi
        for t in((.28,.52,.76) if k=='led' else (.34,.64)):
            x=x0+(x1-x0)*t; lo,hi=mid(x); r=(hi-lo)*(.30 if k=='led' else .36); both(ext,lay(circ(x,(lo+hi)/2,r*1.22),o0,Dv,Rr_,chrome,.010,.03)); both(LL,lay(circ(x,(lo+hi)/2,r),o0,Dv,Rr_,m0,.013,.03))
        E=[(x0+(x1-x0)*t,mid(x0+(x1-x0)*t)) for t in(.05,.2,.35,.5,.65,.8,.93)]   # kunduzgi chiroq chizig'i
        both(LL,lay([(x,b[0]+(b[1]-b[0])*.10) for x,b in E]+[(x,b[0]+(b[1]-b[0])*.24) for x,b in E[::-1]],o0,Dv,Rr_,m0,.012,.05))
    elif k=='twin':
        for cx,cz,r in c['c']:
            x,_=pt((cx,cz),sg,th); both(ext,lay(circ(x,cz,r*1.24),o0,Dv,Rr_,chrome,.012)); both(ext,lay(circ(x,cz,r*1.06),o0,Dv,Rr_,dark,.015)); both(LF,lay(circ(x,cz,r*.94),o0,Dv,Rr_,lampf,.018)); both(LG,lay(circ(x,cz,r*1.0),o0,Dv,Rr_,lampg,.030))
    elif k=='round2':
        for cx,cz,r in c['c']: x,_=pt((cx,cz),sg,th); both(ext,lay(circ(x,cz,r*1.2),o0,Dv,Rr_,chrome,.010)); both(LL,lay(circ(x,cz,r),o0,Dv,Rr_,m0,.014)); both(ext,lay(circ(x,cz,r*.42),o0,Dv,Rr_,dark,.017))
    elif k=='l': S_=spl(q(P_)); both(LL,lay(grow(S_,(.92,.66)),o0,Dv,Rr_,m0,.011)); both(ext,lay(grow(S_,(.70,.20)),o0,Dv,Rr_,dark,.015))
    elif k=='bar':
        S_=spl(q(P_)); A=np.array(P_); both(LL,lay(grow(S_,(.94,.92)),o0,Dv,Rr_,m0,.011)); wx=np.ptp(A[:,0])>np.ptp(A[:,1]); Q=np.array(q(P_)); c0=Q.mean(0)
        both(ext,lay(grow([(Q[:,0].max()-.10,c0[1]+.05),(Q[:,0].max()-.02,c0[1]+.05),(Q[:,0].max()-.02,c0[1]-.05),(Q[:,0].max()-.10,c0[1]-.05)] if wx else [(c0[0]-.05,c0[1]+.03),(c0[0]+.05,c0[1]+.03),(c0[0]+.05,c0[1]-.03),(c0[0]-.05,c0[1]-.03)],1),o0,Dv,Rr_,amber,.015))
    if P_ and sg>0 and k!='twin': both(LG,lay(S_,o0,Dv,Rr_,lampg,.022))
lamp(1,DT['hl'])
if DT['tl'].get('side'):
    for s in(-1,1): LR.append(box('tl',(.05,.05,.20),(s*(hw+.0),ry-.005,1.15),lampr,.015,2)); ext.append(box('tlb',(.09,.05,.27),(s*(hw+.0),ry+.015,1.15),dark,.02,2))
else: lamp(-1,DT['tl'])
F0,FD,FR=frame_(1,0); B0,BD,BR=frame_(-1,0)
def band(z0,z1,o0,Dv,m,off,x1): return lay([(-x1,z1),(x1,z1),(x1,z0),(-x1,z0)],o0,Dv,RV,m,off,.05)
def grille(P_,o0,Dv,n,sg):
    S_=spl(P_,4); ext.append(lay(grow(S_,(1.05,1.12)),o0,Dv,RV,bez,.004)); ext.append(lay(S_,o0,Dv,RV,dark,.007)); A=np.array(P_); z0,z1=A[:,1].min(),A[:,1].max()
    for i in range(n):
        z=z0+(z1-z0)*(i+.5)/n; xs=[]
        for k in range(len(A)):
            a,b=A[k],A[(k+1)%len(A)]
            if (a[1]-z)*(b[1]-z)<=0 and abs(a[1]-b[1])>1e-6: xs.append(abs(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])))
        if xs: x=min(xs)*.95; ext.append(lay([(-x,z+.006),(x,z+.006),(x,z-.006),(-x,z-.006)],o0,Dv,RV,bez if sg>0 and ID not in('sedan','mini','jeep') else chrome,.013,.07))
for g_ in DT['gr']: grille(g_,F0,FD,DT.get('slat',3),1)
for g_ in DT.get('low',[]): ext.append(lay(spl(g_,4),F0,FD,RV,black,.008))
for g_ in DT.get('rlow',[]): ext.append(lay(spl(g_,4),B0,BD,RV,black,.006))
for x,z in DT.get('bar',[]): LF.append(lay(spl([(-x,z+.018),(x,z+.018),(x,z-.018),(-x,z-.018)],2),F0,FD,RV,lampf,.018)); ext.append(lay([(-x-.02,z+.032),(x+.02,z+.032),(x+.02,z-.032),(-x-.02,z-.032)],F0,FD,RV,bez,.014))
if DT.get('fog'):
    x,z,r,th=DT['fog']; a0,aD,aR=frame_(1,th); x=x*math.cos(math.radians(th)); both(ext,lay(circ(x,z,r*1.5),a0,aD,aR,dark,.006)); both(LF,lay(circ(x,z,r),a0,aD,aR,lampf,.012)); both(LG,lay(circ(x,z,r*1.1),a0,aD,aR,lampg,.022))
for key,sg in(('bumper',1),('rbumper',-1)):   # klassik xrom bamper
    if DT.get(key):
        z0,z1=DT[key]; pts=[]; e=fy if sg>0 else ry
        for t in np.linspace(-1,1,17):
            x=t*(hw+.02); a=max(0,abs(t)-.86)/.14; h,_=hit((x*.97,e+sg*2,(z0+z1)/2),(0,-sg,0)); yy=h.y if h else e-sg*.12; pts.append((x+math.copysign(.03,x)*a,yy+sg*.055-sg*.20*a,(z0+z1)/2))
        ext.append(tube('bump',pts,[(.028,(z1-z0)*.55)]*len(pts),chrome if ID!='jeep' else black,10,2)); ext.append(tube('bumpr',[(p[0],p[1]+sg*.026,p[2]) for p in pts[2:-2]],[(.008,.014)]*13,black,6,1))
# choklar va qirralar
def seam(P_,view,m=dark,w=.0045,off=.0015):
    pts=[]
    for a,b in zip(P_,P_[1:]):
        n=max(2,int(np.linalg.norm(np.array(b)-np.array(a))/.045)); pts+=[tuple(np.array(a)+(np.array(b)-np.array(a))*i/n) for i in range(n)]
    pts.append(P_[-1]); Hs=[]
    for a,b in pts:
        o,d={'S':((3,a,b),(-1,0,0)),'T':((a,b,4),(0,0,-1))}[view]; h,n=hit(o,d)
        if h is None: Hs.append(None)
        else: Hs.append((h,n if n.dot(Vector(d))<0 else -n))
    vs=[];fs=[]
    for i,q in enumerate(Hs):
        nb=[Hs[k][0] for k in(max(0,i-1),min(len(Hs)-1,i+1)) if Hs[k]]
        if not q or len(nb)<2 or (nb[1]-nb[0]).length<1e-5 or (nb[1]-nb[0]).length>.22: vs+=[(0,0,-5)]*2; Hs[i]=None; continue
        t=(nb[1]-nb[0]).normalized(); sd=t.cross(q[1]).normalized(); vs+=[tuple(q[0]+q[1]*off+sd*w),tuple(q[0]+q[1]*off-sd*w)]
    for i in range(len(Hs)-1):
        if Hs[i] and Hs[i+1]: fs.append((2*i,2*i+1,2*i+3,2*i+2))
    if not fs: return
    o=obj_from('seam',vs,fs,[m]); n=sum((p.normal.x if view=='S' else p.normal.z)*p.area for p in o.data.polygons)
    if n<0: o.data.flip_normals()
    both(ext,o)
d0,d1=DT['door']; zs=lambda y: SC.f['zs'](y); zl=lambda y: SC.f['zb'](y)
if ID!='ssv':
    seam([(d0,zs(d0)-.01),(d0,zl(d0)+.16),(d0+.05,zl(d0)+.10),(d1-.16,zl(d1)+.10),(d1-.07,zl(d1)+.20),(d1,zs(d1)-.12),(d1+.02,zs(d1)-.02)],'S')
    if ID in('sedan','estate','jeep','wrc','rallycross') : y0=max(-hz+RA*.55,-1.12); seam([(y0,zs(y0)-.01),(y0+.02,.62),(y0+.16 if ID!='jeep' else y0+.05,zl(d0)+.30),(d0-.10,zl(d0)+.10),(d0-.015,zl(d0)+.13)],'S')
    for yh in([d0+.10]+([y0+.18] if ID in('sedan','estate','jeep','wrc') else [])):
        h,_=hit((3,yh,zs(yh)-.10),(-1,0,0)); 
        if h: both(ext,box('hnd',(.030,.13,.026),(h.x+.010,yh,zs(yh)-.10),black if ID not in('sedan','mini') else chrome,.011,3))
    cy=H_['A']; W0=SC.f['W']; nz=fy-.10
    seam([(W0(cy)*.80,cy+.05),(W0(1.4)*.80,min(1.45,fy-.5)),(W0(nz)*.74,nz-.14),(W0(nz)*.50,nz-.02),(0,nz+.02)],'T'); seam([(W0(cy)*.80,cy+.05),(0,cy+.10)],'T')
    if ID in('sedan','estate','wrc','rallycross','mini','coupe'):
        a=H_['D'] if ID=='sedan' else None
        if a: seam([(W0(a)*.80,a-.06),(W0(ry+.2)*.80,ry+.14),(0,ry+.10)],'T'); seam([(W0(a)*.80,a-.06),(0,a-.08)],'T')
    h,_=hit((3,-hz+.02,zs(-hz)-.10),(-1,0,0))
    seam([(q[0]-hz-.0,q[1]+zs(-hz)-.13) for q in circ(0,0,.055,14)]+[(-hz+.055,zs(-hz)-.13)],'S',w=.003)
else: seam([(d0,zs(d0)-.02),(d0+.02,zl(d0)+.12),(d1-.1,zl(d1)+.12),(d1,zs(d1)-.05)],'S')
both(ext,(lambda o:o)(tube('sill',[(hw*.985,-hz+RA+.02,zl(0)+.03),(hw*1.01,0,zl(0)+.025),(hw*.985,hz-RA-.02,zl(0)+.03)],[(.022,.04)]*3,black,8,4)))
def layT(P_,m,off):   # tepadan proyeksiya (x,y)
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((p[0],p[1],0)) for p in P_]); bmesh.ops.triangulate(bm,faces=[f])
    for _ in range(3): bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.05],cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces)
    bad=[]
    for v in bm.verts:
        h,n=hit((v.co.x,v.co.y,4),(0,0,-1))
        if h is None: bad.append(v)
        else: v.co=h+(n if n.z>0 else -n)*off
    bad and bmesh.ops.delete(bm,geom=bad,context='VERTS'); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(o)
    if sum(p.normal.z*p.area for p in me.polygons)<0: me.flip_normals()
    for p in me.polygons: p.use_smooth=True
    return o
for P_ in DT['vent']:
    S_=spl(P_,3); both(ext,layT(grow(S_,1.10),bez,.004)); both(ext,layT(S_,dark,.007)); A=np.array(P_)
    for t in(.3,.55,.8): y=A[:,1].min()+np.ptp(A[:,1])*t; x0,x1=A[:,0].min()+.03,A[:,0].max()-.03; both(ext,layT([(x0,y+.007),(x1,y+.007),(x1,y-.007),(x0,y-.007)],bez,.014))
if DT.get('svent'):
    P_=DT['svent']; o=lay([( -p[0],p[1]) for p in spl(P_,3)],(0,0,0),(-1,0,0),(0,-1,0),dark,.006); both(ext,o)
# oyna ko'zgulari: silliq qobiq
if ID!='trophy':
    ym=H_['A']-.22; zm=zs(ym)+.09; h,_=hit((3,ym,zs(ym)-.03),(-1,0,0)); xm=(h.x if h else hw)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1); me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.materials.append(carb); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); o.scale=(.105,.075,.066); o.location=(xm+.10,ym,zm)
    for v in me.vertices: v.co.y=max(v.co.y,-.25)
    for p in me.polygons: p.use_smooth=True
    act(o); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); autosmooth(o,40); both(ext,o)
    both(ext,box('mg',(.17,.004,.095),(xm+.10,ym-.021,zm),mirror,.002,1)); both(ext,tube('ma',[(xm-.02,ym+.02,zs(ym)-.01),(xm+.05,ym+.01,zm-.02)],.014,black,8,2))
zat=lambda x,y: (lambda h: h.z if h else 1.)(hit((x,y,4),(0,0,-1))[0])
def lamp_r(x,y,z,r,L_=LF,d=.09):   # dumaloq ralli chirog'i
    ext.append(rev_y('pod',[(0,.0),(r*.55,.0),(r*.95,d*.5),(r*1.0,d),(r*.93,d+.004)],(x,y,z),black)); L_.append(cyl('pl',r*.90,.008,(x,y+d-.004,z),lampf,rot=(math.pi/2,0,0),seg=22)); ext.append(torus('pr',r*.96,.008,(x,y+d,z),chrome,rot=(math.pi/2,0,0),seg=22,rs=6))
def rev_y(name,prof,loc,m,seg=22):   # prof: (r, y)
    vs=[(loc[0]+r_*math.cos(2*math.pi*i/seg),loc[1]+y_,loc[2]+r_*math.sin(2*math.pi*i/seg)) for i in range(seg) for r_,y_ in prof]; n=len(prof); fs=[(i*n+j,i*n+j+1,((i+1)%seg)*n+j+1,((i+1)%seg)*n+j) for i in range(seg) for j in range(n-1)]; o=obj_from(name,vs,fs,[m]); fix_normals(o); return o
def ledbar(w_,y,z,n,h=.075):
    ext.append(box('lb',(w_+.05,.085,h+.02),(0,y,z),black,.02,3)); LF.append(box('lbl',(w_,.012,h*.66),(0,y+.040,z),lampf,.005,1))
    for i in range(1,n): ext.append(box('lbd',(.010,.02,h*.7),(-w_/2+w_*i/n,y+.043,z),black,.002,1))
if 'lightbar' in X: ledbar(1.02,H_['Bt']-.06,zat(0,H_['Bt']-.06)+.065,10)
if 'lightpod' in X:
    z=zat(0,H_['Bt']-.08)+.075; ledbar(.96,H_['Bt']-.08,z,8,.085)
if 'lights4' in X:
    zc=SC.f['zc'](fy-.12)+(.03 if ID!='mini' else .02); yy=fy+.02
    for x in(-.42,-.145,.145,.42): h,_=hit((x,fy+2,zc-.10),(0,-1,0)); yy=(h.y if h else fy)+.0; lamp_r(x,yy-.01,zc-.005,.088)
    ext.append(tube('lbar',[(-.52,fy-.05,zc-.085),(-.4,fy+.01,zc-.085),(.4,fy+.01,zc-.085),(.52,fy-.05,zc-.085)],.012,metal,8,3))
def foil(w_,c_,loc,tw=-8,m=carb,n=14):   # haqiqiy qanot profili
    pr=[(0,.0),(.03,.035),(.12,.062),(.30,.072),(.55,.05),(.80,.022),(1,.004),(.8,.004),(.5,.012),(.25,.004),(.08,-.014)]; vs=[];fs=[]; K=len(pr); t0=math.radians(tw)
    for i in range(n+1):
        x=-w_/2+w_*i/n; bow=.03*(1-(2*i/n-1)**2)
        for a,b in pr: yy=(.5-a)*c_; zz=b*c_; vs.append((loc[0]+x,loc[1]+yy*math.cos(t0)-zz*math.sin(t0),loc[2]+yy*math.sin(t0)+zz*math.cos(t0)+bow))
    for i in range(n):
        for k in range(K): fs.append((i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k))
    fs+=[tuple(range(K)),tuple(range(n*K,n*K+K))[::-1]]; o=obj_from('foil',vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
if 'wingbig' in X:
    yb=H_['Ct']-.10 if ID!='coupe' else ry+.20; z0=zat(0,yb); zw=z0+(.13 if ID!='coupe' else .30); yw=yb-.20 if ID!='coupe' else ry+.08; w_=2*(hw*.98); ext.append(foil(w_,.32,(0,yw,zw),-9)); ext.append(foil(w_*.96,.15,(0,yw-.17,zw+.085),-24))
    for s in(-1,1):
        P_=[(yw+.20,zw-.05),(yw+.17,zw+.08),(yw-.22,zw+.17),(yw-.27,zw+.10),(yw-.24,zw-.10),(yw+.02,zw-.13)]; P_=spl(P_,3); n=len(P_); vs=[(s*w_/2+dx,a,b) for dx in(-.008,.008) for a,b in P_]; ext.append(obj_from('ep',vs,[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],[carb],smooth=False)); fix_normals(ext[-1])
        yq=yw+.05; ext.append(tube('st',[(s*.34,yb-.02,zat(s*.34,yb-.02)-.03),(s*.34,yw+.04,zw-.01)],[(.012,.05),(.012,.045)],carb,10,3))
if 'lip' in X: ext.append(foil(2*hw*.72,.15,(0,ry+.13,zat(0,ry+.13)+.030),-12,paint if False else black))
def scoop(x,y,w_,l_,h_):
    vs=[];fs=[]; N,M=12,12
    for i in range(N+1):
        t=i/N; hh=h_*(1-t**2.2)
        for j in range(M+1): a=math.pi*j/M; xx=x+w_/2*math.copysign(abs(math.cos(a))**.55,math.cos(a)); vs.append((xx,y+l_/2-l_*t,zat(xx,y+l_/2-l_*t)-.006+hh*math.sin(a)**.55))
    for i in range(N):
        for j in range(M): q=i*(M+1)+j; fs.append((q,q+1,q+M+2,q+M+1))
    o=obj_from('sc',vs,fs,[carb]); fix_normals(o); ext.append(o); c=len(ext); fr_=[(vs[j][0]*1.0,vs[j][1]-.03,vs[j][2]-.008) for j in range(M+1)]; o=obj_from('sci',fr_,[tuple(range(M+1))],[dark],smooth=False); ext.append(o)
if 'scoop' in X: scoop(0,H_['Bt']-.36,.40,.46,.075)
if 'scoopbig' in X: scoop(0,H_['Bt']-.70,.52,.80,.15)
if 'cap' in X: scoop(0,-.30,.44,.55,.10)
if 'fins' in X:
    zf=zl(ry+.05)-.02
    for x in(-.42,-.14,.14,.42): ext.append(box('fin',(.012,.26,.13),(x,ry+.09,zf+.02),carb,.004,1))
    ext.append(box('dif',(2*hw*.74,.30,.015),(0,ry+.12,zf+.05),carb,.004,1,rot=(math.radians(-12),0,0)))
if 'splitter' in X or ID in('wrc','coupe'):
    pts=[]; zp=zl(fy)-.005
    for t in np.linspace(-1,1,15): x=t*hw*.98; h,_=hit((x,fy+2,zp+.10),(0,-1,0)); pts.append((x,(h.y if h else fy-.2),zp))
    vs=[];fs=[]
    for p in pts: vs+=[(p[0]*1.02,p[1]+.055,p[2]),(p[0],p[1]-.16,p[2]),(p[0]*1.02,p[1]+.055,p[2]+.014),(p[0],p[1]-.16,p[2]+.014)]
    for i in range(14): q=i*4; fs+=[(q,q+4,q+5,q+1),(q+2,q+3,q+7,q+6),(q,q+2,q+6,q+4)]
    o=obj_from('spl',vs,fs,[carb],smooth=False); fix_normals(o); ext.append(o)
if 'exh' in X: ext.append(rev_y('ex',[(.034,.16),(.036,.0),(.030,.002),(.028,.10)],(hw*.52,ry-.03,zl(ry+.1)+.035),chrome)) 
if 'exh2' in X:
    for s in(-1,1): ext.append(rev_y('ex',[(.040,.18),(.043,.0),(.036,.002),(.032,.12)],(s*.13,ry-.03,zl(ry+.1)+.07),chrome))
if 'flap' in X and R<.36:
    for y in(hz-RA-.03,-hz-RA-.03):
        both(ext,box('fl',(H_['ww']*1.02,.012,R*.78),(hx-.02,y,max(R*.62,.17)),mat('flap',(.55,.02,.02),.7) if R<.36 else rubber,.004,1))
if 'step' in X: both(ext,tube('step',[(hw+.07,-.62,.44),(hw+.09,0,.43),(hw+.07,.64,.44)],[(.05,.018)]*3,black,10,3))
if 'roofrack' in X:
    zz=max(zat(0,-.4),zat(0,.1))+.075; xx=H_['rw']*.98; ya,yb=H_['Bt']-.12,H_['Ct']+.16
    for s in(-1,1): ext.append(tube('rr',[(s*xx,ya,zz),(s*xx,yb,zz)],.014,black,8,1)); [ext.append(tube('rl',[(s*xx,y,zz),(s*(xx+.02),y,zz-.10)],.012,black,6,1)) for y in(ya-.06,yb+.06)]
    for y in np.linspace(ya,yb,6): ext.append(tube('rx',[(-xx,y,zz),(xx,y,zz)],.011,black,6,1))
if 'bullbar' in X:
    ext.append(tube('bb',[(-.40,fy+.06,.52),(-.40,fy+.15,.74),(-.34,fy+.15,.99),(.34,fy+.15,.99),(.40,fy+.15,.74),(.40,fy+.06,.52)],.026,black,10,4)); ext.append(tube('bb2',[(-.40,fy+.15,.80),(.40,fy+.15,.80)],.018,black,8,1))
    for x in(-.22,.22): lamp_r(x,fy+.13,1.045,.082)
if 'snork' in X:
    ya=H_['A']+.12; h,_=hit((3,ya,zs(ya)-.06),(-1,0,0)); xs=h.x if h else hw; ytop=H_['Bt']; ext.append(tube('sn',[(xs-.02,ya+.05,zs(ya)-.10),(xs+.035,ya,zs(ya)-.02),(H_['gt']+.10,(ya+ytop)/2-.02,(zs(ya)+zt)/2+.06),(H_['rw']+.11,ytop,zt+.02),(H_['rw']+.11,ytop+.02,zt+.10)],[(.034,.040)]*5,black,12,5)); ext.append(cyl('snh',.052,.10,(H_['rw']+.11,ytop+.03,zt+.13),black,bevel=.015))
if 'antennas' in X: [ext.append(tube('an',[(x,-.62,zat(x,-.62)),(x*1.02,-.66,zat(x,-.62)+.62)],.005,black,6,1)) for x in(-.34,.34)]
# ---------- g'ildirak ----------
def rev(name,pts,m,seg=48):
    vs=[];fs=[];k=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(k-1): q=i*k+j; w=((i+1)%seg)*k+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
w2=H_['ww']/2; big=R>.36; ri=R*(.50 if big else .66); To=R*.965
wh=[rev('ty',[(-w2*.80,ri),(-w2*.92,ri+.012),(-w2*1.06,ri+(To-ri)*.35),(-w2*1.08,ri+(To-ri)*.55),(-w2*1.0,ri+(To-ri)*.82),(-w2*.86,To*.988),(-w2*.5,To),(0,To*1.002),(w2*.5,To),(w2*.86,To*.988),(w2*1.0,ri+(To-ri)*.82),(w2*1.08,ri+(To-ri)*.55),(w2*1.06,ri+(To-ri)*.35),(w2*.92,ri+.012),(w2*.80,ri)],tyre,64)]
NL=30 if not big else 26
for i in range(NL):
    for q,sx in enumerate((-.78,-.27,.27,.78)):
        aa=2*math.pi*(i+(q%2)*.5)/NL; ed=abs(sx)>.5; wh.append(box('lug',(w2*(.44 if ed else .42),2*math.pi*R/NL*(.62 if ed else .56),R*.045),(sx*w2,(To+R*.012)*math.cos(aa),(To+R*.012)*math.sin(aa)),tyre,.004,1,rot=(aa-math.pi/2,0,math.radians((16 if q%2 else -16)*(1 if not ed else .5)))))
        if ed and big: s_=math.copysign(1,sx); wh.append(box('sl',(w2*.12,2*math.pi*R/NL*.55,R*.11),(s_*w2*1.03,To*.93*math.cos(aa),To*.93*math.sin(aa)),tyre,.004,1,rot=(aa-math.pi/2,0,0)))
wh.append(rev('ri',[(-w2*.78,ri*.99),(-w2*.70,ri*.93),(-w2*.30,ri*.86),(w2*.25,ri*.86),(w2*.62,ri*.90),(w2*.80,ri*.965),(w2*.90,ri*1.02),(w2*.94,ri*1.0),(w2*.92,ri*.965)],rimm,48))
ns=10 if not big else 12; hubx=w2*(.40 if not big else .30)
for i in range(ns):
    a=2*math.pi*i/ns
    for d in((-.09,.09) if not big else (0,)):
        P3=[]
        for f,x,da in((.20,hubx,.35),(.52,hubx+w2*.16,.9),(.90,w2*.66,1.0)): b=a+d*da; P3.append((x,ri*f*math.cos(b),ri*f*math.sin(b)))
        wh.append(tube('sp',P3,[(ri*.060,ri*.055),(ri*.046,ri*.045),(ri*.055,ri*.040)] if not big else [(ri*.075,ri*.06),(ri*.06,ri*.05),(ri*.10,ri*.05)],rimm,8,3))
wh.append(rev('hb',[(hubx-.03,ri*.26),(hubx+.010,ri*.25),(hubx+.026,ri*.19),(hubx+.018,ri*.12),(hubx+.05,ri*.11),(hubx+.055,ri*.07),(hubx+.058,.0)],rimm,28))
for i in range(5): a=2*math.pi*i/5; wh.append(cyl('nt',ri*.030,.018,(hubx+.026,ri*.185*math.cos(a),ri*.185*math.sin(a)),chrome,rot=(0,math.pi/2,0),seg=6))
wh.append(rev('dsc',[(-w2*.02,ri*.30),(w2*.04,ri*.30),(w2*.04,ri*.74),(-w2*.02,ri*.74)],refl,36)); wh.append(cyl('dk',ri*.30,w2*.5,(-w2*.1,0,0),dark,rot=(0,math.pi/2,0),seg=20))
if 'beadlock' in X:
    wh.append(rev('bl',[(w2*.88,ri*.93),(w2*.99,ri*.94),(w2*1.02,ri*1.0),(w2*.98,ri*1.07),(w2*.88,ri*1.08)],mat('bead',(.70,.06,.04) if ID in('trophy','ssv') else (.55,.56,.58),.35,.5),48))
    for i in range(20): a=2*math.pi*i/20; wh.append(cyl('bt',.0085,.014,(w2*1.02,ri*1.0*math.cos(a),ri*1.0*math.sin(a)),chrome,rot=(0,math.pi/2,0),seg=6))
WH=join('wheel',wh); WH.location=(hx,hz,R); sp=[]
def spare(loc,rot): s=WH.copy(); s.data=WH.data.copy(); bpy.context.scene.collection.objects.link(s); s.location=loc; s.rotation_euler=rot; sp.append(s)
if 'spare2' in X: spare((0,ry+1.18,zat(0,ry+1.1)+w2*.62),(0,-math.pi/2,0))
if 'spareflat' in X: spare((0,ry+.62,zat(0,ry+.62)+w2*.55),(math.radians(-16),-math.pi/2,0))
if 'spareback2' in X: spare((0,ry+.42,zat(0,ry+.4)+w2*.9),(0,-math.pi/2,0))
if 'spareback' in X: spare((0,ry-.13,.98),(0,0,-math.pi/2))
if 'bedcage' in X:
    ext.append(box('bedf',(1.62,1.62,.03),(0,-1.80,.86),metal,.01,1)); ext.append(box('fw',(1.60,.04,.62),(0,-1.02,1.02),dark,.01,1)); zR=1.80
    for s in(-1,1):
        ext.append(tube('c1',[(s*.60,-.86,zR),(s*.66,-1.6,1.52),(s*.72,-2.52,1.16)],.030,black,10,5)); ext.append(tube('c2',[(s*.66,-1.6,1.52),(s*.62,-1.10,.88)],.024,black,8,1)); ext.append(tube('c3',[(s*.70,-2.3,1.24),(s*.68,-2.45,.90)],.024,black,8,1)); ext.append(tube('c4',[(s*.72,-2.52,1.16),(s*(hw+.02),-2.62,1.08)],.022,black,8,1))
    ext.append(tube('c5',[(-.66,-1.6,1.52),(.66,-1.6,1.52)],.024,black,8,1)); ext.append(tube('c6',[(-.60,-.88,zR-.02),(.66,-1.6,1.52)],.020,black,8,1)); ext.append(tube('c7',[(-hw,-2.66,1.00),(hw,-2.66,1.00)],.034,black,10,1)); ext.append(tube('c8',[(-.72,-2.52,1.16),(.72,-2.52,1.16)],.026,black,8,1)); spare((0,-2.0,1.08),(math.radians(-9),-math.pi/2,0)); spare((0,-1.72,1.34),(math.radians(-16),-math.pi/2,0))
    ext.append(box('chs',(.86,4.2,.12),(0,-.1,.55),black,.03,2)); ext.append(box('skd',(.78,1.05,.03),(0,1.92,.66),metal,.01,2,rot=(math.radians(17),0,0)))
    for s in(-1,1): ext.append(tube('fb',[(s*.36,1.2,.52),(s*.40,1.9,.66),(s*.46,2.30,.92)],.028,black,8,3))
if big and ID!='trophy': ext.append(box('skd',(hw*1.1,.95,.025),(0,fy-.42,zl(fy)-.05),metal,.01,2,rot=(math.radians(9),0,0)))
if 'ssvcage' in X:
    zR=1.74
    for s in(-1,1):
        ext.append(tube('k1',[(s*.70,.86,1.03),(s*.66,.34,zR-.04),(s*.62,.05,zR),(s*.62,-.62,zR-.02),(s*.66,-1.02,1.30),(s*.62,-1.30,1.02)],.030,black,12,6)); ext.append(tube('k2',[(s*.62,-.62,zR-.02),(s*.76,-.66,.92)],.028,black,10,2)); ext.append(tube('k3',[(s*.79,.52,.98),(s*.83,.0,1.10),(s*.78,-.64,1.16)],.020,black,8,4)); ext.append(tube('k4',[(s*.66,.34,zR-.05),(s*.76,-.66,1.2)],.016,black,8,1))
    for y,z,x in((.30,zR-.03,.65),(-.62,zR-.02,.62),(-1.02,1.30,.66)): ext.append(tube('kx',[(-x,y,z),(x,y,z)],.026,black,10,1))
    vs=[];fs=[]
    for i in range(9):
        for j in range(9): a,b=i/8*2-1,j/8; vs.append((a*.64,.32-b*.98,zR+.025-.030*a*a-.02*(2*b-1)**2))
    for i in range(8):
        for j in range(8): q=i*9+j; fs.append((q,q+1,q+10,q+9))
    o=obj_from('rf',vs,fs,[carb]); modapply(o,'SOLIDIFY',thickness=.018); ext.append(o); ledbar(.98,.34,zR+.075,10)
# ---------- oynalar ----------
if GLS:
    me=GLS.data; ws=[p.index for p in me.polygons if p.center.y>H_['Bt'] and abs(p.normal.x)<.62 and p.normal.z>.2]; ws_=set(ws)
    bm=bmesh.new(); bm.from_mesh(me); bm2=bm.copy(); bm.faces.ensure_lookup_table(); bm2.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index in ws_],context='FACES'); bmesh.ops.delete(bm2,geom=[f for f in bm2.faces if f.index not in ws_],context='FACES'); bm.to_mesh(me); mf=bpy.data.meshes.new('glass_front'); bm2.to_mesh(mf); mf.materials.append(glassf); GFo=bpy.data.objects.new('glass_front',mf); bpy.context.scene.collection.objects.link(GFo); GLo=GLS; GLo.name='glass'
    for o in(GLo,GFo):
        for v in o.data.vertices: v.co-=v.normal*.010
        for p in o.data.polygons: p.use_smooth=True
    zz=[v.co.z for v in mf.vertices]; z0,z1=min(zz),max(zz); xx=max(abs(v.co.x) for v in mf.vertices); u=mf.uv_layers.new(name='UVMap')
    for l in mf.loops: c=mf.vertices[l.vertex_index].co; u.data[l.index].uv=(c.x/xx/2+.5,(c.z-z0)/(z1-z0))
    zb1=z1-.105; vs=[];fs=[];uv=[]; gb=BVHTree.FromPolygons([v.co.copy() for v in mf.vertices],[list(p.vertices) for p in mf.polygons])
    for i in range(21):
        for j in range(4):
            x=(-1+i/10)*xx*.80; z=zb1+(z1-.006-zb1)*j/3; h=gb.ray_cast(Vector((x,4,z)),Vector((0,-1,0)))[0] or gb.find_nearest(Vector((x,H_['Bt']+.1,z)))[0]; vs.append((h.x,h.y+.006,h.z+.004)); uv.append((1-i/20,j/3))
    for i in range(20):
        for j in range(3): q=i*4+j; fs.append((q,q+4,q+5,q+1))
    BN=obj_from('banner',vs,fs,[banner],uvs=uv)
    for x,a in((-.40,.06),(.14,.06)):   # tozalagichlar
        P3=[]
        for k in range(5): xx_=x+a+.105*k; z=z0+.015+.012*k; h=gb.ray_cast(Vector((xx_,4,z)),Vector((0,-1,0)))[0]; h and P3.append((h.x,h.y+.014,h.z+.006))
        if len(P3)>2: ext.append(tube('wip',P3,.0065,black,6,2))
else:
    GFo=obj_from('glass_front',[(-.6,.66,1.0),(.6,.66,1.0),(.6,.66,1.004),(-.6,.66,1.004)],[(0,1,2,3)],[glassf],uvs=[(0,0),(1,0),(1,1),(0,1)]); BN=obj_from('banner',[(-.56,.375,1.60),(.56,.375,1.60),(.56,.365,1.68),(-.56,.365,1.68)],[(0,1,2,3)],[banner],uvs=[(1,0),(0,0),(0,1),(1,1)]); GLo=obj_from('glass',[(0,0,.6),(.004,0,.6),(.004,.004,.6)],[(0,1,2)],[glass])
if H_.get('louver'):
    a,b=H_['D']+.10,H_['Ct']-.10
    for t in np.linspace(0,1,7): y=b+(a-b)*t; w_=H_['rw']*(.96+.22*t); ext.append(obj_from('lv',[(x,y+dy,zat(x,y+dy)+dz) for x in np.linspace(-w_,w_,9) for dy,dz in((.075,.006),(-.075,.040))],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(8)],[carb]))
if not LG: LG.append(obj_from('n',[(0,0,.6),(.003,0,.6),(.003,.003,.6)],[(0,1,2)],[lampg]))
for o in ext:
    for u in list(o.data.uv_layers): o.data.uv_layers.remove(u)
EXT=join('exterior',[o for o in ext if o]+sp); LFo=join('lights_front',LF); LGo=join('lamp_glass',LG); LRo=join('lights_rear',LR)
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
ao([BODY,EXT],[BODY,EXT],.35,26); ao([WH],[WH],.07,26)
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
    preview(f'{PREV}/{ID}_a.png',(4.6*k,5.4*k,1.9*k),(0,0,.7*k),40,(800,450),14,sun=(-.5,-.55,-.8))
    preview(f'{PREV}/{ID}_b.png',(-4.8*k,-5.6*k,2.0*k),(0,-.2,.7*k),40,(800,450),14,sun=(-.5,-.55,-.8))
    clean_preview(); [bpy.data.objects.remove(o) for o in ex]
    for o in ('arm_fore','arm_upper','hand'): bpy.data.objects[o].location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUTD}/{ID}.glb',export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False,use_selection=False)

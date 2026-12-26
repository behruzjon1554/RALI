# To'liq mashina: kuzov, salon, g'ildirak, ekipaj -> car.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *; import body as B
TEX=sys.argv[1]; OUT=sys.argv[2]; PREV=sys.argv[3] if len(sys.argv)>3 else None
reset()
# ---------- materiallar ----------
paint=mat('paint',(1,1,1),.28,tex=TEX+'/livery_prev.png'); paint.node_tree.links.remove(paint.node_tree.nodes['Principled BSDF'].inputs['Alpha'].links[0])
black=mat('trim',(.018,.019,.021),.55); inner=mat('inner_red',(.42,.025,.02),.55); glass=mat('glass',(.03,.045,.05),.04,alpha=.32)
glassf=mat('glass_front',(.03,.045,.05),.04,alpha=.12)
chrome=mat('chrome',(.75,.76,.78),.18,1.); lampg=mat('lamp_glass',(.85,.9,.95),.08,alpha=.35); lampf=mat('lamp_front',(1,.98,.92),.3,emis=(1,.96,.85))
lampr=mat('lamp_rear',(.55,.01,.01),.2,emis=(.9,.02,.01)); amber=mat('amber',(.9,.35,.02),.2)
dash=mat('dash',(.055,.052,.055),.72); dash2=mat('dash_tan',(.36,.15,.07),.62); redg=mat('trim_red',(.55,.02,.02),.22)
fabric=mat('seat',(.05,.05,.06),.85); seatr=mat('seat_red',(.5,.03,.03),.8); cage=mat('cage',(.20,.23,.31),.38,.2); carpet=mat('carpet',(.035,.03,.03),.95)
suit=mat('suit',(.82,.80,.77),.78); stripe=mat('stripe',(.75,.03,.04),.7); cuff=mat('cuff',(.05,.07,.20),.75); glove=mat('glove',(.62,.30,.12),.6)
skin=mat('skin',(.55,.33,.22),.6); helm=mat('helmet',(.9,.9,.9),.16); helm2=mat('helmet_stripe',(.75,.03,.04),.2); visor=mat('visor',(.02,.02,.03),.06); boot=mat('boot',(.02,.02,.025),.6)
wheelm=mat('wheel_leather',(.03,.03,.032),.6); metal=mat('metal',(.32,.33,.35),.4,.9); rubber=mat('rubber',(.022,.021,.020),.92); rim=mat('rim',(.86,.85,.82),.32,.1)
face=mat('gauge_face',(.9,.9,.9),.5); screen=mat('screen',(.05,.07,.09),.3,emis=(.2,.25,.3)); orange=mat('orange',(.9,.28,.02),.45); needle=mat('needle',(.9,.12,.02),.4,emis=(.9,.1,.0))
button=mat('button',(.12,.12,.13),.5); label=mat('label',(.7,.7,.7),.6); mirror=mat('mirror',(.9,.92,.95),.02,1.); banner=mat('banner',(1,1,1),.4,tex=TEX+'/banner.png')

# ---------- kuzov ----------
b,gl=B.build(paint,black,inner,glass,6,5)
P=555.
def bodyuv(o,nI,nJ):
    me=o.data; l=me.uv_layers.new(name='UVMap'); n=0
    for p in me.polygons:
        c=p.center; no=p.normal
        for li in p.loop_indices:
            x,y,z=me.vertices[me.loops[li].vertex_index].co
            if abs(no.x)>.62 and -1.79<c.y<1.55 and c.z<1.03:
                if c.x<0: u=(1.83-y)*P; v=(1.02-z)*P
                else: u=(y+1.83)*P; v=460+(1.02-z)*P
                v=min(max(v,2 if c.x<0 else 462),457 if c.x<0 else 917)
            elif no.z>.45 and c.y>-1.44 and (c.z>1.40 or c.y>.9): u=(1.85-y)*P; v=920+(.8-x)*P
            elif no.y<-.4 and c.z<1.0 and c.y<-1.3: u=(x+.8)*300; v=1808+min(max((1.0-z)*300,2),238)
            else: u,v=1000+x*20,2000+z*10     # toza bo'yoq
            l.data[li].uv=(u/2048,1-v/2048)
bodyuv(b,0,0)
fix_normals(b)
# qalinlik: ichki tomoni salon materiali
sol=b.modifiers.new('s','SOLIDIFY'); sol.thickness=.035; sol.offset=-1; sol.material_offset=2; sol.material_offset_rim=1; sol.use_quality_normals=True
act(b); bpy.ops.object.modifier_apply(modifier='s')
# g'ildirak arkalari
def cutter(y,x0,x1):
    c=cyl('cut',.355,x1-x0,((x0+x1)/2,y,.315),black,rot=(0,math.pi/2,0),seg=48); return c
for y in(1.19,-1.19):
    c=cutter(y,-1.2,1.2)
    m=b.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=c; m.solver='EXACT'
    try: m.material_mode='TRANSFER'
    except Exception: pass
    act(b); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
autosmooth(b,38)
ext=[]
bpy.context.view_layer.update()
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
def hit(o,d): 
    r=bvh.ray_cast(Vector(o),Vector(d).normalized()); return r[0],r[1]
# arka kengaytmalari (flares) + ichki quti
for y in(1.19,-1.19):
    for s in(-1,1):
        vs=[];fs=[];N=36
        for i in range(N+1):
            a=math.radians(-12)+math.radians(204)*i/N
            for k,(r,dx) in enumerate(((.352,-.05),(.352,.022),(.385,.026),(.405,.004),(.41,-.03))):
                yy=y+r*math.cos(a); zz=.315+r*math.sin(a)
                h,_=hit((s*2,y+min(r+.02,.42)*math.cos(a),max(.315+(r+.02)*math.sin(a),.2)),(-s,0,0))
                bx=abs(h.x) if h and abs(h.x)>.6 else .80
                vs.append((s*(bx+dx),yy,zz))
        for i in range(N):
            for k in range(4): 
                q=i*5+k; fs.append((q,q+1,q+6,q+5))
        o=obj_from('flare',vs,fs,[black]); fix_normals(o); ext.append(o)
        # arka ichi
        vs=[];fs=[]
        for i in range(N+1):
            a=math.radians(-20)+math.radians(220)*i/N
            for x in(.80,.52): vs.append((s*x,y+.357*math.cos(a),.315+.357*math.sin(a)))
            vs.append((s*.52,y,.315))
        for i in range(N): q=i*3; fs+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
        ext.append(obj_from('well',vs,fs,[black],smooth=False))
# yuzaga yopishgan yamoq (chiroq, h.k.)
def patch(name,poly,axis,m,off=.006,n=14,depth=0,thick=None):
    """poly: 2D nuqtalar; axis: 'front'|'rear'|'side+/-' ; yuzaga proyeksiya"""
    from mathutils.geometry import tessellate_polygon
    poly=np.array(poly,float); bm=bmesh.new()
    vs=[bm.verts.new((p[0],p[1],0)) for p in poly]; f=bm.faces.new(vs)
    bmesh.ops.triangulate(bm,faces=[f])
    for _ in range(3): bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.045],cuts=1,use_grid_fill=False); bmesh.ops.triangulate(bm,faces=bm.faces)
    for v in bm.verts:
        a,c=v.co.x,v.co.y
        o,d={'front':((a,3,c),(0,-1,0)),'rear':((a,-3,c),(0,1,0)),'R':((2,a,c),(-1,0,0)),'L':((-2,a,c),(1,0,0)),'top':((a,c,3),(0,0,-1))}[axis] if isinstance(axis,str) else ((np.array((a,0,c))+np.array(axis[0])),axis[1])
        h,nn=hit(o,d)
        if h is None: h=Vector(o)+Vector(d)*2; nn=Vector(d)*-1
        v.co=h+nn*off
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); fix_normals(o)
    for p in me.polygons: p.use_smooth=True
    bpy.context.view_layer.update()
    c=sum((v.co for v in me.vertices),Vector())/len(me.vertices)
    if thick: modapply(o,'SOLIDIFY',thickness=thick,offset=1)
    return o
lf=[];lr=[];lg=[]
import mathutils
for s in(-1,1):
    # old fara: qanotga tortilgan tomchi shakl. 45° yo'nalishda proyeksiya
    D=Vector((-s*.62,-.78,-.12)).normalized(); Rv=D.cross(Vector((0,0,1))).normalized(); 
    def proj(pts,m,off,th=None,name='hl'):
        pts=[(p[0]*s,p[1]) for p in pts]
        bm_axis=(None)
        vs=[]
        # lokal tekislikdan
        base=Vector((s*.60,1.52,0))-D*1.5
        poly=np.array(pts,float); bm=bmesh.new(); f=bm.faces.new([bm.verts.new((p[0],p[1],0)) for p in poly]); bmesh.ops.triangulate(bm,faces=[f])
        for _ in range(3): bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.04],cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces)
        for v in bm.verts:
            o=base+Rv*v.co.x*1.0+Vector((0,0,v.co.y)); h,nn=hit(o,D)
            v.co=(h+nn*off) if h else o+D*1.5
        me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); fix_normals(o)
        for p in me.polygons: p.use_smooth=True
        return o
    sg=1
    tear=[(-.21,.70),(-.17,.62),(-.05,.60),(.08,.64),(.20,.73),(.30,.84),(.33,.885),(.22,.86),(.06,.82),(-.10,.775)]
    tear=[(a+.24,z+.075) for a,z in tear]
    ext.append(proj([( .24+(a-.24)*1.09,.835+(z-.835)*1.13) for a,z in tear],black,.004))
    ext.append(proj(tear,chrome,.007))
    c1=[(.24+.0+.058*math.cos(t),.775+.058*math.sin(t)) for t in np.linspace(0,2*math.pi,16,endpoint=False)]
    c2=[(.105+.045*math.cos(t),.745+.045*math.sin(t)) for t in np.linspace(0,2*math.pi,14,endpoint=False)]
    lf.append(proj(c1,lampf,.013)); lf.append(proj(c2,lampf,.013)); ext.append(proj([(.36,.835),(.42,.875),(.50,.945),(.44,.93),(.37,.90)],amber,.011))
    lg.append(proj(tear,lampg,.02))
    # tuman chiroqlari
    ext.append(cyl('fogr',.062,.03,(s*.56,1.665,.40),black,rot=(math.pi/2,0,-s*.35),bevel=.006)); lf.append(cyl('fog',.045,.02,(s*.565,1.685,.40),lampf,rot=(math.pi/2,0,-s*.35),bevel=.004))
    # orqa fonar (vertikal)
    pl=[(s*.54,.92),(s*.66,.95),(s*.69,.80),(s*.66,.69),(s*.57,.70),(s*.545,.80)]
    ext.append(patch('trb',[(s*.6+(a-s*.6)*1.12,.81+(z-.81)*1.08) for a,z in pl],'rear',black,.004))
    lr.append(patch('tr',pl,'rear',lampr,.009))
    ext.append(patch('trw',[(s*.565,.79),(s*.65,.80),(s*.64,.74),(s*.565,.74)],'rear',lampg,.013))
    # oyna ko'zgusi
    ext.append(box('mirror_arm',(.10,.05,.03),(s*.80,.63,.965),black,.01)); 
    m1=box('mir',(.17,.10,.125),(s*.90,.62,1.02),paint,.04,4,rot=(0,0,s*.12)); 
    uv=m1.data.uv_layers.new(name='UVMap'); [setattr(d,'uv',(.49,.03)) for d in uv.data]
    ext.append(m1); ext.append(box('mirg',(.14,.006,.095),(s*.898,.566,1.02),mirror,.002,1,rot=(0,0,s*.12)))
    # eshik tutqichi old; loy to'siqlari
    ext.append(box('flapF',(.20,.012,.20),(s*.70,.80,.20),mat('flap',(.62,.02,.02),.7),.004,1)); ext.append(box('flapR',(.20,.012,.22),(s*.70,-1.585,.20),mat('flap'),.004,1))
    ext.append(box('sill',(.035,1.55,.06),(s*.795,-.02,.245),black,.012))
# panjara
ext.append(box('grille',(1.06,.10,.22),(0,1.66,.475),black,.02))
for k in range(4): ext.append(box('gb',(.98,.02,.010),(0,1.735,.415+k*.04),metal,.003,1))
ext.append(box('gc',(.80,.03,.035),(0,1.80,.60),black,.012)); ext.append(patch('upg',[(-.36,.655),(.36,.655),(.30,.60),(-.30,.60)],'front',black,.006))
ext.append(box('gchr',(.62,.012,.014),(0,1.805,.628),chrome,.004,1))
ext.append(box('split',(1.20,.18,.02),(0,1.62,.205),metal,.006,1))
# ralli chiroqlari kapot oldida
pods=[]
for x in(-.36,-.125,.125,.36):
    y=1.78-abs(x)*.12; z=.79; pods.append(cyl('pod',.092,.085,(x,y,z),black,rot=(math.pi/2,0,0),seg=28,bevel=.012)); pods.append(torus('podr',.083,.010,(x,y+.045,z),chrome,rot=(math.pi/2,0,0),seg=28,rs=6)); lf.append(cyl('podl',.076,.012,(x,y+.043,z),lampf,rot=(math.pi/2,0,0),seg=28,bevel=.004))
pods.append(tube('podbar',[(-.52,1.70,.70),(-.40,1.755,.70),(0,1.80,.70),(.40,1.755,.70),(.52,1.70,.70)],.014,metal,8,4))
# tom havo yutgich, antenna, spoyler
ext.append(box('scoop',(.34,.30,.065),(0,.0,1.505),black,.025,3,rot=(-.07,0,0))); ext.append(tube('ant',[(.35,-1.0,1.44),(.36,-1.12,1.62),(.37,-1.30,1.80)],.0035,black,6,4))
sp=box('spoil',(1.06,.24,.03),(0,-1.53,1.425),paint,.013,3,rot=(.10,0,0)); uv=sp.data.uv_layers.new(name='UVMap'); [setattr(d,'uv',(.49,.03)) for d in uv.data]; ext.append(sp)
for s in(-1,1): e=box('spe',(.02,.25,.10),(s*.53,-1.53,1.40),black,.008); ext.append(e)
# tozalagichlar
for x,a in((-.42,.10),(.16,.10)): ext.append(tube('wip',[(x,.95,.995),(x+.22,.915,1.01),(x+.52,.90,1.018)],[.008,.006,.004],black,6,3))
# egzoz, orqa bamper, pastki
ext.append(cyl('exh',.036,.20,(.44,-1.74,.26),metal,rot=(math.pi/2,0,0),bevel=.004)); ext.append(cyl('exhi',.028,.012,(.44,-1.843,.26),black,rot=(math.pi/2,0,0)))
ext.append(box('rb',(1.1,.06,.16),(0,-1.765,.52),black,.02)); ext.append(box('diff',(.8,.20,.10),(0,-1.66,.27),black,.02))
ext.append(box('hitchF',(.05,.05,.05),(-.40,1.74,.34),mat('tow',(.9,.05,.03),.5),.015))
# oynalar: old/orqa ajratish
act(gl)
bm=bmesh.new(); bm.from_mesh(gl.data); ff=[f for f in bm.faces if f.calc_center_median().y>.18 and abs(f.normal.x)<.75 and f.calc_center_median().z>.9 and f.normal.z>.3 or (f.calc_center_median().y>.2 and abs(f.calc_center_median().x)<.52)]
bm2=bm.copy(); ids={f.index for f in ff}; bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index in ids],context='FACES'); bm2.faces.ensure_lookup_table(); bmesh.ops.delete(bm2,geom=[f for f in bm2.faces if f.index not in ids],context='FACES')
bm.to_mesh(gl.data); mf=bpy.data.meshes.new('glass_front'); bm2.to_mesh(mf); mf.materials.append(glassf); gf=bpy.data.objects.new('glass_front',mf); bpy.context.scene.collection.objects.link(gf)
uvl=mf.uv_layers.new(name='UVMap')
for lp in mf.loops: c=mf.vertices[lp.vertex_index].co; uvl.data[lp.index].uv=(c.x/1.4+.5,(c.z-.95)/.45)
for o in(gl,gf):
    fix_normals(o); [setattr(p,'use_smooth',True) for p in o.data.polygons]
# banner lentasi (old oyna tepasi)
bpy.context.view_layer.update(); gb=BVHTree.FromObject(gf,bpy.context.evaluated_depsgraph_get())
vs=[];fs=[];uv=[]
for i in range(25):
    for j in range(5):
        x=(-.5+i/24)*1.02; z=1.325+j/4*.062; h=gb.ray_cast(Vector((x,2,z+.0)),Vector((0,-1,0)))[0] or gb.find_nearest(Vector((x,.3,z)))[0]
        vs.append((x,h.y+.006,h.z+.002)); uv.append((1-i/24,j/4))
for i in range(24):
    for j in range(4): q=i*5+j; fs.append((q,q+5,q+6,q+1))
ban=obj_from('ban',vs,fs,[banner],uvs=uv)
EXT=join('exterior',ext+pods); EXT2=ban; EXT2.name='banner'
LF=join('lights_front',lf); LR=join('lights_rear',lr); LG=join('lamp_glass',lg)

# ---------- salon ----------
I=[]
def prof(name,pts,x0,x1,m,nx=16,curve=0,bev=None,fm=None,mats=None):
    pts=np.array(pts,float); pp=crom(np.vstack([pts]),4) if bev else pts; n=len(pp); vs=[];fs=[];f2=[]
    for i in range(nx+1):
        t=i/nx; x=x0+(x1-x0)*t; c=curve*(2*t-1)**2
        for p in pp: vs.append((x,p[0]+c,p[1]))
    for i in range(nx):
        for j in range(n-1): q=i*n+j; fs.append((q,q+1,q+n+1,q+n)); f2.append(fm(j/(n-1)) if fm else 0)
    a=len(vs)
    for i in(0,nx): 
        f=[i*n+j for j in range(n)]; fs.append(f if i else f[::-1]); f2.append(0)
    o=obj_from(name,vs,fs,mats or [m],f2); fix_normals(o); autosmooth(o,40); return o
I.append(prof('dash_top',[(.99,.93),(.93,.965),(.80,.985),(.68,.985),(.635,.975),(.615,.945),(.625,.915),(.655,.895),(.70,.89),(.99,.88)],-.725,.725,dash,24,.03,True))
I.append(prof('dash_red',[(.655,.90),(.640,.875),(.638,.80),(.655,.775),(.72,.765),(.9,.765),(.9,.90)],-.715,.715,redg,20,.03,True))
I.append(prof('dash_low',[(.70,.775),(.672,.755),(.690,.66),(.74,.60),(.86,.56),(.95,.56),(.95,.775)],-.715,.715,dash,20,.03,True))
I.append(box('fw',(1.42,.03,.62),(0,.93,.62),carpet,.0,1))
# markaziy konsol: Spark'ka o'xshash vertikal qalqon
I.append(box('cs',(.27,.10,.34),(0,.655,.80),dash,.035,4,rot=(-.14,0,0)))
I.append(box('csr',(.225,.03,.29),(0,.602,.805),button,.02,3,rot=(-.14,0,0)))
for k in(-1,1):
    I.append(box('vf',(.095,.03,.07),(k*.055,.592,.915),dash,.012,3,rot=(-.14,0,0)))
    for q in range(4): I.append(box('vs',(.082,.012,.004),(k*.055,.578,.892+q*.0145),button,.001,1,rot=(.3,0,0)))
I.append(box('radio',(.18,.02,.055),(0,.592,.835),mat('radio',(.02,.03,.04),.2,emis=(.02,.10,.14)),.006))
for k in range(5): I.append(box('rbt',(.026,.018,.014),(-.068+k*.034,.594,.79),label if k==2 else button,.004))
for k in range(3): 
    I.append(cyl('kn',.024,.03,(-.065+k*.065,.605,.73),button,rot=(math.pi/2-.14,0,0),bevel=.005)); I.append(torus('knr',.026,.003,(-.065+k*.065,.594,.729),chrome,rot=(math.pi/2-.14,0,0),seg=20,rs=6)); I.append(box('knl',(.004,.004,.018),(-.065+k*.065,.588,.738),needle,0,1))
for k in range(6): # ralli tumblerlari
    I.append(box('sw',(.012,.02,.022),(-.075+k*.03,.61,.665),orange if k in(0,3) else metal,.004,1,rot=(.4,0,0)))
for s in(-1,1): # chekka havo teshiklari
    x=s*.62; I.append(torus('vr',.048,.009,(x,.615,.90),chrome if False else button,rot=(math.pi/2-.1,0,0),seg=24,rs=8)); I.append(cyl('vb',.045,.02,(x,.628,.90),black,rot=(math.pi/2,0,0)))
    for q in(-1,0,1): I.append(box('vl',(.08-.02*abs(q),.008,.004),(x,.612,.90+q*.02),button,.001,1,rot=(.4,0,0)))
# yo'lovchi tomoni: qo'lqop qutisi, tutqich
I.append(box('gb',(.40,.02,.145),(.40,.672,.685),dash2,.02,3,rot=(-.18,0,0))); I.append(box('gbh',(.09,.02,.02),(.40,.655,.72),chrome,.006))
I.append(tube('grab',[(.24,.625,.845),(.26,.585,.85),(.50,.585,.85),(.52,.625,.845)],.011,button,8,4))
I.append(box('plq',(.16,.006,.03),(.38,.632,.865),label,.004))
# asboblar "pod"i
pod=[box('pd',(.30,.15,.17),(-.36,.60,1.005),dash,.055,5,rot=(-.18,0,0)),prof('pdh',[(.50,1.06),(.53,1.10),(.64,1.105),(.69,1.07)],-.525,-.195,dash,12,.02,True)]
I+=pod
def gauge(name,x,z,r):
    vs=[(x,.522,z)];uv=[(.5,.5)];fs=[]
    N=40
    for i in range(N): 
        a=2*math.pi*i/N; vs.append((x+r*math.cos(a),.522,z+r*math.sin(a))); uv.append((.5+.5*math.cos(a),.5+.5*math.sin(a)))
    for i in range(N): fs.append((0,1+i,1+(i+1)%N))
    o=obj_from(name,vs,fs,[face],uvs=uv); fix_normals(o)
    if o.data.polygons[0].normal.y>0: o.data.flip_normals()
    I.append(torus(name+'r',r+.003,.006,(x,.519,z),chrome,rot=(math.pi/2,0,0),seg=32,rs=8)); return o
G1=gauge('gauge_speed',-.425,1.015,.062); G2=gauge('gauge_rpm',-.290,1.015,.055)
def ndl(name,x,z,r):
    o=join(name,[box('n1',(.0045,.003,r*1.05),(0,0,r*.42),needle,.001,1),cyl('n2',.009,.008,(0,0,0),button,rot=(math.pi/2,0,0),seg=16)]); o.location=(x,.514,z); return o
N1=ndl('needle_speed',-.425,1.015,.062); N2=ndl('needle_rpm',-.290,1.015,.055)
# pol, tunnel, ruchkalar, pedallar
I.append(box('floor',(1.44,2.3,.03),(0,-.20,.30),carpet,0,1)); I.append(box('tun',(.24,1.55,.17),(0,-.05,.38),carpet,.05,3))
I.append(box('shb',(.13,.17,.03),(0,.28,.475),button,.012)); I.append(tube('shift',[(0,.28,.48),(0,.29,.60),(0,.275,.70)],[.012,.009,.010],metal,10,4)); I.append(cyl('shk',.026,.055,(0,.275,.725),redg,bevel=.012,seg=20))
I.append(tube('hb',[(.055,.10,.47),(.055,.14,.60),(.055,.13,.74)],[.011,.011,.015],metal,10,4)); I.append(cyl('hbk',.019,.13,(.055,.128,.73),fabric,bevel=.008,rot=(.05,0,0)))
for x,w in((-.47,.05),(-.36,.07),(-.25,.045)): I.append(box('ped',(w,.012,.075),(x,.735,.46),metal,.006,1,rot=(-.5,0,0))); I.append(tube('pa',[(x,.75,.47),(x,.82,.60)],.007,metal,6,2))
I.append(box('foot',(.44,.02,.24),(.36,.80,.43),metal,.006,1,rot=(-.75,0,0)))
I.append(cyl('ext',.055,.32,(0,-.62,.45),mat('fire',(.7,.02,.02),.25),rot=(0,math.pi/2,0),bevel=.02))
# o'rindiqlar
for s in(-1,1):
    x=s*.36
    I.append(box('sb',(.44,.46,.13),(x,-.10,.44),fabric,.05,4,rot=(.10,0,0))); I.append(box('sbr',(.26,.44,.035),(x,-.09,.507),seatr,.017,3,rot=(.10,0,0)))
    I.append(box('bk',(.42,.12,.62),(x,-.38,.78),fabric,.055,4,rot=(-.20,0,0))); I.append(box('bkr',(.25,.03,.54),(x,-.322,.80),seatr,.014,3,rot=(-.20,0,0)))
    I.append(box('hd',(.27,.10,.24),(x,-.475,1.16),fabric,.045,4,rot=(-.18,0,0)))
    for k in(-1,1):
        I.append(box('w1',(.06,.18,.34),(x+k*.205,-.32,.80),fabric,.028,3,rot=(-.2,0,0))); I.append(box('w2',(.06,.36,.10),(x+k*.205,-.08,.50),fabric,.028,3,rot=(.1,0,0))); I.append(box('w3',(.05,.16,.18),(x+k*.145,-.43,1.17),fabric,.022,3,rot=(-.18,0,0)))
# eshik panellari
for s in(-1,1):
    I.append(box('dp',(.03,1.0,.42),(s*.735,.23,.66),dash2,.014,3)); I.append(box('dp2',(.02,.92,.16),(s*.715,.23,.70),inner,.009,3))
    I.append(box('arm',(.07,.36,.05),(s*.695,.10,.72),dash,.02,3)); I.append(tube('dh',[(s*.71,.42,.80),(s*.675,.42,.80),(s*.675,.30,.80),(s*.71,.30,.80)],.008,chrome,8,3))
    I.append(cyl('spk',.075,.012,(s*.717,.52,.55),black,rot=(0,math.pi/2,0),bevel=.004,seg=24)); I.append(box('wt',(.05,1.15,.035),(s*.735,.14,.945),dash,.015,2))
    I.append(box('dpr',(.03,.62,.42),(s*.735,-.62,.68),dash2,.014,2))
# himoya karkasi (reference'dagi ko'kish quvurlar)
r=.021
for s in(-1,1):
    I.append(tube('cA',[(s*.70,.80,.32),(s*.69,.76,.92),(s*.615,.50,1.12),(s*.535,.17,1.335),(s*.525,-.05,1.385),(s*.525,-.40,1.395)],r,cage,14,6))
    I.append(tube('cB',[(s*.70,-.52,.32),(s*.70,-.52,.95),(s*.60,-.50,1.32),(s*.50,-.50,1.40)],r,cage,14,6))
    I.append(tube('cD',[(s*.70,.62,.42),(s*.70,-.10,.62),(s*.70,-.50,.92)],r*.8,cage,10,4)); I.append(tube('cR',[(s*.50,-.50,1.385),(s*.52,-1.1,1.0),(s*.52,-1.35,.70)],r,cage,10,4))
I.append(tube('cT',[(-.535,.17,1.335),(-.3,.20,1.352),(.3,.20,1.352),(.535,.17,1.335)],r,cage,14,6)); I.append(tube('cT2',[(-.51,-.50,1.40),(.51,-.50,1.40)],r,cage,12,4)); I.append(tube('cX',[(-.70,-.52,.40),(.50,-.50,1.38)],r,cage,12,3))
I.append(box('rearw',(1.2,.03,.55),(0,-1.30,.62),carpet,.0,1)); I.append(cyl('spare',.29,.17,(0,-1.0,.50),rubber,rot=(.15,0,0),bevel=.04,seg=28))
# oynadagi ko'zgu, quyosh to'sqich
I.append(tube('rm',[(0,.30,1.36),(0,.325,1.315)],.008,button,8,2)); I.append(box('rmb',(.25,.035,.075),(0,.325,1.285),button,.017,3,rot=(.18,0,0)))
RM=box('mirror_in',(.232,.004,.060),(0,.3055,1.2825),mirror,.0015,1,rot=(.18,0,0))
for s in(-1,1): I.append(box('sv',(.40,.13,.012),(s*.29,.17,1.372),seatr,.005,2,rot=(.10,0,0)))
INT=join('interior',I)
join('gauges',[]) if False else None
# rul
cen=Vector((-.36,.405,.90)); tilt=math.radians(66)
sw=[torus('r1',.178,.0165,(0,0,0),wheelm,seg=56,rs=14)]
for a in(90,): sw.append(torus('mk',.178,.0173,(0,0,0),redg,seg=5,rs=14,arc=math.radians(12),a0=math.radians(84)))
for a in(8,172,270):
    a=math.radians(a); sw.append(tube('sp',[(.03*math.cos(a),.03*math.sin(a),-.030),(.10*math.cos(a),.10*math.sin(a),-.026),(.172*math.cos(a),.172*math.sin(a),-.004)],[(.020,.006),(.015,.005),(.017,.005)],metal,8,4))
sw+=[cyl('hub',.052,.045,(0,0,-.03),dash,bevel=.012,seg=28),torus('hubr',.047,.004,(0,0,-.007),chrome,seg=28,rs=6),cyl('hubc',.034,.006,(0,0,-.006),redg,bevel=.002,seg=24)]
for k in(-1,1): sw.append(cyl('hbt',.011,.012,(k*.075,.016,-.014),orange if k<0 else mat('green',(.05,.5,.1),.4),seg=14,bevel=.003))
SW=join('steering',sw); SW.location=cen; SW.rotation_euler=(tilt,0,0)
COL=join('column',[tube('col',[tuple(cen+Vector((0,.045,-.012))),(-.36,.62,.79)],[.034,.045],dash,16,3),box('st1',(.13,.012,.014),(-.27,.455,.875),button,.005),box('st2',(.13,.012,.014),(-.45,.455,.875),button,.005)])

# ---------- ekipaj ----------
def crew(name,x,hd,lean,sm):
    o=[]; T=lambda y,z:(x,y+lean*(z-.52)*1.3,z)
    o.append(tube('torso',[T(-.17,.50),T(-.18,.60),T(-.19,.76),T(-.195,.92),T(-.20,1.02),T(-.19,1.075)],[(.165,.13),(.17,.13),(.18,.125),(.205,.125),(.17,.10),(.06,.06)],suit,20,5))
    for s in(-1,1):
        o.append(tube('sho',[T(-.195,1.01),(x+s*.10,T(-.195,1.01)[1],1.005),(x+s*.205,T(-.19,.97)[1],.965)],[.085,.082,.066],suit,14,4))
        fx=x+s*(.09 if name=='driver' else .11)
        o.append(tube('leg',[(x+s*.095,-.13,.535),(x+s*.12,.10,.60),(x+s*.125,.30,.655),(x+s*.11,.42,.60),(fx,.58,.46),(fx,.66,.40)],[.095,.092,.075,.068,.056,.05],suit,16,6,fmat=lambda t,a:1 if .70<a<.80 else 0,mats=[suit,sm]))
        o.append(tube('boot',[(fx,.63,.43),(fx,.68,.385),(fx,.76,.40),(fx,.84,.47)],[(.058,.055),(.058,.055),(.050,.040),(.040,.026)],boot,14,4))
        o.append(tube('belt',[(x+s*.09,T(-.30,1.06)[1]-.02,1.06),(x+s*.085,T(-.075,.98)[1],1.0),(x+s*.07,T(-.05,.80)[1],.80),(x,T(-.03,.62)[1],.62)],[(.026,.006)]*4,sm,8,5))
    o.append(cyl('buc',.032,.02,(x,T(-.02,.62)[1],.62),metal,rot=(math.pi/2,0,0),bevel=.004,seg=20)); return join(name+'_body',o)
def helmet(name,sm):
    # boshi markazi (0,0,0), old tomoni +y
    vs=[];fs=[];fm=[];NU,NV=36,22
    def rad(th,ph):
        v=Vector((math.cos(ph)*math.sin(th),math.cos(ph)*math.cos(th),math.sin(ph))); r=.142
        x,y,z=v.x*r*.90,v.y*r*1.06,v.z*r*1.0
        if z<0: y+= (.030*(-z/r))*max(0,math.cos(th)); 
        if z<-.09: z=-.09-(z+.09)*-.35
        return(x,y,z)
    for j in range(NV+1):
        for i in range(NU): vs.append(rad(2*math.pi*i/NU,-math.pi/2+math.pi*j/NV))
    for j in range(NV):
        for i in range(NU):
            th=2*math.pi*(i+.5)/NU; th=th if th<math.pi else th-2*math.pi; ph=math.degrees(-math.pi/2+math.pi*(j+.5)/NV)
            fs.append((j*NU+i,j*NU+(i+1)%NU,(j+1)*NU+(i+1)%NU,(j+1)*NU+i)); fm.append(2 if abs(th)<1.12 and -17<ph<26 else (1 if (abs(th)<.17 or abs(abs(th)-math.pi)<.17) and ph>26 or (-32<ph<-22) else 0))
    o=obj_from(name,vs,fs,[helm,sm,visor],fm); fix_normals(o)
    pk=prof('peak',[(.115,.075),(.16,.088),(.215,.080),(.215,.074),(.16,.080),(.115,.066)],-.095,.095,black,10,-.05)
    ch=[box('mic',(.05,.012,.014),(.055,.165,-.055),black,.005),torus('ear',.032,.007,(.129,-.005,-.02),black,rot=(0,math.pi/2,0),seg=20,rs=6),torus('ear2',.032,.007,(-.129,-.005,-.02),black,rot=(0,math.pi/2,0),seg=20,rs=6),cyl('nk',.062,.12,(0,-.02,-.14),suit,seg=16)]
    return join(name,[o,pk]+ch)
blue=mat('stripe_blue',(.03,.06,.62),.7)
D=crew('driver',-.36,0,0,stripe); C=crew('codriver',.38,0,.22,blue)
HD=helmet('driver_helmet',helm2); HD.location=(-.36,-.17,1.215)
HC=helmet('codriver_helmet',mat('helmet_blue',(.03,.06,.62),.2)); HC.location=(.385,.035,1.19); HC.rotation_euler=(-.32,0,.10)
# qo'l qismlari: +Y bo'ylab, boshlanishi (0,0,0)
def limb(name,L,rs,m2):
    return tube(name,[(0,L*t,0) for t in np.linspace(0,1,len(rs))],rs,suit,16,4,fmat=lambda t,a:1 if .19<a<.31 else 0,mats=[suit,m2])
UA=limb('arm_upper',.29,[.066,.064,.060,.054,.050],stripe)
FA=join('arm_fore',[limb('f0',.225,[.050,.050,.046,.040,.037],stripe),tube('cf',[(0,.205,0),(0,.225,0),(0,.262,0)],[.040,.043,.038],cuff,16,3)])
hs=[tube('palm',[(0,-.085,-.012),(0,-.055,-.012),(0,-.022,-.008),(0,.004,-.010)],[(.026,.024),(.036,.024),(.043,.021),(.040,.016)],glove,14,4)]
for k in range(4):
    x=-.032+k*.0215; hs.append(torus('fi',.0275,.0112,(x,.010,.013),glove,rot=(0,math.pi/2,0),seg=16,rs=9,arc=math.radians(255-abs(k-1.3)*10),a0=math.radians(20)))
hs.append(tube('th',[(-.030,-.045,-.002),(-.047,-.020,.016),(-.045,.010,.034),(-.028,.026,.044)],[.015,.0145,.013,.010],glove,10,4))
HN=join('hand',hs)
# planshet
tb=[box('tf',(.215,.018,.30),(0,0,0),orange,.012,3),box('tb',(.195,.010,.265),(0,-.008,.0),black,.004,1),box('tg',(.235,.026,.035),(0,0,.142),orange,.010,2),box('tg2',(.235,.026,.030),(0,0,-.142),orange,.010,2)]
TB=join('tablet',tb); TS=obj_from('tablet_screen',[(-.090,-.0145,-.125),(.090,-.0145,-.125),(.090,-.0145,.125),(-.090,-.0145,.125)],[(0,1,2,3)],[screen],uvs=[(0,0),(1,0),(1,1),(0,1)])
TS.parent=TB; TB.location=(.36,.40,.80); TB.rotation_euler=(-math.radians(42),0,math.radians(6))

# ---------- g'ildirak (o'ng tomonga qaragan, o'q +X) ----------
def rev(name,pts,m,seg=48,cut=None):
    vs=[];fs=[];n=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for x,r in pts: vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(seg):
        for j in range(n-1): q=i*n+j; w=((i+1)%seg)*n+j; fs.append((q,q+1,w+1,w))
    o=obj_from(name,vs,fs,[m]); fix_normals(o); autosmooth(o,50); return o
Rw=.30
wh=[rev('ty',[(-.08,.195),(-.095,.215),(-.10,.25),(-.092,.283),(-.075,.292),(0,.294),(.075,.292),(.092,.283),(.10,.25),(.095,.215),(.08,.195)],rubber,56)]
for i in range(26):       # protektor
    a=2*math.pi*i/26
    for q,(x,w,off) in enumerate(((-.068,.045,0),(0,.05,.5),(.068,.045,0))):
        aa=a+off*2*math.pi/26; wh.append(box('tr',(w,.047,.016),(x,.294*math.cos(aa),.294*math.sin(aa)),rubber,.003,1,rot=(aa-math.pi/2,0,0)))
wh.append(rev('ri',[(-.085,.198),(-.08,.205),(-.06,.188),(.05,.180),(.07,.190),(.082,.205),(.090,.200),(.088,.192),(.075,.180),(.055,.170),(-.06,.176)],rim,48))
for i in range(8):
    a=2*math.pi*i/8; ca,sa=math.cos(a),math.sin(a); wh.append(tube('spk',[(.058,.035*ca,.035*sa),(.070,.09*ca,.09*sa),(.062,.176*ca,.176*sa)],[(.018,.014),(.013,.011),(.021,.012)],rim,8,3))
wh.append(cyl('hb',.050,.05,(.045,0,0),rim,rot=(0,math.pi/2,0),bevel=.01,seg=24)); wh.append(cyl('hc',.028,.012,(.075,0,0),redg,rot=(0,math.pi/2,0),bevel=.003,seg=20))
for i in range(4): a=2*math.pi*(i+.5)/4; wh.append(cyl('nt',.007,.015,(.073,.038*math.cos(a),.038*math.sin(a)),metal,rot=(0,math.pi/2,0),seg=6))
wh.append(cyl('dsc',.128,.012,(-.005,0,0),metal,rot=(0,math.pi/2,0),seg=32))
WH=join('wheel',wh); WH.location=(.70,1.19,Rw)
CAL=None

# ---------- AO -> vertex rang ----------
import random; random.seed(1)
objs=[b,EXT,INT,SW,COL,D,C,HD,HC,UA,FA,HN,TB,WH,LF,LR,RM]
def ao(objs,ext_objs,maxd=.45,ns=40,floor=True):
    bpy.context.view_layer.update(); V=[];F=[]
    for o in ext_objs:
        m=o.matrix_world; k=len(V); V+= [m@v.co for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons]
    t=BVHTree.FromPolygons(V,F)
    g=np.random.default_rng(2).normal(size=(ns,3)); g/=np.linalg.norm(g,axis=1)[:,None]; dirs=[Vector(x) for x in g]
    for o in objs:
        m=o.matrix_world; m3=m.to_3x3(); me=o.data
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT') if 'Col' not in me.color_attributes else me.color_attributes['Col']
        for i,v in enumerate(me.vertices):
            n=(m3@v.normal).normalized(); p=m@v.co+n*.004; s=0.;w=0.
            for d in dirs:
                c=d.dot(n); 
                if c<=0.05: continue
                w+=c; h=t.ray_cast(p,d,maxd)
                if h[0] is not None: s+=c*(1-(h[3]/maxd))**.7
            a=1-s/max(w,1e-6); a=.22+.78*a; ca.data[i].color_srgb=(a**.75,)*3+(1,)
bodyset=[b,EXT,INT,SW,COL,D,C,HD,HC,TB]
ao([b,EXT,INT,SW,COL,D,C,HD,HC,TB,RM],bodyset); 
for o in(UA,FA,HN,WH): ao([o],[o],.10)
for o in(LF,LR): 
    ca=o.data.color_attributes.new('Col','BYTE_COLOR','POINT'); [setattr(d,'color_srgb',(1,1,1,1)) for d in ca.data]
print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH'})
if PREV:
    S=PREV
    ex=[]
    for x,y in((-.70,1.19),(.70,-1.19),(-.70,-1.19)):
        w=WH.copy(); bpy.context.scene.collection.objects.link(w); w.location=(x,y,Rw); w.rotation_euler=(0,0,math.pi if x<0 else 0); ex.append(w)
    fl=obj_from('pfloor',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],[mat('fl',(.35,.33,.3),.9)])
    for o in(UA,FA,HN): o.location=(3,0,1)
    for n,(cam,look,l) in enumerate((((2.6,3.3,1.35),(0,.1,.65),42),((-2.7,-3.4,1.5),(0,-.1,.7),42),((-4.6,0,.9),(0,0,.72),42),((-.26,-.30,1.23),(-.08,.55,.95),17))):
        HD.hide_render= n==3
        preview(S+f'/k{n}.png',cam,look,l,(960,540),10,sun=(-.5,-.55,-.8))
    clean_preview()
    for o in ex: bpy.data.objects.remove(o)
    for o in(UA,FA,HN): o.location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_apply=True,export_materials='EXPORT',export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False,use_selection=False)

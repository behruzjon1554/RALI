# O'simliklar atlasi (barg shoxchalari) + daraxt modellari + uzoq LOD uchun impostorlar
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *; import random
OUT=sys.argv[1]; MODE=sys.argv[2]
reset(); random.seed(7); rnd=random.random; U=random.uniform
sc=bpy.context.scene
def greens(name,cols,rough=.6): return [mat(f'{name}{i}',c,rough) for i,c in enumerate(cols)]
def bakecam(size,res):
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.device='CPU'; sc.cycles.max_bounces=3
    sc.render.film_transparent=True; sc.render.resolution_x,sc.render.resolution_y=res; sc.view_settings.view_transform='Standard'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(c); c.data.type='ORTHO'; c.data.ortho_scale=size; sc.camera=c
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
    return c
class Mesh:
    def __init__(s): s.v=[];s.f=[];s.m=[]
    def leaf(s,p,d,up,L,W,m,fold=.25,curl=.2,kind='oval'):
        d=Vector(d).normalized(); x=d.cross(Vector(up)); x.normalize(); n=x.cross(d).normalized(); p=Vector(p)
        prof={'oval':[(0,0),(.18,.55),(.42,1),(.70,.80),(.90,.32),(1,0)],'birch':[(0,0),(.12,.75),(.30,1),(.6,.62),(.85,.22),(1,0)],'blade':[(0,.6),(.3,1),(.6,.8),(.85,.4),(1,0)]}[kind]
        b=len(s.v)
        for t,w in prof:
            c=p+d*L*t+n*(-curl*L*t*t)
            s.v+= [c, c+x*w*W*.5+n*fold*w*W*.5, c-x*w*W*.5+n*fold*w*W*.5]
        for i in range(len(prof)-1):
            a=b+i*3; s.f+=[(a,a+1,a+4,a+3),(a,a+3,a+5,a+2)]; s.m+=[m,m]
    def stem(s,p,q,r0,r1,m):
        p,q=Vector(p),Vector(q); d=(q-p).normalized(); x=d.cross(Vector((0,0,1)));x.normalize(); y=x.cross(d); b=len(s.v)
        for c,r in((p,r0),(q,r1)):
            for k in range(5): a=2*math.pi*k/5; s.v.append(c+x*math.cos(a)*r+y*math.sin(a)*r)
        for k in range(5): s.f.append((b+k,b+(k+1)%5,b+5+(k+1)%5,b+5+k)); s.m.append(m)
    def obj(s,name,mats): return obj_from(name,s.v,s.f,mats,s.m)
bark=mat('bk',(.12,.075,.045),.9)
if MODE=='atlas':
    cam=bakecam(1.0,(512,512)); cam.rotation_euler=(0,0,0)      # yuqoridan: x o'ng, y yuqori
    def shot(o,i):
        cam.location=(0,.5,3); sc.render.filepath=f'{OUT}/cell{i}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
    def twig(cols,kind,L,W,n,spread=1.):   # pastdan (0,0) yuqoriga (0,1)
        M=Mesh(); ms=[bark]+cols; 
        def br(p,a,l,r,dep):
            q=(p[0]+math.sin(a)*l,p[1]+math.cos(a)*l,p[2]+U(-.04,.06)); M.stem(p,q,r,r*.6,0)
            k=int(n*l)
            for i in range(k):
                t=(i+.5)/k; pp=[p[j]+(q[j]-p[j])*t for j in range(3)]; side=1 if i%2 else -1; aa=a+side*U(.5,1.3)
                M.leaf((pp[0],pp[1],pp[2]+U(-.03,.08)),(math.sin(aa),math.cos(aa),U(-.35,.45)),(U(-.5,.5),U(-.5,.5),1),L*U(.7,1.2),W*U(.7,1.2),random.randint(1,len(cols)),kind=kind)
            M.leaf(q,(math.sin(a),math.cos(a),.1),(0,0,1),L,W,1,kind=kind); return q
        br((0,.02,0),0,.80,.012,0)
        for i in range(9):
            t=.10+i*.088; s=1 if i%2 else -1; br((0,.02+.80*t,0),s*U(.65,1.15),(.40-.20*t)*spread,.007,1)
        return M.obj('t',ms)
    shot(twig(greens('oak',[(.070,.170,.022),(.095,.215,.030),(.050,.130,.018),(.140,.270,.040)]),'oval',.125,.085,44),0)
    shot(twig(greens('bir',[(.150,.290,.035),(.200,.350,.050),(.110,.230,.030),(.260,.390,.070)]),'birch',.098,.078,46),1)
    # archa shoxi
    M=Mesh(); cols=greens('spr',[(.030,.090,.028),(.045,.125,.035),(.024,.070,.026),(.075,.165,.045)])
    def nd(p,q,r):
        p,q=Vector(p),Vector(q); M.stem(p,q,r,r*.4,0); d=(q-p); l=d.length; d.normalize(); k=int(l*520)
        for i in range(k):
            c=p+(q-p)*(i+.5)/k; x=d.cross(Vector((0,0,1))).normalized(); a=U(0,2*math.pi); o=(x*math.cos(a)+Vector((0,0,1))*math.sin(a)); dd=(o*1.0+d*U(.7,1.1)).normalized()
            w=d.cross(dd).normalized()*.0050; L=U(.036,.058); b=len(M.v); M.v+=[c-w,c+w,c+dd*L]; M.f.append((b,b+1,b+2)); M.m.append(random.choice((1,1,2,2,3,4)))
    nd((0,.01,0),(0,.98,0),.010)
    for i in range(13):
        t=.05+i*.066
        for s in(-1,1):
            l=(.44*(1-t)**.75+.05)*U(.85,1.1); a=U(.85,1.05); p=(0,t+U(0,.03),0); q=(s*math.sin(a)*l,p[1]+math.cos(a)*l,U(-.05,.03)); nd(p,q,.005)
            for z in(.35,.62):
                pp=[p[j]+(q[j]-p[j])*z for j in range(3)]
                for s2 in(-1,1): a2=s*a+s2*.75; nd(pp,(pp[0]+math.sin(a2)*l*.30,pp[1]+math.cos(a2)*l*.30,pp[2]+U(-.02,.03)),.003)
    shot(M.obj('s',[bark]+cols),2)
    shot(twig(greens('bush',[(.085,.200,.030),(.120,.250,.045),(.060,.150,.022),(.170,.310,.050)]),'oval',.080,.058,46,1.15),3)
    def tuft(cols,n,w,h,flowers=None,wide=.36):
        M=Mesh()
        for i in range(n):
            x=random.gauss(0,.15); a=x*1.7+U(-.35,.35); L=U(.45,.98)*h; M.leaf((x*1.1,.0,U(-.1,.1)),(math.sin(a)*.8,1,0),(U(-.8,.8),0,1),L,w*U(.7,1.3),random.randrange(len(cols)),fold=.3,curl=U(-.25,.45)*(1 if a>0 else -1)*0+.0,kind='blade')
        ms=list(cols)
        if flowers:
            for i in range(17):
                x=U(-.36,.36); y=U(.45,.93); M.stem((x*.5,0,.1),(x,y,.12),.004,.003,0); c=len(cols)+random.randrange(len(flowers)-1)
                for k in range(8): a=k*math.pi/4; M.leaf((x,y,.13),(math.cos(a),math.sin(a),.2),(0,0,1),.042,.026,c,fold=0,curl=0)
                M.leaf((x-.010,y,.15),(1,0,0),(0,0,1),.022,.022,len(cols)+len(flowers)-1,fold=0,curl=0)
            ms+=flowers
        return M.obj('g',ms)
    G=greens('gr',[(.115,.235,.030),(.150,.285,.040),(.085,.180,.026),(.210,.310,.060),(.27,.30,.10)])
    shot(tuft(G,150,.020,1.),4)
    # paporotnik
    M=Mesh(); cols=greens('fern',[(.080,.200,.028),(.110,.250,.036),(.060,.150,.022)])
    for k in range(9):
        a=-1.15+2.3*k/8+U(-.08,.08); L=U(.62,.92)*(1-.18*abs(a)); prev=Vector((0,.01,0)); N=22
        for i in range(N):
            t=(i+1)/N; aa=a*(1+.35*t); q=prev+Vector((math.sin(aa),math.cos(aa)-.35*t*abs(a),.02))*L/N; M.stem(prev,q,.004,.003,0)
            if i>2:
                for s in(-1,1): dd=(q-prev).normalized(); x=Vector((dd.y,-dd.x,0))*s; M.leaf(q,x+dd*.45,(0,0,1),.17*(1-t)**.8*L+.02,.030,random.randrange(3),kind='blade',curl=.1)
            prev=q
    shot(M.obj('f',cols),5)
    shot(tuft(G,75,.017,.85,greens('fl',[(.85,.85,.80),(.85,.80,.85),(.55,.22,.62),(.85,.60,.05)])),6)
if MODE=='trees':
    AT=sys.argv[3]
    def cellrect(i): c,r=i%4,i//4; return (c/4,1-(r+1)/2,.25,.5)
    class T:
        def __init__(s): s.v=[];s.f=[];s.uv=[];s.c=[];s.n=[]
        def card(s,p,d,nrm,w,l,cell,cen,sway,bend=.0,seg=1,cc=0,ao=1.,hue=.5,flip=False,crown=1.):
            p=Vector(p); d=Vector(d).normalized(); x=d.cross(Vector(nrm)); x.normalize(); n=x.cross(d).normalized(); u0,v0,du,dv=cellrect(cell); e=.004; b=len(s.v)
            for i in range(seg+1):
                t=i/seg; c=p+d*l*t-n*bend*l*t*t
                for k in(-1,1):
                    q=c+x*k*w*.5; s.v.append(q); s.uv.append((u0+e+(du-2*e)*((k if not flip else -k)*.5+.5),v0+e+(dv-2*e)*t))
                    r=(q-Vector(cen)); r=(r.normalized()+n*.25*(1 if n.dot(r)>0 else -1)).normalized(); s.n.append(r)
                    s.c.append((ao*(.80+.20*t),sway*(.55+.45*t),hue))
            for i in range(seg): a=b+i*2; s.f.append((a,a+1,a+3,a+2))
        def tube(s,pts,rs,side,seg=7,sw=0.,vs=1.):
            u0,v0,du,dv=cellrect(7); u0+=side*du*.5; du*=.5; pts=[Vector(p) for p in pts]; b=len(s.v); L=0
            for i,p in enumerate(pts):
                t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); x=t.cross(Vector((0,1,.01))).normalized(); y=x.cross(t)
                if i: L+=(p-pts[i-1]).length
                vv=(L/vs)%2; vv=vv if vv<1 else 2-vv
                for k in range(seg+1): a=2*math.pi*k/seg; nn=x*math.cos(a)+y*math.sin(a); s.v.append(p+nn*rs[i]); s.n.append(nn); s.uv.append((u0+.004+(du-.008)*(k/seg),v0+.01+(dv-.02)*vv)); s.c.append((.75 if i else .5,sw*i/len(pts),.5))
            for i in range(len(pts)-1):
                for k in range(seg): a=b+i*(seg+1)+k; s.f.append((a,a+1,a+seg+2,a+seg+1))
        def obj(s,name,m):
            o=obj_from(name,s.v,s.f,[m],uvs=s.uv); me=o.data; ca=me.color_attributes.new('Col','BYTE_COLOR','POINT')
            for i,c in enumerate(s.c): ca.data[i].color_srgb=(*c,1)
            me.normals_split_custom_set_from_vertices([tuple(n) for n in s.n]); return o
    M=mat('veg',(1,1,1),.7,tex=AT)
    def sph(): 
        while 1:
            v=Vector((U(-1,1),U(-1,1),U(-1,1)))
            if .1<v.length<1: return v.normalized()
    def broad(name,H,R,cell,side,blobs,ncard,size,lod,seed,trunk_r):
        random.seed(seed); t=T(); lean=(U(-.5,.5),U(-.5,.5)); top=(lean[0],lean[1],H*.72)
        P=[(0,0,-.4),(0,0,.0),(lean[0]*.25,lean[1]*.2,H*.22),(lean[0]*.6,lean[1]*.7,H*.45),top]; rr=[trunk_r*1.7,trunk_r*1.25,trunk_r*.9,trunk_r*.65,trunk_r*.2]
        t.tube(P if lod==0 else [P[0],P[2],P[4]],rr if lod==0 else [rr[0],rr[2],rr[4]],side,8 if lod==0 else 4,.12,2.2)
        B=[]
        for i in range(blobs):
            a=i*2.4+U(-.4,.4); z=H*(.38+.52*(i/(blobs-1))**.9); rad=R*math.sin(math.pi*min(max((z/H-.18)/.86,.05),.97))**.8*(.62 if i<blobs-1 else 0); c=Vector((lean[0]*z/H+math.cos(a)*rad,lean[1]*z/H+math.sin(a)*rad,z)); br=R*U(.46,.62); B.append((c,br))
            if lod==0 and rad>0: s0=Vector((lean[0]*.5*z/H,lean[1]*.5*z/H,z*.62)); t.tube([s0,(s0+c)/2+Vector((0,0,-.12)),c],[trunk_r*.42,trunk_r*.28,.03],side,5,.2,2.2)
        cen=Vector((lean[0]*.6,lean[1]*.6,H*.52))
        for i in range(ncard):
            c,br=B[i%blobs]; d=sph(); d.z=d.z*.8+.10; d.normalize(); p=c+d*br*U(.45,.95)
            outd=(p-cen); k=min(outd.length/(R*.95),1); ao=.38+.62*k**1.3*(.72+.28*max(0,min(1,(p.z-H*.3)/(H*.5))))
            g=(d*U(.2,1)+sph()*.8); g.z-=.15
            nr=(d+sph()*.7); s=size*U(.8,1.25); t.card(p-g.normalized()*s*.45,g,nr,s,s,cell,cen,.35+.5*k,.12,1,ao=ao,hue=rnd(),flip=rnd()<.5)
        return t.obj(name,M)
    def spruce(name,H,R,lod,seed,layers,per,dens=1.):
        random.seed(seed); t=T(); t.tube([(0,0,-.4),(0,0,H*.45),(0,0,H*.96)],[H*.022,H*.014,.02],1,7 if lod==0 else 4,.05,2.0)
        for i in range(layers):
            z=H*(.09+.88*(i/(layers-1))**.92); f=1-(z/H); r=R*(f**.82)*(1.02 if i%2 else .88)+.25; n=max(4,int(per*(f*.7+.42)))
            for k in range(n):
                a=2*math.pi*(k+.5*(i%2))/n+U(-.2,.2); up=.34-.62*f+U(-.16,.16); d=Vector((math.cos(a),math.sin(a),up)); l=r*U(.86,1.12)
                t.card((d.x*.05,d.y*.05,z+U(-.18,.18)),d,(U(-.75,.75),U(-.75,.75),1),l*(.98 if lod==0 else 1.25),l,2,(0,0,z-r*.9),.25+.45*(1-f)*.5,.24,2 if lod==0 else 1,ao=.42+.5*(1-f*.4),hue=rnd(),flip=rnd()<.5)
        for k in range(3 if lod==0 else 2): t.card((0,0,H*.90),(U(-.05,.05),U(-.05,.05),1),(math.cos(k*2.1),math.sin(k*2.1),0),.8,H*.12,2,(0,0,H*.8),.4,ao=.95,hue=.5)
        return t.obj(name,M)
    def bush(name,R,cell,n,seed,hgt=.8):
        random.seed(seed); t=T()
        for i in range(n):
            d=sph(); d.z=abs(d.z)*hgt; p=Vector((d.x*R*.55,d.y*R*.55,d.z*R*.62)); g=(d+sph()*.45); g.z+=.35; s=R*U(.75,1.05); t.card(p-g.normalized()*s*.35,g,d+sph()*.6,s,s,cell,(0,0,-R*.25),.6,.1,1,ao=.45+.55*min(1,d.z+.25),hue=rnd(),flip=rnd()<.5)
        return t.obj(name,M)
    def cross(name,cell,w,h,n,seed,tilt=.16):
        random.seed(seed); t=T()
        for k in range(n):
            a=math.pi*k/n+U(-.2,.2); d=(math.sin(a)*U(-tilt,tilt),math.cos(a)*U(-tilt,tilt),1); o=(U(-.12,.12)*w,U(-.12,.12)*w,-.04); t.card(o,d,(math.cos(a),math.sin(a),0),w,h,cell,(0,0,-3),.9,0,1,ao=1,hue=rnd()); 
            t.c[-4:]=[(.45,0,.5),(.45,0,.5),(1,1,.5),(1,1,.5)]
        return t.obj(name,M)
    O=[]
    for (nm,H,R,cell,side,bl,nc,sz,tr,seed) in(('oak',10.5,3.9,0,0,9,250,1.75,.24,3),('poplar',14.,2.35,1,1,9,230,1.55,.19,5),('maple',8.2,3.1,1,0,8,200,1.5,.18,11)):
        O.append(broad(nm+'_0',H,R,cell,side,bl,nc,sz,0,seed,tr)); O.append(broad(nm+'_1',H,R,cell,side,bl,int(nc*.30),sz*1.75,1,seed,tr))
    O.append(spruce('spruce_0',14.5,2.9,0,4,25,10)); O.append(spruce('spruce_1',14.5,2.9,1,4,13,7))
    O.append(spruce('fir_0',9.5,2.3,0,9,20,9)); O.append(spruce('fir_1',9.5,2.3,1,9,10,7))
    O.append(bush('bush_0',1.25,3,46,2)); O.append(bush('bush_1',1.25,3,14,2)); O.append(bush('shrub_0',.85,1,30,8,1.0)); O.append(bush('shrub_1',.85,1,10,8,1.0))
    O.append(cross('grass_0',4,.95,.62,3,1)); O.append(cross('fern_0',5,1.25,.80,3,2,.5)); O.append(cross('flower_0',6,.85,.62,3,3))
    # toshlar
    from mathutils import noise
    for i,(sx,sy,sz_) in enumerate(((1,.8,.62),(.8,1,.9),(1.1,.9,.5))):
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3 if i<2 else 3,radius=1)
        for v in bm.verts:
            p=v.co.copy(); d=noise.noise(p*1.1+Vector((i*7,0,0)))*.42+noise.noise(p*2.7+Vector((0,i*5,0)))*.16
            for q in range(7):
                random.seed(i*31+q); n=sph(); h=U(.62,.88); e=p.dot(n)-h
                if e>0: v.co-=n*e*.95
            v.co*=1+d; v.co.x*=sx; v.co.y*=sy; v.co.z*=sz_
        me=bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); me.materials.append(mat('rock',(.4,.4,.4),.9)); o=bpy.data.objects.new(f'rock_{i}',me); sc.collection.objects.link(o); autosmooth(o,28)
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT')
        for k,v in enumerate(me.vertices): a=min(1,max(.35,.75+v.co.z*.5)); ca.data[k].color_srgb=(a,0,.5,1)
        O.append(o)
    print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in O})
    if len(sys.argv)>4:    # impostorlar: 6 katak 256x512 , rang + normal
        P=sys.argv[4]; cam=bakecam(1,(384,512)); w=sc.world
        nt=M.node_tree; bs=nt.nodes['Principled BSDF']; tx=[n for n in nt.nodes if n.type=='TEX_IMAGE'][0]; bs.inputs['Roughness'].default_value=1; bs.inputs['Specular IOR Level'].default_value=0
        ma=nt.nodes.new('ShaderNodeMath'); ma.operation='GREATER_THAN'; ma.inputs[1].default_value=.4; nt.links.new(tx.outputs['Alpha'],ma.inputs[0]); nt.links.new(ma.outputs[0],bs.inputs['Alpha'])
        at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; sp=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(at.outputs[0],sp.inputs[0]); mx=nt.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; nt.links.new(tx.outputs[0],mx.inputs[0]); nt.links.new(sp.outputs[0],mx.inputs['Scale']); nt.links.new(mx.outputs[0],bs.inputs['Base Color'])
        ge=nt.nodes.new('ShaderNodeNewGeometry'); mm=nt.nodes.new('ShaderNodeVectorMath'); mm.operation='MULTIPLY_ADD'; mm.inputs[1].default_value=(.5,.5,.5); mm.inputs[2].default_value=(.5,.5,.5); em=nt.nodes.new('ShaderNodeEmission'); nt.links.new(mx.outputs[0],em.inputs[0]); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); ms=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(ma.outputs[0],ms.inputs[0]); nt.links.new(tr.outputs[0],ms.inputs[1]); nt.links.new(em.outputs[0],ms.inputs[2]); mo=nt.nodes['Material Output']
        sc.cycles.transparent_max_bounces=32
        for o in O: o.hide_render=True
        for i,(n,hh) in enumerate((('oak_0',12.2),('poplar_0',15.4),('maple_0',10.2),('spruce_0',15.4),('fir_0',10.2))):
            o=bpy.data.objects[n]; o.hide_render=False; cam.data.ortho_scale=hh; cam.location=(0,-40,hh/2-.2); cam.rotation_euler=(math.pi/2,0,0)
            for kind in('c',):
                nt.links.new(ms.outputs[0],mo.inputs[0]); sc.view_settings.view_transform='Standard' if kind=='c' else 'Raw'; sc.cycles.samples=16
                sc.render.filepath=f'{P}/imp_{i}_{kind}.png'; bpy.ops.render.render(write_still=True)
            o.hide_render=True
        for o in O: o.hide_render=False
        bpy.data.objects.remove(cam)
    bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_cameras=False,export_lights=False)

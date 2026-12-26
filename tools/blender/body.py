# Kuzov: 5 eshikli kichik xetchbek (o'zimizning dizayn), stansiyalar bo'yicha loft
from common import *

# indekslar: 0 tag markaz,1 tag chet,2 ostona,3 pastki eshik,4 o'rta,5 yelka,6 oyna osti,7 oyna usti,8 tom qirrasi,9 tom o'rta,10 markaz
def st(yb,zb, ys,W, zsill,zmid,zbelt, yw,xw,zw,  y7,x7,z7, y8,x8,z8, y9,z9, y10,z10, y5=None):
    y5=ys if y5 is None else y5
    return [(0,yb,zb),(W*.80,yb,zb),(W*.965,(yb+ys)/2,zsill),(W*.995,ys,(zsill*1.2+zmid)/2.2),(W,ys,zmid),(W*.965,y5,zbelt),
            (xw,yw,zw),(x7,y7,z7),(x8,y8,z8),(x8*.55,y9,z9),(0,y10,z10)]
S=[
 # old bamper markazi -> yuqoriga
 st(1.70,.40, 1.66,.50, .43,.47,.52, 1.72,.48,.54, 1.76,.44,.55, 1.79,.36,.555, 1.815,.555, 1.82,.555),
 st(1.70,.24, 1.60,.66, .30,.46,.60, 1.63,.63,.64, 1.68,.58,.67, 1.72,.48,.685, 1.775,.69, 1.79,.69),
 st(1.60,.20, 1.47,.765, .27,.48,.68, 1.50,.73,.73, 1.54,.68,.775, 1.58,.58,.80, 1.65,.815, 1.67,.82),
 st(1.45,.19, 1.30,.80, .26,.52,.76, 1.33,.765,.805, 1.35,.71,.845, 1.38,.60,.868, 1.44,.885, 1.46,.89),
 st(1.19,.18, 1.12,.812, .26,.56,.83, 1.10,.775,.885, 1.10,.72,.915, 1.12,.61,.935, 1.18,.95, 1.20,.955),
 st( .92,.18,  .92,.812, .26,.58,.88,  .86,.775,.930,  .84,.715,.955,  .87,.63,.972,  .97,.99, 1.02,.995),   # 5: kapot oxiri (cowl)
 st( .62,.18,  .62,.810, .26,.58,.905, .60,.765,.945,  .54,.680,1.13,  .53,.635,1.15,  .64,1.175, .69,1.18),
 st( .28,.18,  .30,.808, .26,.58,.925, .30,.760,.958,  .20,.618,1.345, .17,.570,1.375, .245,1.395, .27,1.40),   # 7: old oyna tepasi
 st( .02,.18,  .02,.806, .26,.58,.935, .02,.756,.966, -.02,.606,1.395,-.06,.545,1.435,-.04,1.462,-.03,1.468),
 st(-.12,.18, -.12,.806, .26,.58,.94, -.12,.755,.970, -.12,.604,1.402,-.14,.542,1.444,-.13,1.472,-.13,1.479),   # 9: B ustun boshi
 st(-.20,.18, -.20,.806, .26,.58,.943,-.20,.754,.973, -.20,.603,1.404,-.21,.541,1.447,-.20,1.475,-.20,1.482),   # 10: B oxiri
 st(-.55,.18, -.55,.808, .26,.585,.955,-.55,.752,.985,-.55,.598,1.402,-.55,.535,1.446,-.55,1.474,-.55,1.481),
 st(-.86,.18, -.86,.812, .26,.595,.972,-.90,.748,1.005,-.86,.590,1.388,-.86,.527,1.434,-.86,1.462,-.86,1.469),  # 12: orqa eshik oynasi oxiri
 st(-1.19,.18,-1.19,.815,.27,.61,.985,-1.17,.742,1.04, -1.14,.580,1.362,-1.13,.518,1.412,-1.13,1.441,-1.13,1.448), # 13
 st(-1.42,.20,-1.40,.808,.28,.62,.985,-1.40,.725,1.05,-1.37,.566,1.325,-1.38,.505,1.378,-1.40,1.408,-1.41,1.415), # 14 tom oxiri
 st(-1.58,.22,-1.55,.785,.29,.62,.975,-1.565,.700,1.03,-1.535,.590,1.17,-1.56,.540,1.18,-1.60,1.19,-1.61,1.19), # 15
 st(-1.68,.24,-1.64,.755,.31,.61,.93,-1.655,.675,.97, -1.655,.60,1.0,-1.68,.54,1.0,-1.725,1.0,-1.74,1.0),  # 16 orqa oyna osti
 st(-1.74,.28,-1.70,.72, .35,.59,.83,-1.725,.655,.86, -1.735,.60,.875,-1.75,.52,.88,-1.785,.88,-1.80,.88),
 st(-1.76,.34,-1.74,.64, .41,.56,.68,-1.765,.60,.69, -1.775,.55,.70,-1.785,.45,.70,-1.81,.70,-1.82,.70),
 st(-1.77,.48,-1.76,.52, .50,.53,.56,-1.785,.48,.565,-1.79,.44,.57,-1.80,.36,.57,-1.82,.57,-1.825,.57),
]
S=np.array(S,float)            # (20,11,3)
NI,NJ=S.shape[:2]
SU,SV=8,6                      # har oraliqda bo'linish

def pchip_dense(P,n):          # monoton kub: silliq, lekin to'lqinlanmaydi
    from scipy.interpolate import PchipInterpolator
    d=np.r_[0,np.cumsum(np.maximum(np.linalg.norm(np.diff(P,axis=0),axis=1),1e-4)**.5)]
    f=PchipInterpolator(d,P,axis=0); q=np.concatenate([np.linspace(d[i],d[i+1],n,endpoint=False) for i in range(len(d)-1)]+[[d[-1]]])
    return f(q)

def crom_c(P,n):
    out=[];k=len(P);d=np.maximum(np.linalg.norm(np.diff(P,axis=0),axis=1),1e-4)**.5
    # finite-difference tangentlar (noteks)
    m=np.zeros_like(P)
    for i in range(k):
        if i==0: m[i]=(P[1]-P[0])/d[0]
        elif i==k-1: m[i]=(P[-1]-P[-2])/d[-1]
        else:
            a=(P[i]-P[i-1])/d[i-1]; b=(P[i+1]-P[i])/d[i]; m[i]=(a*d[i]+b*d[i-1])/(d[i]+d[i-1])
    for i in range(k-1):
        for s in range(n):
            t=s/n; h=d[i]
            out.append((2*t**3-3*t*t+1)*P[i]+(t**3-2*t*t+t)*h*m[i]+(-2*t**3+3*t*t)*P[i+1]+(t**3-t*t)*h*m[i+1])
    out.append(P[-1]); return np.array(out)

def dense(su=SU,sv=SV):
    A=np.stack([crom_c(S[:,j],su) for j in range(NJ)],1)       # (I,NJ,3)
    B=np.stack([crom_c(A[i],sv) for i in range(len(A))],0)      # (I,J,3)
    B[:,0,0]=0; B[:,-1,0]=0
    return B

def region(i,j,sv=SV,su=SU):
    """fi,fj: stansiya va kesim oralig'i -> material: 0 bo'yoq 1 qora 2 oyna(yon) 3 old oyna 4 orqa oyna"""
    a=i/su; b=j/sv
    if b<2: return 1 if b<1.0 or b<1.5 else 0
    if b>=8 and 5.0<=a<7.0: return 3
    if b>=8 and 14.25<=a<16.0: return 4
    if 6<=b<7:
        if 5.25<=a<9.0 and not(6.0<=a<6.16): return 2
        if 10.0<=a<12.0: return 2
        if 12.25<=a<13.4: return 2
        if 9.0<=a<10.0: return 1
    return 0

def build(paint,black,inner,glass,su=SU,sv=SV,thick=True):
    G=dense(su,sv); I,J=G.shape[:2]
    vs=[];idx={}
    for i in range(I):
        for j in range(J):
            idx[i,j,1]=len(vs); vs.append(G[i,j])
    for i in range(I):
        for j in range(J):
            if j in(0,J-1): idx[i,j,-1]=idx[i,j,1]
            else: idx[i,j,-1]=len(vs); vs.append(G[i,j]*np.array([-1,1,1]))
    bf,bm_,gf,gm=[],[],[],[]
    for i in range(I-1):
        for j in range(J-1):
            r=region(i+.5,j+.5,sv,su)
            for s in(1,-1):
                f=(idx[i,j,s],idx[i,j+1,s],idx[i+1,j+1,s],idx[i+1,j,s])
                if s<0: f=f[::-1]
                if r>=2: gf.append(f); gm.append(0)
                else: bf.append(f); bm_.append(r)
    for i,rev in((0,0),(I-1,1)):   # uchlarini yopish
        for j in range(J-1):
            pass
    body=obj_from('body',vs,bf,[paint,black,inner],bm_)
    gl=obj_from('glass',vs,gf,[glass],gm)
    for o in(body,gl):
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); bm.free()
    act(body); fix=body
    bm=bmesh.new(); bm.from_mesh(body.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary and (e.verts[0].co.y>1.6 and e.verts[0].co.z<.6 or e.verts[0].co.y<-1.74 and e.verts[0].co.z<.6)]);  bm.to_mesh(body.data); bm.free()
    for p in body.data.polygons: p.use_smooth=True
    return body,gl

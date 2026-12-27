# Uzluksiz egri yuzali kuzov: stansiyalar bo'yicha loft, yumaloq old/orqa, qanotlar yuzaning o'zidan bo'rtadi.
from common import *
from scipy.interpolate import PchipInterpolator
def curve(K):
    K=sorted(K); x=[k[0] for k in K]; f=PchipInterpolator(x,[k[1] for k in K],extrapolate=False); return lambda y: float(f(min(max(y,x[0]),x[-1])))
def sst(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def sst0(a,b,y): return min(1,max(0,(y-a)/(b-a)))   # a: ost, b: tepa
class Sculpt:
    def __init__(s,C,su=4,sv=4):
        s.C=C; s.f={k:curve(C[k]) for k in ('zb','W','zs','zc','roof')}; s.sv=sv; s.build(su,sv)
    def deck(s,y):
        W,zs,zc=s.f['W'](y),s.f['zs'](y),s.f['zc'](y); z=lambda x: zs+(zc-zs)*(1-(x/.94)**2.4)
        return [(W*x,z(x)) for x in (.90,.80,.70,.52,.26)]+[(0,zc)]
    def cab(s,y):
        C=s.C; zr=s.f['roof'](y); k=s.f['W'](y)/C['hw']; zs=s.f['zs'](y); zt=zr+C['zt']
        return [(C['gw']*k,zs+.022),(C['gt'],zt),(C['rw'],zr-.025),(C['rw']*.80,zr-.006),(C['rw']*.42,zr-.001),(0,zr)]
    def sec(s,y):
        C=s.C; zb,W,zs=s.f['zb'](y),s.f['W'](y),s.f['zs'](y); h=zs-zb
        P=[(0,zb),(W*.62,zb),(W*.93,zb+.012),(W*.99,zb+.16*h),(W*1.0,zb+.50*h),(W*.985,zs-.10*h),(W*.95,zs-.005)]
        d=s.deck(y); k=0 if C.get('nocab') else min(sst0(C['A'],C['Bt'],y),sst0(C['D'],C['Ct'],y))
        if k>0:
            ref=s.deck(C['A'] if y>0 else C['D']); c=s.cab(min(max(y,C['Ct']),C['Bt'])); c=[(s.cab(y)[0])]+c[1:]
            u=[tuple(np.array(a)*(1-k)+np.array(b)*k) for a,b in zip(ref,c)]; u[0]=c[0] if k>.02 else d[0]
        else: u=d
        return np.array(P[:7]+u)     # 13 nuqta
    def build(s,su,sv):
        C=s.C; n,t=C['nose'],C['tail']; y0,y1=C['ry']+t['r'],C['fy']-n['r']
        L=sorted({round(v,4) for v in [y0,y1,C['A'],(C['A']+C['Bt'])/2,C['Bt'],C['P'],C['P']-.09,C['Ct'],(C['Ct']+C['D'])/2,C['D']]+[k[0] for c in ('zb','zs','zc') for k in C[c] if y0+.08<k[0]<y1-.08]})
        Y=[L[0]]
        for a in L[1:]:
            if a-Y[-1]<.035: continue
            m=max(1,int(math.ceil((a-Y[-1])/.30))); b=Y[-1]; Y+=[b+(a-b)*i/m for i in range(1,m+1)]
        s.Y=Y; S=np.array([[(x,y,z) for x,z in s.sec(y)] for y in Y])
        # stansiyalar orasini silliq to'ldirish (pchip), kesim bo'ylab catmull-rom
        yy=[]; 
        for a,b in zip(Y,Y[1:]): m=max(1,int(round((b-a)/.075))); yy+=[a+(b-a)*i/m for i in range(m)]
        yy.append(Y[-1]); s.yy=yy; f=PchipInterpolator(Y,S,axis=0); D=f(yy)
        G=[]; s.b=None
        for r in D:
            P=np.asarray(r); e=np.vstack([P[1]*[-1,1,1],P,P[-2]*[-1,1,1]]); q=[]
            for i in range(len(P)-1):
                a0,a1,a2,a3=e[i],e[i+1],e[i+2],e[i+3]; d0,d1,d2=[max(np.linalg.norm(v),1e-4)**.5 for v in (a1-a0,a2-a1,a3-a2)]
                m1=(a1-a0)/d0-(a2-a0)/(d0+d1)+(a2-a1)/d1; m2=(a2-a1)/d1-(a3-a1)/(d1+d2)+(a3-a2)/d2; m1*=d1; m2*=d1
                for k in range(sv): t_=k/sv; q.append((2*t_**3-3*t_*t_+1)*a1+(t_**3-2*t_*t_+t_)*m1+(-2*t_**3+3*t_*t_)*a2+(t_**3-t_*t_)*m2)
            q.append(P[-1]); G.append(q)
        G=np.array(G); s.nc=len(G)
        def cap(ring,o,sg):
            zm=(ring[:,2].min()+ring[:,2].max())/2; out=[]
            for a in (.18,.36,.54,.70,.84,.95,1.0):
                th=a*math.pi/2; k=max(0,math.cos(th))**(2/o['p']); d=math.sin(th)**(2/o['p'])*o['r']; r=ring.copy(); 
                if a==1.0: k=.0
                kk=k; r[:,0]=ring[:,0]*kk; r[:,2]=zm+(ring[:,2]-zm)*kk; r[:,1]=ring[:,1]+sg*d; out.append(r)
            # tekis yuzada halqalar: oxirgi halqalar orasini to'ldirish
            last=out[-2]
            fill=[]
            for k in (.75,.5,.25): r=last.copy(); r[:,0]*=k; r[:,2]=zm+(last[:,2]-zm)*k; r[:,1]=last[:,1]*k+out[-1][:,1]*(1-k); fill.append(r)
            return out[:-1]+fill+[out[-1]]
        F=cap(G[-1],n,1); B=cap(G[0],t,-1)[::-1]; s.i0=len(B); G=np.concatenate([np.array(B),G,np.array(F)])
        s.y_=np.array([C['ry']]*len(B)+yy+[C['fy']]*len(F)); s.G=s.deform(G)
    def deform(s,G):
        C=s.C; G=G.copy(); hw=C['hw']
        for i in range(G.shape[0]):
            for j in range(G.shape[1]):
                x,y,z=G[i,j]; b=j/s.sv; W=s.f['W'](y); zs=s.f['zs'](y); zb=s.f['zb'](y)
                for o,yw in ((C['fF'],C['hz']),(C['fR'],-C['hz'])):
                    q=abs((y-yw)/o['s']); g=math.exp(-(q**3.2)*.9)
                    if g<.004: continue
                    lat=sst(.50,.97,x/W) if b<=8 else 0
                    up=min(1,max(0,(z-zb)/(zs-zb)))
                    top=1-.42*sst(.72,1.12,up)          # yuqorisi ichkariga egiladi
                    x+=o['b']*g*lat*(.80+.20*sst(0,.5,up))*top
                    if b>4: z+=o['c']*g*sst(.55,.92,x/(W+o['b']))*sst(.55,1.,up)*(1 if b<=9 else .9)
                # old/orqa: plandagi egilish va qiyalik
                for o,ye,sg in ((C['nose'],C['fy'],1),(C['tail'],C['ry'],-1)):
                    w=sst(.75,0,abs(ye-y)); zm=(zs+zb)/2
                    if w>0 and (y-ye)*sg>-.75: y-=sg*w*(o['bow']*(x/hw)**2+o['lean']*(z-zm))
                G[i,j]=(x,y,z)
        G[:,0,0]=0; G[:,-1,0]=0; return G
    def region(s,i,j):   # 0 bo'yoq, 1 qora, 2 yon oyna, 3 old oyna, 4 orqa oyna, -1 ochiq
        C=s.C; y=s.y_[min(i,len(s.y_)-1)]*.5+s.y_[min(i+1,len(s.y_)-1)]*.5; b=(j+.5)/s.sv; core=s.i0<=i<s.i0+s.nc-1
        if C['tail'].get('open') and i<s.i0: return -1
        if C.get('bed') and y<C['D'] and b>7: return -1
        if C.get('tub') and C['tub'][0]<y<C['tub'][1] and b>7: return -1
        if not core: return 0
        if b<2: return 1
        if C.get('nocab'): return 0
        if b>9 and C['Bt']+.03<y<C['A']-.03: return 3
        if b>9 and C['D']+.02<y<C['Ct']-.02 : return 1 if C.get('louver') else 4
        if 7<b<8:
            f=C.get('win',[(C['P'],C['Bt']+.55*(C['A']-C['Bt'])),(C['Ct']+.03,C['P']-.09)])
            for a,e in f:
                if a<y<e: return 2
        return 0

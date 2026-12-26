# Osmon panoramasi: Rayleigh/Mie gradient + hajmli (volumetrik) to'p-to'p bulutlar. Yuqori yarim shar (equirect), chiziqli rang / 1.6 -> sRGB
import numpy as np, sys
from numba import njit, prange
from PIL import Image
OUT=sys.argv[1]; W=int(sys.argv[2]); H=W//4
rng=np.random.default_rng(12); G=64
def spec(n,b,seed):
    r=np.random.default_rng(seed); f=np.fft.fftn(r.normal(size=(n,)*3)); k=np.fft.fftfreq(n)*n; kk=np.sqrt(k[:,None,None]**2+k[None,:,None]**2+k[None,None]**2); kk[0,0,0]=1; a=kk**(-b/2); a[0,0,0]=0; a[kk>n*.42]=0; x=np.fft.ifftn(f*a).real; return ((x-x.mean())/x.std()).astype('f4')
N3=spec(128,3.6,1); N3b=spec(128,2.9,2)
def spec2(n,b,seed):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=(n,n))); k=np.fft.fftfreq(n)*n; kk=np.hypot(k[:,None],k[None]); kk[0,0]=1; a=kk**(-b/2); a[0,0]=0; x=np.fft.ifft2(f*a).real; return ((x-x.mean())/x.std()).astype('f4')
C2=spec2(512,3.1,5)
from scipy.ndimage import gaussian_filter as _g; C2=_g(C2,2.2,mode="wrap"); C2=((C2-C2.mean())/C2.std()).astype("f4")
@njit(fastmath=True)
def s3(A,x,y,z):
    n=A.shape[0]; xi=np.floor(x);yi=np.floor(y);zi=np.floor(z); fx=x-xi;fy=y-yi;fz=z-zi; i=int(xi)%n;j=int(yi)%n;k=int(zi)%n; i1=(i+1)%n;j1=(j+1)%n;k1=(k+1)%n
    return ((A[i,j,k]*(1-fx)+A[i1,j,k]*fx)*(1-fy)+(A[i,j1,k]*(1-fx)+A[i1,j1,k]*fx)*fy)*(1-fz)+((A[i,j,k1]*(1-fx)+A[i1,j,k1]*fx)*(1-fy)+(A[i,j1,k1]*(1-fx)+A[i1,j1,k1]*fx)*fy)*fz
@njit(fastmath=True)
def s2(A,x,y):
    n=A.shape[0]; xi=np.floor(x);yi=np.floor(y);fx=x-xi;fy=y-yi;i=int(xi)%n;j=int(yi)%n;i1=(i+1)%n;j1=(j+1)%n
    return (A[i,j]*(1-fx)+A[i1,j]*fx)*(1-fy)+(A[i,j1]*(1-fx)+A[i1,j1]*fx)*fy
B0,B1=1000.,2100.
@njit(fastmath=True)
def dens(x,y,z,N3,N3b,C2,fine):
    h=(y-B0)/(B1-B0)
    if h<=0 or h>=1: return 0.
    c=s2(C2,x/27.,z/27.)-.20
    if c<=-.35: return 0.
    top=min(1.,.30+c*.45); base=min(1.,h/.05)
    d=c*.95+ .42*s3(N3,x/30.,y/26.,z/30.) - (h/max(top,.06))**2*.95
    if d<=-.25: return 0.
    if fine: d+= .20*s3(N3b,x/11.,y/11.,z/11.)+.07*s3(N3b,x/3.7,y/3.7,z/3.7)
    d=min(max(d*2.6,0.),1.)*base
    return d
@njit(parallel=True,fastmath=True)
def render(W,H,N3,N3b,C2,sun):
    out=np.zeros((H,W,3),np.float32)
    for r in prange(H):
        el=(1-(r+.5)/H)*np.pi/2; 
        for c in range(W):
            az=(c+.5)/W*2*np.pi; dx=np.cos(el)*np.cos(az);dy=np.sin(el);dz=np.cos(el)*np.sin(az); mu=dx*sun[0]+dy*sun[1]+dz*sun[2]
            t=np.exp(-dy*4.2); t2=np.exp(-dy*14.)
            R=.055+.20*t+.42*t2; Gc=.185+.33*t+.33*t2; Bc=.60+.36*t-.02*t2
            g=.76; mie=(1-g*g)/(1+g*g-2*g*mu)**1.5*.045; R+=mie*1.05;Gc+=mie*.95;Bc+=mie*.75
            if dy>.012:
                T=1.;Lr=0.;Lg=0.;Lb=0.; t0=B0/dy;t1=min(B1/dy,t0+9000.); n=90; ds=(t1-t0)/n; jit=((c*7919+r*104729)%997)/997.
                p1=(1-.6**2)/(1+.6**2-2*.6*mu)**1.5*.6+.55*(1-.2**2)/(1+.2**2+2*.2*mu)**1.5
                for i in range(n):
                    s=t0+(i+jit)*ds; x=dx*s;y=dy*s;z=dz*s
                    d=dens(x,y,z,N3,N3b,C2,True)
                    if d>0:
                        od=0.; q=0.
                        for k in range(5):
                            st=45.*(1.75**k); q+=st*.5; od+=dens(x+sun[0]*q,y+sun[1]*q,z+sun[2]*q,N3,N3b,C2,k<2)*st; q+=st*.5
                        od*=.012; e=.62*np.exp(-od)+.30*np.exp(-od*.30)+.10*np.exp(-od*.08); pw=1-.55*np.exp(-d*2.5); hh=(y-B0)/(B1-B0); amb=.50+.55*min(1.,hh*1.7)
                        a=1-np.exp(-d*ds*.016); sr=1.55*e*p1*pw; 
                        Lr+=T*a*(sr*1.0+.50*amb);Lg+=T*a*(sr*.965+.58*amb);Lb+=T*a*(sr*.90+.72*amb); T*=1-a
                        if T<.01: break
                hz=min(1.,np.exp(-(dy-.012)*11.)); vis=(1-hz*.88)
                R=R*(1-(1-T)*vis)+Lr*vis;Gc=Gc*(1-(1-T)*vis)+Lg*vis;Bc=Bc*(1-(1-T)*vis)+Lb*vis
            out[r,c,0]=R;out[r,c,1]=Gc;out[r,c,2]=Bc
    return out
el,az=np.radians(35),np.radians(0); sun=np.array([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)])
I=render(W,H,N3,N3b,C2,sun); print(I.max(),np.percentile(I,99)); I=np.clip(I/1.6,0,1); I=np.where(I<.0031308,I*12.92,1.055*I**(1/2.4)-.055); I=np.clip(I*255+np.random.default_rng(0).uniform(-.5,.5,I.shape)+.5,0,255)
Image.fromarray(I.astype('u1')).save(OUT)

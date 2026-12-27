# Qorli trassa teksturalari (Poly Haven CC0: snow_02, snow_floor): snow = qor, ice = bosilgan qorli yo'l
import numpy as np, sys, glob; from PIL import Image; from scipy import ndimage as nd
IN,OUT=sys.argv[1],sys.argv[2]; S=1024; rng=np.random.default_rng(4)
def L(n,m,mode='RGB'): return np.asarray(Image.open(glob.glob(f'{IN}/{n}_{m}.*')[0]).convert(mode).resize((S,S),Image.LANCZOS)).astype(float)/255.
def noise(b,lo,seed):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=(S,S))); k=np.hypot(np.fft.fftfreq(S)[:,None],np.fft.fftfreq(S)[None])*S; k[0,0]=1; a=k**(-b/2); a[k<lo]=0; a[0,0]=0; x=np.fft.ifft2(f*a).real; return x/x.std()
norm=lambda h:(lambda p,q:np.clip((h-p)/(q-p),0,1))(*np.percentile(h,[.5,99.5]))
def nrm(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*S*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*S*k; z=1/np.sqrt(1+gx**2+gy**2); return -gx*z*.5+.5,gy*z*.5+.5
def put(n,c,h,nx,ny,r,ao): Image.fromarray((np.dstack([np.clip(c,0,1),h])*255+.5).astype('u1'),'RGBA').save(f'{OUT}/{n}_ch.png'); Image.fromarray((np.dstack([nx,ny,r,ao])*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{OUT}/{n}_nra.png')
h=norm(noise(2.6,2,1)*.8+noise(1.7,14,2)*.35+noise(1.0,60,3)*.10); nx,ny=nrm(h,.016); b=L('snow_02','nor_gl'); nx=np.clip(nx+(b[...,0]-.5)*.7,0,1); ny=np.clip(ny+(b[...,1]-.5)*.7,0,1)
sp=(rng.random((S,S))>.9985)*.10; c=np.array([.80,.835,.885])*(.90+.14*h[...,None])+sp[...,None]; put('snow',c,h,nx,ny,np.full((S,S),.82)-sp*3,.80+.20*h)
g=norm(noise(2.2,3,7)+.5*noise(1.2,30,8)); st=np.clip((norm(L('snow_floor','Displacement','L'))-.62)*3,0,1); hi=norm(g*.6+norm(noise(1.4,24,9))*.4+st*.3); nx,ny=nrm(hi,.020)
c=np.array([.66,.695,.745])*(.80+.28*hi[...,None]); d=nd.gaussian_filter((g<.36).astype(float),6,mode='wrap')[...,None]; c=c*(1-d*.34)+np.array([.34,.31,.28])*d*.34; c=c*(1-st[...,None]*.35)+np.array([.30,.28,.26])*st[...,None]*.35
put('ice',c,hi,nx,ny,.52+.30*hi,.75+.25*hi)

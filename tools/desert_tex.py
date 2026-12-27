# Cho'l teksturalari (Poly Haven CC0): sand = yo'l (shag'alli qum), dune = qum tepalar (shamol to'lqinlari qo'shiladi)
# Ishlatish: python desert_tex.py <yuklangan papka> <chiqish papka>
import numpy as np, sys, glob; from PIL import Image
IN,OUT=sys.argv[1],sys.argv[2]; S=1024
def L(n,m,mode='RGB'):
    im=Image.open(glob.glob(f'{IN}/{n}_{m}.*')[0]).convert(mode).resize((S,S),Image.LANCZOS); return np.asarray(im).astype(float)/255.
def norm(h): p,q=np.percentile(h,[.5,99.5]); return np.clip((h-p)/(q-p+1e-6),0,1)
def put(n,c,h,nr,r,ao):
    Image.fromarray((np.dstack([np.clip(c,0,1),h])*255+.5).astype('u1'),'RGBA').save(f'{OUT}/{n}_ch.png')
    Image.fromarray((np.dstack([nr[...,0],nr[...,1],r,ao])*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{OUT}/{n}_nra.png')
def sat(c,k): g=c.mean(-1,keepdims=True); return np.clip(g+(c-g)*k,0,1)
# yo'l: shag'alli qum, biroz ochroq va issiqroq
a='gravelly_sand'; put('sand',sat(L(a,'Diffuse'),.9)*np.array([1.18,1.06,.92]),norm(L(a,'Displacement','L')),L(a,'nor_gl'),L(a,'Rough','L'),L(a,'AO','L'))
# qum tepalar: mayin qum + davriy shamol to'lqinlari (ripple) balandlik va normalga
b='dense_sand'; c=L(b,'Diffuse'); g=c.mean(-1,keepdims=True); c=np.clip(g*np.array([1.62,1.10,.62])*1.05+(c-g)*.5,0,1)
y,x=np.mgrid[0:S,0:S]/S; wob=np.sin(x*2*np.pi*2+np.sin(y*2*np.pi*1)*.8)*.02; rp=np.sin((y+wob)*2*np.pi*24)  # 24 ta to'lqin / tayl
rp=np.sign(rp)*np.abs(rp)**.6; h=norm(L(b,'Displacement','L'))*.6+(rp*.5+.5)*.4
gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*S*.012; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*S*.012; nb=L(b,'nor_gl'); nx=np.clip(nb[...,0]*.6+.2-gx*.5,0,1); ny=np.clip(nb[...,1]*.6+.2+gy*.5,0,1)
c=c*(.965+.06*(rp*.5+.5))[...,None]
put('dune',c,h,np.dstack([nx,ny]),np.clip(L(b,'Rough','L')*.9+.1,0,1),L(b,'AO','L')*.4+.6)

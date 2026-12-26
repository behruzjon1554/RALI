# Takrorlanadigan (tileable) PBR teksturalar: rang+balandlik, normal.xy+g'adir-budurlik+AO
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
OUT=sys.argv[1]; VEG=sys.argv[2]; which=sys.argv[3]; N=1024; rng=np.random.default_rng(5)
def noise(n,beta,lo=1,hi=None,seed=0,ax=(1,1)):   # spektral, davriy shovqin
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=(n,n))); ky=np.fft.fftfreq(n)[:,None]*n*ax[0]; kx=np.fft.fftfreq(n)[None]*n*ax[1]; k=np.hypot(kx,ky); k[0,0]=1
    a=k**(-beta/2); a[k<lo]=0
    if hi: a*=np.exp(-(k/hi)**2)
    a[0,0]=0; x=np.fft.ifft2(f*a).real; return (x-x.mean())/x.std()
def blur(a,s): return nd.gaussian_filter(a,s,mode='wrap') if a.ndim==2 else np.stack([blur(a[...,i],s) for i in range(a.shape[-1])],-1)
def norm01(a,lo=1,hi=99): p,q=np.percentile(a,[lo,hi]); return np.clip((a-p)/(q-p),0,1)
def lerp(a,b,t): t=t[...,None] if np.ndim(b)!=np.ndim(t) or np.ndim(a)>np.ndim(t) else t; return a+(b-a)*t
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def save(name,alb,h,strength,rough):
    n=len(h); gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*n*strength; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*n*strength
    z=1/np.sqrt(1+gx**2+gy**2); nx,ny=-gx*z,gy*z     # yuqori = +v
    ao=np.clip(1-np.maximum(blur(h,n/90)-h,0)*3.2-np.maximum(blur(h,n/30)-h,0)*1.6,.25,1)
    A=np.clip(alb,0,1); Image.fromarray((np.dstack([A,h])*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{OUT}/{name}_ch.png')
    Image.fromarray((np.dstack([nx*.5+.5,ny*.5+.5,np.clip(rough,0,1),ao])*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{OUT}/{name}_nra.png')
def stones(H,ID,count,r0,r1,seed,sink=.35,ht=1.):
    r=np.random.default_rng(seed); n=len(H); rr=r0*(r1/r0)**(r.random(count)**2.2); order=np.argsort(rr); 
    for R in rr[order]:
        cx,cy=r.integers(0,n,2); a=r.uniform(.62,1); th=r.uniform(0,np.pi); q=int(R*1.35)+2; y,x=np.mgrid[-q:q+1,-q:q+1].astype(float)
        X=(x*np.cos(th)+y*np.sin(th))/R; Y=(-x*np.sin(th)+y*np.cos(th))/(R*a); ang=np.arctan2(Y,X); w=1+.10*np.sin(ang*3+r.uniform(0,6))+.07*np.sin(ang*5+r.uniform(0,6)); d=np.hypot(X,Y)/w
        dome=np.sqrt(np.clip(1-d**2.6,0,1)); 
        for _ in range(3): 
            t2=r.uniform(0,2*np.pi); dome=np.minimum(dome,1.18-.55*np.maximum(0,X*np.cos(t2)+Y*np.sin(t2))-r.uniform(.05,.35))
        m=d<1; iy=(cy+y.astype(int))%n; ix=(cx+x.astype(int))%n; base=H[cy,cx]; hh=base*.4+(dome-sink)*R*ht; old=H[iy,ix]; u=m&(hh>old); old[u]=hh[u]; H[iy,ix]=old; i2=ID[iy,ix]; i2[u]=r.random(); ID[iy,ix]=i2
def strokes(cols,count,L,W,seed,kind='blade',shade=(.45,1.)):
    r=np.random.default_rng(seed); SS=2; n=N*SS; im=Image.new('RGB',(n,n),tuple(int(c*255) for c in cols[0])); hm=Image.new('L',(n,n),0); d=ImageDraw.Draw(im); e=ImageDraw.Draw(hm)
    for i in range(count):
        t=i/count; x,y=r.random(2)*n; a=r.uniform(0,2*np.pi); l=r.uniform(*L)*SS; w=r.uniform(*W)*SS; c=np.array(cols[r.integers(1,len(cols))])*(shade[0]+(shade[1]-shade[0])*t)*r.uniform(.8,1.2); c=tuple(int(np.clip(v,0,1)*255) for v in c); ca,sa=np.cos(a),np.sin(a); b=r.uniform(-.35,.35)*l
        if kind=='blade': P=[(0,-w/2),(l*.5,-w*.42+b*.3),(l,b),(l*.5,w*.42+b*.3),(0,w/2)]
        else: P=[(0,0),(l*.22,-w*.42),(l*.5,-w*.5),(l*.8,-w*.28),(l,0),(l*.8,w*.28),(l*.5,w*.5),(l*.22,w*.42)]
        for ox in(-n,0,n):
            for oy in(-n,0,n):
                if -l<x+ox<n+l and -l<y+oy<n+l:
                    q=[(x+ox+p[0]*ca-p[1]*sa,y+oy+p[0]*sa+p[1]*ca) for p in P]; d.polygon(q,fill=c); e.polygon(q,fill=int(50+190*t*r.uniform(.75,1)))
                    if kind!='blade': d.line([(x+ox,y+oy),(x+ox+l*ca,y+oy+l*sa)],fill=tuple(int(v*.7) for v in c),width=2)
    return np.asarray(im.resize((N,N),Image.LANCZOS))/255.,np.asarray(hm.resize((N,N),Image.LANCZOS))/255.
if which=='gravel':
    base=noise(N,2.6,2,seed=1)*5+noise(N,1.4,20,seed=2)*1.3; ID=np.full((N,N),-1.); H=base.copy()
    stones(H,ID,5200,2.2,7,3,.30,.9); stones(H,ID,900,6,17,4,.42,.75); stones(H,ID,70,15,34,6,.55,.55)
    # yoriqlar: qurigan loy (voronoy qirralari)
    pts=np.random.default_rng(9).random((60,2))*N; P=np.concatenate([pts+[a,b] for a in(-N,0,N) for b in(-N,0,N)]); from scipy.spatial import cKDTree
    yy,xx=np.mgrid[0:N,0:N]; wx=noise(N,2.4,3,seed=21)*9; wy=noise(N,2.4,3,seed=22)*9; D,_=cKDTree(P).query(np.c_[(xx+wx).ravel(),(yy+wy).ravel()],k=2); ed=(D[:,1]-D[:,0]).reshape(N,N)
    crack=np.exp(-(ed/2.6)**2)*smooth(-.1,.9,noise(N,2.6,2,seed=23)); H=np.where(ID<0,H-crack*7,H)
    # chuqurchalar
    H-=smooth(1.35,2.3,noise(N,3.2,3,14,seed=31))*16
    h=norm01(H,.2,99.8); g=noise(N,1.2,8,seed=7)*.05; m=norm01(noise(N,2.6,2,seed=8))
    alb=lerp(np.array([.33,.245,.165])[None,None],np.array([.47,.375,.27])[None,None],m[...,None] if 0 else m)*(1+g[...,None])
    st=np.stack([.40+.22*(ID*7%1),.36+.20*(ID*7%1),.31+.19*(ID*7%1)],-1)*(1+.12*np.sin(ID*60))[...,None]; alb=np.where((ID>=0)[...,None],st*.62+alb*.38,alb); alb*=(.55+.55*h)[...,None]*(1-.55*crack)[...,None]
    save('gravel',alb,h,.030,np.where(ID>=0,.72,.93)+g)
if which=='grass':
    a,h=strokes([(.06,.075,.025),(.17,.30,.055),(.23,.37,.075),(.12,.23,.04),(.34,.40,.12),(.42,.38,.17)],42000,(16,44),(2.2,4.6),11); lo=noise(N,2.6,2,seed=12); a=a*(1+.10*lo)[...,None]; h=norm01(blur(h,.8)*.8+lo*.05); save('grass',a,h,.018,.86+.05*lo)
if which=='forest':
    soil=noise(N,2.2,3,seed=13); a,h=strokes([(.10,.065,.035),(.30,.17,.07),(.24,.13,.05),(.38,.25,.11),(.17,.10,.05),(.20,.24,.07),(.42,.30,.10)],7000,(16,40),(9,20),14,'leaf',(.4,.95)); b,h2=strokes([(0,0,0),(.24,.17,.10),(.32,.23,.14)],1500,(40,130),(1.6,3),15); u=(h2>.5)&(soil>-.3); a=np.where(u[...,None],b,a); a*=(1+.13*soil)[...,None]; h=norm01(blur(h,1.)*.7+soil*.10+u*.15); save('forest',a,h,.020,.9+.03*soil)
if which=='rock':
    w=noise(N,2.6,2,seed=16); st=noise(N,1.9,2,seed=17,ax=(1,3.2)); r1=1-np.abs(noise(N,2.3,2,seed=18)); r2=1-np.abs(noise(N,2.0,6,seed=19)); H=.9*w+.8*st+1.0*r1+.45*r2+.12*noise(N,1.,30,seed=20)
    from scipy.spatial import cKDTree
    pts=np.random.default_rng(29).random((26,2))*N; P=np.concatenate([pts+[a,b] for a in(-N,0,N) for b in(-N,0,N)]); yy,xx=np.mgrid[0:N,0:N]; D,I=cKDTree(P).query(np.c_[(xx+w*22).ravel(),(yy*1.+st*18).ravel()],k=2); ed=(D[:,1]-D[:,0]).reshape(N,N); I=(I[:,0]%26).reshape(N,N); H+=np.random.default_rng(3).normal(size=26)[I]*.55; cr=np.exp(-(ed/5)**2); H=H-cr*2.2
    h=norm01(blur(H,.7),.3,99.7); m=norm01(noise(N,2.4,2,seed=24)); a=lerp(np.array([.36,.335,.30])[None,None],np.array([.52,.495,.45])[None,None],m)*(.50+.62*h)[...,None]*(1-.45*cr)[...,None]; li=smooth(.9,1.8,noise(N,2.,4,seed=25)); a=lerp(a,np.array([.30,.33,.17])[None,None]*(.6+.6*h)[...,None],li*.7); save('rock',a,h,.030,.86-.08*m)
if which=='atlas':
    A=np.zeros((1024,2048,4))
    for i in range(7):
        im=np.asarray(Image.open(f'{VEG}/cell{i}.png').convert('RGBA'))/255.; r,c=divmod(i,4); rgb,al=im[...,:3],im[...,3]
        if i==6: rgb=np.where((rgb.mean(-1)>.6)[...,None],rgb*.92,rgb)
        # rangni chetga yoyish (mip oqarishining oldini olish)
        idx=nd.distance_transform_edt(al<.6,return_distances=False,return_indices=True); rgb=rgb[idx[0],idx[1]]; A[r*512:(r+1)*512,c*512:(c+1)*512]=np.dstack([rgb,al])
    for s,(c0,c1,ax,se) in enumerate((((.16,.115,.075),(.36,.28,.20),(1,5),41),((.17,.105,.07),(.42,.27,.18),(1.5,3.2),43))):
        b=noise(512,1.9,2,seed=se,ax=(1,1)); q=1-np.abs(noise(512,2.0,3,seed=se+1,ax=ax[::-1] if 0 else (1,1)))
        yy,xx=np.mgrid[0:512,0:256]; q=noise(512,1.7,4,seed=se+1); q=nd.map_coordinates(q,[yy*(.28 if s==0 else .6),xx*2.],mode='wrap',order=1); q=1-np.abs(q); hh=norm01(q); col=np.array(c0)+(np.array(c1)-np.array(c0))*hh[...,None]; col*=(1+.12*b[:,:256])[...,None]; col=np.clip(col,0,1)
        A[512:1024,1536+s*256:1536+(s+1)*256]=np.dstack([col,np.ones((512,256))])
    Image.fromarray((A.clip(0,1)*255).astype('u1'),'RGBA').save(f'{OUT}/veg_atlas.png')
if which=='mud':   # oynaga loy: R = chiqish chegarasi, G = qalinlik ; + chang bulutchasi A
    n=1024; r=np.random.default_rng(77); T=np.ones((n,n)); K=np.zeros((n,n))
    for i in range(520):
        cx,cy=r.random(2)*n; R=2.5+34*r.random()**6; e=np.hypot(cx/n-.5,(cy/n-.5))*1.4; 
        if r.random()>.35+e: continue
        th=r.random(); q=int(R*3)+3; y,x=np.mgrid[-q:q+1,-q:q+1].astype(float); an=np.arctan2(y,x); rad=R*(1+.22*np.sin(an*3+i)+.16*np.sin(an*7+i*2)+.10*np.sin(an*11+i*5)); d=np.hypot(x,y*(1-.25*r.random()))/rad; m=np.clip((1-d)*R*.9,0,1)
        iy=np.clip(cy+y,0,n-1).astype(int); ix=np.clip(cx+x,0,n-1).astype(int); u=m>K[iy,ix]; tt=T[iy,ix]; tt[u]=th*.92; T[iy,ix]=tt; kk=K[iy,ix]; kk[u]=m[u]; K[iy,ix]=kk
        for _ in range(int(R*.8)):
            a=r.uniform(0,6.28); dd=R*r.uniform(1.1,3.2); rr=max(1,R*r.uniform(.05,.2)); px,py=cx+np.cos(a)*dd,cy+np.sin(a)*dd
            if rr+1<px<n-rr-2 and rr+1<py<n-rr-2:
                k=int(rr)+1; y,x=np.mgrid[-k:k+1,-k:k+1]; m=np.clip(rr-np.hypot(x,y)+.5,0,1); iy,ix=int(py)+y,int(px)+x; u=m>K[iy,ix]; tt=T[iy,ix]; tt[u]=th*.92; T[iy,ix]=tt; kk=K[iy,ix]; kk[u]=m[u]; K[iy,ix]=kk
    g=norm01(noise(n,1.8,2,seed=5)); Image.fromarray((np.dstack([T,K,g])*255).astype('u1'),'RGB').save(f'{OUT}/mud.png')
    # tutun/chang bulutchasi
    m=256; yy,xx=np.mgrid[0:m,0:m]/m-.5; d=np.hypot(xx,yy)*2; q=noise(m,2.5,2,seed=3)*.16; a=np.clip(1-d-np.abs(q)*1.0+q*.5,0,1)**1.3; Image.fromarray((np.dstack([np.clip(.80+q,0,1)]*3+[a])*255).astype('u1'),'RGBA').save(f'{OUT}/puff.png')

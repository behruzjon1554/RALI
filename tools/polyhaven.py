# Poly Haven (CC0) teksturalarini o'yin formatiga o'tkazish: <n>_ch = rang + balandlik, <n>_nra = normal.xy + g'adir-budurlik + AO
import numpy as np, sys, glob; from PIL import Image
IN,OUT=sys.argv[1],sys.argv[2]
def L(n,m,mode='RGB',s=1024):
    f=glob.glob(f'{IN}/{n}_{m}.*')
    if not f: return np.ones((s,s)) 
    im=Image.open(f[0]); a=np.asarray(im.convert('I') if im.mode.startswith('I') else im.convert(mode)).astype(float); a=a/(65535. if im.mode.startswith('I') else 255.); 
    if a.shape[0]!=s: a=np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((s,s),Image.LANCZOS))/255.
    return a
def sat(c,k): g=c.mean(-1,keepdims=True); return np.clip(g+(c-g)*k,0,1)
def norm(h): p,q=np.percentile(h,[.5,99.5]); return np.clip((h-p)/(q-p+1e-6),0,1)
def put(n,c,h,nr,r,ao): Image.fromarray((np.dstack([np.clip(c,0,1),h])*255+.5).astype('u1'),'RGBA').save(f'{OUT}/{n}_ch.png'); Image.fromarray((np.dstack([nr[...,0],nr[...,1],r,ao])*255+.5).clip(0,255).astype('u1'),'RGBA').save(f'{OUT}/{n}_nra.png')
def one(out,src,tint=(1,1,1),k=1.,s=1024): put(out,sat(L(src,'Diffuse',s=s),k)*np.array(tint),norm(L(src,'Displacement','L',s)),L(src,'nor_gl',s=s),L(src,'Rough','L',s),L(src,'AO','L',s))
# yo'l: mayda shag'al + yirik toshli qatlam balandlik bo'yicha aralashadi
a,b='grass_path_3','forest_ground_04'; ha,hb=norm(L(a,'Displacement','L')),norm(L(b,'Displacement','L')); w=1/(1+np.exp(-(hb*1.15-ha*.75-.22)*16)); W=w[...,None]
ca=L(a,'Diffuse')*np.array([1.22,1.14,1.02]); cb=L(b,'Diffuse')*np.array([1.36,1.29,1.16]); mix=lambda x,y:x+(y-x)*(w if x.ndim==2 else W)
put('gravel',np.clip(mix(ca,cb),0,1),norm(ha*.45*(1-w)+hb*w),mix(L(a,'nor_gl'),L(b,'nor_gl')),mix(L(a,'Rough','L'),L(b,'Rough','L')),mix(L(a,'AO','L'),L(b,'AO','L')))
c=L('leafy_grass','Diffuse'); g=np.clip((c[...,1]-c[...,0])*7+.55,0,1)[...,None]; c=c*(1-g)*np.array([.78,.80,.62])+c*g*np.array([.72,1.02,.45]); put('grass',c,norm(L('leafy_grass','Displacement','L')),L('leafy_grass','nor_gl'),L('leafy_grass','Rough','L'),L('leafy_grass','AO','L'))
one('forest','forest_leaves_02',(.80,.80,.66),.95); one('rock','rock_face_03',(1.02,1.03,1.05),.62)
# po'stloq -> o'simlik atlasining 8-katagi
A=np.asarray(Image.open(f'{OUT}/veg_atlas.png').convert('RGBA')).copy()
for i,(n,t) in enumerate((('bark_brown_02',(.62,.60,.58)),('pine_bark',(.62,.56,.52)))): x=np.clip(L(n,'Diffuse',s=512)*np.array(t),0,1); x=x*(.55+.45*L(n,'AO','L',512))[...,None]; A[512:1024,1536+i*256:1536+(i+1)*256,:3]=(x[:,::2]*255).astype('u1')
Image.fromarray(A).save(f'{OUT}/veg_atlas.png')
# HDRI osmon: quyosh azimuti 0 ga buriladi, yuqori yarim shar, chiziqli/3 -> sRGB
import subprocess
def hdr(p):
    f=open(p,'rb'); 
    while f.readline().strip(): pass
    d=f.readline().split(); H,W=int(d[1]),int(d[3]); o=np.zeros((H,W,4),'u1'); raw=np.frombuffer(f.read(),'u1'); q=0
    for y in range(H):
        q+=4
        for ch in range(4):
            x=0
            while x<W:
                n=int(raw[q]); q+=1
                if n>128: o[y,x:x+n-128,ch]=raw[q]; q+=1; x+=n-128
                else: o[y,x:x+n,ch]=raw[q:q+n]; q+=n; x+=n
    e=o[...,3].astype(float); return o[...,:3]*(2.**(e-136))[...,None]
I=hdr(f'{IN}/sky4k.hdr'); H,W=I.shape[:2]; l=I.sum(-1); y,x=np.unravel_index(l.argmax(),l.shape); print('quyosh balandligi',90-(y+.5)/H*180,'maks',l.max(),'osmon mediana',np.median(I[:H//3],axis=(0,1)))
I=I[:H//2]; I=np.roll(I,-x,1); med=np.median(I[:H//3],axis=(0,1)); I=I*(.50/med.mean()); g=I.mean(-1,keepdims=True); bl=np.clip((I[...,2:]/np.maximum(I[...,:1],1e-4)-1.25)*2,0,1); I=np.maximum(g+(I-g)*(1+.75*bl),0)*np.where(bl>0,1+.10*bl*np.array([-1.2,.2,1.]),1); I=np.where(I>1.1,1.1+np.tanh((I-1.1)/1.0)*.5,I); I=np.clip(I/1.6,0,1); I=np.where(I<.0031308,I*12.92,1.055*I**(1/2.4)-.055)
im=Image.fromarray((I*255+np.random.default_rng(0).uniform(-.5,.5,I.shape)+.5).clip(0,255).astype('u1')); im.save(f'{OUT}/sky.png')

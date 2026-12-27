# Yuk mashinasi bo'yoq atlasi 2048x2048 (256 px/m). RGB = rang, A = bo'yoq maskasi (1 = tanlangan rang)
# Joylashuv truck.py dagi UV bilan bir xil. Vinil joylari (car.js TRUCK.vin): (732,1153) (1272,1153) (1223,97), 380x71. Haqiqiy brend yo'q: faqat LOKDRIFT.
from PIL import Image, ImageDraw, ImageFont, ImageChops
import sys
F=sys.argv[1]; OUT=sys.argv[2]; SS=2; P=256
W=(250,250,248,255); K=(16,17,20,255); Y=(255,196,0,255); R=(212,16,20,255); G=(150,156,160,255)
def font(n,s): return ImageFont.truetype(f'{F}/{n}.ttf',int(s*SS))
im=Image.new('RGBA',(2048*SS,2048*SS),(255,255,255,0)); d=ImageDraw.Draw(im)
S=lambda p:[(x*SS,y*SS) for x,y in p]
def poly(p,c): d.polygon(S(p),fill=c)
def rect(a,b,c,r=0,o=None,w=0): d.rounded_rectangle([a[0]*SS,a[1]*SS,b[0]*SS,b[1]*SS],radius=r*SS,fill=c,outline=o,width=w*SS)
def text(xy,t,f,s,c,an='mm',st=0,sc=None): d.text((xy[0]*SS,xy[1]*SS),t,font=font(f,s),fill=c,anchor=an,stroke_width=st*SS,stroke_fill=sc)
def line(p,c,w): d.line(S(p),fill=c,width=int(w*SS))
# ---- yuk qutisi yonlari: L u=20+(0.95-y)P, R u=20+(y+3.2)P ; v=v0+(2.75-z)P ----
def side(left):
    v0=20 if left else 450; U=(lambda y:20+(.95-y)*P) if left else (lambda y:20+(y+3.2)*P); V=lambda z:v0+(2.75-z)*P
    # oq "to'lqin" pastdan yuqoriga orqaga
    poly([(U(.95),V(1.15)),(U(.95),V(1.42)),(U(-.6),V(1.62)),(U(-2.0),V(2.30)),(U(-3.2),V(2.62)),(U(-3.2),V(2.25)),(U(-2.1),V(1.95)),(U(-.7),V(1.15))],W)
    poly([(U(-.7),V(1.15)),(U(-2.1),V(1.95)),(U(-3.2),V(2.25)),(U(-3.2),V(2.15)),(U(-2.15),V(1.84)),(U(-.95),V(1.15))],K)
    # sariq chaqmoq
    q=[(-1.05,2.68),(-1.42,2.68),(-1.62,2.12),(-1.42,2.12),(-1.66,1.62),(-1.02,2.28),(-1.24,2.28)]
    poly([(U(y),V(z)) for y,z in q],Y)
    # LOKDRIFT katta yozuv (old qism)
    text((U(-.08),V(2.38)),'LOKDRIFT','rbi',86,W,st=4,sc=K)
    text((U(-.08),V(2.10)),'RALLY RAID TEAM','rb',32,K)
    # raqam taxtasi
    c=U(-.62); rect((c-62,V(1.98)),(c+62,V(1.98)+76),W,12,K,4); text((c,V(1.98)+40),'07','rbi',64,K)
    # shaxmat chizig'i pastda orqada
    for k in range(18):
        for r in range(2):
            if (k+r)%2==0: y=-1.40-k*.09; z=1.26+r*.09; rect((U(y)-(0 if left else 23),V(z+.09)),(U(y)+(23 if left else 0),V(z)),K)
    # eshik/panel choklari
    for y in (-.95,-2.35): line([(U(y),V(2.74)),(U(y),V(1.16))],(30,32,36,255),3)
side(True); side(False)
# ---- orqa: u=1100+(x+1.22)P, v=20+(2.75-z)P ----
U=lambda x:1100+(x+1.22)*P; V=lambda z:20+(2.75-z)*P
for k in range(9):
    x=-1.22+k*.30; poly([(U(x),V(1.15)),(U(x+.15),V(1.15)),(U(x+.30),V(1.40)),(U(x+.15),V(1.40))],R if k%2==0 else W)
rect((U(-.38),V(2.02)),(U(.38),V(1.62)),W,16,K,4); text((U(0),V(1.82)),'07','rbi',96,K)
text((U(0),V(2.62)),'LOKDRIFT','rbi',60,W,st=3,sc=K)
# ---- tom: x->u, y->v (128 px/m) ----
rect((1100,450),(1412,981),W); text((1256,715),'07','rbi',190,K)
rect((1440,450),(1747,712),W); text((1593,580),'07','rbi',150,K)
# ---- kabina oldi: u=20+(1.2-x)P, v=900+(2.85-z)P ----
U=lambda x:20+(1.2-x)*P; V=lambda z:900+(2.85-z)*P
rect((U(.92),V(1.78)),(U(-.92),V(1.18)),K,18)
for k in range(6): z=1.70-k*.09; rect((U(.84),V(z)),(U(-.84),V(z-.045)),(42,44,48,255),6)
text((U(0),V(1.86)),'LOKDRIFT','rbi',52,W,st=2,sc=K)
rect((U(1.2),V(1.16)),(U(-1.2),V(1.05)),W)
# ---- kabina yonlari: L u=660+(3.15-y)P, R u=1200+(y-1.1)P ----
for left in (True,False):
    U=(lambda y:660+(3.15-y)*P) if left else (lambda y:1200+(y-1.1)*P); V=lambda z:900+(2.85-z)*P
    rect((min(U(3.15),U(1.1)),V(1.42)),(max(U(3.15),U(1.1)),V(1.05)),W); rect((min(U(3.15),U(1.1)),V(1.46)),(max(U(3.15),U(1.1)),V(1.42)),K)
    a,b=sorted((U(2.90),U(1.55))); line([(a,V(1.12)),(a,V(2.80)),(b,V(2.80)),(b,V(1.12))],(30,32,36,255),3)  # eshik
    text(((U(3.0)+U(1.2))/2,V(1.25)),'LOKDRIFT','rbi',44,K)
im=im.resize((2048,2048),Image.LANCZOS)
r,g,b,a=im.split(); base=Image.new('RGB',im.size,(255,255,255)); base.paste(Image.merge('RGB',(r,g,b)),mask=a)
out=base.convert('RGBA'); out.putalpha(ImageChops.invert(a)); out.save(OUT+'/truck_livery.png')
pv=Image.new('RGB',im.size,(14,70,190)); pv.paste(Image.merge('RGB',(r,g,b)),mask=a); pv.save(OUT+'/truck_livery_prev.png')

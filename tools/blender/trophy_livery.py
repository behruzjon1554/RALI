# Trophy truck (Baja pikap) bo'yoq atlasi 2048x2048, 256 px/m. A=1 -> tanlangan rang. Brend yo'q, faqat LOKDRIFT.
# UV: trophy.py. Vinil joylari (car.js VIEWS.trophy.vin): (570,166) (556,526) (768,824), 330x62.
from PIL import Image, ImageDraw, ImageFont, ImageChops
import sys
F=sys.argv[1]; OUT=sys.argv[2]; SS=2; P=256
W=(250,250,248,255); K=(16,17,20,255); Y=(255,196,0,255); G=(120,126,132,255)
def font(n,s): return ImageFont.truetype(f'{F}/{n}.ttf',int(s*SS))
im=Image.new('RGBA',(2048*SS,2048*SS),(255,255,255,0)); d=ImageDraw.Draw(im)
S=lambda p:[(x*SS,y*SS) for x,y in p]
def poly(p,c): d.polygon(S(p),fill=c)
def rect(a,b,c,r=0,o=None,w=0): d.rounded_rectangle([min(a[0],b[0])*SS,min(a[1],b[1])*SS,max(a[0],b[0])*SS,max(a[1],b[1])*SS],radius=r*SS,fill=c,outline=o,width=w*SS)
def text(xy,t,f,s,c,st=0,sc=None): d.text((xy[0]*SS,xy[1]*SS),t,font=font(f,s),fill=c,anchor='mm',stroke_width=st*SS,stroke_fill=sc)
def line(p,c,w): d.line(S(p),fill=c,width=int(w*SS))
for left in (True,False):   # yonlar: L u=20+(2.75-y)P, R u=20+(y+2.75)P ; v=v0+(1.95-z)P
    v0=20 if left else 380; U=(lambda y:20+(2.75-y)*P) if left else (lambda y:20+(y+2.75)*P); V=lambda z:v0+(1.95-z)*P
    # pastki oq qism va qora chiziq (old qanotdan orqaga ko'tariladi)
    poly([(U(2.8),V(.55)),(U(2.8),V(.95)),(U(1.2),V(.92)),(U(-.8),V(1.0)),(U(-2.8),V(1.18)),(U(-2.8),V(.55))],W)
    poly([(U(2.8),V(.95)),(U(2.8),V(1.0)),(U(1.2),V(.97)),(U(-.8),V(1.05)),(U(-2.8),V(1.23)),(U(-2.8),V(1.18)),(U(-.8),V(1.0)),(U(1.2),V(.92))],K)
    # orqa qanotda katta yozuv
    text((U(-1.72),V(1.13)),'LOKDRIFT','rbi',50,W,3,K)
    # old qanot: chaqmoq va raqam
    q=[(2.15,1.30),(1.85,1.30),(1.72,1.06),(1.86,1.06),(1.70,.84),(2.10,1.15),(1.96,1.15)]; poly([(U(y),V(z)) for y,z in q],Y)
    c=U(1.35); rect((c-55,V(1.33)),(c+55,V(1.33)+62),W,10,K,4); text((c,V(1.33)+33),'26','rbi',52,K)
    # eshik chizig'i
    a,b=sorted((U(.95),U(-.70))); line([(a,V(.78)),(a,V(1.45)),(b,V(1.45)),(b,V(.78))],(30,32,36,255),3)
# tom va kapot: u=1450+(x+1.15)*128, v=20+(2.75-y)*128
U=lambda x:1450+(x+1.15)*128; V=lambda y:20+(2.75-y)*128
for x in (-.32,.32): rect((U(x-.09),V(2.75)),(U(x+.09),V(1.05)),K)
rect((U(-.55),V(.10)),(U(.55),V(-.62)),W); text((U(0),V(-.26)),'26','rbi',70,K)
# old: u=20+(1.15-x)P, v=740+(1.95-z)P
U=lambda x:20+(1.15-x)*P; V=lambda z:740+(1.95-z)*P
rect((U(.80),V(1.12)),(U(-.80),V(.74)),K,14); text((U(0),V(1.17)),'LOKDRIFT','rbi',36,W,2,K)
# orqa: u=640+(x+1.15)P
U=lambda x:640+(x+1.15)*P; V=lambda z:740+(1.95-z)*P
for k in range(8): x=-1.0+k*.25; poly([(U(x),V(.78)),(U(x+.125),V(.78)),(U(x+.25),V(.98)),(U(x+.125),V(.98))],K if k%2 else W)
im=im.resize((2048,2048),Image.LANCZOS); r,g,b,a=im.split(); base=Image.new('RGB',im.size,(255,255,255)); base.paste(Image.merge('RGB',(r,g,b)),mask=a)
out=base.convert('RGBA'); out.putalpha(ImageChops.invert(a)); out.save(OUT+'/trophy_livery.png')
pv=Image.new('RGB',im.size,(200,18,24)); pv.paste(Image.merge('RGB',(r,g,b)),mask=a); pv.save(OUT+'/trophy_livery_prev.png')

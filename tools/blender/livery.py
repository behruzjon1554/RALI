# Bo'yoq atlasi 2048x2048. RGB = rang, A = "bo'yoq maskasi" (1 = mashina rangi bilan ko'paytiriladi)
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import sys, random
F=sys.argv[1]; OUT=sys.argv[2]
P=555.
def font(n,s): return ImageFont.truetype(f'{F}/{n}.ttf',s)
def layer(w,h): return Image.new('RGBA',(w,h),(255,255,255,0))
SS=2
def text(im,xy,t,f,s,col,anchor='mm',shear=0,stroke=0,sc=None):
    d=ImageDraw.Draw(im); d.text((xy[0]*SS,xy[1]*SS),t,font=font(f,int(s*SS)),fill=col,anchor=anchor,stroke_width=stroke*SS,stroke_fill=sc)
def poly(im,pts,col): ImageDraw.Draw(im).polygon([(x*SS,y*SS) for x,y in pts],fill=col)
def line(im,pts,col,w): ImageDraw.Draw(im).line([(x*SS,y*SS) for x,y in pts],fill=col,width=int(w*SS),joint='curve')
W=(250,250,248,255);K=(16,17,20,255);Y=(255,196,0,255);R=(212,16,20,255)
def side(left):
    w,h=2048,460; im=layer(w*SS,h*SS)
    # X: chap tomon u=(1.83-y), o'ng tomon u=(y+1.83);  yz -> px
    X=(lambda y:(1.83-y)*P) if left else (lambda y:(y+1.83)*P)
    Z=lambda z:(1.02-z)*P
    # chiziqlar (dinamik livery)
    for (z0,z1,y0,y1,c) in((.30,.40,1.05,-1.75,W),(.415,.435,.95,-1.75,K)):
        poly(im,[(X(y0),Z(z0)),(X(y1),Z(z0+.10)),(X(y1),Z(z1+.22)),(X(y0-.12),Z(z1))],c)
    poly(im,[(X(-1.02),Z(.56)),(X(-1.36),Z(1.0)),(X(-1.52),Z(1.0)),(X(-1.52),Z(.50))],W)
    for k in range(5):      # shaxmat o'tish
        for q in range(3):
            if (k+q)%2==0:
                y=-1.00-k*.055-q*.03; z=.66+q*.055+k*.004
                poly(im,[(X(y),Z(z)),(X(y-.055),Z(z)),(X(y-.085),Z(z+.055)),(X(y-.03),Z(z+.055))],K)
    # raqam taxtasi
    cx=(X(.22)+X(.60))/2-(0); cx=X(.30); cy=Z(.70)
    d=ImageDraw.Draw(im); a,b=.215*P,.165*P
    d.rounded_rectangle([(cx-a)*SS,(cy-b)*SS,(cx+a)*SS,(cy+b)*SS],radius=14*SS,fill=W,outline=K,width=5*SS)
    text(im,(cx,cy+14),'07','rbi',150,K); text(im,(cx,cy-b+17),'RALLI','ru',24,R)
    text(im,(X(-.52),Z(.76)),'LOKDRIFT','rbi',88,W); text(im,(X(-.52),Z(.655)),'STUDIO  RALLY  TEAM','ru',25,W)
    
    # eshik tirqishlari
    g=(6,6,8,255); lw=3.6
    line(im,[(X(.80),Z(1.02)),(X(.80),Z(.62)),(X(.74),Z(.40)),(X(.66),Z(.30)),(X(-.16),Z(.30)),(X(-.16),Z(1.02))],g,lw)
    line(im,[(X(-.16),Z(.30)),(X(-.72),Z(.30)),(X(-.80),Z(.50)),(X(-.88),Z(.72)),(X(-.90),Z(1.02))],g,lw)
    for y in(-.03,): 
        d.rounded_rectangle([min(X(y),X(y+.17))*SS,Z(.885)*SS,max(X(y),X(y+.17))*SS,Z(.845)*SS],radius=9*SS,fill=(28,29,32,255))
    d.ellipse([(X(-1.42)-34)*SS,(Z(.84)-34)*SS,(X(-1.42)+34)*SS,(Z(.84)+34)*SS],outline=(120,120,122,255),width=int(3*SS)) if not left else None
    return im.resize((w,h),Image.LANCZOS)
def top():  # tuval: o'ng=-x, yuqori=-y ; kapot + tom
    w,h=888,int(3.3*P); im=layer(w*SS,h*SS)
    X=lambda x:(.8-x)*P; Yy=lambda y:(y+1.45)*P
    for s in(-1,1):   # kapot ikki chizig'i
        poly(im,[(X(s*.30),Yy(1.0)),(X(s*.12),Yy(1.0)),(X(s*.10),Yy(1.85)),(X(s*.24),Yy(1.85))],K)
        poly(im,[(X(s*.34),Yy(1.0)),(X(s*.32),Yy(1.0)),(X(s*.26),Yy(1.85)),(X(s*.28),Yy(1.85))],W)
    text(im,(X(0),Yy(1.34)),'LOKDRIFT','rbi',92,W,stroke=5,sc=K)
    g=(6,6,8,255)
    line(im,[(X(-.66),Yy(1.02)),(X(-.60),Yy(1.62)),(X(-.42),Yy(1.70)),(X(.42),Yy(1.70)),(X(.60),Yy(1.62)),(X(.66),Yy(1.02))],g,3.6)
    d=ImageDraw.Draw(im)
    for s in(-1,1):
        cx,cy=X(s*.50),Yy(1.52); d.ellipse([(cx-13)*SS,(cy-13)*SS,(cx+13)*SS,(cy+13)*SS],fill=(150,152,156,255),outline=K,width=4*SS)
    poly(im,[(X(-.46),Yy(-.35)),(X(.46),Yy(-.35)),(X(.40),Yy(-1.02)),(X(-.40),Yy(-1.02))],W)
    r=Image.new('RGBA',(700*SS,360*SS),(255,255,255,0)); text(r,(350,190),'07','rbi',300,K); r=r.rotate(180)
    im.alpha_composite(r,(int(X(0)*SS-r.width/2),int(Yy(-.68)*SS-r.height/2)))
    im=im.resize((w,h),Image.LANCZOS); return im.transpose(Image.ROTATE_270)
def rear():
    w,h=480,240; im=layer(w*SS,h*SS); q=300.; X=lambda x:(x+.8)*q; Z=lambda z:(1.0-z)*q
    poly(im,[(X(-.8),Z(.50)),(X(.8),Z(.50)),(X(.8),Z(.44)),(X(-.8),Z(.44))],K)
    text(im,(X(0),Z(.86)),'LOKDRIFT','rbi',44,W)
    line(im,[(X(-.62),Z(1.0)),(X(-.58),Z(.56)),(X(.58),Z(.56)),(X(.62),Z(1.0))],(6,6,8,255),2)
    ImageDraw.Draw(im).rounded_rectangle([X(-.25)*SS,Z(.75)*SS,X(.25)*SS,Z(.63)*SS],radius=5*SS,fill=W,outline=K,width=3*SS)
    text(im,(X(0),Z(.69)),'LOKDRIFT','rb',22,K); return im.resize((w,h),Image.LANCZOS)
at=Image.new('RGBA',(2048,2048),(255,255,255,0))
at.paste(side(True),(0,0)); at.paste(side(False),(0,460)); t=top(); at.paste(t,(0,920)); at.paste(rear(),(0,1808))
# maska: stikersiz joy = bo'yoq
r,g,b,a=at.split(); from PIL import ImageChops
base=Image.new('RGB',at.size,(255,255,255)); base.paste(Image.merge('RGB',(r,g,b)),mask=a)
out=base.convert('RGBA'); out.putalpha(ImageChops.invert(a)); out.save(OUT+'/livery.png')
# oq fonli ko'rinish: preview uchun qizil
pv=Image.new('RGB',at.size,(190,6,8)); pv.paste(Image.merge('RGB',(r,g,b)),mask=a); pv.save(OUT+'/livery_prev.png')
# old oyna lentasi + shturman stikeri
bn=Image.new('RGBA',(1024,128),(0,0,0,0)); d=ImageDraw.Draw(bn); d.rectangle([0,0,1024,128],fill=(200,12,14,255)); d.text((512,64),'LOKDRIFT  STUDIO',font=font('rbi',92),fill=W,anchor='mm'); bn.save(OUT+'/banner.png')

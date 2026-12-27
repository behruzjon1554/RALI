# Har bir transport uchun bo'yoq atlasi (A=1 -> tanlangan rang) va vinil joylari (vin.json). Brend yo'q.
# Ishlatish: python fleet_livery.py <shriftlar> <chiqish papka>
from PIL import Image, ImageDraw, ImageFont, ImageChops
import sys, json, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fleet_cfg import FLEET
F=sys.argv[1]; OUT=sys.argv[2]; SS=2
W=(250,250,248,255); K=(16,17,20,255); Y=(255,196,0,255); RD=(212,16,20,255); CY=(0,170,210,255); OR=(255,110,0,255); G=(150,156,160,255)
ACC=[Y,RD,Y,CY,OR,OR,Y,W,CY,W]; PREVC=[(14,70,190),(200,18,24),(240,240,236),(20,20,24),(230,150,20),(30,120,60),(200,18,24),(90,100,60),(14,70,190),(200,18,24)]
vin={}; SP=['TEZKOR','CHAQMOQ MOY','ZARBA SHINA','QUMBO']   # o'ylab topilgan homiylar
ONLY=sys.argv[3:]
for ID,C in FLEET.items():
    im=Image.new('RGBA',(2048*SS,2048*SS),(255,255,255,0)); d=ImageDraw.Draw(im); P=C['P']; fy,ry,zb,zt,W2=C['fy'],C['ry'],C['zb'],C['zt'],C['W']/2; ZT=zt+.15; RG=C['reg']; st=C['style']; A=ACC[st]
    S=lambda p:[(x*SS,y*SS) for x,y in p]
    def poly(p,c): d.polygon(S(p),fill=c)
    def rect(a,b,c,r=0,o=None,w=0): d.rounded_rectangle([min(a[0],b[0])*SS,min(a[1],b[1])*SS,max(a[0],b[0])*SS,max(a[1],b[1])*SS],radius=r*SS,fill=c,outline=o,width=int(w*SS))
    def text(xy,t,s,c,stw=0,sc=None,f='rbi'): d.text((xy[0]*SS,xy[1]*SS),t,font=ImageFont.truetype(f'{F}/{f}.ttf',int(s*SS)),fill=c,anchor='mm',stroke_width=int(stw*SS),stroke_fill=sc)
    zwb=C['zw']-.03; d0,d1=C['door']; yc=(d0+d1)/2; vw=int(.86*P); vh=int(vw/5.33); R=[]; big=C['R']>.36; zl=zb if not big else zb-.02
    for left in (True,False):
        U=(lambda y:RG['L'][0]+(fy-y)*P) if left else (lambda y:RG['Rr'][0]+(y-ry)*P); v0=RG['L'][1] if left else RG['Rr'][1]; V=lambda z:v0+(ZT-z)*P; H=zwb-zl
        a=st%5; Z=lambda f:V(zl+f*H)
        if a==0:   # pastdan ko'tariluvchi to'lqin
            poly([(U(fy+.1),Z(-.4)),(U(fy+.1),Z(.10)),(U(.6),Z(.20)),(U(-.5),Z(.42)),(U(ry-.1),Z(1.0)),(U(ry-.1),Z(-.4))],W); poly([(U(fy+.1),Z(.10)),(U(fy+.1),Z(.17)),(U(.6),Z(.27)),(U(-.5),Z(.49)),(U(ry-.1),Z(1.10)),(U(ry-.1),Z(1.0)),(U(-.5),Z(.42)),(U(.6),Z(.20))],K)
        elif a==1: # klassik tasmalar
            rect((U(fy+.1),Z(.92)),(U(ry-.1),Z(.80)),A); rect((U(fy+.1),Z(.76)),(U(ry-.1),Z(.71)),K); rect((U(fy+.1),Z(.10)),(U(ry-.1),Z(-.3)),K)
        elif a==2: # qiya uch rang
            for k,c in enumerate((K,A,W)): y0=d0-.05-k*.17; poly([(U(y0),Z(-.3)),(U(y0-.12),Z(-.3)),(U(y0-.62),Z(1.6)),(U(y0-.50),Z(1.6))],c)
        elif a==3: # orqa yarmi qora
            poly([(U(d0-.42),V(zt+.2)),(U(d0+.18),Z(-.4)),(U(ry-.2),Z(-.4)),(U(ry-.2),V(zt+.2))],K); poly([(U(d0-.42),V(zt+.2)),(U(d0-.32),V(zt+.2)),(U(d0+.28),Z(-.4)),(U(d0+.18),Z(-.4))],A)
        else:      # Dakar: oq past, shaxmat
            rect((U(fy+.1),Z(.26)),(U(ry-.1),Z(-.5)),W); rect((U(fy+.1),Z(.31)),(U(ry-.1),Z(.26)),K)
            for k in range(12):
                for r_ in range(2):
                    if (k+r_)%2==0: y=d0-.02-k*.055; rect((U(y),Z(.40)-.055*P*r_),(U(y-.055),Z(.40)-.055*P*(r_+1)),K)
        nh=min(.27,H*.46)*P; cx=U(yc); cy=Z(.97)-(-nh/2); rect((cx-nh*.78,cy-nh/2),(cx+nh*.78,cy+nh/2),W,7,K,3); text((cx,cy),C['num'],nh*.80,K)
        vy=cy+nh/2+vh*.62; R.append([int(cx-vw/2),int(vy-vh/2),vw,vh])
        zf=C['zsF'](C['hz'])-(.075 if big else .065); text((U(C['hz']),V(zf)),SP[st%4],.058*P,W if a!=4 else K,1.2,K if a!=4 else W,'rb'); text((cx,V(zl+.05*H+(.02 if a in(0,4) else .06))),SP[(st+1)%4]+'  ·  '+SP[(st+2)%4],.046*P,K if a in(0,4) else W,0,None,'rb')
        yq=-C['hz']-(0 if not big else .05); zq=C['zsF'](yq)-(.075 if big else .07); ID!='ssv' and text((U(yq),V(zq)),'LOKDRIFT',(.125 if big else .095)*P,W,2,K)
    # old / orqa / tepa
    UF=lambda x:RG['F'][0]+(W2-x)*P; VF=lambda z:RG['F'][1]+(ZT-z)*P; UB=lambda x:RG['Bk'][0]+(x+W2)*P; VB=lambda z:RG['Bk'][1]+(ZT-z)*P
    pass
    zbv=C['zsF'](ry+.15)-.10
    R.append([int(UB(-.5)),int(VB(zbv)-vh/2),vw,vh]); pass
    UT=lambda x:RG['T'][0]+(x+W2)*P/2; VT=lambda y:RG['T'][1]+(fy-y)*P/2
    if ID=='mini': rect((UT(-W2),VT(.52)),(UT(W2),VT(ry+.42)),W)
    if st%5 in (0,2,3): 
        for x in (-.30,.18): rect((UT(x),VT(fy+.1)),(UT(x+.12),VT(ry-.1)),K if st%5==0 else A if st%5==2 else W)
    rect((UT(-.34),VT(.02)),(UT(.34),VT(-.50)),W); text((UT(0),VT(-.24)),C['num'],.24*P,K)
    vin[ID]=R
    im=im.resize((2048,2048),Image.LANCZOS); r,g,b,a=im.split(); base=Image.new('RGB',im.size,(255,255,255)); base.paste(Image.merge('RGB',(r,g,b)),mask=a)
    out=base.convert('RGBA'); out.putalpha(ImageChops.invert(a)); out.save(f'{OUT}/{ID}_livery.png')
    pv=Image.new('RGB',im.size,PREVC[st]); pv.paste(Image.merge('RGB',(r,g,b)),mask=a); pv.save(f'{OUT}/{ID}_livery_prev.png')
json.dump(vin,open(f'{OUT}/vin.json','w'))
print(json.dumps(vin)[:300])

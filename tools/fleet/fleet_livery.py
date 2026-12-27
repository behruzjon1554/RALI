# Har bir transport uchun bo'yoq atlasi (A=1 -> tanlangan rang) va vinil joylari (vin.json). Brend yo'q.
# Ishlatish: python fleet_livery.py <shriftlar> <chiqish papka>
from PIL import Image, ImageDraw, ImageFont, ImageChops
import sys, json, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fleet_cfg import FLEET
F=sys.argv[1]; OUT=sys.argv[2]; SS=2
W=(250,250,248,255); K=(16,17,20,255); Y=(255,196,0,255); RD=(212,16,20,255); CY=(0,170,210,255); OR=(255,110,0,255); G=(150,156,160,255)
ACC=[Y,RD,Y,CY,OR,OR,Y,W,CY,W]; PREVC=[(14,70,190),(200,18,24),(240,240,236),(20,20,24),(230,150,20),(30,120,60),(200,18,24),(90,100,60),(14,70,190),(200,18,24)]
vin={}
for ID,C in FLEET.items():
    im=Image.new('RGBA',(2048*SS,2048*SS),(255,255,255,0)); d=ImageDraw.Draw(im); P=C['P']; fy,ry,zb,zt,W2=C['fy'],C['ry'],C['zb'],C['zt'],C['W']/2; ZT=zt+.15; RG=C['reg']; st=C['style']; A=ACC[st]
    S=lambda p:[(x*SS,y*SS) for x,y in p]
    def poly(p,c): d.polygon(S(p),fill=c)
    def rect(a,b,c,r=0,o=None,w=0): d.rounded_rectangle([min(a[0],b[0])*SS,min(a[1],b[1])*SS,max(a[0],b[0])*SS,max(a[1],b[1])*SS],radius=r*SS,fill=c,outline=o,width=int(w*SS))
    def text(xy,t,s,c,stw=0,sc=None,f='rbi'): d.text((xy[0]*SS,xy[1]*SS),t,font=ImageFont.truetype(f'{F}/{f}.ttf',int(s*SS)),fill=c,anchor='mm',stroke_width=int(stw*SS),stroke_fill=sc)
    side=[c for c,s in C['win'] if s[0]>1.8]; zwb=min((c[2]-s[2]/2 for c,s in C['win'] if s[0]>1.8),default=.95); yc=C.get('door',.05); zc=(zb+.10+zwb)/2+.02
    vw=int(1.0*P); vh=int(vw/5.33); R=[]
    for left in (True,False):
        U=(lambda y:RG['L'][0]+(fy-y)*P) if left else (lambda y:RG['Rr'][0]+(y-ry)*P); v0=RG['L'][1] if left else RG['Rr'][1]; V=lambda z:v0+(ZT-z)*P
        a=st%5
        if a==0:   # pastdan ko'tariluvchi oq to'lqin
            poly([(U(fy+.1),V(zb-.1)),(U(fy+.1),V(zb+.28)),(U(.4),V(zb+.24)),(U(ry-.1),V(zb+.55)),(U(ry-.1),V(zb-.1))],W); poly([(U(fy+.1),V(zb+.28)),(U(fy+.1),V(zb+.32)),(U(.4),V(zb+.28)),(U(ry-.1),V(zb+.60)),(U(ry-.1),V(zb+.55)),(U(.4),V(zb+.24))],K)
        elif a==1: # klassik: belbog' bo'ylab oq tasma va ikki chiziq
            rect((U(fy+.1),V(zwb-.04)),(U(ry-.1),V(zwb-.16)),W); rect((U(fy+.1),V(zwb-.19)),(U(ry-.1),V(zwb-.22)),A); rect((U(fy+.1),V(zb+.18)),(U(ry-.1),V(zb+.13)),A)
        elif a==2: # oldinda uch rangli qiya chiziqlar
            for k,c in enumerate((K,A,W)): y0=fy-.25-k*.20; poly([(U(y0),V(zb-.1)),(U(y0-.14),V(zb-.1)),(U(y0-.55),V(zt+.1)),(U(y0-.41),V(zt+.1))],c)
        elif a==3: # orqa yarmi qora, qiya ajratgich
            poly([(U(-.2),V(zt+.2)),(U(.55),V(zb-.1)),(U(ry-.2),V(zb-.1)),(U(ry-.2),V(zt+.2))],K); poly([(U(-.2),V(zt+.2)),(U(-.05),V(zt+.2)),(U(.70),V(zb-.1)),(U(.55),V(zb-.1))],A)
        else:      # Dakar: oq pastki qism, shaxmat
            rect((U(fy+.1),V(zb+.32)),(U(ry-.1),V(zb-.1)),W)
            for k in range(14):
                for r in range(2):
                    if (k+r)%2==0: y=ry+1.4-k*.07; rect((U(y),V(zb+.40+r*.07)),(U(y-.07),V(zb+.33+r*.07)),K)
        # raqam taxtasi old qanotda, yozuv orqa yonda
        bh=min(.24,zwb-.04-(2*C['R']+.12)); c=U(fy-.62)
        if bh>.12: rect((c-.21*P,V(zwb-.02)),(c+.21*P,V(zwb-.02)+bh*P),W,8,K,3); text((c,V(zwb-.02)+bh*P/2+.01*P),C['num'],bh*.78*P,K)
        text((U(ry+.95),V(zwb-.06)+.10*P),'LOKDRIFT',.17*P,W,2,K)
        if not left or True:
            u0=U(yc+.5) if left else RG['Rr'][0]+(yc-.5-ry)*P; R.append([int(u0),int(V(zc)-vh/2),vw,vh])
    # old / orqa / tepa
    UF=lambda x:RG['F'][0]+(W2-x)*P; VF=lambda z:RG['F'][1]+(ZT-z)*P; UB=lambda x:RG['Bk'][0]+(x+W2)*P; VB=lambda z:RG['Bk'][1]+(ZT-z)*P
    text((UF(0),VF(zb+(zt-zb)*.32)),'LOKDRIFT',.13*P,W,2,K)
    rz=max(z for y,z in C['prof'] if y<=ry+.15); zbv=zb+(rz-zb)*.48
    R.append([int(UB(-.5)),int(VB(zbv)-vh/2),vw,vh]); text((UB(0),VB(zb+.10)),C['num'],.14*P,W,2,K)
    UT=lambda x:RG['T'][0]+(x+W2)*P/2; VT=lambda y:RG['T'][1]+(fy-y)*P/2
    if C.get('extra') and 'whiteroof' in C['extra']: rect((UT(-W2),VT(.6)),(UT(W2),VT(ry+.3)),W)
    if st%5 in (0,2,3): 
        for x in (-.28,.16): rect((UT(x),VT(fy+.1)),(UT(x+.12),VT(ry-.1)),A if st%5==2 else W)
    rect((UT(-.42),VT(.25)),(UT(.42),VT(-.55)),W); text((UT(0),VT(-.15)),C['num'],.30*P,K)
    vin[ID]=R
    im=im.resize((2048,2048),Image.LANCZOS); r,g,b,a=im.split(); base=Image.new('RGB',im.size,(255,255,255)); base.paste(Image.merge('RGB',(r,g,b)),mask=a)
    out=base.convert('RGBA'); out.putalpha(ImageChops.invert(a)); out.save(f'{OUT}/{ID}_livery.png')
    pv=Image.new('RGB',im.size,PREVC[st]); pv.paste(Image.merge('RGB',(r,g,b)),mask=a); pv.save(f'{OUT}/{ID}_livery_prev.png')
json.dump(vin,open(f'{OUT}/vin.json','w'))
print(json.dumps(vin)[:300])

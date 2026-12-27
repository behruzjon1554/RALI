# Garajdagi qo'shimcha ralli transportlari: bitta joyda shakl, g'ildirak, salon, fizika va bo'yoq sozlamalari.
# Koordinatalar Blender: x o'ng, y old, z yuqori; kelib chiqish = yer, g'ildirak bazasining o'rtasi.
# Bu fayl fleet.py (Blender), fleet_livery.py (PIL) va gen_js.py (src/fleet.js) uchun umumiy.
def B(c,s): return (c,s)   # kesuvchi quti: markaz, o'lcham
FLEET = {
 'wrc': dict(name=('WRC xetchbek','WRC-хэтчбек','WRC hatch'), price=900, style=0, num='11',
   prof=[(-2.0,.30),(1.95,.30),(2.05,.45),(2.05,.62),(1.75,.82),(1.05,.98),(.30,1.46),(-1.35,1.48),(-1.95,1.20),(-2.02,.60)], hw=.90, tt=.10, nt=.10,
   R=.33, ww=.25, hx=.80, hz=1.27, flare=.13, tread='rally', rim=(.85,.85,.82), O=(0,0), cut=-.72,
   win=[B((0,.66,1.22),(1.44,.95,.42)),B((0,-.50,1.21),(2.2,1.45,.36)),B((0,-1.70,1.30),(1.10,.60,.26))], ws=((1.05,.98),(.30,1.46)),
   extra=['wing','scoop','splitter','mudflap'], phys=dict(mass=1190,power=121000,fmax=6200,drag=.47,agil=1.04,mu=1.03,sink=1.0,rest=.36,kS=34000,cS=3000,steer=.64,top=226,trav=1)),
 'sedan': dict(name=('Klassik sedan','Классический седан','Classic sedan'), price=400, style=1, num='04',
   prof=[(-2.25,.30),(2.20,.30),(2.28,.45),(2.28,.70),(2.15,.82),(1.10,.92),(.30,1.42),(-1.10,1.44),(-1.70,1.00),(-2.20,.95),(-2.28,.85),(-2.28,.45)], hw=.86, tt=.07, nt=.05,
   R=.31, ww=.22, hx=.74, hz=1.30, flare=.06, tread='rally', rim=(.80,.62,.10), O=(0,0), cut=-.72,
   win=[B((0,.70,1.17),(1.40,.90,.42)),B((0,-.38,1.20),(2.2,1.30,.36)),B((0,-1.40,1.20),(1.30,.55,.28))], ws=((1.10,.92),(.30,1.42)),
   extra=['lip','mudflap','lights4'], phys=dict(mass=1150,power=98000,fmax=5600,drag=.47,agil=.98,mu=.98,sink=1.0,rest=.37,kS=30000,cS=2800,steer=.62,top=200,trav=1)),
 'coupe': dict(name=('Group B kupe','Купе Group B','Group B coupe'), price=1800, style=2, num='01',
   prof=[(-1.95,.18),(1.90,.18),(2.00,.32),(1.98,.50),(1.60,.70),(.95,.88),(.25,1.33),(-.55,1.33),(-1.95,.98),(-2.00,.40)], hw=.92, tt=.16, nt=.16,
   R=.31, ww=.26, hx=.80, hz=1.18, flare=.12, tread='rally', rim=(.92,.92,.90), O=(0,-.10), cut=-.72,
   win=[B((0,.60,1.10),(1.45,.95,.40)),B((0,-.15,1.11),(2.2,.75,.32))], ws=((.95,.88),(.25,1.33)),
   extra=['wingbig','louver','mudflap'], phys=dict(mass=1080,power=128000,fmax=6000,drag=.45,agil=1.02,mu=.99,sink=1.05,rest=.34,kS=33000,cS=2900,steer=.62,top=232,trav=.9)),
 'rallycross': dict(name=('Rallikross','Раллийкросс','Rallycross'), price=2200, style=3, num='77',
   prof=[(-2.05,.28),(2.00,.28),(2.10,.42),(2.10,.60),(1.80,.80),(1.05,.96),(.28,1.44),(-1.35,1.46),(-2.00,1.18),(-2.08,.56)], hw=.96, tt=.12, nt=.10,
   R=.33, ww=.27, hx=.84, hz=1.27, flare=.16, tread='rally', rim=(.10,.10,.11), O=(0,0), cut=-.72,
   win=[B((0,.64,1.21),(1.48,.95,.42)),B((0,-.50,1.20),(2.3,1.45,.36)),B((0,-1.74,1.28),(1.10,.60,.24))], ws=((1.05,.96),(.28,1.44)),
   extra=['wingbig','scoop','splitter','mudflap'], phys=dict(mass=1180,power=150000,fmax=7600,drag=.52,agil=1.06,mu=1.04,sink=1.0,rest=.35,kS=35000,cS=3100,steer=.65,top=238,trav=1)),
 'raid': dict(name=('Dakar prototip','Прототип Дакар','Dakar prototype'), price=2000, style=4, num='30',
   prof=[(-2.35,.62),(2.35,.62),(2.48,.78),(2.48,1.02),(2.20,1.18),(1.10,1.30),(.40,1.86),(-.55,1.88),(-.62,1.80),(-.62,1.30),(-2.30,1.25),(-2.38,1.05)], hw=1.0, tt=.12, nt=.10,
   R=.44, ww=.32, hx=.92, hz=1.45, flare=.16, tread='lug', rim=(.12,.12,.13), O=(0,.40), cut=-.66,
   win=[B((0,.76,1.58),(1.60,.95,.52)),B((0,-.02,1.58),(2.4,.86,.42)),B((0,-.62,1.62),(1.1,.22,.30))], ws=((1.10,1.30),(.40,1.86)),
   extra=['spare2','scoop','lightpod','mudflap','sump'], phys=dict(mass=1900,power=196000,fmax=10000,drag=.82,agil=.95,mu=.96,sink=.42,sandGrip=1.06,rest=.48,kS=40000,cS=4400,steer=.58,top=205,trav=1.8)),
 'buggy': dict(name=('Dakar bagi','Багги Дакар','Dakar buggy'), price=1500, style=5, num='22',
   prof=[(-2.10,.48),(2.25,.48),(2.32,.66),(2.20,.86),(.95,1.05),(.25,1.62),(-.60,1.64),(-1.00,1.25),(-2.05,1.05),(-2.12,.78)], hw=.98, tt=.14, nt=.18,
   R=.46, ww=.32, hx=.95, hz=1.55, flare=.10, tread='lug', rim=(.85,.40,.05), O=(0,.20), cut=-.72,
   win=[B((0,.60,1.35),(1.50,.85,.46)),B((0,-.18,1.36),(2.4,.75,.44))], ws=((.95,1.05),(.25,1.62)),
   extra=['rearcage','spare1','scoop','sump'], phys=dict(mass=1650,power=178000,fmax=9200,drag=.78,agil=1.0,mu=.97,sink=.36,sandGrip=1.07,rest=.50,kS=36000,cS=4100,steer=.60,top=208,trav=1.9)),
 'ssv': dict(name=('SSV (ochiq)','SSV (открытый)','SSV (open)'), price=600, style=6, num='48',
   prof=[(-1.60,.42),(1.70,.42),(1.78,.58),(1.60,.80),(.75,.92),(.65,.96),(-.70,.96),(-1.10,.92),(-1.60,.86)], hw=.86, tt=.04, nt=.14,
   R=.40, ww=.28, hx=.80, hz=1.20, flare=.08, tread='lug', rim=(.15,.15,.16), O=(0,.15), cut=-.72, open=True,
   win=[], ws=None, extra=['cage','roof','spare1','sump'], phys=dict(mass=880,power=72000,fmax=4300,drag=.62,agil=1.08,mu=.98,sink=.55,sandGrip=1.04,rest=.44,kS=21000,cS=2300,steer=.64,top=152,trav=1.7)),
 'jeep': dict(name=('Klassik 4x4','Классический 4x4','Classic 4x4'), price=500, style=7, num='08',
   prof=[(-1.95,.42),(1.90,.42),(1.98,.55),(1.98,.88),(1.90,.98),(1.05,1.05),(.55,1.62),(-1.85,1.64),(-1.95,1.55)], hw=.88, tt=.04, nt=.03,
   R=.38, ww=.27, hx=.76, hz=1.15, flare=.05, tread='lug', rim=(.78,.78,.76), O=(0,.18), cut=-.72,
   win=[B((0,.82,1.34),(1.45,.62,.48)),B((0,.15,1.34),(2.2,.62,.42)),B((0,-1.05,1.34),(2.2,1.30,.40)),B((0,-1.95,1.34),(1.20,.30,.34))], ws=((1.05,1.05),(.55,1.62)),
   extra=['spareback','roofrack','bullbar','snorkel','mudflap'], phys=dict(mass=1480,power=104000,fmax=7400,drag=.66,agil=.94,mu=.95,sink=.55,sandGrip=1.04,rest=.44,kS=33000,cS=3600,steer=.58,top=168,trav=1.5)),
 'estate': dict(name=('Ralli universal','Раллийный универсал','Rally estate'), price=700, style=8, num='19',
   prof=[(-2.30,.30),(2.20,.30),(2.28,.45),(2.28,.70),(2.12,.82),(1.10,.92),(.30,1.42),(-1.95,1.42),(-2.30,1.15),(-2.32,.50)], hw=.87, tt=.07, nt=.06,
   R=.32, ww=.23, hx=.75, hz=1.33, flare=.07, tread='rally', rim=(.85,.85,.82), O=(0,0), cut=-.72,
   win=[B((0,.70,1.17),(1.40,.90,.42)),B((0,-.10,1.19),(2.2,.75,.36)),B((0,-1.20,1.19),(2.2,1.25,.34)),B((0,-2.30,1.21),(1.20,.30,.26))], ws=((1.10,.92),(.30,1.42)),
   extra=['roofrack','mudflap','lights4'], phys=dict(mass=1230,power=108000,fmax=5900,drag=.50,agil=.97,mu=.99,sink=1.0,rest=.37,kS=31000,cS=2900,steer=.62,top=204,trav=1.05)),
 'mini': dict(name=('Klassik mini','Классический мини','Classic mini'), price=300, style=9, num='37',
   prof=[(-1.50,.28),(1.50,.28),(1.58,.42),(1.58,.66),(1.40,.78),(.85,.86),(.45,1.40),(-1.38,1.42),(-1.52,1.30),(-1.55,.50)], hw=.82, tt=.07, nt=.09,
   R=.27, ww=.20, hx=.66, hz=1.02, flare=.09, tread='rally', rim=(.88,.88,.86), O=(-.15,0), cut=-.72,
   win=[B((0,.62,1.13),(1.35,.60,.46)),B((0,-.45,1.17),(2.2,1.70,.38)),B((0,-1.54,1.17),(1.15,.30,.28))], ws=((.85,.86),(.45,1.40)),
   extra=['lights4','mudflap','whiteroof'], phys=dict(mass=760,power=64000,fmax=3900,drag=.42,agil=1.10,mu=1.02,sink=1.1,rest=.32,kS=22000,cS=2100,steer=.66,top=178,trav=.85)),
}
NAMES={'wrc':'Lokdrift WR1','sedan':'Lokdrift Classic','coupe':'Lokdrift B87','rallycross':'Lokdrift RX','raid':'Lokdrift Raid','buggy':'Lokdrift Dune','ssv':'Lokdrift SSV','jeep':'Lokdrift Trail','estate':'Lokdrift Touring','mini':'Lokdrift Micro'}
from shapes import SH
from details import D
FLEET['trophy']=dict(name=('','',''),price=0,style=0,num='26',tread='lug',phys={},manual=True)
from sculpt_curve import curve
for k,c in FLEET.items():   # yangi shakllar: shapes.py (yuza) + details.py (detallar)
    for q in ('prof','win','ws','tt','nt','extra','flare','cut','open'): c.pop(q,None)
    h=SH[k]; c.update({q:h[q] for q in ('fy','ry','hw','hx','hz','R','ww','O','cut')}); c['rim']=D[k]['rim']; c['open']=bool(h.get('nocab'))
    if k in NAMES: c['name']=(NAMES[k],)*3
    b=max(h['fF']['b'],h['fR']['b'])*.8; c['flare']=round(b,3); c['zb']=min(v for y,v in h['zb']); c['zt']=max(v for y,v in (h['zc'] if c['open'] else h['roof']))
    c['ws']=((h['A'],curve(h['zc'])(h['A'])),(h['Bt'],c['zt'])); c['zw']=curve(h['zs'])(.1); c['zsF']=curve(h['zs']); c['door']=D[k]['door']
    L=c['fy']-c['ry']+.1; H=c['zt']-c['zb']+.25; W=2*(c['hw']+b+.06); P=min(256,int(1400/L),int(330/H)); c['P']=P; c['L']=L; c['H']=H; c['W']=W
    c['reg']=dict(L=(20,20),Rr=(20,40+int(H*P)),F=(20,60+2*int(H*P)),Bk=(40+int(W*P),60+2*int(H*P)),T=(1450,20))

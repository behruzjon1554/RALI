# fleet_cfg.py + vin.json -> src/fleet.js (o'yin uchun ko'rinish va fizika ma'lumotlari)
import sys, json, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fleet_cfg import FLEET
vin=json.load(open(sys.argv[1])); OUT=sys.argv[2]; o={}
T=None
for k,C in FLEET.items():
    sm=[round(C['zsF'](C['hz'])-.10,3),round(C['zsF'](-C['hz'])-.10,3)]
    if k=='trophy': T=dict(vin=vin[k],hx=C['hx'],hz=C['hz'],R=C['R'],L=round(C['L'],3),hw=C['hw'],O=[0,C['O'][1],-C['O'][0]],sm=[1.16,1.62]); continue
    ws=C['ws']; o[k]=dict(name=dict(zip(('uz','ru','en'),C['name'])), price=C['price'], hw=C['hw'], flare=C['flare'], L=round(C['L'],3), fy=C['fy'], ry=C['ry'], zb=C['zb'], zt=C['zt'], R=C['R'], hx=C['hx'], hz=C['hz'],
        O=[0,C['O'][1],-C['O'][0]], vin=vin[k], ws=ws, sm=sm, open=bool(C.get('open')), phys=C['phys'])
open(OUT,'w').write('// tools/fleet/gen_js.py yaratgan: qo\'shimcha garaj transportlari (o\'lcham, salon siljishi, vinil joylari, fizika)\nexport const FLEET_DATA = '+json.dumps(o,separators=(',',':'))+';\nexport const TROPHY_DATA = '+json.dumps(T,separators=(',',':'))+';\n')
print('ok',len(o))

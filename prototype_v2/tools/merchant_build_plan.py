# -*- coding: utf-8 -*-
from pathlib import Path
import json,hashlib
from PIL import Image,ImageDraw,ImageFont
r=Path(__file__).resolve().parents[1]
j=json.loads((r/'docs/facility_survey_v0440.json').read_text(encoding='utf8'))
p=j['shop_site'];a=p['area'];types=p['types'];rows={v['z']:v['row'] for v in p['rows']}
old=json.loads((r/'docs/map_survey_v0410.json').read_text(encoding='utf8'))['west'];oa=old['area'];orows={v['z']:v['row'] for v in old['rows']}
def actual(c):
 x,y,z=c
 if a['x0']<=x<=a['x1'] and z in rows and y in a['ys']:return types[rows[z][x-a['x0']][a['ys'].index(y)]]
 if oa['x0']<=x<=oa['x1'] and z in orows and y in oa['ys']:return old['types'][orows[z][x-oa['x0']][oa['ys'].index(y)]]
 raise ValueError(c)
N='lanternmap:';AIR='minecraft:air';edits={}
def put(x,y,z,name):
 c=x,y,z;v=N+name if ':' not in name else name
 before=actual(c);assert before in ('minecraft:air',N+'ground',N+'path'),(c,before)
 edits[c]=v
# Site revised after actual occupied r4 predator habitat discovered. Use safe inner street.
for x in range(-11,-1):
 for z in range(-22,-16):put(x,70,z,'path' if -11<x<-2 and -22<z<-17 else 'stone')
for x in range(-11,-1):
 for z in range(-22,-16):
  if x not in (-11,-2) and z not in (-22,-17):continue
  entry=x==-2 and z in (-20,-19)
  corner=x in (-11,-2) and z in (-22,-17)
  for y in range(71,75):
   if entry and y<=72:continue
   if corner or y==74 or entry:kind='beam'
   elif y==71:kind='stone'
   elif y in (72,73) and ((x==-2 and z in (-21,-18)) or (z in (-22,-17) and x in (-9,-4))):kind='glass'
   else:kind='plaster'
   put(x,y,z,kind)
# Shop and staff rooms have independent functional zones with two-block staff aisle.
for z in range(-21,-17):
 if z in (-20,-19):
  put(-7,74,z,'beam');continue
 for y in range(71,75):put(-7,y,z,'beam' if y==74 else 'plaster')
for x in range(-11,-1):
 for z in range(-22,-16):
  h=75 if z==-17 else 75+min(3,min(x+11,-2-x)) # existing inn eave at y76 on south edge, do not touch
  for y in range(75,h+1):put(x,y,z,'roof')
furniture={
 (-5,-20):'market_counter',(-5,-21):'market_display',(-3,-21):'market_display',(-4,-21):'market_display',(-3,-18):'market_display',(-4,-18):'home_stool',
 (-10,-21):'home_cupboard',(-9,-21):'home_cupboard',(-10,-20):'home_cargo_shelf',(-10,-18):'home_stool',(-9,-18):'home_dining_table',(-8,-18):'home_wash_basin'}
for (x,z),v in furniture.items():put(x,71,z,v)
for x,z in [(-6,-21),(-8,-21),(-6,-18),(-8,-19)]:put(x,73,z,'lamp')
# Street-facing awning and overhead sign; main street ground and head-height cells unchanged.
for z in (-21,-20,-19,-18):put(-1,75,z,'market_awning')
put(-1,73,-20,'market_sign')
for z in (-20,-19):
 for y in (71,72):put(-2,y,z,'shop_door')
guards=set(edits)
for x in range(-11,-1):
 for z in range(-22,-16):
  for y in range(70,79):guards.add((x,y,z))
for z in (-20,-19):
 for x in (-1,0,1):
  for y in (70,71,72):guards.add((x,y,z))
for c in sorted(guards):actual(c)
# Deterministic building edits: floor then rising levels. Existing cells guarded even if no write.
cells=[{'x':x,'y':y,'z':z,'before':actual((x,y,z)),'after':edits.get((x,y,z),actual((x,y,z)))} for x,y,z in sorted(guards,key=lambda q:(q[1],q[2],q[0]))]
assert all(v['before'] in (AIR,N+'ground',N+'path') or (v['z']==-17 and v['y']==76 and v['before']==v['after'] and v['before'] in (N+'beam',N+'roof')) for v in cells)
compact=json.dumps(cells,ensure_ascii=False,separators=(',',':'));digest=hashlib.sha256(compact.encode()).hexdigest()
(r/'docs/shop_floorplan_v0450.json').write_text(json.dumps({'site':[-11,-2,-22,-17], 'counter':[-5,71,-20], 'keeper':[-5.5,71,-19.5], 'staffStock':[-8.5,71,-19.5], 'door':[-2,-20,-19], 'cells':cells,'digest':digest},ensure_ascii=False,indent=2),encoding='utf8')
(r/'behavior_pack/scripts/merchant_build_plan.js').write_text('export const MERCHANT_BUILD_PLAN=Object.freeze('+compact+');\nexport const MERCHANT_BUILD_DIGEST="'+digest+'";\n',encoding='utf8')
# Engineering drawing in actual one-block grid; original design, not a copy of any referenced building.
im=Image.new('RGB',(1420,1000),'#f5f3ec');d=ImageDraw.Draw(im);font=r'C:\Windows\Fonts\YuGothM.ttc'
def txt(x,y,s,k=27,c='#253340'):d.text((x,y),s,font=ImageFont.truetype(font,k),fill=c)
txt(52,32,'灯のない地図  |  共同商店・平面計画',42);txt(55,92,'測量済みの安全な北街区  10×6ブロック   |   東が入口・既存道につなぐ',25)
ox,oy,sz=100,180,80
def box(x,z):return ox+(x+11)*sz,oy+(z+22)*sz,ox+(x+12)*sz,oy+(z+23)*sz
colors={'beam':'#65492d','stone':'#727e85','plaster':'#b8b0a3','glass':'#74a2ae','market_counter':'#bc863d','market_display':'#f0bf77','home_cupboard':'#8f7960','home_cargo_shelf':'#8f7960','home_dining_table':'#89b8a1','home_stool':'#af9ecd','home_wash_basin':'#b3d5db'}
for x in range(-11,-1):
 for z in range(-22,-16):
  typ=edits.get((x,71,z),'').split(':')[-1]
  color=colors.get(typ,'#d6e7ed' if x<=-8 else '#f9e5af')
  if x==-7 and z in (-20,-19):color='#d0e4c5'
  if x==-2 and z in (-20,-19):color='#d0e4c5' # opening, sliding doors
  d.rectangle(box(x,z),fill=color,outline='#c2c1b9',width=1)
  if (x,z) in furniture:
   label={'market_counter':'受付','market_display':'商品','home_cupboard':'収納','home_cargo_shelf':'資材','home_stool':'椅子','home_dining_table':'机','home_wash_basin':'水場'}[typ]
   b=box(x,z);txt(b[0]+8,b[1]+22,label,23)
for x in range(-11,-1):txt(box(x,-22)[0]+15,oy-34,str(x),21)
for z in range(-22,-16):txt(50,box(-11,z)[1]+22,str(z),20)
def dot(x,z,label,c):
 b=box(x,z);d.ellipse((b[0]+18,b[1]+18,b[0]+62,b[1]+62),fill=c);txt(b[0]+7,b[1]+59,label,17)
dot(-6,-20,'店員','#436f65');dot(-9,-20,'補充','#436f65')
def line(points,c,w=6):d.line([(box(x,z)[0]+40,box(x,z)[1]+40) for x,z in points],fill=c,width=w)
line([(-2,-19),(-3,-19),(-4,-19),(-4,-20)],'#256eac')
line([(-6,-20),(-6,-19),(-7,-19),(-8,-19),(-9,-19),(-9,-20)],'#578c55')
txt(940,205,'売り場',34);txt(940,250,'陳列棚・受付・待ち椅子',25);txt(940,320,'バックヤード',34);txt(940,365,'荷物保管・休憩・水場',25)
txt(940,430,'青：来客動線',27,'#256eac');txt(940,475,'緑：店員補充動線',27,'#578c55');txt(940,550,'入口は東側の自動扉2マス',26);txt(940,590,'既存の街道へ接続',26)
txt(100,870,'屋外の従来市場は物流（既存の在庫・取引記録を移さない）。新設店は同じ台帳で営業。',25);txt(100,910,'※計画図：実際の施工・住民とプレイヤーの歩行検証は次の段階。',24)
im.save(r/'docs/shop_floorplan_v0450.png')
print('PLAN',len(cells),'guards',sum(c['before']!=c['after'] for c in cells),'edits',digest)

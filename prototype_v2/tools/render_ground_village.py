# -*- coding: utf-8 -*-
from pathlib import Path
import json,os
from PIL import Image,ImageDraw,ImageFont
r=Path(__file__).resolve().parents[1]
p=json.loads((r/'behavior_pack/scripts/ground_village_plan.js').read_text(encoding='utf8').split('GROUND_VILLAGE=',1)[1].split(';\n',1)[0])
cell={}
for a,y,z,b,Y,Z,t in p['volumes']:
 for x in range(a,b+1):
  for yy in range(y,Y+1):
   for zz in range(z,Z+1):cell[x,yy,zz]=t.split(':')[-1]
fonts=[os.environ.get('LANTERNMAP_JP_FONT'),r'C:\Windows\Fonts\YuGothM.ttc','/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']
fontpath=next((v for v in fonts if v and Path(v).is_file()),None)
if not fontpath:raise SystemExit('Set LANTERNMAP_JP_FONT to an installed Japanese font.')
font=ImageFont.truetype(fontpath,17);sm=ImageFont.truetype(fontpath,13)
tile=31;im=Image.new('RGB',(1100,600),(239,230,211));d=ImageDraw.Draw(im)
colors={'plaster':(190,173,141),'beam':(102,72,48),'glass':(108,160,178),'shop_door':(161,112,66),'bed':(82,96,151),'bed_foot':(112,126,177),'home_stool':(168,134,81),'home_dining_table':(135,95,57),'market_counter':(79,112,105),'home_cupboard':(113,80,51),'home_bookshelf':(122,89,58),'home_cargo_shelf':(140,101,65),'home_forge_hearth':(106,107,113),'home_wash_basin':(102,166,174),'lamp':(238,188,84),'field_bench':(111,143,163),'home_map_desk':(109,156,143),'empty_crate':(156,119,70),'survey_tag':(87,155,118)}
labels={'bed':'寝台','home_stool':'腰掛','home_cupboard':'収納','home_dining_table':'食卓','market_counter':'受付','home_bookshelf':'本棚','home_forge_hearth':'炉','home_wash_basin':'洗面','home_cargo_shelf':'棚','field_bench':'作業','home_map_desk':'机','empty_crate':'箱','survey_tag':'記録'}
def draw(b,ox,oy,title):
 x0,z0,x1,z1=b['bounds'];f=b['floor'];d.text((ox,25),title,font=font,fill=(44,46,49))
 for z in range(z0,z1+1):
  for x in range(x0,x1+1):
   u=ox+(x-x0)*tile;v=oy+(z-z0)*tile
   t=cell.get((x,f+1,z),'air')
   d.rectangle((u,v,u+tile-1,v+tile-1),fill=colors.get(t,(224,211,176)),outline=(167,149,115))
   if t in labels:d.text((u+1,v+8),labels[t],font=sm,fill=(255,248,227),stroke_width=1,stroke_fill=(46,51,49))
   if t=='shop_door':d.line((u+3,v+2,u+tile-3,v+tile-3),fill=(255,238,175),width=3)
 if b['id']=='inn':
  d.text((ox+2*tile,oy-25),'寝室二室・共用食堂／受付・洗い場',font=sm,fill=(66,70,52))
 else:d.text((ox,oy-25),'資材保管と作業台・調査記録',font=sm,fill=(66,70,52))
draw(p['structures'][0],22,78,'風麦の休憩宿')
draw(p['structures'][1],590,78,'農具小屋・作業場')
d.text((22,550),'実際の生成ブロックから床の1段上を描画。扉は近づくと開く。食卓の指定席は既存の休憩機能、作業場はネイティブ工作台。',font=font,fill=(47,55,54))
im.save(r/'docs/ground_village_floorplan_v0510.png')


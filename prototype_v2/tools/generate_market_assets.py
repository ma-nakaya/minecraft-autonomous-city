# -*- coding: utf-8 -*-
from pathlib import Path
import json,random
from PIL import Image,ImageDraw
from generate_assets import BP,RP,emit
N='lanternmap:'
terrain=RP/'textures/terrain_texture.json'
tt=json.loads(terrain.read_text(encoding='utf8'))
# Original palette: ochre canvas, teal-and-brass food counter insignia, actual goods in wooden display.
def paint(name,kind):
 im=Image.new('RGBA',(32,32),(0,0,0,0));d=ImageDraw.Draw(im);rng=random.Random(name)
 if kind=='awning':
  for y in range(32):
   for x in range(32):
    base=(148,111,61) if x//8%2==0 else (42,101,102);n=rng.randint(-7,7);d.point((x,y),fill=tuple(max(0,min(255,v+n)) for v in base)+(255,))
  d.line((0,1,31,1),fill=(222,182,110,255),width=2);d.line((0,30,31,30),fill=(94,61,37,255),width=2)
 elif kind=='sign':
  d.rectangle((0,0,31,31),fill=(61,43,32,255));d.rectangle((2,2,29,29),fill=(142,105,58,255));d.rectangle((4,4,27,27),fill=(33,74,74,255))
  # Original basket/loaf icon, readable at small scale.
  d.arc((8,7,24,22),180,360,fill=(233,202,122,255),width=2);d.polygon([(6,15),(26,15),(23,24),(9,24)],fill=(214,169,87,255),outline=(96,58,31,255));d.line((11,17,13,22),fill=(137,77,37,255),width=2);d.line((18,17,18,23),fill=(137,77,37,255),width=2);d.line((22,17,20,23),fill=(137,77,37,255),width=2)
 elif kind=='shelf':
  d.rectangle((0,0,31,31),fill=(76,51,39,255));d.rectangle((2,2,29,29),fill=(109,78,55,255))
  d.rectangle((4,4,27,13),fill=(36,30,27,255));d.rectangle((4,18,27,27),fill=(36,30,27,255))
  for x in [6,13,20]:
   d.rounded_rectangle((x,7,x+5,12),radius=1,fill=(203,151,78,255));d.line((x+2,8,x+3,10),fill=(238,205,124,255))
  for x,c in [(7,(98,133,88,255)),(14,(146,116,66,255)),(21,(68,128,128,255))]:
   d.rectangle((x,20,x+4,26),fill=c);d.rectangle((x+1,18,x+3,20),fill=(205,175,105,255))
  d.line((0,15,31,15),fill=(154,109,67,255),width=2)
 elif kind=='counter':
  d.rectangle((0,0,31,31),fill=(93,61,40,255));d.rectangle((1,1,30,6),fill=(179,130,72,255));d.rectangle((3,9,28,26),fill=(45,89,88,255));d.line((4,13,27,13),fill=(209,170,94,255),width=2);d.line((4,22,27,22),fill=(209,170,94,255),width=2)
  for x in (9,22):d.rectangle((x,16,x+2,19),fill=(221,188,110,255))
 im.save(RP/'textures/blocks'/f'{name}.png')
def block(name,kind,ja,en,light=0):
 paint(name,kind)
 tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 c={'minecraft:geometry':'geometry.lanternmap.block','minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque','face_dimming':True}},'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':{'explosion_resistance':1000},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:loot':'loot_tables/blocks/field_empty.json'}
 if light:c['minecraft:light_emission']=light
 if kind in ('counter','sign'):c['lanternmap:field_interact']={}
 emit(BP/'blocks'/f'{name}.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':c}})
 for lang,label in [('ja_JP',ja),('en_US',en)]:
  p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key=f'tile.{N}{name}.name';s='\n'.join(x for x in s.splitlines() if x.split('=',1)[0]!=key)+'\n'+key+'='+label+'\n';p.write_text(s,encoding='utf8')
block('market_awning','awning','市場の庇','Market awning')
block('market_sign','sign','共同商店の看板','Cooperative shop sign',2)
block('market_display','shelf','商店の商品棚','Market goods display')
block('market_counter','counter','共同商店の受付台','Market counter')

# Structured shelf and goods: geometry, not a painted solid cube.
palette=[('wood',(116,79,48)),('edge',(71,43,29)),('loaf',(210,158,77)),('jar',(59,122,114)),('brass',(212,177,99)),('cloth',(43,91,94)),('leaf',(104,125,69)),('paper',(222,201,151))]
atlas=Image.new('RGBA',(32,16),(0,0,0,255));a=ImageDraw.Draw(atlas);coords={}
for i,(name,color) in enumerate(palette):
 x=(i%4)*8;y=(i//4)*8;coords[name]=[x,y];rng=random.Random(name)
 for dy in range(8):
  for dx in range(8):
   n=rng.randint(-8,8);a.point((x+dx,y+dy),fill=tuple(max(0,min(255,v+n)) for v in color)+(255,))
atlas.save(RP/'textures/blocks/market_furniture.png')
tt['texture_data']['lanternmap_market_furniture']={'textures':'textures/blocks/market_furniture'}
def cube(origin,size,material):
 return {'origin':origin,'size':size,'uv':{f:{'uv':coords[material],'uv_size':[8,8]} for f in ('north','south','east','west','up','down')}}
def model(name,cubes,size,origin,texture='lanternmap_market_furniture',texh=16):
 ident='geometry.lanternmap.'+name
 emit(RP/'models/blocks'/f'{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':ident,'texture_width':32,'texture_height':texh,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':cubes}]}]})
 p=BP/'blocks'/f'{name}.json';v=json.loads(p.read_text(encoding='utf8'));c=v['minecraft:block']['components'];c['minecraft:geometry']=ident;c['minecraft:material_instances']['*']['texture']=texture;c['minecraft:collision_box']={'origin':origin,'size':size};c['minecraft:selection_box']={'origin':origin,'size':size};emit(p,v)
# Shelf: painted legs/frame, two real shelf boards, bread and jars with lids.
shelf=[cube([-7,0,-6],[14,2,12],'wood'),cube([-7,7,-6],[14,1,12],'wood'),cube([-7,14,-6],[14,2,12],'edge'),cube([-7,2,4],[14,12,2],'edge')]
for x in (-7,5):shelf.append(cube([x,2,-6],[2,12,12],'wood'))
for x in (-4,0,4):shelf.append(cube([x-1,2,-4],[3,3,6],'loaf'))
for x,c in [(-4,'jar'),(0,'leaf'),(4,'cloth')]:
 shelf.extend([cube([x-1,8,-4],[3,4,5],c),cube([x-1,12,-3],[3,1,3],'brass')])
model('market_display',shelf,[14,16,12],[-7,0,-6])
counter=[cube([-7,0,-6],[14,10,12],'wood'),cube([-8,10,-7],[16,2,14],'cloth'),cube([-7,3,-7],[14,1,1],'brass'),cube([-7,8,-7],[14,1,1],'brass'),cube([-6,12,-5],[5,1,6],'paper'),cube([2,12,-2],[3,2,3],'brass')]
model('market_counter',counter,[16,14,14],[-8,0,-7])
# Thin sign and shallow awning use their own hand-painted face.
def planar_cube(o,size):return {'origin':o,'size':size,'uv':{f:{'uv':[0,0],'uv_size':[32,32]} for f in ('north','south','east','west','up','down')}}
model('market_sign',[planar_cube([-8,2,-2],[16,13,4])],[16,13,4],[-8,2,-2],'lanternmap_market_sign',32)
# Roof cloth has underside and low profile; existing beam joins it to the warehouse.
model('market_awning',[planar_cube([-8,0,-8],[16,3,16])],[16,3,16],[-8,0,-8],'lanternmap_market_awning',32)

emit(terrain,tt)
print('Original market awning, sign, stocked shelf, counter')


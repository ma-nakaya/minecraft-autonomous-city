# -*- coding: utf-8 -*-
from generate_assets import BP,RP,emit
from PIL import Image,ImageDraw
import json
N='lanternmap:'; terrain=RP/'textures/terrain_texture.json';tt=json.loads(terrain.read_text(encoding='utf8'))
def add(name,kind,ja,en):
 im=Image.new('RGBA',(32,32),(48,38,28,255));d=ImageDraw.Draw(im)
 d.rectangle((1,1,30,30),fill=(151,107,58,255));d.rectangle((4,4,27,27),fill=(45,90,85,255) if kind=='inn' else (58,55,78,255))
 if kind=='inn':
  # Bed emblem: pillows, quilt, frame.
  d.rectangle((7,11,25,22),fill=(220,185,116,255));d.rectangle((8,12,12,16),fill=(239,226,184,255));d.rectangle((13,12,24,20),fill=(121,177,166,255));d.rectangle((7,21,9,25),fill=(225,201,136,255));d.rectangle((23,21,25,25),fill=(225,201,136,255))
 else:
  # Original anvil and hammer emblem.
  d.polygon([(6,15),(25,15),(22,19),(18,19),(18,23),(23,23),(23,25),(9,25),(9,23),(13,23),(13,19),(9,19)],fill=(205,210,212,255));d.line((19,6,10,14),fill=(220,171,102,255),width=3);d.rectangle((18,5,25,9),fill=(234,208,149,255))
 im.save(RP/'textures/blocks'/f'{name}.png');tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 ident='geometry.lanternmap.'+name
 cube={'origin':[-8,1,-2],'size':[16,14,4],'uv':{f:{'uv':[0,0],'uv_size':[32,32]} for f in ('north','south','east','west','up','down')}}
 emit(RP/'models/blocks'/f'{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':ident,'texture_width':32,'texture_height':32,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':[cube]}]}]})
 c={'minecraft:geometry':ident,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque','face_dimming':True}},'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':{'explosion_resistance':1000},'minecraft:collision_box':{'origin':[-8,1,-2],'size':[16,14,4]},'minecraft:selection_box':{'origin':[-8,1,-2],'size':[16,14,4]},'minecraft:loot':'loot_tables/blocks/field_empty.json','lanternmap:facility_sign':{},'minecraft:light_emission':2}
 emit(BP/'blocks'/f'{name}.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':c}})
 for lang,label in [('ja_JP',ja),('en_US',en)]:
  p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key=f'tile.{N}{name}.name';s='\n'.join(x for x in s.splitlines() if x.split('=',1)[0]!=key)+'\n'+key+'='+label+'\n';p.write_text(s,encoding='utf8')
add('inn_sign','inn','旅人宿の看板','Traveller inn sign')
add('workshop_sign','workshop','工房の看板','Artisan workshop sign')
for name,source,ja,en in [('inn_planter','home_herb_planter','旅人宿の花鉢','Inn flower planter'),('workshop_supply','home_cargo_shelf','工房の資材棚','Workshop supply shelf')]:
 v=json.loads((BP/'blocks'/f'{source}.json').read_text(encoding='utf8'));v['minecraft:block']['description']['identifier']=N+name;c=v['minecraft:block']['components'];c.pop('lanternmap:home_inspect',None);c['minecraft:destructible_by_mining']=False;c['minecraft:destructible_by_explosion']={'explosion_resistance':1000};c['minecraft:loot']='loot_tables/blocks/field_empty.json';emit(BP/'blocks'/f'{name}.json',v)
 for lang,label in [('ja_JP',ja),('en_US',en)]:
  p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key=f'tile.{N}{name}.name';s='\n'.join(x for x in s.splitlines() if x.split('=',1)[0]!=key)+'\n'+key+'='+label+'\n';p.write_text(s,encoding='utf8')
emit(terrain,tt)
print('Original sculpted inn / workshop signs')


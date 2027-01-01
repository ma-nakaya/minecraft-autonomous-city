# -*- coding: utf-8 -*-
from generate_assets import BP,RP,emit
from PIL import Image,ImageDraw
import json
name='trial_shrine_seal'
im=Image.new('RGBA',(32,32),(21,47,64,255));d=ImageDraw.Draw(im)
d.rectangle((1,1,30,30),outline=(62,144,178,255),width=2)
for x in (5,15,25):d.line((x,3,x,29),fill=(122,215,228,255),width=2)
for y in (6,24):d.line((3,y,29,y),fill=(65,129,161,255),width=1)
d.polygon([(16,10),(21,16),(16,22),(11,16)],outline=(236,211,141,255))
im.save(RP/'textures/blocks'/f'{name}.png')
t=RP/'textures/terrain_texture.json';v=json.loads(t.read_text(encoding='utf8'));v['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name};emit(t,v)
emit(BP/'blocks'/f'{name}.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':'lanternmap:'+name},'components':{'minecraft:geometry':'geometry.lanternmap.block','minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque','face_dimming':False}},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':{'explosion_resistance':1000},'minecraft:light_emission':4,'minecraft:loot':'loot_tables/blocks/field_empty.json'}}})
for lang,label in [('ja_JP','古門の封鎖障壁'),('en_US','Ancient gate battle seal')]:
 p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key='tile.lanternmap:'+name+'.name';s='\n'.join(x for x in s.splitlines() if x.split('=',1)[0]!=key)+'\n'+key+'='+label+'\n';p.write_text(s,encoding='utf8')
print('Original shrine battle seal')


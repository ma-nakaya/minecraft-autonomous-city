# -*- coding: utf-8 -*-
"""Two original scenic forest plants with distinct silhouettes and palettes."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import json,random
from PIL import Image,ImageDraw
N='lanternmap:'
p=RP/'textures/terrain_texture.json';tt=json.loads(p.read_text(encoding='utf8'))
plants={
 'north_bellflower':('モリスズ草','Woodland bellflower',(128,110,169),[([-1,0,-1],[2,15,2]),([-5,3,-1],[4,2,2]),([1,6,-1],[5,2,2]),([-4,10,-3],[4,4,5]),([1,13,-3],[4,3,5]),([-3,8,-2],[2,3,3])]),
 'north_reed':('ミズカゲ草','Watershade reed',(110,142,76),[([-3,0,-2],[2,16,2]),([1,0,1],[2,13,2]),([-1,0,-1],[2,10,2]),([-6,5,-2],[4,2,3]),([3,6,1],[4,2,3]),([-4,12,-3],[4,3,4]),([0,10,0],[4,3,4])])
}
for name,(ja,en,col,parts) in plants.items():
 a=Art(32,32);rng=random.Random(name);a.noise(0,0,32,32,col,rng,8)
 for x in range(3,30,6):a.line(x,1,x-2,30,tuple(min(255,c+32) for c in col))
 a.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(o,s,(0,0),uvsize=(32,32)) for o,s in parts])],32,32,2,2,[0,.5,0]))
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':{'minecraft:geometry':'geometry.lanternmap.'+name,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-7,0,-7],'size':[14,16,14]},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.5},'minecraft:destructible_by_explosion':{'explosion_resistance':100},'minecraft:loot':'loot_tables/blocks/field_empty.json','lanternmap:field_interact':{}}}})
emit(p,tt)
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');labels={'tile.'+N+k+'.name':v[i] for k,v in plants.items()};rows=[l for l in p.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in labels];p.write_text('\n'.join(rows+[k+'='+v for k,v in labels.items()])+'\n',encoding='utf8')

itematlas=RP/'textures/item_texture.json';it=json.loads(itematlas.read_text(encoding='utf8'))
items={'north_petals':('スズ草の花','Bellflower petals',(153,105,186)),'north_fiber':('ミズカゲ草の繊維','Watershade fiber',(146,159,70))}
for name,(ja,en,col) in items.items():
 im=Image.new('RGBA',(32,32));draw=ImageDraw.Draw(im);edge=(35,46,42)
 if name=='north_petals':
  for box in [(5,5,17,20),(14,3,27,17),(11,15,24,28)]:draw.ellipse(box,fill=col,outline=edge,width=2)
  draw.ellipse((12,13,19,20),fill=(241,204,103),outline=edge)
 else:
  for x in [6,12,18,24]:draw.line((x,28,x+2,8),fill=edge,width=5);draw.line((x,26,x+2,6),fill=col,width=2)
  draw.rectangle((5,18,28,21),fill=(183,133,65),outline=edge)
 im.save(RP/'textures/items'/(name+'.png'));it['texture_data']['lanternmap_'+name]={'textures':'textures/items/'+name}
 emit(BP/'items'/(name+'.json'),{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+name,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+name}},'minecraft:display_name':{'value':'item.'+N+name+'.name'},'minecraft:max_stack_size':64}}})
emit(itematlas,it)
emit(BP/'recipes/north_scent_lantern.json',{'format_version':'1.21.90','minecraft:recipe_shapeless':{'description':{'identifier':N+'north_scent_lantern'},'tags':['lanternmap_field','crafting_table'],'ingredients':[{'item':N+n} for n in ('north_petals','north_petals','north_fiber','north_fiber','material_resin')],'result':{'item':N+'scent_lantern','count':1},'unlock':{'context':'AlwaysUnlocked'}}})
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');labels={'item.'+N+k+'.name':v[i] for k,v in items.items()};rows=[l for l in p.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in labels];p.write_text('\n'.join(rows+[k+'='+v for k,v in labels.items()])+'\n',encoding='utf8')
print('Northwood flora, harvest materials and alternate scent lantern native recipe')

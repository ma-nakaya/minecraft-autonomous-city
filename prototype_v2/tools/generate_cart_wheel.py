# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import json,random
name='cart_wheel';N='lanternmap:'
# Vertical octagonal rim, spokes and metal hub.
parts=[([-4,0,-1],[8,2,2]),([-6,2,-1],[12,2,2]),([-7,4,-1],[2,8,2]),([5,4,-1],[2,8,2]),([-6,12,-1],[12,2,2]),([-4,14,-1],[8,2,2]),([-1,2,-1],[2,12,2]),([-5,7,-1],[10,2,2]),([-2,6,-2],[4,4,4])]
emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(o,h,(0,0),uvsize=(32,32)) for o,h in parts])],32,32,2,2,[0,.5,0]))
a=Art(32,32);a.noise(0,0,32,32,(104,78,52),random.Random(name),12)
for y in range(2,31,5):a.line(0,y,31,y-1,(65,50,36))
a.save(RP/'textures/blocks'/(name+'.png'))
f=RP/'textures/terrain_texture.json';t=json.loads(f.read_text(encoding='utf8'));t['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name};emit(f,t)
src=json.loads((BP/'blocks/home_cargo_shelf.json').read_text(encoding='utf8'));b=src['minecraft:block'];b['description']['identifier']=N+name;c=b['components'];c.pop(N+'home_inspect',None);c['minecraft:geometry']='geometry.lanternmap.'+name;c['minecraft:material_instances']['*']['texture']='lanternmap_'+name;c['minecraft:collision_box']={'origin':[-7,0,-2],'size':[14,16,4]};c['minecraft:selection_box']=c['minecraft:collision_box'];emit(BP/'blocks'/(name+'.json'),src)
for lang,label in [('ja_JP','荷車の車輪'),('en_US','Cart wheel')]:
 f=RP/'texts'/(lang+'.lang');key='tile.'+N+name+'.name';s=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];f.write_text('\n'.join(s+[key+'='+label])+'\n',encoding='utf8')
print('Original cart wheel')

# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import json,random
N='lanternmap:'
for name,jp,en,col in [('cistern_intake','\u53d6\u6c34\u5f01','Intake valve',(216,157,68)),('cistern_outlet','\u6392\u6c34\u5f01','Outlet valve',(79,169,174))]:
 # Freestanding valve, post plus horizontal wheel ring, axle and spokes.
 parts=[([-4,0,-4],[8,2,8]),([-2,2,-2],[4,8,4]),([-6,10,-6],[12,2,2]),([-6,10,4],[12,2,2]),([-6,10,-4],[2,2,8]),([4,10,-4],[2,2,8]),([-1,10,-4],[2,2,8]),([-4,10,-1],[8,2,2]),([-2,10,-2],[4,3,4])]
 emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(o,h,(0,0),uvsize=(32,32)) for o,h in parts])],32,32,2,2,[0,.5,0]))
 a=Art(32,32);a.noise(0,0,32,32,col,random.Random(name),9)
 for x in range(0,32,8):a.line(x,0,x,31,(77,70,52))
 a.save(RP/'textures/blocks'/(name+'.png'))
 f=RP/'textures/terrain_texture.json';t=json.loads(f.read_text(encoding='utf8'));t['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name};emit(f,t)
 src=json.loads((BP/'blocks/trial_lens_dark.json').read_text(encoding='utf8'));b=src['minecraft:block'];b['description']['identifier']=N+name;b['components']['minecraft:geometry']='geometry.lanternmap.'+name;b['components']['minecraft:material_instances']['*']['texture']='lanternmap_'+name;b['components']['minecraft:selection_box']={'origin':[-7,0,-7],'size':[14,14,14]};b['components']['minecraft:collision_box']=False;emit(BP/'blocks'/(name+'.json'),src)
 for lang,label in [('ja_JP',jp),('en_US',en)]:
  f=RP/'texts'/(lang+'.lang');key='tile.'+N+name+'.name';s=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];f.write_text('\n'.join(s+[key+'='+label])+'\n',encoding='utf8')
print('Original cistern valve wheels')

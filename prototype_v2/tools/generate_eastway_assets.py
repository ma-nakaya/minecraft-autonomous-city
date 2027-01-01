# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit
import json,random
name='clay_ground';a=Art(32,32);a.noise(0,0,32,32,(147,91,63),random.Random(name),12)
for x,z in [(4,6),(14,17),(25,9),(9,27),(28,23)]:a.line(x,z,min(31,x+3),min(31,z+1),(102,72,54))
a.save(RP/'textures/blocks'/(name+'.png'))
p=RP/'textures/terrain_texture.json';t=json.loads(p.read_text(encoding='utf8'));t['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name};emit(p,t)
b=json.loads((BP/'blocks/ground.json').read_text(encoding='utf8'));v=b['minecraft:block'];v['description']['identifier']='lanternmap:'+name;v['components']['minecraft:material_instances']['*']['texture']='lanternmap_'+name;emit(BP/'blocks'/(name+'.json'),b)
for lang,label in [('ja_JP','\u8d64\u571f'),('en_US','Red clay ground')]:
 f=RP/'texts'/(lang+'.lang');key='tile.lanternmap:'+name+'.name';s=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];f.write_text('\n'.join(s+[key+'='+label])+'\n',encoding='utf8')

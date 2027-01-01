# -*- coding: utf-8 -*-
"""Generate a distinct identity family and original resident palettes for ground villages."""
from generate_assets import BP,RP,emit,resident_texture
import json
def read(p):return json.loads(p.read_text(encoding='utf8'))
for i in (5,6):resident_texture(i)
N='lanternmap:'
e=read(BP/'entities/resident.json')
d=e['minecraft:entity']['description'];d['identifier']=N+'village_resident';d['properties'][N+'variant']['range']=[0,1]
e['minecraft:entity']['components']['minecraft:type_family']={'family':['lanternmap_village_resident']}
emit(BP/'entities/village_resident.json',e)
e=read(RP/'entity/resident.entity.json');d=e['minecraft:client_entity']['description'];d['identifier']=N+'village_resident'
d['textures']={'skin0':'textures/entity/resident_5','skin1':'textures/entity/resident_6'}
d['geometry']={k:v for k,v in d['geometry'].items() if k in ('default','form0','form1','sleep0','sleep1')}
d['render_controllers']=['controller.render.lanternmap.village_resident']
emit(RP/'entity/village_resident.entity.json',e)
data=read(RP/'render_controllers/lanternmap.render_controllers.json')['render_controllers']['controller.render.lanternmap.resident']
data['arrays']['textures']['Array.skins']=['Texture.skin0','Texture.skin1'];data['arrays']['geometries']['Array.forms']=['Geometry.form0','Geometry.form1','Geometry.sleep0','Geometry.sleep1']
data['geometry']="Array.forms[query.property('lanternmap:variant') + (query.property('lanternmap:lying') ? 2 : 0)]"
emit(RP/'render_controllers/village_resident.render.json',{'format_version':'1.8.0','render_controllers':{'controller.render.lanternmap.village_resident':data}})
for lang,name in [('ja_JP','風穀の里の住民'),('en_US','Windgrain village resident')]:
 p=RP/'texts'/f'{lang}.lang';key='entity.lanternmap:village_resident.name';rows=[s for s in p.read_text(encoding='utf8').splitlines() if s.split('=',1)[0]!=key];p.write_text('\n'.join(rows+[key+'='+name])+'\n',encoding='utf8')

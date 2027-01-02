# -*- coding: utf-8 -*-
"""Distinct original palettes and identities for the three recovery outpost residents."""
from generate_assets import BP,RP,emit
from PIL import Image
import json
def load(p):return json.loads(p.read_text(encoding='utf8'))
N='lanternmap:';typ=N+'outpost_resident'
for i,(old,col) in enumerate([(0,(42,93,75)),(1,(111,77,52)),(0,(140,99,50))]):
 im=Image.open(RP/'textures/entity'/f'kayeri_{old}.png').convert('RGBA')
 for x0,y0 in [(0,0),(0,16),(80,0),(80,16)]:
  for y in range(y0,y0+16):
   for x in range(x0,x0+16):
    r,g,b,a=im.getpixel((x,y));d=(r+g+b)//3-95;im.putpixel((x,y),tuple(max(0,min(255,c+d)) for c in col)+(a,))
 im.save(RP/'textures/entity'/f'outpost_{i}.png')
e=load(BP/'entities/kayeri_resident.json');v=e['minecraft:entity'];v['description']['identifier']=typ;v['description']['properties'][N+'variant']['range']=[0,2];v['components']['minecraft:type_family']={'family':['lanternmap_outpost_resident']}
emit(BP/'entities/outpost_resident.json',e)
e=load(RP/'entity/kayeri_resident.entity.json');d=e['minecraft:client_entity']['description'];d['identifier']=typ;d['textures']={f'skin{i}':f'textures/entity/outpost_{i}' for i in range(3)};d['render_controllers']=['controller.render.lanternmap.outpost_resident'];emit(RP/'entity/outpost_resident.entity.json',e)
r=load(RP/'render_controllers/village_resident.render.json')['render_controllers']['controller.render.lanternmap.village_resident'];r['arrays']['textures']['Array.skins']=['Texture.skin0','Texture.skin1','Texture.skin2'];r['arrays']['geometries']['Array.forms']=['Geometry.form0','Geometry.form1','Geometry.form0','Geometry.sleep0','Geometry.sleep1','Geometry.sleep0'];r['geometry']="Array.forms[query.property('lanternmap:variant') + (query.property('lanternmap:lying') ? 3 : 0)]"
emit(RP/'render_controllers/outpost_resident.render.json',{'format_version':'1.8.0','render_controllers':{'controller.render.lanternmap.outpost_resident':r}})
for lang,name in [('ja_JP','道守りの砦の住民'),('en_US','Roadguard outpost resident')]:
 p=RP/'texts'/f'{lang}.lang';key='entity.'+typ+'.name';rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith(key+'=')];p.write_text('\n'.join(rows+[key+'='+name])+'\n',encoding='utf8')

# -*- coding: utf-8 -*-
"""Sena's original human and memory-beast forms; isolated story identities."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
from pathlib import Path
import json,random
def load(p):return json.loads(p.read_text(encoding='utf8'))
N='lanternmap:'
human=load(BP/'entities/kayeri_resident.json');v=human['minecraft:entity'];v['description']['identifier']=N+'hollow_sena';v['components']['minecraft:type_family']={'family':['lanternmap_hollow_captive']};v['components'].pop('minecraft:interact',None);v['components']['minecraft:damage_sensor']={'triggers':[{'cause':'all','deals_damage':False}]};v['events']={}
emit(BP/'entities/hollow_sena.json',human)
human=load(RP/'entity/kayeri_resident.entity.json');v=human['minecraft:client_entity']['description'];v['identifier']=N+'hollow_sena';v['textures']={'skin0':'textures/entity/hollow_sena','skin1':'textures/entity/hollow_sena'}
from PIL import Image
im=Image.open(RP/'textures/entity/kayeri_0.png').convert('RGBA')
for x0,y0 in [(0,0),(0,16),(80,0),(80,16)]:
 for y in range(y0,y0+16):
  for x in range(x0,x0+16):
   r,g,b,a=im.getpixel((x,y));d=(r+g+b)//3-95;im.putpixel((x,y),tuple(max(0,min(255,c+d)) for c in (132,117,68))+(a,))
im.save(RP/'textures/entity/hollow_sena.png')
emit(RP/'entity/hollow_sena.entity.json',human)
# New noncapturable creature, identifiable by Sena's golden scarf and face shape.
name='hollow_memory_beast'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
bs=[bone('root',[0,0,0],[]),bone('body',[0,7,0],[C([-5,3,-6],[10,8,12]),C([-6,9,-3],[12,4,6],(32,32)),C([-5,6,-8],[10,3,3],(64,64))],'root'),bone('head',[0,10,-5],[C([-4,8,-12],[8,7,7],(32,32)),C([-4,15,-10],[3,4,3],(64,64)),C([1,15,-10],[3,4,3],(64,64)),C([-2,9,-14],[4,3,3],(64,64))],'body'),bone('leg_l',[3,4,2],[C([2,0,1],[4,4,5])],'root'),bone('leg_r',[-3,4,2],[C([-6,0,1],[4,4,5])],'root'),bone('tail',[0,7,6],[C([-2,5,6],[4,4,8],(32,32))],'body')]
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,3,3,[0,1,0]))
art=Art(128,128);art.noise(0,0,128,128,(88,112,129),random.Random(1311),8);art.noise(32,32,32,32,(69,97,111),random.Random(1312),7);art.noise(64,64,32,32,(204,159,75),random.Random(1313),5);art.save(RP/'textures/entity'/(name+'.png'))
en={'description':{'identifier':N+name,'is_spawnable':False,'is_summonable':True},'components':{'minecraft:type_family':{'family':['lanternmap_hollow_memory']},'minecraft:health':{'value':20,'max':20},'minecraft:collision_box':{'width':.75,'height':1.05},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:persistent':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]}},'events':{}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':en})
anim='animation.lanternmap.'+name+'.idle';emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{anim:{'loop':True,'bones':{'head':{'rotation':['math.sin(query.anim_time*100)*8',0,0]},'tail':{'rotation':[0,'math.sin(query.anim_time*150)*12',0]}}}}})
render='controller.render.lanternmap.'+name
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{'idle':anim},'scripts':{'animate':['idle']},'render_controllers':[render]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{render:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,na,nb in [('ja_JP','セナ','名前をなくした生き物'),('en_US','Sena','Nameless memory beast')]:
 p=RP/'texts'/f'{lang}.lang';keys={'entity.'+N+'hollow_sena.name':na,'entity.'+N+name+'.name':nb};rows=[x for x in p.read_text(encoding='utf8').splitlines() if x.split('=',1)[0] not in keys];p.write_text('\n'.join(rows+[k+'='+v for k,v in keys.items()])+'\n',encoding='utf8')

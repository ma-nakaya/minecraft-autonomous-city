# -*- coding: utf-8 -*-
from generate_assets import BP,RP,emit,cube,bone
import json,copy
N='lanternmap:'
def read(p):return json.loads(p.read_text(encoding='utf8'))
p=BP/'entities/village_resident.json';d=read(p);d['minecraft:entity']['description']['properties'][N+'carrying']['range']=[0,4];emit(p,d)
p=RP/'entity/village_resident.entity.json';d=read(p);c=d['minecraft:client_entity']['description']
for alias,source in list(c['geometry'].items()):
 if alias=='default':continue
 target=source.replace('geometry.lanternmap.resident','geometry.lanternmap.village_meal')
 old=next(g for f in (RP/'models/entity').glob('resident*.geo.json') for g in read(f)['minecraft:geometry'] if g['description']['identifier']==source)
 obj=copy.deepcopy(old);obj['description']['identifier']=target
 def part(o,h,uv):return cube(o,h,uv,uvsize=(16,16))
 obj['bones'].append(bone('cargo_meal',[0,16,-6],[part([-3,15,-8],[6,.65,5],(32,80)),part([-2,15.65,-7],[4,1.4,3],(16,80)),part([-2.3,17.05,-6.8],[4.6,.5,2.6],(16,80))],'torso'))
 emit(RP/'models/entity'/(target.split('.')[-1]+'.geo.json'),{'format_version':'1.12.0','minecraft:geometry':[obj]});c['geometry'][alias]=target
c['animations']['eat']='animation.lanternmap.village.eat';emit(p,d)
p=RP/'render_controllers/village_resident.render.json';v=read(p);v['render_controllers']['controller.render.lanternmap.village_resident']['part_visibility'].append({'cargo_meal':"query.property('lanternmap:carrying') == 4 && !query.property('lanternmap:lying')"});emit(p,v)
emit(RP/'animations/village_meal.animation.json',{'format_version':'1.8.0','animations':{'animation.lanternmap.village.eat':{'loop':False,'animation_length':1.6,'bones':{'rightarm':{'rotation':{'0.0':[-42,0,0],'0.4':[-90,0,-12],'0.8':[-55,0,0],'1.2':[-90,0,-12],'1.6':[0,0,0]}},'head':{'rotation':{'0.0':[0,0,0],'0.4':[14,0,0],'0.8':[0,0,0],'1.2':[14,0,0],'1.6':[0,0,0]}}}}}})
print('Village meal platter models and eating animation')

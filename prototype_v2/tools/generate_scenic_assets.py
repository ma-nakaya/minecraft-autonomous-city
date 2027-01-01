# -*- coding: utf-8 -*-
"""Original decorative sky animals: feathered swift and a broad sailfin."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:'
for name,big,jp,en,col,tip in [
 ('cloud_swift',False,'雲燕','Cloud swift',(75,119,152),(221,229,216)),
 ('sailfin',True,'夕帆魚','Dusk sailfin',(122,102,160),(231,166,92))]:
 def C(o,s,uv=(0,0),**kw):return cube(o,s,uv,uvsize=(16,16),**kw)
 if not big:
  bones=[bone('root',[0,0,0],[]),bone('body',[0,4,0],[C([-3,2,-6],[6,5,10]),C([-2,3,-9],[4,4,4],(16,16)),C([-1,3,-12],[2,2,4],(32,32)),C([-2,3,4],[4,2,6],(16,16))],'root')]
  for side,sg in [('left',1),('right',-1)]:
   x=3*sg;bones.append(bone(side,[x,6,-2],[C([x if sg>0 else x-9,5,-5],[9,2,7]),C([x+9 if sg>0 else x-15,5,-3],[6,1,4],(16,16))],'body'))
 else:
  bones=[bone('root',[0,0,0],[]),bone('body',[0,5,0],[C([-5,2,-10],[10,7,20]),C([-4,3,-14],[8,5,5],(16,16)),C([-2,8,-3],[4,4,8],(32,32))],'root'),bone('tail',[0,5,10],[C([-2,3,10],[4,3,12]),C([-1,3,22],[2,7,6],(16,16))],'body')]
  for side,sg in [('left',1),('right',-1)]:
   x=5*sg;bones.append(bone(side,[x,6,-5],[C([x if sg>0 else x-14,5,-8],[14,2,14]),C([x+14 if sg>0 else x-24,5,-4],[10,1,8],(16,16)),C([x+5 if sg>0 else x-14,5,6],[9,1,5],(32,32))],'body'))
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bones,64,64,5 if big else 3,3,[0,.5,0]))
 a=Art(64,64);a.noise(0,0,64,64,col,random.Random(name),11);a.noise(16,16,32,32,tip,random.Random(name+'tip'),8);a.noise(32,32,32,32,(58,65,82),random.Random(name+'dark'),7)
 for i in range(0,16,4):a.line(i,0,min(i+3,15),15,tip)
 a.save(RP/'textures/entity'/(name+'.png'))
 entity={'description':{'identifier':N+name,'is_spawnable':False,'is_summonable':True},'components':{'minecraft:type_family':{'family':['lanternmap_scenic',name]},'minecraft:health':{'value':8,'max':8},'minecraft:collision_box':{'width':.85 if big else .45,'height':.6 if big else .35},'minecraft:physics':{'has_gravity':False,'has_collision':True},'minecraft:movement':{'value':.19},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:knockback_resistance':{'value':1},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]},'minecraft:nameable':{'always_show':False}}}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':entity})
 prefix='animation.lanternmap.'+name;freq=120 if big else 390; amp=18 if big else 32
 b={'left':{'rotation':[0,0,f'math.sin(query.anim_time*{freq})*{amp}']},'right':{'rotation':[0,0,f'-math.sin(query.anim_time*{freq})*{amp}']},'body':{'rotation':[f'math.sin(query.anim_time*{freq/4})*3',0,0]}}
 if big:b['tail']={'rotation':[0,'math.sin(query.anim_time*110)*12',0]}
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{prefix+'.flight':{'loop':True,'bones':b}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{'flight':prefix+'.flight'},'scripts':{'animate':['flight']},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 label='entity.'+N+name+'.name'
 for lang,value in [('ja_JP',jp),('en_US',en)]:
  p=RP/'texts'/(lang+'.lang');lines=p.read_text(encoding='utf8').splitlines();lines=[l for l in lines if l.split('=',1)[0]!=label];lines.append(label+'='+value);p.write_text('\n'.join(lines)+'\n',encoding='utf8')
print('Original cloud swift and dusk sailfin')

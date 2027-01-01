# -*- coding: utf-8 -*-
"""Original spring lake fish with forked tail and long-eared forest hare."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:'
for name,fish,jp,en,base,accent,dark,hp,width,height in [
 ('spring_dart',True,'イズミヒレ','Spring dart',(48,122,168),(225,220,136),(22,61,88),5,.38,.30),
 ('moss_hare',False,'コモリウサ','Woodland moss hare',(115,100,75),(183,188,121),(49,65,42),6,.50,.66)]:
 def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
 bs=[bone('root',[0,0,0],[])]
 if fish:
  bs+=[bone('body',[0,2,0],[C([-2,0,-6],[4,4,10]),C([-1,4,-3],[2,2,5],(24,24)),C([-2,1,-7],[4,2,1],(48,48))],'root'),
       bone('tail',[0,2,4],[C([-1,1,4],[2,2,4],(48,48)),C([-1,3,7],[2,3,3],(24,24)),C([-1,-1,7],[2,3,3],(24,24))],'body'),
       bone('left_fin',[-2,1,0],[C([-5,0,-1],[3,1,4],(24,24))],'body'),bone('right_fin',[2,1,0],[C([2,0,-1],[3,1,4],(24,24))],'body')]
  anim={'tail':{'rotation':[0,'math.sin(query.anim_time*720)*38',0]},'left_fin':{'rotation':[0,0,'math.sin(query.anim_time*330)*20']},'right_fin':{'rotation':[0,0,'-math.sin(query.anim_time*330)*20']}}
  idle=anim;walk=anim
 else:
  bs+=[bone('body',[0,5,0],[C([-4,2,-4],[8,7,10]),C([-3,1,-2],[6,2,6],(24,24)),C([-3,8,1],[6,1,4],(48,48))],'root'),
       bone('head',[0,6,-4],[C([-3,4,-8],[6,5,5]),C([-2,4,-10],[4,2,2],(24,24)),C([-3,6,-8],[1,1,1],(48,48)),C([2,6,-8],[1,1,1],(48,48))],'body'),
       bone('ear_left',[-2,9,-5],[C([-3,9,-6],[2,7,2],(24,24)),C([-2.5,11,-6],[1,4,.5],(48,48))],'head'),
       bone('ear_right',[2,9,-5],[C([1,9,-6],[2,7,2],(24,24)),C([1.5,11,-6],[1,4,.5],(48,48))],'head'),
       bone('tail',[0,5,6],[C([-2,4,6],[4,4,3],(24,24))],'body')]
  for i,(x,z,w,l) in enumerate([(-3,-3,2,3),(1,-3,2,3),(-4,3,3,4),(1,3,3,4)]):bs.append(bone('leg'+str(i),[x,3,z],[C([x,0,z],[w,3,l],(24,24))],'root'))
  idle={'ear_left':{'rotation':['math.sin(query.anim_time*110)*8',0,-8]},'ear_right':{'rotation':['math.sin(query.anim_time*95+40)*8',0,8]},'head':{'rotation':['math.sin(query.anim_time*70)*4',0,0]}}
  walk={**idle,**{('leg'+str(i)):{'rotation':['math.sin(query.anim_time*480+'+str((i//2)*180)+')*35',0,0]} for i in range(4)},'body':{'position':[0,'math.abs(math.sin(query.anim_time*240))*1.1',0]}}
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,3,2,[0,.5,0]))
 art=Art(96,96);art.noise(0,0,96,96,base,random.Random(name),10);art.noise(24,24,48,48,accent,random.Random(name+'accent'),9);art.noise(48,48,24,24,dark,random.Random(name+'dark'),6)
 if fish:
  for i in range(2,24,4):art.line(i,0,min(i+2,23),23,accent)
 else:
  for i in range(1,23,5):art.line(i,1,i+1,18,dark)
 art.save(RP/'textures/entity'/(name+'.png'))
 desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
 comps={'minecraft:type_family':{'family':['lanternmap_spring_life',name]},'minecraft:health':{'value':hp,'max':hp},'minecraft:collision_box':{'width':width,'height':height},'minecraft:physics':{'has_gravity':not fish,'has_collision':True},'minecraft:movement':{'value':.18},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]}}
 if fish:comps['minecraft:breathable']={'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps}})
 p='animation.lanternmap.'+name
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.idle':{'loop':True,'bones':idle},p+'.walk':{'loop':True,'bones':walk}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 for lang,lab in [('ja_JP',jp),('en_US',en)]:
  f=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];f.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')
print('Original fork-tailed spring fish and long-eared woodland hare')

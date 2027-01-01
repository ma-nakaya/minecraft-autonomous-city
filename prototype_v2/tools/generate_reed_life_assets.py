# -*- coding: utf-8 -*-
"""Three original marsh animals, low frog, shallow fish, broad-jawed reed stalker."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:'
for name,kind,jp,en,base,accent,hp,width,height in [
 ('marsh_frog','frog','\u30cc\u30de\u30d4\u30e7\u30f3','Marsh hopper',(76,119,59),(219,193,89),4,.55,.45),
 ('reed_fish','fish','\u30df\u30ba\u30b9\u30b8','Reed glider',(70,139,150),(233,181,82),3,.35,.30),
 ('reed_stalker','hostile','\u30a2\u30b7\u30ab\u30df','Reed stalker',(105,98,64),(178,150,67),16,.80,.90)]:
 def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
 bs=[bone('root',[0,0,0],[])]
 if kind=='frog':
  bs.extend([bone('body',[0,4,0],[C([-4,2,-3],[8,5,8]),C([-3,1,-4],[6,2,7],(24,24))],'root'),bone('head',[0,6,-3],[C([-4,4,-7],[8,4,5]),C([-4,8,-6],[3,2,3],(48,48)),C([1,8,-6],[3,2,3],(48,48))],'body')])
  for i,(x,z) in enumerate([(-5,-4),(3,-4),(-6,2),(3,2)]):bs.append(bone('leg'+str(i),[x,3,z],[C([x,0,z],[3,3,5],(24,24))],'root'))
 elif kind=='fish':
  bs.extend([bone('body',[0,2,0],[C([-2,0,-5],[4,4,9]),C([-2,1,-6],[4,2,2],(24,24)),C([-1,4,-2],[2,1,4],(24,24))],'root'),bone('tail',[0,2,4],[C([-1,0,4],[2,4,5],(24,24)),C([-2,1,8],[4,2,2],(48,48))],'body'),bone('head',[0,2,-4],[C([-1,1,-6],[2,2,2],(48,48))],'body')])
 else:
  bs.extend([bone('body',[0,7,0],[C([-6,3,-8],[12,8,17]),C([-4,10,-6],[8,3,12],(24,24))],'root'),bone('head',[0,6,-7],[C([-5,3,-14],[10,6,9]),C([-4,1,-17],[8,3,6],(24,24)),C([-4,8,-12],[3,2,3],(48,48)),C([1,8,-12],[3,2,3],(48,48))],'body'),bone('tail',[0,7,8],[C([-2,4,8],[4,4,10],(24,24))],'body')])
  for i,(x,z) in enumerate([(-6,-7),(3,-7),(-6,6),(3,6)]):bs.append(bone('leg'+str(i),[x,5,z],[C([x,0,z],[4,5,5])],'root'))
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,3,2,[0,.5,0]))
 art=Art(96,96);art.noise(0,0,96,96,base,random.Random(name),10);art.noise(24,24,48,48,accent,random.Random(name+'accent'),8);art.noise(48,48,24,24,(29,36,31),random.Random(name+'dark'),5)
 for i in range(0,24,5):art.line(i,0,min(i+2,23),23,accent)
 art.save(RP/'textures/entity'/(name+'.png'))
 desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
 comps={'minecraft:type_family':{'family':['lanternmap_reed_life',name]},'minecraft:health':{'value':hp,'max':hp},'minecraft:collision_box':{'width':width,'height':height},'minecraft:physics':{'has_gravity':kind!='fish','has_collision':True},'minecraft:movement':{'value':.22 if kind=='hostile' else .15},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}}
 if kind=='hostile':comps['minecraft:interact']={'interactions':[{'cooldown':0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}
 else:comps['minecraft:damage_sensor']={'triggers':[{'cause':'all','deals_damage':False}]}
 if kind=='fish':comps['minecraft:breathable']={'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps,'events':{N+'attack_request':{}} if kind=='hostile' else {}}})
 p='animation.lanternmap.'+name
 legs={b['name']:{'rotation':['math.sin(query.anim_time*480+'+str(i*180)+')*28',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
 idle={'head':{'rotation':['math.sin(query.anim_time*90)*5',0,0]}}
 if kind=='fish':idle['tail']={'rotation':[0,'math.sin(query.anim_time*600)*28',0]}
 if kind=='hostile':idle['tail']={'rotation':[0,'math.sin(query.anim_time*130)*12',0]}
 if kind=='frog':legs['body']={'position':[0,'math.abs(math.sin(query.anim_time*250))*1.5',0]}
 warning={'head':{'rotation':[-12,0,0]},'body':{'rotation':[-5,0,0]}}
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.walk':{'loop':True,'bones':legs},p+'.idle':{'loop':True,'bones':idle},p+'.warning':{'loop':True,'bones':warning}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 for lang,lab in [('ja_JP',jp),('en_US',en)]:
  f=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];f.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')
print('Original marsh frog, reed fish and reed stalker')

# -*- coding: utf-8 -*-
"""Original Northwood wildlife: waterside wader, moss-antler grazer, thorn-backed predator."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:'
for name,kind,jp,en,base,accent,hp,width,height in [
 ('reed_wader','scenic','ミズハネ','Reed wader',(93,137,150),(221,179,81),4,.43,.8),
 ('moss_hart','herd','モリツノ','Moss antler',(111,114,66),(152,201,116),12,.8,1.45),
 ('briar_wolf','hostile','イバラガミ','Briar prowler',(94,73,65),(190,98,69),20,.9,1.25)]:
 def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
 bs=[bone('root',[0,0,0],[])]
 if kind=='scenic':
  bs.extend([bone('body',[0,7,0],[C([-3,5,-3],[6,6,9]),C([-2,5,5],[4,2,5],(24,24))],'root'),bone('head',[0,10,-3],[C([-2,9,-5],[4,7,4]),C([-2,14,-8],[4,4,5],(24,24)),C([-1,14,-13],[2,2,5],(48,48))],'body')])
  for i,x in enumerate((-2,1)):bs.append(bone('leg'+str(i),[x,6,0],[C([x,0,0],[2,6,2],(48,48)),C([x-1,0,-3],[4,1,5],(48,48))],'root'))
 elif kind=='herd':
  bs.extend([bone('body',[0,11,0],[C([-6,7,-8],[12,10,17]),C([-5,16,-5],[10,3,12],(24,24))],'root'),bone('head',[0,11,-8],[C([-3,8,-14],[6,9,8]),C([-4,16,-13],[2,6,2],(24,24)),C([2,16,-13],[2,6,2],(24,24)),C([-7,19,-13],[5,2,2],(24,24)),C([2,19,-13],[5,2,2],(24,24)),C([-3,9,-17],[6,4,4],(48,48))],'body')])
  for i,(x,z) in enumerate([(-5,-6),(3,-6),(-5,6),(3,6)]):bs.append(bone('leg'+str(i),[x,8,z],[C([x,0,z],[3,9,3])],'root'))
 else:
  bs.extend([bone('body',[0,8,0],[C([-6,5,-7],[12,8,17]),C([-3,12,-5],[6,5,3],(24,24)),C([-3,12,0],[6,6,3],(24,24)),C([-3,12,5],[6,4,3],(24,24))],'root'),bone('head',[0,8,-7],[C([-4,5,-14],[8,8,8]),C([-3,5,-18],[6,4,5]),C([-4,4,-17],[2,3,2],(48,48)),C([2,4,-17],[2,3,2],(48,48))],'body'),bone('tail',[0,9,8],[C([-2,7,8],[4,4,11],(24,24))],'body')])
  for i,(x,z) in enumerate([(-6,-6),(3,-6),(-6,6),(3,6)]):bs.append(bone('leg'+str(i),[x,7,z],[C([x,0,z],[4,8,4])],'root'))
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,4,3,[0,.7,0]))
 a=Art(96,96);a.noise(0,0,96,96,base,random.Random(name),11);a.noise(24,24,48,48,accent,random.Random(name+'accent'),8);a.noise(48,48,24,24,(42,49,45),random.Random(name+'dark'),7)
 for i in range(0,24,4):a.line(i,0,min(i+3,23),23,accent)
 a.save(RP/'textures/entity'/(name+'.png'))
 desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
 components={'minecraft:type_family':{'family':['lanternmap_northwood',name]},'minecraft:health':{'value':hp,'max':hp},'minecraft:collision_box':{'width':width,'height':height},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.25 if kind=='hostile' else .16},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}}
 if kind=='hostile':components['minecraft:interact']={'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}
 if kind=='scenic':components['minecraft:damage_sensor']={'triggers':[{'cause':'all','deals_damage':False}]}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':components,'events':{N+'attack_request':{}} if kind=='hostile' else {}}})
 p='animation.lanternmap.'+name;legs={b['name']:{'rotation':['math.sin(query.anim_time*420+'+str(i*180)+')*24',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
 idle={'head':{'rotation':['math.sin(query.anim_time*75)*6',0,0]}}
 warning={'head':{'rotation':[-18,0,0]},'body':{'rotation':[-8,0,0]}}
 if kind=='hostile':idle['tail']={'rotation':[0,'math.sin(query.anim_time*110)*12',0]}
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.walk':{'loop':True,'bones':legs},p+'.idle':{'loop':True,'bones':idle},p+'.warning':{'loop':True,'bones':warning}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 for lang,lab in [('ja_JP',jp),('en_US',en)]:
  q=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in q.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];q.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')
print('Original Northwood three animal species')

# Original rare natural apex animal: slate shell, amber slit markings and hinged jaw.
name='dusk_maw'
def C79(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
bs=[bone('root',[0,0,0],[])]
bs.append(bone('body',[0,12,0],[C79([-6,7,-8],[12,10,17]),C79([-5,15,-7],[10,4,5],(24,24)),C79([-6,14,0],[12,4,5],(24,24)),C79([-4,16,6],[8,3,4],(24,24))],'root'))
bs.append(bone('head',[0,13,-8],[C79([-6,9,-15],[12,9,9]),C79([-5,10,-20],[10,5,6],(24,24)),C79([-6,15,-14],[2,5,3],(48,48)),C79([4,15,-14],[2,5,3],(48,48)),C79([-6.2,13,-17],[2,2,2],(72,0)),C79([4.2,13,-17],[2,2,2],(72,0))],'body'))
bs.append(bone('jaw',[0,10,-12],[C79([-5,6,-20],[10,3,8],(48,48)),C79([-4,9,-19],[2,2,2],(72,24)),C79([2,9,-19],[2,2,2],(72,24))],'head'))
bs.append(bone('tail',[0,12,8],[C79([-2,10,8],[4,4,12]),C79([-1,10,19],[2,2,7],(24,24))],'body'))
for i,(x,z) in enumerate([(-6,-6),(2,-6),(-5,6),(2,6)]):
 bs.append(bone('leg'+str(i),[x,10,z],[C79([x,0,z],[4,11,4]),C79([x-0.5,0,z-2],[5,2,5],(48,48))],'root'))
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,4,3,[0,1,0]))
a=Art(96,96);a.noise(0,0,96,96,(42,57,64),random.Random(name),10);a.noise(24,24,24,24,(108,77,49),random.Random(name+'shell'),9);a.noise(48,48,24,24,(25,31,35),random.Random(name+'jaw'),6);a.noise(72,0,24,24,(235,160,51),random.Random(name+'eyes'),7);a.noise(72,24,24,24,(202,188,152),random.Random(name+'teeth'),5)
for i in range(0,24,4):a.line(i,0,min(i+3,23),23,(76,96,99))
a.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
components={'minecraft:type_family':{'family':['lanternmap_rare',name]},'minecraft:health':{'value':38,'max':38},'minecraft:collision_box':{'width':.76,'height':1.5},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.25},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:interact':{'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':components,'events':{N+'attack_request':{}}}})
p='animation.lanternmap.'+name;legs={b['name']:{'rotation':['math.sin(query.anim_time*420+'+str(i*180)+')*26',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.walk':{'loop':True,'bones':legs},p+'.idle':{'loop':True,'bones':{'tail':{'rotation':[0,'math.sin(query.anim_time*100)*10',0]}}},p+'.warning':{'loop':True,'bones':{'head':{'rotation':[-12,0,0]},'jaw':{'rotation':[35,0,0]},'body':{'rotation':[-6,0,0]}}}}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,lab in [('ja_JP','ヨイカムイ'),('en_US','Dusk maw')]:
 q=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in q.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];q.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')

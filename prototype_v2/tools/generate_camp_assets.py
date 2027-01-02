# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random,json
N='lanternmap:'
# New weathered canvas rooftop, original texture and UV binding.
name='camp_canvas';a=Art(32,32);a.noise(0,0,32,32,(139,96,60),random.Random(name),8)
for x in (3,15,27):a.line(x,0,x,31,(193,154,103))
for z in range(2,31,4):a.line(14,z,16,z,(66,56,45))
a.save(RP/'textures/blocks/camp_canvas.png')
p=RP/'textures/terrain_texture.json';o=json.loads(p.read_text(encoding='utf8'));o['texture_data']['lanternmap_camp_canvas']={'textures':'textures/blocks/camp_canvas'};emit(p,o)
block=json.loads((BP/'blocks/beam.json').read_text(encoding='utf8'));b=block['minecraft:block'];b['description']['identifier']=N+name;b['components']['minecraft:material_instances']['*']['texture']='lanternmap_camp_canvas';b['components']['minecraft:destructible_by_mining']=False;emit(BP/'blocks'/('camp_canvas.json'),block)
name='camp_watcher'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
# Small masked, brass-eyed scavenger with ragged cloak, two feet and long grasping arms.
bs=[bone('root',[0,0,0],[]),bone('body',[0,9,0],[C([-4,6,-3],[8,9,6]),C([-5,8,2],[10,10,2],(24,24))],'root'),bone('head',[0,15,0],[C([-4,15,-4],[8,7,8]),C([-3,17,-6],[6,4,3],(24,24)),C([-1,18,-7],[2,2,1],(48,48))],'body')]
for side,sg in [('l',1),('r',-1)]:
 x=4*sg;bs.append(bone('arm'+side,[x,13,0],[C([x if sg>0 else x-3,6,-2],[3,8,4],(24,24)),C([x if sg>0 else x-3,3,-2],[3,3,4],(48,48))],'body'))
 x=2*sg;bs.append(bone('leg'+side,[x,6,0],[C([x if sg>0 else x-2,0,-2],[3,7,4])],'root'))
bs.extend([bone('club',[-5,5,-1],[C([-6,0,-2],[2,7,2]),C([-7,-4,-3],[4,5,4],(24,24))],'armr'),bone('seed_pouch',[3,8,2],[C([3,6,1],[4,5,4],(24,24)),C([4,10,2],[2,2,2],(48,48))],'body')])
bs.append(bone('camp_food',[5,5,-2],[C([4,3,-5],[4,3,4],(72,72)),C([5,3,-6],[2,2,1],(48,48))],'arml'))
emit(RP/'models/entity'/('camp_watcher.geo.json'),geometry(name,bs,96,96,2.5,2.7,[0,.9,0]))
a=Art(96,96);a.noise(0,0,96,96,(87,79,67),random.Random(name),10);a.noise(24,24,48,48,(173,119,70),random.Random(name+'rag'),9);a.noise(48,48,24,24,(241,191,75),random.Random(name+'eye'),5);a.noise(72,72,24,24,(153,58,47),random.Random(name+'food'),10);a.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True},N+'camp_role':{'type':'int','range':[0,1],'default':0,'client_sync':True}}}
components={'minecraft:type_family':{'family':['lanternmap_northwood',name]},'minecraft:health':{'value':14,'max':14},'minecraft:collision_box':{'width':.7,'height':1.4},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.23},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:interact':{'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':components,'events':{N+'attack_request':{}}}})
p='animation.lanternmap.'+name
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.idle':{'loop':True,'bones':{'head':{'rotation':[0,'math.sin(query.anim_time*80)*12',0]}}},p+'.walk':{'loop':True,'bones':{'legl':{'rotation':['math.sin(query.anim_time*350)*23',0,0]},'legr':{'rotation':['-math.sin(query.anim_time*350)*23',0,0]},'arml':{'rotation':['-math.sin(query.anim_time*350)*18',0,0]},'armr':{'rotation':['math.sin(query.anim_time*350)*18',0,0]}}},p+'.warning':{'loop':True,'bones':{'arml':{'rotation':[-30,0,0]},'armr':{'rotation':[-125,0,0]}}},p+'.throw_tell':{'loop':True,'bones':{'arml':{'rotation':[-40,0,-10]},'armr':{'rotation':[-115,0,20]}}}}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('idle','walk','warning','throw_tell')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning') && query.property('lanternmap:camp_role') == 0"},{'throw_tell':"query.property('lanternmap:warning') && query.property('lanternmap:camp_role') == 1"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','part_visibility':[{'club':"query.property('lanternmap:camp_role') == 0"},{'seed_pouch':"query.property('lanternmap:camp_role') == 1"}],'materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
# The same original creature uses an actual routine state from BDS. No substitute mob.
path=BP/'entities'/'camp_watcher.json'
obj=json.loads(path.read_text(encoding='utf8'))
obj['minecraft:entity']['description']['properties'][N+'camp_activity']={'type':'int','range':[0,2],'default':0,'client_sync':True}
obj['minecraft:entity']['description']['properties'][N+'camp_food']={'type':'int','range':[0,2],'default':0,'client_sync':True}
emit(path,obj)
path=RP/'animations'/'camp_watcher.animation.json';obj=json.loads(path.read_text(encoding='utf8'))
obj['animations'][p+'.sleep']={'loop':True,'bones':{'root':{'position':[0,-4,0]},'legl':{'rotation':[-82,0,0]},'legr':{'rotation':[-82,0,0]},'body':{'rotation':[15,0,0]},'head':{'rotation':[32,0,0]},'arml':{'rotation':[20,0,-12]},'armr':{'rotation':[28,0,12]}}}
obj['animations'][p+'.watch']={'loop':True,'bones':{'head':{'rotation':[-6,0,0]},'arml':{'rotation':[0,0,-7]},'armr':{'rotation':[0,0,7]}}}
obj['animations'][p+'.carry_food']={'loop':True,'bones':{'arml':{'rotation':[-75,0,-8]}}}
obj['animations'][p+'.cook_food']={'loop':True,'bones':{'arml':{'rotation':['-80+math.sin(query.anim_time*180)*12',0,-8]},'head':{'rotation':[12,0,0]}}}
emit(path,obj)
path=RP/'entity'/'camp_watcher.entity.json';obj=json.loads(path.read_text(encoding='utf8'));desc=obj['minecraft:client_entity']['description']
desc['animations'].update({k:p+'.'+k for k in ('sleep','watch','carry_food','cook_food')})
desc['scripts']['animate']=[{'idle':"query.property('lanternmap:camp_activity') == 0"},{'walk':"query.modified_move_speed > 0.02 && query.property('lanternmap:camp_activity') == 0"},{'sleep':"query.property('lanternmap:camp_activity') == 1"},{'watch':"query.property('lanternmap:camp_activity') == 2"},{'warning':"query.property('lanternmap:warning') && query.property('lanternmap:camp_role') == 0"},{'throw_tell':"query.property('lanternmap:warning') && query.property('lanternmap:camp_role') == 1"}]
desc['scripts']['animate'].extend([{'carry_food':"query.property('lanternmap:camp_food') == 1"},{'cook_food':"query.property('lanternmap:camp_food') == 2"}])
emit(path,obj)
path=RP/'render_controllers'/'camp_watcher.render.json';obj=json.loads(path.read_text(encoding='utf8'))
obj['render_controllers']['controller.render.lanternmap.camp_watcher']['part_visibility'].append({'camp_food':"query.property('lanternmap:camp_food') > 0"})
emit(path,obj)
for lang,jp,canvas in [('ja_JP','ヨルガラ','古い天幕'),('en_US','Dusk scavenger','Weathered canvas')]:
 p=RP/'texts'/(lang+'.lang');labels={'entity.'+N+name+'.name':jp,'tile.lanternmap:camp_canvas.name':canvas};lines=[l for l in p.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in labels];p.write_text('\n'.join(lines+[k+'='+v for k,v in labels.items()])+'\n',encoding='utf8')
print('Original dusk scavenger and weathered canvas')

# Fictional seed-sized stone effect, no intrinsic game damage or world mutation.
name='camp_pebble'
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':N+name,'is_spawnable':False,'is_summonable':True},'components':{'minecraft:collision_box':{'width':.18,'height':.18},'minecraft:physics':{'has_gravity':False,'has_collision':True},'minecraft:projectile':{'gravity':0,'inertia':1,'liquid_inertia':1,'multiple_targets':False,'on_hit':{'impact_damage':{'damage':0,'knockback':False},'stick_in_ground':{}}},'minecraft:timer':{'time':2,'looping':False,'time_down_event':{'event':N+'expire','target':'self'}}},'events':{N+'expire':{'add':{'component_groups':['expire']}}},'component_groups':{'expire':{'minecraft:instant_despawn':{}}}}})
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[C([-1,0,-1],[2,2,2]),C([-.5,2,-.5],[1,1,1],(24,24))])],96,96,1,1,[0,.1,0]))
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/camp_watcher'},'geometry':{'default':'geometry.lanternmap.'+name},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
print('Original camp role equipment and pebble')

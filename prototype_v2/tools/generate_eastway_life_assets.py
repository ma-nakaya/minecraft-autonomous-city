# -*- coding: utf-8 -*-
"""Original Eastway ridge lizard: segmented tapering tail, low body, four feet, mossy back."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:'; name='ridge_lizard'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
bs=[bone('root',[0,0,0],[]),bone('body',[0,3,0],[C([-3,1,-4],[6,4,9]),C([-3,0,-3],[6,1,7],(24,24)),C([-1,5,-3],[2,1,3],(48,48)),C([-1,5,1],[2,1,3],(48,48))],'root'),
 bone('head',[0,3,-4],[C([-3,1,-8],[6,4,4]),C([-2,1,-10],[4,2,3],(24,24)),C([-3,3,-8],[1,1,2],(48,48)),C([2,3,-8],[1,1,2],(48,48))],'body'),
 bone('tail1',[0,3,5],[C([-2,1,5],[4,3,6])],'body'),
 bone('tail2',[0,2,11],[C([-1,1,11],[2,2,6],(24,24))],'tail1'),
 bone('tail3',[0,1,17],[C([-.5,.5,17],[1,1,5],(48,48))],'tail2')]
for i,(x,z) in enumerate([(-5,-4),(3,-4),(-5,3),(3,3)]):bs.append(bone('leg'+str(i),[x,2,z],[C([x,0,z],[2,2,3],(24,24)),C([x,0,z-1],[2,1,1],(48,48))],'root'))
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,3,2,[0,.5,0]))
art=Art(96,96);art.noise(0,0,96,96,(111,108,76),random.Random(name),13);art.noise(24,24,48,48,(192,168,98),random.Random(name+'flank'),8);art.noise(48,48,24,24,(37,61,48),random.Random(name+'moss'),7)
for i in range(3,24,5):art.line(i,0,i,23,(67,99,56))
art.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'sheltered':{'type':'bool','default':False,'client_sync':True}}}
comps={'minecraft:type_family':{'family':['lanternmap_eastway_life',name]},'minecraft:health':{'value':5,'max':5},'minecraft:collision_box':{'width':.50,'height':.40},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.16},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps}})
p='animation.lanternmap.'+name
legs={b['name']:{'rotation':['math.sin(query.anim_time*550+'+str(i*180)+')*30',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
walk={**legs,'tail1':{'rotation':[0,'math.sin(query.anim_time*310)*20',0]},'tail2':{'rotation':[0,'math.sin(query.anim_time*310-45)*25',0]},'tail3':{'rotation':[0,'math.sin(query.anim_time*310-90)*30',0]}}
idle={'head':{'rotation':['math.sin(query.anim_time*80)*4',0,0]},'tail1':{'rotation':[0,'math.sin(query.anim_time*90)*5',0]}}
hide={'body':{'position':[0,-.4,0]},'head':{'rotation':[-8,0,0]},'tail1':{'rotation':[0,32,0]},'tail2':{'rotation':[0,32,0]}}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.walk':{'loop':True,'bones':walk},p+'.idle':{'loop':True,'bones':idle},p+'.hide':{'loop':True,'bones':hide}}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','hide')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'hide':"query.property('lanternmap:sheltered')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,label in [('ja_JP','イワセトカゲ'),('en_US','Mossridge lizard')]:
 f=RP/'texts'/(lang+'.lang');key='entity.'+N+name+'.name';lines=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];f.write_text('\n'.join(lines+[key+'='+label])+'\n',encoding='utf8')
print('Original Eastway mossridge lizard assets')

# -*- coding: utf-8 -*-
"""Original aquatic Springwood keeper, fin ears, shell collar, work apron."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:';name='spring_keeper'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
bs=[bone('root',[0,0,0],[]),
 bone('body',[0,13,0],[C([-4,10,-3],[8,11,6]),C([-4,9,-5],[8,11,2],(32,32)),C([-4,19,-4],[8,2,7],(64,64)),C([-2,11,-6],[4,3,1],(64,64))],'root'),
 bone('head',[0,21,0],[C([-4,21,-4],[8,7,8],(32,32)),C([-2,23,-5],[4,2,1],(64,64)),C([-7,22,-1],[3,4,2],(64,64)),C([4,22,-1],[3,4,2],(64,64)),C([-8,23,0],[1,2,1],(32,32)),C([7,23,0],[1,2,1],(32,32)),C([-1,28,0],[2,1,4],(64,64))],'body'),
 bone('arm_l',[5,20,0],[C([4,11,-2],[3,10,4]),C([4,9,-2],[3,3,4],(32,32))],'body'),
 bone('arm_r',[-5,20,0],[C([-7,11,-2],[3,10,4]),C([-7,9,-2],[3,3,4],(32,32))],'body'),
 bone('leg_l',[2,11,0],[C([1,2,-2],[3,9,4],(32,32)),C([0,0,-5],[4,2,6],(64,64))],'root'),
 bone('leg_r',[-2,11,0],[C([-4,2,-2],[3,9,4],(32,32)),C([-4,0,-5],[4,2,6],(64,64))],'root'),
 bone('tail',[0,12,3],[C([-2,8,3],[4,8,2],(64,64)),C([-1,6,4],[2,3,4],(64,64))],'body')]
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,3,3,[0,1,0]))
art=Art(128,128);art.noise(0,0,128,128,(74,110,101),random.Random(name),10);art.noise(32,32,64,64,(88,171,168),random.Random('crest'),9);art.noise(64,64,32,32,(215,179,112),random.Random('beak'),6)
for x in range(0,32,6):art.line(x,0,x,31,(155,124,78))
art.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+k:{'type':'bool','default':False,'client_sync':True} for k in ['working','talking','resting']}}
comps={'minecraft:type_family':{'family':['lanternmap_spring_keeper']},'minecraft:health':{'value':20,'max':20},'minecraft:collision_box':{'width':.65,'height':1.85},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.18},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]},'minecraft:interact':{'interactions':[{'cooldown':0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.spring_keeper','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'talk_request','target':'self'}}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps,'events':{N+'talk_request':{}}}})
p='animation.lanternmap.'+name;walk={k:{'rotation':['math.sin(query.anim_time*320+'+str(i*180)+')*24',0,0]} for i,k in enumerate(['leg_l','leg_r','arm_r','arm_l'])};walk['tail']={'rotation':[0,'math.sin(query.anim_time*140)*10',0]}
idle={'head':{'rotation':['math.sin(query.anim_time*70)*3',0,0]}}
work={'arm_r':{'rotation':['-45+math.sin(query.anim_time*250)*20',0,0]},'head':{'rotation':[10,0,0]}}
talk={'head':{'rotation':['math.sin(query.anim_time*90)*6',0,0]},'arm_l':{'rotation':[-15,0,0]}}
rest={'body':{'rotation':[7,0,0]},'head':{'rotation':[12,0,0]}}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.'+k:{'loop':True,'bones':v} for k,v in {'walk':walk,'idle':idle,'work':work,'talk':talk,'rest':rest}.items()}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','work','talk','rest')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'work':"query.property('lanternmap:working')"},{'talk':"query.property('lanternmap:talking')"},{'rest':"query.property('lanternmap:resting')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,vals in [('ja_JP',{'entity.'+N+name+'.name':'水番イオ','action.interact.lanternmap.spring_keeper':'話す'}),('en_US',{'entity.'+N+name+'.name':'Io, spring keeper','action.interact.lanternmap.spring_keeper':'Talk'})]:
 f=RP/'texts'/(lang+'.lang');rows=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in vals];f.write_text('\n'.join(rows+[k+'='+v for k,v in vals.items()])+'\n',encoding='utf8')
print('Original Io aquatic spring keeper')

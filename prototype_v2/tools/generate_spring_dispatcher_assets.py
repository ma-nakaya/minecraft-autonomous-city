# -*- coding: utf-8 -*-
"""Original masked courier with travel cloak and dispatch satchel."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:';name='spring_dispatcher'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
bs=[bone('root',[0,0,0],[]),
 bone('body',[0,13,0],[C([-4,10,-3],[8,11,6]),C([-5,8,2],[10,12,2],(32,32)),C([-4,19,-4],[8,2,7],(64,64)),C([-4,11,-5],[5,4,2],(64,64))],'root'),
 bone('head',[0,21,0],[C([-4,21,-4],[8,7,8],(32,32)),C([-4,22,-5],[8,5,1],(64,64)),C([-5,21,-3],[1,8,7],(32,32)),C([4,21,-3],[1,8,7],(32,32)),C([-5,28,-3],[10,2,7],(32,32))],'body'),
 bone('arm_l',[5,20,0],[C([4,11,-2],[3,10,4]),C([4,9,-2],[3,3,4],(32,32))],'body'),
 bone('arm_r',[-5,20,0],[C([-7,11,-2],[3,10,4]),C([-7,9,-2],[3,3,4],(32,32))],'body'),
 bone('leg_l',[2,11,0],[C([1,2,-2],[3,9,4],(32,32)),C([0,0,-5],[4,2,6],(64,64))],'root'),
 bone('leg_r',[-2,11,0],[C([-4,2,-2],[3,9,4],(32,32)),C([-4,0,-5],[4,2,6],(64,64))],'root'),
 bone('satchel',[0,12,3],[C([-3,8,4],[6,7,3],(64,64))],'body')]
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,3,3,[0,1,0]))
art=Art(128,128);art.noise(0,0,128,128,(55,47,69),random.Random(name),10);art.noise(32,32,64,64,(104,77,114),random.Random('crest'),9);art.noise(64,64,32,32,(213,193,157),random.Random('beak'),6)
for x in range(0,32,6):art.line(x,0,x,31,(92,77,110))
art.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+k:{'type':'bool','default':False,'client_sync':True} for k in ['warning','retreating']}}
comps={'minecraft:type_family':{'family':['lanternmap_dispatcher','monster']},'minecraft:health':{'value':18,'max':18},'minecraft:collision_box':{'width':.65,'height':1.85},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.18},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}}

emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps,'events':{}}})
p='animation.lanternmap.'+name;walk={k:{'rotation':['math.sin(query.anim_time*320+'+str(i*180)+')*24',0,0]} for i,k in enumerate(['leg_l','leg_r','arm_r','arm_l'])};walk['satchel']={'rotation':[0,'math.sin(query.anim_time*140)*10',0]}
idle={'head':{'rotation':['math.sin(query.anim_time*70)*3',0,0]}}
work={'arm_r':{'rotation':['-100+math.sin(query.anim_time*220)*35',0,0]},'body':{'rotation':[8,0,0]}}
talk={'head':{'rotation':['math.sin(query.anim_time*90)*6',0,0]},'arm_l':{'rotation':[-15,0,0]}}
rest={'body':{'rotation':[7,0,0]},'head':{'rotation':[12,0,0]}}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.'+k:{'loop':True,'bones':v} for k,v in {'walk':walk,'idle':idle,'work':work,'talk':talk,'rest':rest}.items()}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','work','rest')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'work':"query.property('lanternmap:warning')"},{'rest':"query.property('lanternmap:retreating')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,vals in [('ja_JP',{'entity.'+N+name+'.name':'巡り手の使い','action.interact.lanternmap.spring_dispatcher':'話す'}),('en_US',{'entity.'+N+name+'.name':'Masked courier','action.interact.lanternmap.spring_dispatcher':'Talk'})]:
 f=RP/'texts'/(lang+'.lang');rows=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in vals];f.write_text('\n'.join(rows+[k+'='+v for k,v in vals.items()])+'\n',encoding='utf8')
print('Original masked courier')

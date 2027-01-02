# -*- coding: utf-8 -*-
"""Original leader of the Cycle: fractured crown, layered robe and luminous engine staff."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:';name='final_regent'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
bs=[bone('root',[0,0,0],[]),
 bone('body',[0,16,0],[C([-5,13,-4],[10,13,8]),C([-7,7,2],[14,18,3],(32,32)),C([-6,24,-5],[12,3,10],(64,64)),C([-6,13,-5],[12,3,2],(64,64)),C([-8,21,-3],[4,6,7],(32,32)),C([4,21,-3],[4,6,7],(32,32))],'root'),
 bone('head',[0,27,0],[C([-4,27,-4],[8,8,8],(32,32)),C([-4,28,-5],[8,6,1],(64,64)),C([-6,34,-3],[12,2,7],(64,64)),C([-6,36,-3],[2,5,2],(64,64)),C([4,36,-3],[2,5,2],(64,64)),C([-1,36,-4],[2,6,2],(64,64))],'body'),
 bone('arm_l',[6,25,0],[C([6,12,-2],[4,13,5]),C([6,10,-3],[5,4,6],(64,64))],'body'),
 bone('arm_r',[-6,25,0],[C([-10,12,-2],[4,13,5]),C([-11,10,-3],[5,4,6],(64,64)),C([-10,0,-1],[2,18,3],(32,32)),C([-12,19,-3],[6,5,6],(64,64)),C([-11,24,-2],[4,3,4],(64,64))],'body'),
 bone('leg_l',[3,13,0],[C([1,2,-2],[4,11,5]),C([1,0,-5],[5,2,7],(32,32))],'root'),
 bone('leg_r',[-3,13,0],[C([-5,2,-2],[4,11,5]),C([-6,0,-5],[5,2,7],(32,32))],'root'),
 bone('mantle',[0,22,3],[C([-7,9,5],[14,14,2],(32,32)),C([-4,7,6],[8,2,2],(64,64))],'body')]
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,4,4,[0,1.5,0]))
art=Art(128,128);art.noise(0,0,128,128,(41,27,54),random.Random(name),11);art.noise(32,32,64,64,(72,37,88),random.Random('final mantle'),8);art.noise(64,64,32,32,(109,216,212),random.Random('final light'),6)
for x in range(0,32,6):art.line(x,0,x,31,(147,106,174))
art.save(RP/'textures/entity'/(name+'.png'))
props={N+k:{'type':'bool','default':False,'client_sync':True} for k in ['warning','striking','shielded','pulse','phase_shift']}
props[N+'attack_request']={'type':'bool','default':False,'client_sync':False}
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':props}
comps={'minecraft:type_family':{'family':['lanternmap_final_regent','monster']},'minecraft:health':{'value':96,'max':96},'minecraft:collision_box':{'width':1.0,'height':2.55},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.29},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:interact':{'interactions':[{'cooldown':0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.final_regent','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'request_hit','target':'self'}}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps,'events':{N+'request_hit':{'set_property':{N+'attack_request':True}}}}})
p='animation.lanternmap.'+name
walk={k:{'rotation':['math.sin(query.anim_time*300+'+str(i*180)+')*22',0,0]} for i,k in enumerate(['leg_l','leg_r','arm_r','arm_l'])};walk['mantle']={'rotation':['math.sin(query.anim_time*110)*8',0,0]}
idle={'head':{'rotation':['math.sin(query.anim_time*60)*3',0,0]}}
warning={'arm_r':{'rotation':['-85+math.sin(query.anim_time*360)*18',0,0]},'head':{'rotation':[-8,0,0]}}
strike={'arm_r':{'rotation':[-130,0,-24]},'body':{'rotation':[16,0,0]}}
shield={'arm_l':{'rotation':[-75,0,-22]},'arm_r':{'rotation':[-45,0,0]}}
pulse={'arm_r':{'rotation':[-155,0,0]},'arm_l':{'rotation':[-95,0,20]},'head':{'rotation':[-18,0,0]},'mantle':{'rotation':[20,0,0]}}
animations={'walk':walk,'idle':idle,'warning':warning,'strike':strike,'shield':shield,'pulse':pulse}
# Raise the staff and rebuild the shield after each real HP threshold. 5.5 s, no input lock.
phase_shift={'animation_length':5.5,'loop':False,'override_previous_animation':True,'bones':{
 'body':{'rotation':{'0.0':[12,0,0],'0.7':[-9,0,0],'2.6':[-4,0,0],'4.8':[1,0,0],'5.5':[0,0,0]}},
 'head':{'rotation':{'0.0':[18,0,0],'0.9':[-15,0,0],'3.5':[-9,0,0],'5.5':[0,0,0]}},
 'arm_r':{'rotation':{'0.0':[-30,0,-8],'1.1':[-155,0,-12],'3.7':[-152,0,-12],'4.7':[-78,0,-12],'5.5':[-45,0,0]}},
 'arm_l':{'rotation':{'0.0':[-25,0,8],'1.1':[-75,0,48],'3.7':[-75,0,48],'4.7':[-75,0,-22],'5.5':[-75,0,-22]}},
 'mantle':{'rotation':{'0.0':[0,0,0],'1.1':[-25,0,0],'2.4':[16,0,0],'3.7':[-12,0,0],'5.5':[0,0,0]}}
}}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{**{p+'.'+k:{'loop':True,'bones':v} for k,v in animations.items()},p+'.phase_shift':phase_shift}})
sh="query.property('lanternmap:phase_shift')";base_animate=[{'idle':'!'+sh},{'walk':'(query.modified_move_speed > 0.02) && !'+sh}]
for k,prop in [('shield','shielded'),('warning','warning'),('strike','striking'),('pulse','pulse')]:base_animate.append({k:"(query.property('lanternmap:"+prop+"')) && !"+sh})
base_animate.append({'phase_shift':sh})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{**{k:p+'.'+k for k in animations},'phase_shift':p+'.phase_shift'},'scripts':{'animate':base_animate},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,vals in [('ja_JP',{'entity.'+N+name+'.name':'巡り手の長 レグナ','action.interact.lanternmap.final_regent':'攻撃'}),('en_US',{'entity.'+N+name+'.name':'Regna, Lord of the Cycle','action.interact.lanternmap.final_regent':'Attack'})]:
 f=RP/'texts'/(lang+'.lang');rows=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in vals];f.write_text('\n'.join(rows+[k+'='+v for k,v in vals.items()])+'\n',encoding='utf8')
print('Original final regent')

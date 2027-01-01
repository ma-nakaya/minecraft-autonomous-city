# -*- coding: utf-8 -*-
"""Original woodland ram with layered bark armor and amber crest."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:';name='bark_ram'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
bs=[bone('root',[0,0,0],[]),
 bone('body',[0,11,0],[C([-7,6,-8],[14,12,19]),C([-8,12,-7],[16,5,17],(32,32)),C([-6,17,-5],[12,4,13],(32,32)),C([-5,21,-3],[10,2,9],(64,64))],'root'),
 bone('head',[0,13,-8],[C([-6,8,-16],[12,11,9]),C([-4,8,-20],[8,5,5],(32,32)),C([-7,14,-18],[2,2,3],(64,64)),C([5,14,-18],[2,2,3],(64,64)),C([-3,18,-17],[6,5,4],(64,64)),C([-5,20,-15],[10,4,3],(64,64))],'body'),
 bone('crest_l',[-5,18,-11],[C([-10,17,-13],[5,3,4],(64,64)),C([-11,18,-17],[3,4,5],(64,64))],'head'),
 bone('crest_r',[5,18,-11],[C([5,17,-13],[5,3,4],(64,64)),C([8,18,-17],[3,4,5],(64,64))],'head'),
 bone('tail',[0,11,11],[C([-2,9,10],[4,4,6],(32,32))],'body')]
for i,(x,z) in enumerate([(-6,-7),(2,-7),(-6,5),(2,5)]):bs.append(bone('leg'+str(i),[x+2,8,z+2],[C([x,0,z],[4,9,5]),C([x,0,z-1],[4,2,6],(32,32))],'root'))
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,4,3,[0,1,0]))
art=Art(128,128);art.noise(0,0,128,128,(68,80,48),random.Random(name),12);art.noise(32,32,64,64,(119,92,60),random.Random('bark'),12);art.noise(64,64,32,32,(206,150,58),random.Random('amber'),12)
for x in range(0,31,5):art.line(x,1,x+2,30,(44,62,37))
art.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+k:{'type':'bool','default':False,'client_sync':True} for k in ('warning','rushing','recovering')}}
comps={'minecraft:type_family':{'family':['lanternmap_ridge','monster']},'minecraft:health':{'value':24,'max':24},'minecraft:collision_box':{'width':.9,'height':1.45},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.24},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:interact':{'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}}
comps['minecraft:loot']={'table':'loot_tables/entities/bark_ram.json'}
emit(BP/'loot_tables/entities'/('bark_ram.json'),{'pools':[{'rolls':1,'entries':[{'type':'item','name':'lanternmap:material_resin','weight':1}]}]})
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps,'events':{N+'attack_request':{}}}})
p='animation.lanternmap.'+name
walk={('leg'+str(i)):{'rotation':['math.sin(query.anim_time*450+'+str((i%2+i//2)%2*180)+')*30',0,0]} for i in range(4)}
idle={'tail':{'rotation':[0,'math.sin(query.anim_time*120)*12',0]}}
tell={'head':{'rotation':[28,0,0]},'body':{'rotation':[10,0,0]},'leg0':{'rotation':['math.sin(query.anim_time*850)*22',0,0]},'leg1':{'rotation':[12,0,0]}}
rush={'head':{'rotation':[35,0,0]},'body':{'rotation':[9,0,0]},**{('leg'+str(i)):{'rotation':['math.sin(query.anim_time*800+'+str(i%2*180)+')*44',0,0]} for i in range(4)}}
recover={'head':{'rotation':[18,0,0]},'body':{'rotation':[-7,0,0]}}
anims={'idle':idle,'walk':walk,'tell':tell,'rush':rush,'recover':recover}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.'+k:{'loop':True,'bones':v} for k,v in anims.items()}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in anims},'scripts':{'animate':['idle',{'walk':"query.modified_move_speed > 0.02 && !query.property('lanternmap:rushing')"},{'tell':"query.property('lanternmap:warning')"},{'rush':"query.property('lanternmap:rushing')"},{'recover':"query.property('lanternmap:recovering')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,lab in [('ja_JP','マキヅノ'),('en_US','Bark ram')]:
 f=RP/'texts'/(lang+'.lang');key='entity.'+N+name+'.name';rows=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];f.write_text('\n'.join(rows+[key+'='+lab])+'\n',encoding='utf8')
print('Original bark ram')

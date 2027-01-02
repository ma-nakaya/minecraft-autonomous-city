# -*- coding: utf-8 -*-
'''Original windridge grazer: small sweeping-horn, dark-leg and golden-stripe silhouette.'''
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random
N='lanternmap:';name='wind_fawn'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
bs=[bone('root',[0,0,0],[]),
 bone('body',[0,6,0],[C([-4,4,-6],[8,7,13]),C([-3,10,-3],[6,2,9],(24,24))],'root'),
 bone('head',[0,8,-5],[C([-2,7,-8],[4,7,4]),C([-3,10,-12],[6,5,6]),C([-2,10,-15],[4,3,4],(48,48)),C([-5,13,-10],[3,2,4],(24,24)),C([2,13,-10],[3,2,4],(24,24)),C([-4,15,-9],[2,4,2],(48,48)),C([-5,18,-7],[2,2,4],(48,48)),C([2,15,-9],[2,4,2],(48,48)),C([3,18,-7],[2,2,4],(48,48))],'body'),
 bone('tail',[0,7,7],[C([-1,6,7],[2,2,5],(24,24)),C([-1,5,12],[2,2,2],(48,48))],'body')]
for i,(x,z) in enumerate([(-3,-5),(2,-5),(-3,4),(2,4)]):bs.append(bone('leg'+str(i),[x,5,z],[C([x,1,z],[2,5,2]),C([x,0,z-1],[2,2,3],(48,48))],'root'))
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,2.5,2.5,[0,.7,0]))
a=Art(96,96);a.noise(0,0,96,96,(129,113,72),random.Random(name),10);a.noise(24,24,48,48,(212,184,108),random.Random(name+'mane'),9);a.noise(48,48,24,24,(49,56,47),random.Random(name+'hooves'),9)
for i in range(3,24,5):a.line(i,4,i+1,23,(182,155,91))
a.save(RP/'textures/entity'/(name+'.png'))
desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
components={'minecraft:type_family':{'family':['lanternmap_windridge',name]},'minecraft:health':{'value':7,'max':7},'minecraft:collision_box':{'width':.48,'height':1.1},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.22},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]}}
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':components}})
p='animation.lanternmap.'+name
anim={p+'.idle':{'loop':True,'bones':{'head':{'rotation':['math.sin(query.anim_time*70)*8',0,0]},'tail':{'rotation':[0,'math.sin(query.anim_time*90)*15',0]}}},p+'.walk':{'loop':True,'bones':{'leg'+str(i):{'rotation':['math.sin(query.anim_time*480+'+str(180*i)+')*28',0,0]} for i in range(4)}},p+'.warning':{'loop':True,'bones':{'head':{'rotation':[-12,0,0]},'tail':{'rotation':[-18,0,0]}}}}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':anim})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('idle','walk','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,label in [('ja_JP','カザシカ'),('en_US','Wind fawn')]:
 q=RP/'texts'/(lang+'.lang');key='entity.'+N+name+'.name';lines=[l for l in q.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=key];q.write_text('\n'.join(lines+[key+'='+label])+'\n',encoding='utf8')
print('Original windridge fawn')

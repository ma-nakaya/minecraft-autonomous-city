# -*- coding: utf-8 -*-
"""Original pipe-shell creature and collectible; no third-party assets."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
from PIL import Image,ImageDraw
import json,random
N='lanternmap:'
name='pipe_shell'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
# Low asymmetric shell, four small feet, orange warning organ.
bs=[bone('root',[0,0,0],[]),bone('carapace',[0,5,0],[C([-6,2,-6],[12,7,12]),C([-5,9,-4],[10,3,8],(32,32)),C([-3,12,-2],[6,2,5],(32,32))],'root'),bone('head',[0,5,-5],[C([-4,3,-10],[8,6,6]),C([-2,7,-11],[4,3,2],(32,32))],'root')]
for i,(x,z) in enumerate([(-7,-5),(5,-5),(-7,3),(5,3)]):bs.append(bone('leg'+str(i),[x+1,3,z+1],[C([x,0,z],[3,4,3])],'root'))
emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,3,2,[0,.6,0]))
a=Art(96,96);a.noise(0,0,96,96,(68,107,111),random.Random(name),9);a.noise(32,32,60,60,(205,142,60),random.Random('warning'),8)
for i in range(0,32,6):a.line(i,0,i+4,28,(42,67,74))
a.save(RP/'textures/entity'/(name+'.png'))
emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}},'components':{'minecraft:type_family':{'family':['lanternmap_tutorial',name]},'minecraft:health':{'value':6,'max':6},'minecraft:collision_box':{'width':.8,'height':.8},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.17},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:interact':{'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}},'events':{N+'attack_request':{}}}})
prefix='animation.lanternmap.'+name
legs={b['name']:{'rotation':['math.sin(query.anim_time*430+'+str(i*180)+')*23',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{prefix+'.walk':{'loop':True,'bones':legs},prefix+'.idle':{'loop':True,'bones':{'head':{'rotation':['math.sin(query.anim_time*80)*5',0,0]}}},prefix+'.warning':{'loop':True,'bones':{'carapace':{'scale':['1+math.sin(query.anim_time*420)*.08','1+math.sin(query.anim_time*420)*.15','1+math.sin(query.anim_time*420)*.08']},'head':{'rotation':[-22,0,0]}}}}})
emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:prefix+'.'+k for k in ('walk','idle','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
item='material_pipe_shell';im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.polygon([(4,23),(5,13),(12,5),(20,6),(28,15),(24,25),(12,29)],fill=(80,124,131),outline=(35,58,66),width=3);d.line((10,23,11,13,18,10,24,17),fill=(208,145,71),width=3);im.save(RP/'textures/items'/(item+'.png'))
ip=RP/'textures/item_texture.json';it=json.loads(ip.read_text(encoding='utf8'));it['texture_data']['lanternmap_'+item]={'textures':'textures/items/'+item};emit(ip,it)
emit(BP/'items'/(item+'.json'),{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+item,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+item}},'minecraft:display_name':{'value':'item.'+N+item+'.name'},'minecraft:max_stack_size':64}}})
labels={'entity.'+N+name+'.name':('管殻虫','Pipe-shell creature'),'item.'+N+item+'.name':('管殻片','Pipe-shell fragment')}
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');lines=p.read_text(encoding='utf8').splitlines();lines=[l for l in lines if l.split('=',1)[0] not in labels];lines.extend(k+'='+v[i] for k,v in labels.items());p.write_text('\n'.join(lines)+'\n',encoding='utf8')
print('Original pipe-shell creature and fragment')

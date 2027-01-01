# -*- coding: utf-8 -*-
"""Two original cave creatures with different silhouettes, habitats and attack animations."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import random,json
N='lanternmap:'
for name,hostile,jp,en,base,accent in [
 ('mine_claw',True,'カゲヅメ','Shade claw',(75,59,85),(214,125,82)),
 ('glow_crawler',False,'ホタルモグリ','Glow burrower',(56,104,107),(232,219,91))]:
 def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24))
 if hostile:
  bs=[bone('root',[0,0,0],[]),bone('body',[0,5,0],[C([-5,3,-6],[10,8,13]),C([-4,10,-4],[8,3,9],(24,24)),C([-2,13,0],[4,3,4],(24,24))],'root'),
      bone('head',[0,6,-6],[C([-4,3,-11],[8,7,6]),C([-3,5,-14],[2,2,4],(48,48)),C([1,5,-14],[2,2,4],(48,48))],'body')]
  for side,sg in [('l',1),('r',-1)]:
   x=5*sg
   bs.append(bone('claw'+side,[x,4,-5],[C([x if sg>0 else x-5,2,-13],[5,4,10],(24,24)),C([x+2 if sg>0 else x-4,1,-16],[2,2,4],(48,48))],'root'))
   for i,z in enumerate((-2,4,8)):bs.append(bone('leg'+side+str(i),[x,4,z],[C([x if sg>0 else x-3,0,z],[4,4,3])],'root'))
 else:
  bs=[bone('root',[0,0,0],[]),bone('body',[0,3,0],[C([-3,1,-4],[6,4,7]),C([-2,1,-8],[4,4,4],(48,48)),C([-1,5,-8],[1,3,1],(24,24)),C([1,5,-8],[1,3,1],(24,24))],'root'),bone('glow',[0,3,3],[C([-4,2,2],[8,5,6],(24,24)),C([-2,7,3],[4,2,4],(24,24))],'body')]
  for side,sg in [('l',1),('r',-1)]:
   x=3*sg
   for i,z in enumerate((-3,1,3)):bs.append(bone('leg'+side+str(i),[x,3,z],[C([x if sg>0 else x-2,0,z],[3,2,2])],'root'))
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,3 if hostile else 2,2,[0,.4,0]))
 art=Art(96,96);art.noise(0,0,96,96,base,random.Random(name),10);art.noise(24,24,48,48,accent,random.Random(name+'accent'),6);art.noise(48,48,24,24,(30,39,53),random.Random(name+'dark'),8)
 for i in range(0,24,5):art.line(i,0,min(i+3,23),23,accent)
 art.save(RP/'textures/entity'/(name+'.png'))
 desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':{N+'warning':{'type':'bool','default':False,'client_sync':True}}}
 components={'minecraft:type_family':{'family':['lanternmap_mine',name]},'minecraft:health':{'value':12 if hostile else 4,'max':12 if hostile else 4},'minecraft:collision_box':{'width':.95 if hostile else .5,'height':.9 if hostile else .5},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.24 if hostile else .16},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}}
 if hostile:components['minecraft:interact']={'interactions':[{'cooldown':0.0,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':N+'attack_request','target':'self'}}]}
 else:components['minecraft:damage_sensor']={'triggers':[{'cause':'all','deals_damage':False}]}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':components,'events':{N+'attack_request':{}} if hostile else {}}})
 p='animation.lanternmap.'+name;legs={b['name']:{'rotation':['math.sin(query.anim_time*480+'+str(i*180)+')*25',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
 idle={'body':{'rotation':['math.sin(query.anim_time*80)*4',0,0]}}
 if hostile:warning={'clawl':{'rotation':[-22,20,-12]},'clawr':{'rotation':[-22,-20,12]},'head':{'rotation':[-12,0,0]}}
 else:warning={'glow':{'scale':[1.1,1.1,1.1]}}
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.walk':{'loop':True,'bones':legs},p+'.idle':{'loop':True,'bones':idle},p+'.warning':{'loop':True,'bones':warning}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:p+'.'+k for k in ('walk','idle','warning')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'warning':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 for lang,lab in [('ja_JP',jp),('en_US',en)]:
  q=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in q.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];q.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')
print('Original mine claw and glow burrower models, textures and animations')

# Owned mine claw uses the original wild model/animation with its own contract
# shell colours. A separate behavior entity cannot be mistaken for a wild slot.
from copy import deepcopy
name='bond_mine_claw';wild='mine_claw'
v=json.loads((BP/'entities'/ (wild+'.json')).read_text(encoding='utf8'))
e=v['minecraft:entity'];e['description']['identifier']=N+name;e['description']['properties'][N+'bonded']={'type':'bool','default':True,'client_sync':True}
c=e['components'];c['minecraft:type_family']={'family':['lanternmap_bond',name]};c.pop('minecraft:interact',None);e['events']={};emit(BP/'entities'/(name+'.json'),v)
art=Art(96,96);art.noise(0,0,96,96,(80,83,90),random.Random(name),10);art.noise(24,24,48,48,(188,156,77),random.Random(name+'accent'),6);art.noise(48,48,24,24,(30,39,53),random.Random(name+'dark'),8)
for i in range(0,24,5):art.line(i,0,min(i+3,23),23,(198,166,77))
art.save(RP/'textures/entity'/(name+'.png'))
v=json.loads((RP/'entity'/(wild+'.entity.json')).read_text(encoding='utf8'));d=v['minecraft:client_entity']['description'];d['identifier']=N+name;d['textures']['default']='textures/entity/'+name;emit(RP/'entity'/(name+'.entity.json'),v)
for lang,lab in [('ja_JP','カゲヅメ'),('en_US','Kagezume')]:
 q=RP/'texts'/(lang+'.lang');label='entity.'+N+name+'.name';lines=[l for l in q.read_text(encoding='utf8').splitlines() if l.split('=',1)[0]!=label];q.write_text('\n'.join(lines+[label+'='+lab])+'\n',encoding='utf8')

# Original cracked stone cube, visibly distinct from surrounding walls.
a=Art(16,16);a.noise(0,0,16,16,(83,92,105),random.Random('claw_rock'),9)
for x,y,u,v in [(1,0,5,5),(5,5,4,9),(4,9,9,12),(9,12,8,15),(5,5,10,4),(10,4,14,0),(9,12,15,10)]:
 a.line(x,y,u,v,(31,38,50));a.line(x+1,y,u+1,v,(152,148,128))
a.save(RP/'textures/blocks/claw_rock.png')
f=BP/'blocks/stone.json';b=json.loads(f.read_text(encoding='utf8'));b['format_version']='1.21.90';b['minecraft:block']['description']['identifier']=N+'claw_rock';c=b['minecraft:block']['components'];c['minecraft:material_instances']['*']['texture']='lanternmap_claw_rock';c['minecraft:destructible_by_explosion']['explosion_resistance']=100;c['minecraft:loot']='loot_tables/blocks/field_empty.json';c[N+'field_interact']={};emit(BP/'blocks/claw_rock.json',b)
f=RP/'textures/terrain_texture.json';t=json.loads(f.read_text(encoding='utf8'));t['texture_data']['lanternmap_claw_rock']={'textures':'textures/blocks/claw_rock'};emit(f,t)
for language,label in [('ja_JP','ひびの入った岩'),('en_US','Cracked vein rock')]:
 f=RP/'texts'/(language+'.lang');t=f.read_text(encoding='utf8');line='tile.lanternmap:claw_rock.name='+label
 if line not in t.splitlines():f.write_text(t.rstrip()+'\n'+line+'\n',encoding='utf8')

# -*- coding: utf-8 -*-
"""Unique East Reach plants, lure lantern and two original creature silhouettes."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
from PIL import Image, ImageDraw
import json,random
N='lanternmap:'
tp=RP/'textures/terrain_texture.json';tt=json.loads(tp.read_text(encoding='utf8'))
ip=RP/'textures/item_texture.json';it=json.loads(ip.read_text(encoding='utf8'))
plants={
 'veilflower':((103,176,164),'薄霞花','Veilflower',[([-1,0,-1],[2,13,2]),([-5,3,-2],[9,2,4]),([-5,10,-5],[4,3,4]),([1,10,-5],[4,3,4]),([-5,10,1],[4,3,4]),([1,10,1],[4,3,4]),([-2,12,-2],[4,3,4])]),
 'amberroot':((192,112,53),'琥根草','Amberroot',[([-5,0,-4],[10,4,8]),([-4,3,-2],[3,8,4]),([2,2,-2],[3,10,4]),([-3,9,-3],[4,4,6]),([2,11,-1],[5,3,3])])
}
labels={}
for id,(col,ja,en,parts) in plants.items():
 name='east_'+id;a=Art(32,32);rng=random.Random(name);a.noise(0,0,32,32,col,rng,9)
 for x in range(3,30,7):a.line(x,0,x-2,31,tuple(min(255,c+29) for c in col))
 a.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(a,b,(0,0),uvsize=(32,32)) for a,b in parts])],32,32,2,2,[0,.5,0]))
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':{'minecraft:geometry':'geometry.lanternmap.'+name,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-7,0,-7],'size':[14,16,14]},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.5},'minecraft:destructible_by_explosion':{'explosion_resistance':100},'minecraft:loot':'loot_tables/blocks/field_empty.json','lanternmap:field_interact':{},**({'minecraft:light_emission':2} if id=='veilflower' else {})}}})
 labels['tile.'+N+name+'.name']=(ja,en)
for id,ja,en,col in [('material_veilflower','薄霞花の花弁','Veil petals',(103,176,164)),('material_amberroot','琥根草の根','Amber root',(192,112,53)),('scent_lantern','香灯','Scent lantern',(142,175,139))]:
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);edge=(31,43,46)
 if id=='material_veilflower':
  for box in [(8,2,24,16),(2,8,16,24),(16,8,30,24),(8,16,24,30)]:d.ellipse(box,fill=col,outline=edge,width=2)
  d.ellipse((11,11,21,21),fill=(235,219,131),outline=edge,width=2)
 elif id=='material_amberroot':
  d.polygon([(14,4),(24,7),(22,16),(29,24),(20,28),(16,22),(7,29),(4,23),(11,13)],fill=col,outline=edge,width=2)
  d.line((15,7,17,21),fill=(225,167,77),width=3)
 else:
  d.rounded_rectangle((6,6,26,29),radius=5,fill=edge);d.rectangle((10,10,22,24),fill=col)
  d.ellipse((12,12,20,20),fill=(245,216,122));d.rectangle((12,2,20,6),fill=(172,119,65))
 im.save(RP/'textures/items'/(id+'.png'));it['texture_data']['lanternmap_'+id]={'textures':'textures/items/'+id}
 emit(BP/'items'/(id+'.json'),{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+id,'menu_category':{'category':'equipment' if id=='scent_lantern' else 'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+id}},'minecraft:display_name':{'value':'item.'+N+id+'.name'},'minecraft:max_stack_size':1 if id=='scent_lantern' else 64,'minecraft:hand_equipped':id=='scent_lantern'}}})
 labels['item.'+N+id+'.name']=(ja,en)
emit(BP/'recipes/east_scent_lantern.json',{'format_version':'1.21.90','minecraft:recipe_shapeless':{'description':{'identifier':N+'east_scent_lantern'},'tags':['lanternmap_field','crafting_table'],'ingredients':[{'item':N+'material_veilflower'},{'item':N+'material_amberroot'}],'result':{'item':N+'scent_lantern','count':1},'unlock':[{'item':N+'material_veilflower'}]}})
emit(tp,tt);emit(ip,it)
def C(a,b,uv=(0,0)):return cube(a,b,uv,uvsize=(32,32))
for name,ja,en,col,accent,pred in [('veilback','霞背獣','Veilback',(87,126,101),(160,218,173),False),('cinderling','燈尾虫','Cinderling',(99,56,68),(228,148,75),True)]:
 if not pred:
  bs=[bone('root',[0,0,0],[]),bone('body',[0,8,0],[C([-6,5,-8],[12,9,16]),C([-5,13,-5],[10,3,10],(34,34)),C([-7,16,-3],[14,2,5],(34,34))],'root'),bone('head',[0,10,-7],[C([-4,8,-14],[8,7,8]),C([-5,14,-12],[3,6,3],(34,34)),C([2,14,-12],[3,6,3],(34,34)),C([-3,10,-15],[6,3,2],(34,34))],'body')]
  for i,(x,z) in enumerate([(-5,-6),(3,-6),(-5,4),(3,4)]):bs.append(bone('leg'+str(i),[x+1,6,z+1],[C([x,0,z],[3,7,3])],'root'))
  bs.append(bone('tail',[0,6,8],[C([-2,6,8],[4,3,7],(34,34))],'root'))
 else:
  bs=[bone('root',[0,0,0],[]),bone('body',[0,5,0],[C([-6,2,-6],[12,8,13]),C([-4,9,-4],[8,2,9],(34,34))],'root'),bone('head',[0,5,-7],[C([-5,3,-12],[10,6,7]),C([-8,3,-13],[3,4,8],(34,34)),C([5,3,-13],[3,4,8],(34,34))],'body'),bone('tail',[0,5,6],[C([-3,4,6],[6,4,9]),C([-2,8,12],[4,5,4],(34,34))],'body')]
  for i,(x,z) in enumerate([(-7,-5),(5,-5),(-8,0),(6,0),(-7,5),(5,5)]):bs.append(bone('leg'+str(i),[x+1,3,z],[C([x,0,z],[3,4,3]),C([x-2 if x<0 else x,0,z+1],[5,2,2])],'root'))
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,96,96,4,3,[0,1,0]))
 a=Art(96,96);rng=random.Random(name);a.noise(0,0,96,96,col,rng,10)
 a.noise(34,34,55,55,accent,rng,8)
 for x in range(0,96,13):a.line(x,0,x+3,31,tuple(max(0,v-20) for v in col))
 a.save(RP/'textures/entity'/(name+'.png'))
 prop={'lanternmap:bonded':{'type':'bool','default':False,'client_sync':True},'lanternmap:feeding':{'type':'bool','default':False,'client_sync':True}}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':N+name,'is_spawnable':False,'is_summonable':True,'properties':prop},'components':{'minecraft:type_family':{'family':['lanternmap_east',name]},'minecraft:health':{'value':18 if pred else 12,'max':18 if pred else 12},'minecraft:collision_box':{'width':.84 if pred else .72,'height':.73 if pred else 1.15},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.20},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:interact':{'interactions':[{'cooldown':0.0,'use_item':False,'swing':False,'interact_text':'action.interact.lanternmap.observe','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':'lanternmap:observe','target':'self'}}]},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False}},'events':{'lanternmap:observe':{}}}})
 prefix='animation.lanternmap.'+name
 leg={b['name']:{'rotation':['math.sin(query.anim_time*440+'+str(i*180)+')*25',0,0]} for i,b in enumerate(bs) if b['name'].startswith('leg')}
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{prefix+'.walk':{'loop':True,'bones':leg},prefix+'.idle':{'loop':True,'bones':{'tail':{'rotation':[0,'math.sin(query.anim_time*90)*10',0]}}},prefix+'.bond':{'loop':True,'bones':{'tail':{'rotation':[0,'math.sin(query.anim_time*160)*17',0]}}},prefix+'.feed':{'loop':True,'bones':{'head':{'rotation':[24,0,'math.sin(query.anim_time*150)*5']}}}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:prefix+'.'+k for k in ('walk','idle','feed','bond')},'scripts':{'animate':['idle',{'walk':'query.modified_move_speed > 0.02'},{'feed':"query.property('lanternmap:feeding')"},{'bond':"query.property('lanternmap:bonded')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 labels['entity.'+N+name+'.name']=(ja,en)
labels['action.interact.lanternmap.observe']=('調査','Observe')
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');lines=p.read_text(encoding='utf8').splitlines();lines=[l for l in lines if l.split('=',1)[0] not in labels];lines.extend(k+'='+v[i] for k,v in labels.items());p.write_text('\n'.join(lines)+'\n',encoding='utf8')
print('Generated East Reach: two flora, three items, one native recipe, two creatures')


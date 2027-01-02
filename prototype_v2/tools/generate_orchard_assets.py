# -*- coding: utf-8 -*-
"""Original orchard fruit, covered stand baskets and keeper outfit, generated from project-native art."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
from PIL import Image,ImageDraw
import json,random
N='lanternmap:'
atlas=RP/'textures/terrain_texture.json';tt=json.loads(atlas.read_text(encoding='utf8'))
leaves=[([-1,0,-1],[2,8,2]),([-6,4,-3],[7,4,6]),([0,5,-5],[6,5,7]),([-4,8,-2],[8,4,5])]
berries=[([-4,6,-4],[2,3,2]),([3,7,2],[2,3,2]),([-1,10,1],[2,2,2]),([4,6,-3],[2,2,2])]
basket=[([-7,0,-6],[14,3,12]),([-7,3,-6],[2,5,12]),([5,3,-6],[2,5,12]),([-5,3,-6],[10,5,2]),([-5,3,4],[10,5,2])]
fill=[([-4,3,-3],[3,4,3]),([0,3,-3],[4,4,3]),([-3,3,1],[4,4,3]),([1,3,1],[3,3,3])]
for name,parts,extras,base,accent in [('orchard_berry_ripe',leaves,berries,(55,115,64),(213,73,62)),('orchard_berry_bare',leaves,[],(55,115,64),(213,73,62)),('orchard_basket_empty',basket,[],(143,104,63),(213,73,62)),('orchard_basket_full',basket,fill,(143,104,63),(213,73,62))]:
 cs=[cube(o,z,(0,0),uvsize=(32,32)) for o,z in parts]+[cube(o,z,(0,32),uvsize=(32,32)) for o,z in extras]
 emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],cs)],32,64,2,2,[0,.5,0]))
 art=Art(32,64);art.noise(0,0,32,32,base,random.Random(name+'base'),10);art.noise(0,32,32,32,accent,random.Random(name+'fruit'),10)
 for x in range(0,32,5):art.line(x,0,x,31,tuple(max(0,v-20) for v in base))
 art.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':{'minecraft:geometry':'geometry.lanternmap.'+name,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-7,0,-7],'size':[14,12 if 'berry' in name else 8,14]},'minecraft:destructible_by_mining':{'seconds_to_destroy':2},'minecraft:destructible_by_explosion':{'explosion_resistance':100},'minecraft:loot':'loot_tables/blocks/field_empty.json','lanternmap:field_interact':{}}}})
emit(atlas,tt)
im=Image.new('RGBA',(32,32));dr=ImageDraw.Draw(im)
for box in [(4,12,18,27),(14,10,28,25),(10,5,22,20)]:dr.ellipse(box,fill=(197,55,49),outline=(74,35,37),width=2)
dr.line((15,8,19,3),fill=(54,119,52),width=3);dr.ellipse((18,2,26,7),fill=(77,139,55));dr.rectangle((8,15,10,17),fill=(255,142,114))
im.save(RP/'textures/items/orchard_berry.png')
f=RP/'textures/item_texture.json';a=json.loads(f.read_text(encoding='utf8'));a['texture_data']['lanternmap_orchard_berry']={'textures':'textures/items/orchard_berry'};emit(f,a)
b=json.loads((BP/'items/trail_ration.json').read_text(encoding='utf8'));v=b['minecraft:item'];v['description']['identifier']=N+'orchard_berry';v['components']['minecraft:icon']['textures']['default']='lanternmap_orchard_berry';v['components']['minecraft:display_name']['value']='item.'+N+'orchard_berry.name';v['components']['minecraft:food']['nutrition']=2;v['components']['minecraft:food']['saturation_modifier']=.35;emit(BP/'items/orchard_berry.json',b)
b=json.loads((BP/'entities/village_resident.json').read_text(encoding='utf8'));v=b['minecraft:entity'];v['description']['identifier']=N+'orchard_keeper';v['components']['minecraft:type_family']['family']=['lanternmap_orchard_keeper'];v['components']['minecraft:damage_sensor']={'triggers':[{'cause':'all','deals_damage':False}]};emit(BP/'entities/orchard_keeper.json',b)
im=Image.open(RP/'textures/entity/resident_5.png').convert('RGBA');pixels=im.load()
for y in range(im.height):
 for x in range(im.width):
  r,g,b,a=pixels[x,y]
  if r>g+20 and b>g+15 and r<155:pixels[x,y]=(max(0,g+25),min(255,r+32),max(0,b-17),a)
im.save(RP/'textures/entity/orchard_keeper.png')
b=json.loads((RP/'entity/village_resident.entity.json').read_text(encoding='utf8'));v=b['minecraft:client_entity']['description'];v['identifier']=N+'orchard_keeper';v['textures']={'skin0':'textures/entity/orchard_keeper','skin1':'textures/entity/orchard_keeper'};emit(RP/'entity/orchard_keeper.entity.json',b)
for lang,labels in [('ja_JP',['あかい森ベリー','森ベリーの株（実なし）','果実かご（空）','果実かご','森ベリー','果樹園のハル']),('en_US',['Ripe forest berry','Bare forest berry','Empty berry basket','Berry basket','Forest berry','Haru, orchard keeper'])]:
 keys=['tile.lanternmap:orchard_berry_ripe.name','tile.lanternmap:orchard_berry_bare.name','tile.lanternmap:orchard_basket_empty.name','tile.lanternmap:orchard_basket_full.name','item.lanternmap:orchard_berry.name','entity.lanternmap:orchard_keeper.name']
 p=RP/'texts'/(lang+'.lang');lines=[l for l in p.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in keys];p.write_text('\n'.join(lines+[k+'='+v for k,v in zip(keys,labels)])+'\n',encoding='utf8')
print('Original orchard berry, baskets and keeper outfit')

# While Haru carries produce, use articulated-looking baked forearms in the
# actual cargo frame. The hand and basket share torso motion; the standing
# arm swing cannot point backward during carry or while pausing to speak.
from copy import deepcopy
a_file=RP/'animations/lanternmap.animation.json'
a=json.loads(a_file.read_text(encoding='utf8'))
for mode in ['carry','carrywalk']:
 pose=deepcopy(a['animations']['animation.lanternmap.resident.'+mode])
 for side in ['leftarm','rightarm']:
  pose['bones'][side]={'rotation':[0,0,0]}
 a['animations']['animation.lanternmap.orchard.'+mode]=pose
emit(a_file,a)
for i in [0,1]:
 original=json.loads((RP/'models/entity'/('village_meal_'+str(i)+'.geo.json')).read_text(encoding='utf8'))
 g=deepcopy(original['minecraft:geometry'][0]);g['description']['identifier']='geometry.lanternmap.orchard_carry_'+str(i)
 for name,sign in [('leftarm',1),('rightarm',-1)]:
  arm=next(b for b in g['bones'] if b['name']==name);upper=arm['cubes'][0]
  sx=abs(arm['pivot'][0])/4.25;sy=arm['pivot'][1]/20.2
  def placed(src,x,y,z,w,h,d):
   c=deepcopy(src);c['origin']=[round((x if sign>0 else -x-w)*sx,3),round(y*sy,3),z];c['size']=[round(w*sx,3),round(h*sy,3),d]
   c.pop('rotation',None);c.pop('pivot',None);return c
  forearm=placed(arm['cubes'][1],4.15,15.65,-5.9,2.25,2.5,6.15)
  wrist=placed(arm['cubes'][2],4.25,15.6,-6.2,2.1,2.15,.75)
  hand=placed(arm['cubes'][3],4.35,15.5,-7.9,1.8,2.05,2.05)
  arm['cubes']=[upper,forearm,wrist,hand]
 # A narrow meal dish sits on a wider serving tray so the same two hands actually support it.
 meal=next(b for b in g['bones'] if b['name']=='cargo_meal')['cubes'][0];meal['origin'][0]=-4.8;meal['size'][0]=9.6
 emit(RP/'models/entity'/('orchard_carry_'+str(i)+'.geo.json'),{'format_version':original['format_version'],'minecraft:geometry':[g]})
controllers=RP/'render_controllers/village_resident.render.json'
j=json.loads(controllers.read_text(encoding='utf8'));c=deepcopy(j['render_controllers']['controller.render.lanternmap.village_resident'])
c['arrays']['geometries']['Array.forms']+=['Geometry.carry0','Geometry.carry1']
c['geometry']="Array.forms[query.property('lanternmap:variant') + (query.property('lanternmap:lying') ? 2 : (query.property('lanternmap:carrying') > 0 ? 4 : 0))]"
emit(RP/'render_controllers/orchard_keeper.render.json',{'format_version':j['format_version'],'render_controllers':{'controller.render.lanternmap.orchard_keeper':c}})
q=RP/'entity/orchard_keeper.entity.json';j=json.loads(q.read_text(encoding='utf8'));v=j['minecraft:client_entity']['description']
v['geometry'].update({'carry0':'geometry.lanternmap.orchard_carry_0','carry1':'geometry.lanternmap.orchard_carry_1'})
for mode in ['carry','carrywalk']:v['animations'][mode]='animation.lanternmap.orchard.'+mode
v['render_controllers']=['controller.render.lanternmap.orchard_keeper'];emit(q,j)
print('Haru forward bent arms and actual carry pose')

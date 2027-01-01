# -*- coding: utf-8 -*-
"""Original silver-striped lake fish, broad-finned ray, lake floor flora and pearl shells."""
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
from PIL import Image,ImageDraw
import random,json
N='lanternmap:'
def C(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(32,32))
for name,ray,jp,en,base,accent,dark,hp,width,height in [
 ('mirror_minnow',False,'ミズキラ','Mirror minnow',(57,130,151),(214,229,183),(24,65,82),5,.38,.30),
 ('mirror_ray',True,'ユラヒレ','Ripple ray',(59,90,95),(115,218,208),(30,54,71),8,.88,.32)]:
 bs=[bone('root',[0,0,0],[])]
 if ray:
  bs += [bone('body',[0,2,0],[C([-4,0,-6],[8,4,12]),C([-3,4,-3],[6,1,6],(32,32)),C([-3,2,-7],[6,2,1],(64,64))],'root'),
    bone('fin_l',[-3,2,0],[C([-10,1,-3],[7,1,7]),C([-12,1,-1],[2,1,4],(32,32)),C([-9,1,4],[5,1,3],(32,32))],'body'),
    bone('fin_r',[3,2,0],[C([3,1,-3],[7,1,7]),C([10,1,-1],[2,1,4],(32,32)),C([4,1,4],[5,1,3],(32,32))],'body'),
    bone('tail',[0,2,6],[C([-1,1,6],[2,2,8],(64,64))],'body'),
    bone('tail_tip',[0,2,14],[C([-.5,1,14],[1,1,5],(32,32))],'tail')]
  anim={'fin_l':{'rotation':[0,0,'math.sin(query.anim_time*220)*24']},'fin_r':{'rotation':[0,0,'-math.sin(query.anim_time*220)*24']},'tail':{'rotation':[0,'math.sin(query.anim_time*140)*16',0]},'tail_tip':{'rotation':[0,'math.sin(query.anim_time*140-45)*25',0]}}
 else:
  bs += [bone('body',[0,2,0],[C([-2,0,-7],[4,4,11]),C([-1,1,-9],[2,2,2],(64,64)),C([-2,4,-4],[4,1,7],(32,32)),C([-1,5,-2],[2,2,5],(32,32))],'root'),
    bone('tail',[0,2,4],[C([-1,1,4],[2,2,4]),C([-1,0,8],[2,4,2],(32,32)),C([-1,3,9],[2,3,2],(32,32)),C([-1,-1,9],[2,2,2],(32,32))],'body'),
    bone('fin_l',[-2,1,-2],[C([-4,0,-2],[2,1,5],(32,32))],'body'),bone('fin_r',[2,1,-2],[C([2,0,-2],[2,1,5],(32,32))],'body')]
  anim={'tail':{'rotation':[0,'math.sin(query.anim_time*650)*36',0]},'fin_l':{'rotation':[0,0,'math.sin(query.anim_time*300)*18']},'fin_r':{'rotation':[0,0,'-math.sin(query.anim_time*300)*18']}}
 emit(RP/'models/entity'/(name+'.geo.json'),geometry(name,bs,128,128,4,2,[0,.5,0]))
 art=Art(128,128);art.noise(0,0,128,128,base,random.Random(name),12);art.noise(32,32,64,64,accent,random.Random(name+'fin'),12);art.noise(64,64,32,32,dark,random.Random(name+'eye'),9)
 for i in range(3,30,5):art.line(i,1,i+1,26,accent)
 art.save(RP/'textures/entity'/(name+'.png'))
 desc={'identifier':N+name,'is_spawnable':False,'is_summonable':True}
 comps={'minecraft:type_family':{'family':['lanternmap_mirror_lake',name]},'minecraft:health':{'value':hp,'max':hp},'minecraft:collision_box':{'width':width,'height':height},'minecraft:physics':{'has_gravity':False,'has_collision':True},'minecraft:movement':{'value':.18},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:damage_sensor':{'triggers':[{'cause':'all','deals_damage':False}]},'minecraft:breathable':{'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':True}}
 emit(BP/'entities'/(name+'.json'),{'format_version':'1.21.0','minecraft:entity':{'description':desc,'components':comps}})
 p='animation.lanternmap.'+name
 emit(RP/'animations'/(name+'.animation.json'),{'format_version':'1.8.0','animations':{p+'.swim':{'loop':True,'bones':anim}}})
 emit(RP/'entity'/(name+'.entity.json'),{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{'swim':p+'.swim'},'scripts':{'animate':['swim']},'render_controllers':['controller.render.lanternmap.'+name]}}})
 emit(RP/'render_controllers'/(name+'.render.json'),{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
atlas=RP/'textures/terrain_texture.json';tt=json.loads(atlas.read_text(encoding='utf8'))
for name,extras,accent in [
 ('lake_algae',[([-6,16,-3],[2,5,2]),([-2,16,-1],[2,7,1]),([2,16,1],[1,5,3]),([5,16,-4],[2,4,2])],(48,137,107)),
 ('lake_shell_ripe',[([-5,16,-5],[5,2,4]),([-4,18,-4],[3,1,2]),([2,16,1],[4,3,4]),([3,19,2],[2,1,2])],(224,202,142)),
 ('lake_shell_bare',[([-5,16,-5],[4,1,3]),([2,16,1],[3,1,3])],(95,118,112)),
 ('lake_relic',[([-6,16,-6],[12,2,12]),([-4,18,-4],[8,3,8]),([-2,21,-2],[4,1,4])],(104,167,168))]:
 # Solid lakebed remains sealed; plants/shells/stone plate are rendered on its upper face.
 cs=[C([-8,0,-8],[16,16,16])]+[C(o,z,(32,32)) for o,z in extras]
 emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],cs)],64,64,2,3,[0,1,0]))
 art=Art(64,64);art.noise(0,0,64,64,(87,104,93),random.Random(name),12);art.noise(32,32,32,32,accent,random.Random(name+'accent'),9)
 for x in range(34,64,5):art.line(x,33,x,61,tuple(max(0,v-22) for v in accent))
 art.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 v={'minecraft:geometry':'geometry.lanternmap.'+name,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:collision_box':{'origin':[-8,0,-8],'size':[16,16,16]},'minecraft:selection_box':{'origin':[-8,0,-8],'size':[16,16,16]},'minecraft:destructible_by_mining':{'seconds_to_destroy':2},'minecraft:destructible_by_explosion':{'explosion_resistance':100},'minecraft:loot':'loot_tables/blocks/field_empty.json'}
 if name!='lake_algae':v['lanternmap:field_interact']={}
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':v}})
emit(atlas,tt)
for name in ('lake_shell','lake_memory'):
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
 if name=='lake_shell':
  d.ellipse((5,5,27,26),fill=(214,189,136),outline=(58,83,85),width=2)
  for x in range(9,25,4):d.line((16,25,x,8),fill=(139,113,94),width=1)
  d.ellipse((13,10,19,16),fill=(233,239,203))
 else:
  d.rounded_rectangle((5,7,27,25),radius=3,fill=(66,113,117),outline=(38,64,69),width=2);d.line((9,13,22,13,13,19,23,21),fill=(206,192,148),width=2)
 im.save(RP/'textures/items'/(name+'.png'))
 f=RP/'textures/item_texture.json';a=json.loads(f.read_text(encoding='utf8'));a['texture_data']['lanternmap_'+name]={'textures':'textures/items/'+name};emit(f,a)
 emit(BP/'items'/(name+'.json'),{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+name,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+name}},'minecraft:display_name':{'value':'item.'+N+name+'.name'},'minecraft:max_stack_size':64 if name=='lake_shell' else 1,'minecraft:hand_equipped':False}}})
r=json.loads((BP/'recipes/breathing_elixir.json').read_text(encoding='utf8'));v=r['minecraft:recipe_shapeless'];v['description']['identifier']=N+'lake_breathing_elixir';v['ingredients']=[{'item':N+'lake_shell'},{'item':N+'lake_shell'},{'item':N+'north_petals'}];emit(BP/'recipes/lake_breathing_elixir.json',r)
for lang,vals in [('ja_JP',['ミズキラ','ユラヒレ','湖底の水草','真珠貝','真珠貝（実なし）','沈んだ記録板','湖の真珠貝','水鏡の記録片']),('en_US',['Mirror minnow','Ripple ray','Lakebed algae','Pearl shell colony','Bare pearl shell colony','Sunken record','Lake pearl shell','Mirror Lake memory'])]:
 keys=['entity.'+N+'mirror_minnow.name','entity.'+N+'mirror_ray.name']+['tile.'+N+n+'.name' for n in ('lake_algae','lake_shell_ripe','lake_shell_bare','lake_relic')]+['item.'+N+n+'.name' for n in ('lake_shell','lake_memory')]
 f=RP/'texts'/(lang+'.lang');rows=[l for l in f.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in keys];f.write_text('\n'.join(rows+[k+'='+v for k,v in zip(keys,vals)])+'\n',encoding='utf8')
print('Original mirror lake fish, ripple ray, algae, shells, and memory tablet')

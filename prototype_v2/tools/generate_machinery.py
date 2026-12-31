"""Original machine models and art; generated independently of other asset generator changes."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from generate_assets import emit,Art,cube
R=Path(__file__).resolve().parents[1];BP=R/'behavior_pack';RP=R/'resource_pack'
# 32 pixel palette tiles with metal, brass, wood, luminous gauge, oil-blue.
colors=[(58,76,80),(178,128,63),(85,56,42),(228,180,76),(64,109,119),(124,145,147)]
a=Art(96,64)
for i,col in enumerate(colors):
 x=(i%3)*32;y=(i//3)*32;a.rect(x,y,32,32,col);a.line(x,y,x+31,y,(205,198,173));a.line(x,y+31,x+31,y+31,(31,37,38))
 for dx in [3,27]:
  for dy in [3,27]:a.rect(x+dx,y+dy,2,2,(190,162,108))
a.save(RP/'textures/entity/machinery.png')
def box(x,y,z,w,h,d,mat=0):return cube([x,y,z],[w,h,d],((mat%3)*32,(mat//3)*32),(32,32))
models={
 'cargo_console':([box(-8,0,-8,16,4,16,0),box(-5,4,-5,10,13,10,2),box(-8,17,-8,16,4,16,0),box(-5,21,-4,10,2,8,1),box(-1,22,-1,2,10,2,5),box(-4,30,-4,8,3,8,1),box(-5,11,-6,10,4,2,3)],True),
 'cargo_trolley':([box(-11,2,-8,22,3,16,0),box(-10,5,-7,20,4,14,2),box(-10,9,-7,2,10,14,2),box(-5,6,-8,10,3,1,1),box(8,9,-7,2,10,14,2),box(-8,9,-7,16,10,2,2),box(-8,9,5,16,10,2,2),box(-7,9,-4,14,5,8,1),box(-8,0,-9,5,5,3,5),box(3,0,-9,5,5,3,5),box(-8,0,6,5,5,3,5),box(3,0,6,5,5,3,5)],False),
 'oil_pump':([box(-8,0,-8,16,4,16,0),box(-7,4,-7,14,8,14,4),box(-8,12,-8,16,3,16,1),box(-8,15,-8,3,20,3,0),box(5,15,-8,3,20,3,0),box(-8,15,5,3,20,3,0),box(5,15,5,3,20,3,0),box(-8,34,-8,16,3,16,0),box(7,5,-2,6,4,4,1),box(11,9,-2,2,8,4,1),box(-3,9,-8,6,3,2,3)],True),
 'oil_piston':([box(-4,0,-4,8,6,8,5),box(-2,6,-2,4,15,4,1),box(-6,20,-6,12,3,12,0),box(-5,23,-5,10,2,10,3),box(-4,1,-5,8,3,1,1)],False)
}
render='controller.render.lanternmap.machinery'
emit(RP/'render_controllers/machinery.render_controllers.json',{'format_version':'1.8.0','render_controllers':{render:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for id,(cubes,interactive) in models.items():
 ns='lanternmap:'+id;geo='geometry.lanternmap.'+id
 emit(RP/f'models/entity/{id}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':geo,'texture_width':96,'texture_height':64,'visible_bounds_width':4,'visible_bounds_height':5,'visible_bounds_offset':[0,1.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':cubes}]}]})
 emit(RP/f'entity/{id}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':ns,'materials':{'default':'entity'},'textures':{'default':'textures/entity/machinery'},'geometry':{'default':geo},'render_controllers':[render]}}})
 components={'minecraft:type_family':{'family':['lanternmap_machine']},'minecraft:health':{'value':100,'max':100},'minecraft:physics':{'has_gravity':False,'has_collision':False},'minecraft:collision_box':{'width':.95,'height':1.8},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:persistent':{},'minecraft:nameable':{'always_show':False},'minecraft:damage_sensor':{'triggers':[{'deals_damage':False}]}}
 if interactive:components['minecraft:interact']={'interactions':[{'cooldown':.5,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.machine','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'target':'self','event':'lanternmap:operate'}}]}
 emit(BP/f'entities/{id}.json',{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':ns,'is_spawnable':False,'is_summonable':True},'components':components,'events':{'lanternmap:operate':{}} if interactive else {}}})
for lang in ['ja_JP','en_US']:
 p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf-8');line='action.interact.lanternmap.machine='+('作動させる' if lang=='ja_JP' else 'Operate');s='\n'.join(l for l in s.splitlines() if not l.startswith('action.interact.lanternmap.machine='));p.write_text(s+'\n'+line+'\n',encoding='utf-8')
print('Generated 4 original machine models')

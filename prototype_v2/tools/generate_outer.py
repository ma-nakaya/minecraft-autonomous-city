from pathlib import Path
import json, random
from generate_assets import Art, emit, BP, RP
N='lanternmap.hazamori'; ID='lanternmap:hazamori'
def write(k,o,v='1.10.0'): emit(k,{'format_version':v,**o})
def cube(o,s,uv):return {'origin':o,'size':s,'uv':uv}
def bone(n,p,c,par=None):return {'name':n,'pivot':p,'cubes':c,**({'parent':par} if par else {})}
bones=[bone('root',[0,0,0],[]),bone('stem',[0,1,0],[cube([-2,0,-2],[4,12,4],[0,0]),cube([-5,9,-4],[10,4,8],[20,0])],'root')]
for i,(x,y,z,angle) in enumerate([(-2,9,1,-27),(2,11,0,31),(0,13,3,13)]):
 n='shard'+str(i)
 bones.append({**bone(n,[x,y,z],[cube([x-1,y,z-2],[2,12,4],[0,22]),cube([x-2,y+5,z-2],[4,3,4],[22,25])],'stem'),'rotation':[(-1)**i*17,0,angle]})
bones.append(bone('seam',[0,11,-4],[cube([-3,10,-5],[6,2,1],[34,32])],'stem'))
write(RP/'models/entity/hazamori.geo.json',{'minecraft:geometry':[{'description':{'identifier':'geometry.'+N,'texture_width':64,'texture_height':64,'visible_bounds_width':2,'visible_bounds_height':3,'visible_bounds_offset':[0,1,0]},'bones':bones}]},'1.12.0')
a=Art(64,64)
r=random.Random(712)
a.noise(0,0,64,64,(64,81,89),r,18)
a.noise(0,22,20,18,(85,105,108),r,23)
for y in [24,28,34,36]:a.line(0,y,18,y+2,(120,151,150))
a.rect(34,32,18,5,(224,145,87))
a.save(RP/'textures/entity/hazamori.png')
write(BP/'entities/hazamori.json',{'minecraft:entity':{'description':{'identifier':ID,'is_spawnable':False,'is_summonable':True,'properties':{'lanternmap:warning':{'type':'bool','default':False,'client_sync':True}}},'components':{'minecraft:type_family':{'family':['lanternmap_hazamori']},'minecraft:health':{'value':20,'max':20},'minecraft:collision_box':{'width':.64,'height':1.7},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:persistent':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:knockback_resistance':{'value':1}}}},'1.21.0')
idle={'stem':{'position':[0,'math.sin(query.anim_time * 144) * 0.8',0]}}
warn={'seam':{'scale':[1,'1.2 + math.sin(query.anim_time * 500) * 0.25',1]}}
for i in range(3):
 idle['shard'+str(i)]={'rotation':[0,0,f'math.sin(query.anim_time * 180 + {i*90}) * 7']}
 warn['shard'+str(i)]={'rotation':[0,0,(-1 if i==0 else 1)*21]}
write(RP/'animations/hazamori.animation.json',{'animations':{'animation.'+N+'.idle':{'loop':True,'bones':idle},'animation.'+N+'.warn':{'loop':True,'bones':warn}}},'1.8.0')
write(RP/'entity/hazamori.entity.json',{'minecraft:client_entity':{'description':{'identifier':ID,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/hazamori'},'geometry':{'default':'geometry.'+N},'animations':{'idle':'animation.'+N+'.idle','warn':'animation.'+N+'.warn'},'scripts':{'animate':['idle',{'warn':"query.property('lanternmap:warning')"}]},'render_controllers':['controller.render.'+N]}}})
write(RP/'render_controllers/hazamori.render.json',{'render_controllers':{'controller.render.'+N:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})


for lang in ["ja_JP","en_US"]:
 p=RP/"texts"/(lang+".lang");lines=p.read_text(encoding="utf8").splitlines();k="entity.lanternmap:hazamori.name="
 p.write_text("\n".join(x for x in lines if not x.startswith(k))+"\n"+k+("狭守" if lang=="ja_JP" else "Hazamori")+"\n",encoding="utf8")

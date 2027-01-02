from pathlib import Path
import json
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];B=R/'behavior_pack';F=R/'resource_pack';N='lanternmap:bond_namine';ID='bond_namine'
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def cube(o,s,t):
 x,y=t
 return {'origin':o,'size':s,'uv':{k:{'uv':[x,y],'uv_size':[16,16]} for k in ['north','south','east','west','up','down']}}
def bone(n,p,c,parent=None):
 z={'name':n,'pivot':p,'cubes':c}
 if parent:z['parent']=parent
 return z
bones=[
 bone('root',[0,0,0],[]),
 bone('body',[0,3,0],[cube([-3,1,-5],[6,4,9],[0,0]),cube([-2,1,-8],[4,3,3],[16,0]),cube([-2,3,-4],[4,2,6],[0,16]),cube([-1,4,-5],[2,1,3],[16,16]),cube([-2,3,-8],[1,1,1],[32,0]),cube([1,3,-8],[1,1,1],[32,0])],'root'),
 bone('left_fin',[-3,2,-2],[cube([-7,1,-3],[4,1,6],[16,0]),cube([-9,1,-1],[2,1,3],[0,16])],'body'),
 bone('right_fin',[3,2,-2],[cube([3,1,-3],[4,1,6],[16,0]),cube([7,1,-1],[2,1,3],[0,16])],'body'),
 bone('tail',[0,2,4],[cube([-1,1,4],[2,2,5],[0,0])],'body'),
 bone('tail_tip',[0,2,9],[cube([-3,1,9],[6,1,3],[0,16]),cube([-1,0,11],[2,4,1],[16,16])],'tail')
]
g={'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.lanternmap.'+ID,'texture_width':64,'texture_height':64,'visible_bounds_width':3,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':bones}]}
write(F/'models/entity'/f'{ID}.geo.json',g)
im=Image.new('RGBA',(64,64),(0,0,0,0));d=ImageDraw.Draw(im)
for i,(x,y,c) in enumerate([(0,0,(32,88,104)),(16,0,(41,139,148)),(0,16,(74,180,174)),(16,16,(227,183,70)),(32,0,(245,234,175))]):
 d.rectangle((x,y,x+15,y+15),fill=c+(255,));d.rectangle((x,y,x+15,y+15),outline=tuple(max(0,v-25) for v in c)+(255,))
 if i!=4:
  for j in range(3,14,5):d.line((x+2,y+j,x+13,y+j),fill=tuple(min(255,v+19) for v in c)+(255,))
im.save(F/'textures/entity'/f'{ID}.png')
anim={'format_version':'1.8.0','animations':{'animation.lanternmap.'+ID+'.swim':{'loop':True,'bones':{'left_fin':{'rotation':[0,0,'math.sin(query.anim_time * 180)*16']},'right_fin':{'rotation':[0,0,'-math.sin(query.anim_time * 180)*16']},'tail':{'rotation':[0,'math.sin(query.anim_time * 300)*19',0]},'tail_tip':{'rotation':[0,'math.sin(query.anim_time * 300-45)*26',0]},'body':{'position':[0,'math.sin(query.anim_time * 100)*0.12',0]}}}}}
write(F/'animations'/f'{ID}.animation.json',anim)
rc='controller.render.lanternmap.'+ID
write(F/'render_controllers'/f'{ID}.render.json',{'format_version':'1.10.0','render_controllers':{rc:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
write(F/'entity'/f'{ID}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+ID},'geometry':{'default':'geometry.lanternmap.'+ID},'animations':{'swim':'animation.lanternmap.'+ID+'.swim'},'scripts':{'animate':['swim']},'render_controllers':[rc]}}})
components={'minecraft:type_family':{'family':['lanternmap_bond','namine']},'minecraft:health':{'value':20,'max':20},'minecraft:collision_box':{'width':.68,'height':.48},'minecraft:physics':{'has_gravity':False,'has_collision':True},'minecraft:movement':{'value':.25},'minecraft:movement.basic':{},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':.8},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:nameable':{'always_show':False},'minecraft:breathable':{'total_supply':15,'suffocate_time':0,'breathes_water':True,'breathes_air':False}}
write(B/'entities'/f'{ID}.json',{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':N,'is_spawnable':False,'is_summonable':True,'properties':{'lanternmap:bonded':{'type':'bool','default':True,'client_sync':True}}},'components':components}})
for lang,name in [('ja_JP','ナミネ'),('en_US','Namine')]:
 p=F/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key='entity.'+N+'.name='
 lines=[v for v in s.splitlines() if not v.startswith(key)];p.write_text('\n'.join(lines+[key+name])+'\n',encoding='utf8')
print('Original aquatic companion Namine: model, texture, fins and tail swimming animation, native water breathing, damageable')

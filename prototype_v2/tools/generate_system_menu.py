"""Original Adventure Journal / button art; rerunnable after all other asset generators."""
from pathlib import Path
import json
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
BP,RP=ROOT/'behavior_pack',ROOT/'resource_pack'
def emit(p,v):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
emit(BP/'items/adventure_journal.json',{
 'format_version':'1.21.90',
 'minecraft:item':{'description':{'identifier':'lanternmap:adventure_journal','menu_category':{'category':'none'}},
 'components':{'minecraft:icon':{'textures':{'default':'lanternmap_adventure_journal'}},
 'minecraft:display_name':{'value':'item.lanternmap:adventure_journal.name'},
 'minecraft:max_stack_size':1,'minecraft:interact_button':'メニュー',
 'lanternmap:open_journal':{}}}})
out=RP/'textures/items';out.mkdir(parents=True,exist_ok=True)
navy=(29,42,53,255);ink=(18,29,41,255);gold=(237,186,87,255);cream=(246,226,176,255);teal=(91,167,149,255);brick=(157,83,74,255)
def icon(name,fn):
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);fn(d);im.save(out/(name+'.png'))
def book(d):
 d.polygon([(4,4),(13,3),(25,5),(28,8),(28,28),(16,30),(4,26)],fill=ink)
 d.polygon([(6,5),(14,5),(26,8),(26,26),(15,28),(6,24)],fill=navy)
 d.polygon([(8,7),(24,9),(24,25),(8,23)],fill=(50,74,85,255))
 d.line((8,6,8,26),fill=gold,width=2)
 d.polygon([(16,10),(20,16),(16,21),(12,16)],fill=gold)
 d.ellipse((14,14,18,18),fill=cream)
 d.line((11,24,22,26),fill=cream,width=1)
 d.rectangle((23,13,27,17),fill=gold)
def story(d):
 d.rounded_rectangle((4,5,27,27),radius=3,fill=ink)
 d.polygon([(6,8),(13,7),(16,10),(19,7),(26,8),(26,25),(19,23),(16,26),(13,23),(6,25)],fill=cream)
 d.line((16,10,16,24),fill=gold,width=2)
 for y in (12,16,20):
  d.line((8,y,13,y-1),fill=navy);d.line((19,y-1,24,y),fill=navy)
def summon(d):
 d.ellipse((4,12,27,28),fill=ink)
 d.ellipse((6,14,25,26),fill=teal)
 d.ellipse((10,8,15,19),fill=cream)
 d.ellipse((17,8,22,19),fill=cream)
 d.polygon([(15,12),(10,3),(15,5),(18,11),(23,4),(24,8),(18,15)],fill=teal)
 d.point((12,16),fill=ink);d.point((20,16),fill=ink)
def facility(d):
 d.polygon([(2,13),(16,4),(30,13),(27,15),(27,28),(5,28),(5,15)],fill=ink)
 d.polygon([(7,15),(25,15),(25,26),(7,26)],fill=cream)
 d.polygon([(4,13),(16,6),(28,13)],fill=brick)
 d.rectangle((14,17,20,26),fill=navy)
 d.rectangle((8,16,12,21),fill=teal)
def treasure(d):
 d.rounded_rectangle((3,8,29,27),radius=3,fill=ink)
 d.rectangle((5,19,27,25),fill=navy)
 d.rounded_rectangle((5,10,27,17),radius=2,fill=teal)
 d.line((6,18,26,18),fill=gold,width=2)
 d.rectangle((13,16,19,22),fill=gold)
 d.point((16,19),fill=ink)
def combat(d):
 d.ellipse((5,4,26,28),fill=ink)
 d.polygon([(7,8),(16,5),(24,8),(23,19),(16,26),(9,21)],fill=navy)
 d.polygon([(9,9),(16,7),(22,9),(21,19),(16,23),(11,19)],fill=gold)
 d.line((16,9,16,21),fill=cream,width=3)
for name,fn in [('adventure_journal',book),('journal_story',story),('journal_summon',summon),('journal_facility',facility),('journal_treasure',treasure),('journal_combat',combat)]:icon(name,fn)
p=RP/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf8')) if p.exists() else {'resource_pack_name':'lanternmap','texture_name':'atlas.items','texture_data':{}}
v['texture_data']['lanternmap_adventure_journal']={'textures':'textures/items/adventure_journal'};emit(p,v)
for lang,txt in [('ja_JP','旅の手帳'),('en_US','Adventure Journal')]:
 p=RP/f'texts/{lang}.lang';key='item.lanternmap:adventure_journal.name='
 raw=p.read_text(encoding='utf8');p.write_text('\n'.join(line for line in raw.splitlines() if not line.startswith(key))+'\n'+key+txt+'\n',encoding='utf8')
print('Generated original Adventure Journal and five menu icons')

emit(BP/'items/traveler_map.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:traveler_map','menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_traveler_map'}},'minecraft:display_name':{'value':'item.lanternmap:traveler_map.name'},'minecraft:max_stack_size':1,'minecraft:interact_button':'地図を開く','lanternmap:open_traveler_map':{}}}})
def travel_map(d):
 d.polygon([(2,5),(10,2),(21,5),(29,2),(29,26),(21,29),(10,26),(2,29)],fill=ink)
 d.polygon([(4,7),(10,4),(21,7),(27,4),(27,24),(21,27),(10,24),(4,27)],fill=cream)
 d.line([(10,5),(10,24),(21,27),(21,8)],fill=gold,width=1)
 d.polygon([(5,16),(10,10),(15,17),(20,12),(26,17),(26,23),(20,25),(10,22),(5,25)],fill=teal)
 d.line([(7,21),(12,16),(16,19),(24,12)],fill=navy,width=2)
 d.ellipse((21,8,26,13),fill=brick)
icon('traveler_map',travel_map)
p=RP/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf8'));v['texture_data']['lanternmap_traveler_map']={'textures':'textures/items/traveler_map'};emit(p,v)
for lang,txt in [('ja_JP','旅の地図'),('en_US','Traveler Map')]:
 p=RP/f'texts/{lang}.lang';key='item.lanternmap:traveler_map.name=';raw=p.read_text(encoding='utf8');p.write_text('\n'.join(line for line in raw.splitlines() if not line.startswith(key))+'\n'+key+txt+'\n',encoding='utf8')

emit(BP/'items/erased_trace.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:erased_trace','menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_erased_trace'}},'minecraft:display_name':{'value':'item.lanternmap:erased_trace.name'},'minecraft:max_stack_size':1,'minecraft:interact_button':'写しを見せる','lanternmap:show_trace':{}}}})
def erased_trace(d):
 d.polygon([(5,3),(25,4),(28,26),(24,29),(6,27),(3,8)],fill=ink)
 d.polygon([(6,5),(23,6),(26,25),(23,27),(7,25),(5,8)],fill=cream)
 d.line([(9,10),(20,11)],fill=(164,153,133,255),width=2)
 d.line([(9,14),(18,14)],fill=(164,153,133,255),width=1)
 d.polygon([(11,22),(16,16),(21,22)],outline=brick,width=2)
 d.line((16,18,16,23),fill=brick,width=2)
icon('erased_trace',erased_trace)
p=RP/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf8'));v['texture_data']['lanternmap_erased_trace']={'textures':'textures/items/erased_trace'};emit(p,v)
for lang,txt in [('ja_JP','名前の消えた札の写し'),('en_US','Rubbing of the erased tag')]:
 p=RP/f'texts/{lang}.lang';key='item.lanternmap:erased_trace.name=';raw=p.read_text(encoding='utf8');p.write_text('\n'.join(line for line in raw.splitlines() if not line.startswith(key))+'\n'+key+txt+'\n',encoding='utf8')

# Temporary, owner-bound intro control. Never displaces a real item.
emit(BP/'items/intro_skip.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:intro_skip','menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_intro_skip'}},'minecraft:display_name':{'value':'item.lanternmap:intro_skip.name'},'minecraft:max_stack_size':1,'minecraft:interact_button':'スキップ','lanternmap:skip_intro':{}}}})
def intro_skip(d):
 d.rounded_rectangle((3,6,28,25),radius=4,fill=ink)
 d.rounded_rectangle((5,8,26,23),radius=3,fill=navy)
 d.polygon([(9,10),(18,16),(9,22)],fill=gold);d.rectangle((20,10,22,22),fill=cream)
icon('intro_skip',intro_skip)
p=RP/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf8'));v['texture_data']['lanternmap_intro_skip']={'textures':'textures/items/intro_skip'};emit(p,v)
for lang,txt in [('ja_JP','導入をスキップ'),('en_US','Skip intro')]:
 p=RP/f'texts/{lang}.lang';key='item.lanternmap:intro_skip.name=';raw=p.read_text(encoding='utf8');p.write_text('\n'.join(line for line in raw.splitlines() if not line.startswith(key))+'\n'+key+txt+'\n',encoding='utf8')
# Original private cutscene sprites: blank paper remains, the ink alone fades out.
part=RP/'textures/particle';part.mkdir(parents=True,exist_ok=True)
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
d.polygon([(3,7),(26,6),(29,25),(4,26)],fill=ink)
d.polygon([(5,8),(25,8),(27,23),(6,24)],fill=cream)
d.rectangle((7,10,24,22),outline=gold,width=1);d.ellipse((5,14,8,17),fill=(46,50,52,255))
d.polygon([(19,18),(23,18),(24,22),(20,22)],fill=brick);im.save(part/'intro_paper.png')
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
# Hand-drawn blocky characters, abstract address lines.
for x,y in [(10,12),(16,12),(21,12)]:
 d.line((x,y,x+2,y),fill=ink,width=1);d.line((x+1,y,x+1,y+5),fill=ink,width=1);d.line((x,y+3,x+3,y+3),fill=ink,width=1)
d.line((10,19,17,19),fill=ink,width=1);im.save(part/'intro_ink.png')
for name,lifetime,alpha in [('intro_paper',3.8,'1'),('intro_ink',3.4,'math.clamp((2.7-variable.particle_age)/1.6,0,1)')]:
 emit(RP/'particles'/(name+'.particle.json'),{'format_version':'1.10.0','particle_effect':{'description':{'identifier':'lanternmap:'+name,'basic_render_parameters':{'material':'particles_blend','texture':'textures/particle/'+name}},'components':{'minecraft:emitter_rate_instant':{'num_particles':1},'minecraft:emitter_lifetime_once':{'active_time':0.05},'minecraft:emitter_shape_point':{'direction':[0,1,0]},'minecraft:particle_initial_speed':0,'minecraft:particle_lifetime_expression':{'max_lifetime':lifetime},'minecraft:particle_motion_dynamic':{'linear_acceleration':[0,0,0],'linear_drag_coefficient':0},'minecraft:particle_appearance_billboard':{'size':[.52,.52],'facing_camera_mode':'lookat_xyz','uv':{'texture_width':32,'texture_height':32,'uv':[0,0],'uv_size':[32,32]}},'minecraft:particle_appearance_tinting':{'color':[1,1,1,alpha]}}}})

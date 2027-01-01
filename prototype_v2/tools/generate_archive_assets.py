# -*- coding: utf-8 -*-
from generate_assets import BP,RP,emit
from PIL import Image,ImageDraw
import json
N='lanternmap:'
for name,power in [('north_plate_off',0),('north_plate_on',15)]:
 v=json.loads((BP/'blocks/trial_root_plate.json').read_text(encoding='utf8'));v['format_version']='1.26.0';b=v['minecraft:block'];b['description']['identifier']=N+name
 # Native pressure plate above this decorative block emits real redstone.

 if power:
  b['components']['minecraft:material_instances']['*']['texture']='lanternmap_sluice_plate_on';b['components']['minecraft:light_emission']=5
 emit(BP/'blocks'/(name+'.json'),v)
for name,source in [('north_lens_dark','trial_lens_dark'),('north_lens_lit','trial_lens_lit')]:
 v=json.loads((BP/'blocks'/(source+'.json')).read_text(encoding='utf8'));v['format_version']='1.26.0';b=v['minecraft:block'];b['description']['identifier']=N+name
 b['components']['minecraft:redstone_consumer']={'min_power':0,'propagates_power':False};b['components']['lanternmap:northwood_redstone']={}
 emit(BP/'blocks'/(name+'.json'),v)
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.polygon([(5,5),(23,3),(28,7),(28,27),(18,29),(5,26)],fill=(223,195,129),outline=(70,55,44),width=2)
d.line((9,23,12,15,20,16,23,8),fill=(47,102,115),width=2);d.ellipse((21,6,25,10),fill=(216,94,65));d.line((9,9,18,9),fill=(116,85,54),width=1)
im.save(RP/'textures/items/northwood_chart.png')
p=RP/'textures/item_texture.json';a=json.loads(p.read_text(encoding='utf8'));a['texture_data']['lanternmap_northwood_chart']={'textures':'textures/items/northwood_chart'};emit(p,a)
emit(BP/'items/northwood_chart.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+'northwood_chart','menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_northwood_chart'}},'minecraft:display_name':{'value':'item.lanternmap:northwood_chart.name'},'minecraft:max_stack_size':1}}})
for i,lang in enumerate(('ja_JP','en_US')):
 labels={'tile.lanternmap:north_plate_off.name':('測量所の重さ板','Survey weight plate')[i],'tile.lanternmap:north_plate_on.name':('測量所の重さ板・作動中','Survey weight plate active')[i],'tile.lanternmap:north_lens_dark.name':('測量所のレンズ','Survey lens')[i],'tile.lanternmap:north_lens_lit.name':('灯のレンズ','Lit survey lens')[i],'item.lanternmap:northwood_chart.name':('北方の航路図','Northern route chart')[i]}
 p=RP/'texts'/(lang+'.lang');rows=[l for l in p.read_text(encoding='utf8').splitlines() if l.split('=',1)[0] not in labels];p.write_text('\n'.join(rows+[k+'='+v for k,v in labels.items()])+'\n',encoding='utf8')
print('Archive redstone producer/consumer blocks and original chart')

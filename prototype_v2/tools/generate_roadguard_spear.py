# -*- coding: utf-8 -*-
"""Original Roadguard spear. A crafted late-game upgrade, not a free stat change."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
r=Path(__file__).resolve().parents[1];bp=r/'behavior_pack';rp=r/'resource_pack'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def emit(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
v=read(bp/'items/guard_staff.json');x=v['minecraft:item'];x['description']['identifier']='lanternmap:roadguard_spear';c=x['components'];c['minecraft:icon']['textures']['default']='lanternmap_roadguard_spear';c['minecraft:display_name']['value']='item.lanternmap:roadguard_spear.name';c['minecraft:durability']['max_durability']=112;c['minecraft:damage']=2
emit(bp/'items/roadguard_spear.json',v)
emit(bp/'recipes/field_roadguard_spear.json',{'format_version':'1.21.90','minecraft:recipe_shaped':{'description':{'identifier':'lanternmap:roadguard_spear'},'tags':['lanternmap_field','crafting_table'],'pattern':[' R ','WBR',' B '],'key':{'R':{'item':'lanternmap:material_resin'},'W':{'item':'lanternmap:material_wood'},'B':{'item':'lanternmap:beam'}},'result':{'item':'lanternmap:roadguard_spear','count':1},'unlock':{'context':'AlwaysUnlocked'}}})
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
d.line((4,28,23,9),fill=(39,31,35,255),width=6);d.line((4,27,23,8),fill=(137,97,62,255),width=3);d.line((7,24,10,27),fill=(202,176,118,255),width=2);d.line((12,19,15,22),fill=(202,176,118,255),width=2)
d.polygon([(18,10),(21,4),(30,1),(28,10),(22,14)],fill=(43,67,72,255));d.polygon([(20,10),(22,5),(28,3),(26,9),(22,12)],fill=(112,200,194,255));d.line((19,12,24,13),fill=(224,192,112,255),width=2);im.save(rp/'textures/items/roadguard_spear.png')
p=rp/'textures/item_texture.json';v=read(p);v['texture_data']['lanternmap_roadguard_spear']={'textures':'textures/items/roadguard_spear'};emit(p,v)
for lang,label in [('ja_JP','道守りのやり'),('en_US','Roadguard spear')]:
 p=rp/'texts'/(lang+'.lang');rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith('item.lanternmap:roadguard_spear.name=')];p.write_text('\n'.join(rows+['item.lanternmap:roadguard_spear.name='+label])+'\n',encoding='utf8')
print('Original Roadguard spear, native recipe and durability')

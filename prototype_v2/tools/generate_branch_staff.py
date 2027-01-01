# -*- coding: utf-8 -*-
from pathlib import Path
from PIL import Image, ImageDraw
import json
root=Path(__file__).resolve().parents[1];bp=root/'behavior_pack';rp=root/'resource_pack'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def emit(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
p=bp/'items/guard_staff.json';v=read(p);d=v['minecraft:item'];d['description']['identifier']='lanternmap:branch_staff';c=d['components'];c['minecraft:icon']['textures']['default']='lanternmap_branch_staff';c['minecraft:display_name']['value']='item.lanternmap:branch_staff.name';c['minecraft:durability']['max_durability']=24
emit(bp/'items/branch_staff.json',v)
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.line((5,27,24,7),fill=(45,34,27,255),width=6);d.line((5,26,24,7),fill=(141,99,61,255),width=3);d.line((19,13,14,6),fill=(65,45,31,255),width=4);d.line((19,12,15,6),fill=(165,121,72,255),width=2);d.line((9,21,13,25),fill=(214,181,112,255),width=2);d.line((12,18,16,22),fill=(211,176,110,255),width=2);im.save(rp/'textures/items/branch_staff.png')
p=rp/'textures/item_texture.json';v=read(p);v['texture_data']['lanternmap_branch_staff']={'textures':'textures/items/branch_staff'};emit(p,v)
for lang,label in [('ja_JP','小枝の杖'),('en_US','Branch staff')]:
 p=rp/'texts'/(lang+'.lang');rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith('item.lanternmap:branch_staff.name=')];p.write_text('\n'.join(rows+['item.lanternmap:branch_staff.name='+label])+'\n',encoding='utf8')
print('Original branch staff asset, 24 durability')

# -*- coding: utf-8 -*-
"""An original memorial emblem; a personal ending souvenir, never a required key."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
r=Path(__file__).resolve().parents[1];bp=r/'behavior_pack';rp=r/'resource_pack'
def emit(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
emit(bp/'items/memoria_emblem.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:memoria_emblem','menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_memoria_emblem'}},'minecraft:max_stack_size':1,'minecraft:display_name':{'value':'item.lanternmap:memoria_emblem.name'}}}})
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.polygon([(16,1),(28,10),(30,19),(21,29),(11,29),(2,19),(4,10)],fill=(44,42,71,255));d.polygon([(16,4),(25,11),(27,19),(20,26),(12,26),(5,19),(7,11)],fill=(198,168,99,255));d.polygon([(16,7),(23,13),(24,19),(19,23),(13,23),(8,19),(9,13)],fill=(55,110,129,255));d.polygon([(16,9),(18,15),(23,16),(18,18),(16,23),(14,18),(9,16),(14,15)],fill=(184,231,215,255));im.save(rp/'textures/items/memoria_emblem.png')
p=rp/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf8'));v['texture_data']['lanternmap_memoria_emblem']={'textures':'textures/items/memoria_emblem'};emit(p,v)
for lang,label in [('ja_JP','思い出のしるし'),('en_US','Memoria emblem')]:
 p=rp/'texts'/(lang+'.lang');rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith('item.lanternmap:memoria_emblem.name=')];p.write_text('\n'.join(rows+['item.lanternmap:memoria_emblem.name='+label])+'\n',encoding='utf8')

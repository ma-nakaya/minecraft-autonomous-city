# -*- coding: utf-8 -*-
from pathlib import Path
from PIL import Image,ImageDraw
import json
R=Path(__file__).resolve().parents[1];B=R/'behavior_pack';P=R/'resource_pack';id='lanternmap:tide_hood'; tex='lanternmap_tide_hood'
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
dump(B/'items/tide_hood.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':id,'menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':tex}},'minecraft:display_name':{'value':'item.'+id+'.name'},'minecraft:wearable':{'slot':'slot.armor.head','protection':2},'minecraft:durability':{'max_durability':128},'minecraft:enchantable':{'slot':'armor_head','value':8}}}})
im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im);d.polygon([(2,7),(2,4),(5,2),(11,2),(14,5),(14,12),(10,14),(10,9),(6,9),(6,14),(2,12)],fill='#253c43');d.polygon([(3,7),(3,5),(5,3),(11,3),(13,5),(13,11),(11,12),(11,8),(5,8),(5,12),(3,11)],fill='#395c65');d.line([(4,5),(12,5)],fill='#c6a46d',width=2);d.rectangle((6,6,10,7),fill='#89d9d8');d.point((8,4),fill='#e8f4ce');im.save(P/'textures/items/tide_hood.png')
a=Image.new('RGBA',(64,32));d=ImageDraw.Draw(a)
for y in range(32):
 for x in range(64):
  c=(52,83,90,255) if (x*7+y*3)%9<4 else (62,100,106,255)
  if y%16 in (2,3,12):c=(166,139,90,255)
  if y%16 in (5,6):c=(120,196,196,255)
  if y%16==15:c=(39,62,69,255)
  d.point((x,y),fill=c)
a.save(P/'textures/models/armor/tide_hood_1.png')
dump(P/'attachables/tide_hood.json',{'format_version':'1.8.0','minecraft:attachable':{'description':{'identifier':id,'materials':{'default':'armor','enchanted':'armor_enchanted'},'textures':{'default':'textures/models/armor/tide_hood_1','enchanted':'textures/misc/enchanted_actor_glint'},'geometry':{'default':'geometry.humanoid.armor.helmet'},'scripts':{'parent_setup':'variable.helmet_layer_visible = 0.0;'},'render_controllers':['controller.render.armor']}}})
p=P/'textures/item_texture.json';j=json.loads(p.read_text(encoding='utf8'));j['texture_data'][tex]={'textures':'textures/items/tide_hood'};dump(p,j)
for lang,label in [('ja_JP','潮守りのフード'),('en_US','Tidekeeper Hood')]:
 p=P/f'texts/{lang}.lang';s=p.read_text(encoding='utf8');s='\n'.join(l for l in s.splitlines() if not l.startswith('item.'+id+'.name='));p.write_text(s+'\nitem.'+id+'.name='+label+'\n',encoding='utf8')

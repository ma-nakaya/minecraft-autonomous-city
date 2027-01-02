# -*- coding: utf-8 -*-
"""Original native-equippable road-guard coat. Intended for the recovery chapter."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
R=Path(__file__).resolve().parents[1];B=R/'behavior_pack';P=R/'resource_pack';id='lanternmap:roadguard_coat';tex='lanternmap_roadguard_coat'
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
dump(B/'items/roadguard_coat.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':id,'menu_category':{'category':'equipment'}},'components':{'minecraft:icon':{'textures':{'default':tex}},'minecraft:display_name':{'value':'item.'+id+'.name'},'minecraft:wearable':{'slot':'slot.armor.chest','protection':3},'minecraft:durability':{'max_durability':160},'minecraft:enchantable':{'slot':'armor_torso','value':9}}}})
dump(B/'recipes/field_roadguard_coat.json',{'format_version':'1.21.90','minecraft:recipe_shaped':{'description':{'identifier':id},'tags':['lanternmap_field','crafting_table'],'pattern':['R R','WBW','WRW'],'key':{'R':{'item':'lanternmap:material_resin'},'W':{'item':'lanternmap:material_wood'},'B':{'item':'lanternmap:beam'}},'result':{'item':id,'count':1},'unlock':{'context':'AlwaysUnlocked'}}})
im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im)
d.polygon([(2,3),(5,1),(7,3),(9,3),(11,1),(14,3),(15,8),(12,10),(11,7),(11,14),(5,14),(5,7),(4,10),(1,8)],fill='#26392f')
d.polygon([(3,3),(5,2),(7,4),(9,4),(11,2),(13,3),(14,7),(12,8),(10,6),(10,13),(6,13),(6,6),(4,8),(2,7)],fill='#47765e')
d.line([(5,3),(7,5),(8,10)],fill='#dab779',width=2);d.line([(11,3),(9,5),(8,10)],fill='#dab779',width=2);d.rectangle((7,10,9,12),fill='#77b5bf');im.save(P/'textures/items/roadguard_coat.png')
a=Image.new('RGBA',(64,32));d=ImageDraw.Draw(a)
for y in range(32):
 for x in range(64):
  c=(65,108,84,255) if (x*5+y*7)%11<6 else (52,86,69,255)
  if y%16 in (2,3,12):c=(138,110,61,255)
  if (x+y*2)%23==0:c=(171,140,86,255)
  if y%16==15:c=(34,51,45,255)
  d.point((x,y),fill=c)
a.save(P/'textures/models/armor/roadguard_coat_1.png')
dump(P/'attachables/roadguard_coat.json',{'format_version':'1.8.0','minecraft:attachable':{'description':{'identifier':id,'materials':{'default':'armor','enchanted':'armor_enchanted'},'textures':{'default':'textures/models/armor/roadguard_coat_1','enchanted':'textures/misc/enchanted_actor_glint'},'geometry':{'default':'geometry.humanoid.armor.chestplate'},'scripts':{'parent_setup':'variable.chest_layer_visible = 0.0;'},'render_controllers':['controller.render.armor']}}})
p=P/'textures/item_texture.json';j=json.loads(p.read_text(encoding='utf8'));j['texture_data'][tex]={'textures':'textures/items/roadguard_coat'};dump(p,j)
for lang,label in [('ja_JP','道守りのコート'),('en_US','Roadguard Coat')]:
 p=P/f'texts/{lang}.lang';rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith('item.'+id+'.name=')];p.write_text('\n'.join(rows+['item.'+id+'.name='+label])+'\n',encoding='utf8')

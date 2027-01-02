# -*- coding: utf-8 -*-
"""Original camp equipment and native, shared physical loot.""" 
from pathlib import Path
from PIL import Image, ImageDraw
import json
R=Path(__file__).resolve().parents[1]; B=R/'behavior_pack'; P=R/'resource_pack'
id='lanternmap:watcher_leggings'; tex='lanternmap_watcher_leggings'
def dump(p,v):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
dump(B/'items/watcher_leggings.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':id,'menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':tex}},'minecraft:display_name':{'value':'item.'+id+'.name'},'minecraft:wearable':{'slot':'slot.armor.legs','protection':2},'minecraft:durability':{'max_durability':88},'minecraft:enchantable':{'slot':'armor_legs','value':8}}}})
# One real world drop per successful rare roll; no player grants or extra reward ledger.
dump(B/'loot_tables/entities/camp_watcher.json',{'pools':[{'rolls':1,'entries':[{'type':'item','name':'lanternmap:material_resin','weight':1}]},{'rolls':1,'conditions':[{'condition':'random_chance','chance':0.15}],'entries':[{'type':'item','name':id,'weight':1}]}]})
p=B/'entities/camp_watcher.json';j=json.loads(p.read_text(encoding='utf8'));j['minecraft:entity']['components']['minecraft:loot']={'table':'loot_tables/entities/camp_watcher.json'};dump(p,j)
im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im)
d.polygon([(2,2),(13,2),(14,6),(12,14),(9,14),(8,8),(7,8),(6,14),(3,14),(1,6)],fill='#382d26')
d.polygon([(3,4),(12,4),(13,6),(11,13),(9,13),(8,7),(7,7),(5,13),(4,13),(2,6)],fill='#79563e')
d.rectangle((3,3,12,4),fill='#ac8958');d.rectangle((7,3,8,4),fill='#d8bc6c')
d.rectangle((3,7,5,10),fill='#ab7851');d.rectangle((10,8,12,10),fill='#ab7851');d.line((4,8,5,9),fill='#d8ae72');d.line((11,8,12,9),fill='#d8ae72')
im.save(P/'textures/items/watcher_leggings.png')
a=Image.new('RGBA',(64,32));d=ImageDraw.Draw(a)
for y in range(32):
    for x in range(64):
        base=(111,78,54,255) if (x*7+y*3)%11<6 else (91,64,47,255)
        if y%16 in (2,3,13):base=(149,113,67,255)
        if (x+2*y)%29==0:base=(188,144,89,255)
        if y%16==15:base=(62,45,34,255)
        d.point((x,y),fill=base)
a.save(P/'textures/models/armor/watcher_leggings_2.png')
dump(P/'attachables/watcher_leggings.json',{'format_version':'1.8.0','minecraft:attachable':{'description':{'identifier':id,'materials':{'default':'armor','enchanted':'armor_enchanted'},'textures':{'default':'textures/models/armor/watcher_leggings_2','enchanted':'textures/misc/enchanted_actor_glint'},'geometry':{'default':'geometry.humanoid.armor.leggings'},'scripts':{'parent_setup':'variable.leg_layer_visible = 0.0;'},'render_controllers':['controller.render.armor']}}})
p=P/'textures/item_texture.json';j=json.loads(p.read_text(encoding='utf8'));j['texture_data'][tex]={'textures':'textures/items/watcher_leggings'};dump(p,j)
for lang,label in [('ja_JP','\u898b\u5f35\u308a\u306e\u30ba\u30dc\u30f3'),('en_US','Watcher Leggings')]:
    p=P/'texts'/(lang+'.lang');k='item.'+id+'.name=';rows=[x for x in p.read_text(encoding='utf8').splitlines() if not x.startswith(k)];p.write_text('\n'.join(rows+[k+label])+'\n',encoding='utf8')
print('Original watcher leggings and native camp loot')

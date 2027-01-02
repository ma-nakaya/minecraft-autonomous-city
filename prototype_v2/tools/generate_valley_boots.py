import json
from pathlib import Path
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];BP=R/'behavior_pack';RP=R/'resource_pack'
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
id='lanternmap:valley_boots';texture='lanternmap_valley_boots'
dump(BP/'items/valley_boots.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':id,'menu_category':{'category':'none'}},'components':{'minecraft:icon':{'textures':{'default':texture}},'minecraft:display_name':{'value':'item.'+id+'.name'},'minecraft:wearable':{'slot':'slot.armor.feet','protection':1},'minecraft:durability':{'max_durability':96},'minecraft:enchantable':{'slot':'armor_feet','value':8}}}})
im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im)
for x,y in [(1,2),(8,3)]:
 d.polygon([(x,y),(x+5,y),(x+5,y+7),(x+7,y+9),(x+7,y+11),(x,y+11)],fill='#302f34')
 d.rectangle((x+1,y+1,x+4,y+7),fill='#456d68');d.rectangle((x+1,y+1,x+4,y+2),fill='#d7b764');d.rectangle((x+1,y+5,x+4,y+5),fill='#a58b4e');d.rectangle((x+1,y+8,x+6,y+9),fill='#6c8880');d.rectangle((x+1,y+10,x+6,y+10),fill='#725739');d.point((x+3,y+3),fill='#a2d5c9')
im.save(RP/'textures/items/valley_boots.png')
a=Image.new('RGBA',(64,32));d=ImageDraw.Draw(a)
# Original teal leather, brass hems and dark soles. The built-in boots geometry selects its own armor UVs.
for y in range(32):
 for x in range(64):
  base=(49,78,75,255) if (x*5+y*7)%6<3 else (63,98,91,255)
  if y%16 in (0,1,11):base=(170,133,66,255)
  if y%16 in (14,15):base=(47,42,37,255)
  d.point((x,y),fill=base)
(RP/'textures/models/armor').mkdir(parents=True,exist_ok=True);a.save(RP/'textures/models/armor/valley_boots_1.png')
dump(RP/'attachables/valley_boots.json',{'format_version':'1.8.0','minecraft:attachable':{'description':{'identifier':id,'materials':{'default':'armor','enchanted':'armor_enchanted'},'textures':{'default':'textures/models/armor/valley_boots_1','enchanted':'textures/misc/enchanted_actor_glint'},'geometry':{'default':'geometry.humanoid.armor.boots'},'scripts':{'parent_setup':'variable.boot_layer_visible = 0.0;'},'render_controllers':['controller.render.armor']}}})
p=RP/'textures/item_texture.json';j=json.loads(p.read_text(encoding='utf8'));j['texture_data'][texture]={'textures':'textures/items/valley_boots'};dump(p,j)
for lang,label in [('ja_JP','谷渡りの靴'),('en_US','Valley Strider Boots')]:
 p=RP/f'texts/{lang}.lang';s=p.read_text(encoding='utf8');s='\n'.join(l for l in s.splitlines() if not l.startswith('item.'+id+'.name='));p.write_text(s+'\nitem.'+id+'.name='+label+'\n',encoding='utf8')

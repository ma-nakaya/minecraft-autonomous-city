# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit,cube,bone,geometry,shade
from PIL import Image,ImageDraw
import random,json
NS='lanternmap:'
defs={
 'sluice_rail':((83,99,101),'荷重軌条','Weight rail',None,True,0),
 'sluice_plate_off':((112,112,101),'荷重盤（待機）','Load plate',None,True,0),
 'sluice_plate_on':((102,154,127),'荷重盤（作動）','Loaded plate',None,True,3),
 'sluice_weight':((103,80,65),'釣り合い重り','Counterweight',[([-7,0,-7],[14,13,14]),([-8,3,-8],[16,2,16]),([-8,9,-8],[16,2,16]),([-4,13,-4],[8,3,8])],True,0),
 'sluice_door':((62,91,105),'水利隔門','Sluice barrier',None,True,0),
 'sluice_valve':((132,102,68),'導水弁','Water valve',[([-6,0,-6],[12,4,12]),([-2,4,-2],[4,7,4]),([-6,9,-2],[12,2,4]),([-2,7,-2],[4,7,4]),([-6,7,-2],[2,7,4]),([4,7,-2],[2,7,4]),([-6,13,-2],[12,2,4])],False,0),
 'sluice_valve_open':((82,158,132),'導水弁（通水）','Water valve (flowing)',[([-6,0,-6],[12,4,12]),([-2,4,-2],[4,7,4]),([-6,8,-2],[12,3,4]),([-2,6,-2],[4,9,4]),([-5,6,-2],[2,9,4]),([3,6,-2],[2,9,4])],False,2),
 'sluice_indicator_off':((81,83,92),'導水表示（停止）','Flow indicator (off)',None,True,0),
 'sluice_indicator_on':((103,187,176),'導水表示（作動）','Flow indicator (on)',None,True,10),
 'sluice_reset':((122,79,62),'復旧盤','Reset panel',[([-7,0,-5],[14,3,10]),([-4,3,-4],[8,9,8]),([-6,11,-5],[12,3,10])],False,0)
}
tp=RP/'textures/terrain_texture.json';tt=json.loads(tp.read_text(encoding='utf8'))
labels={}
for name,(col,ja,en,parts,solid,light) in defs.items():
 a=Art(32,32);a.noise(0,0,32,32,col,random.Random(name),7)
 if name=='sluice_rail':
  for x in (6,24):a.rect(x,0,3,32,(184,146,91))
  for z in (4,14,24):a.line(6,z,26,z,(55,76,82))
 elif 'plate' in name:
  a.rect(3,3,26,26,shade(col,-25));a.rect(6,6,20,20,shade(col,20))
  a.line(6,6,25,25,shade(col,35));a.line(25,6,6,25,shade(col,35))
 elif name=='sluice_weight':
  for y in (4,21):a.rect(0,y,32,4,(168,131,76))
  a.rect(12,9,8,10,(72,63,60))
 elif name=='sluice_door':
  for x in (4,14,24):a.rect(x,0,3,32,shade(col,28))
  for y in (3,28):a.rect(0,y,32,2,(179,144,86))
 elif 'indicator' in name:
  a.rect(3,3,26,26,shade(col,-30));a.rect(8,8,16,16,shade(col,28))
  for v in range(8,24,4):a.line(8,v,23,v,shade(col,40))
 else:
  a.rect(2,2,28,3,shade(col,35));a.rect(2,27,28,3,shade(col,35));a.line(3,3,29,29,shade(col,20))
 a.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 geo='geometry.lanternmap.block'
 if parts:
  geo='geometry.lanternmap.'+name;emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(o,s,(0,0),uvsize=(32,32)) for o,s in parts])],32,32,2,2,[0,.5,0]))
 c={'minecraft:geometry':geo,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:collision_box':True if solid else False,'minecraft:selection_box':{'origin':[-8,0,-8],'size':[16,16,16]},'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':{'explosion_resistance':1000},'minecraft:loot':'loot_tables/blocks/field_empty.json'}
 if light:c['minecraft:light_emission']=light
 if name not in ('sluice_rail','sluice_door','sluice_indicator_off','sluice_indicator_on'):c['lanternmap:field_interact']={}
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':NS+name},'components':c}})
 labels['tile.'+NS+name+'.name']=(ja,en)
emit(tp,tt)
# A personal noncombat collectible keeps the reward readable and useful later.
name='sluice_seal';im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.polygon([(16,2),(27,9),(27,23),(16,30),(5,23),(5,9)],fill=(50,66,70),outline=(198,164,105),width=3);d.line((9,18,15,12,21,18,26,13),fill=(117,206,186),width=3);d.ellipse((13,20,19,26),fill=(218,181,94));im.save(RP/'textures/items'/(name+'.png'))
ip=RP/'textures/item_texture.json';it=json.loads(ip.read_text(encoding='utf8'));it['texture_data']['lanternmap_'+name]={'textures':'textures/items/'+name};emit(ip,it)
emit(BP/'items'/(name+'.json'),{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':NS+name,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+name}},'minecraft:display_name':{'value':'item.'+NS+name+'.name'},'minecraft:max_stack_size':1}}})
labels['item.'+NS+name+'.name']=('水返しの証','Waterworks seal')
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');lines=p.read_text(encoding='utf8').splitlines();lines=[x for x in lines if x.split('=',1)[0] not in labels];lines.extend(k+'='+v[i] for k,v in labels.items());p.write_text('\n'.join(lines)+'\n',encoding='utf8')
print('Generated original sluice blocks and waterworks seal')


# -*- coding: utf-8 -*-
"""Native tagged herbal-bench recipe, original potion and archive blocks."""
from generate_assets import BP,RP,Art,emit
from PIL import Image,ImageDraw
import json,random
N='lanternmap:';terrain=RP/'textures/terrain_texture.json';tt=json.loads(terrain.read_text(encoding='utf8'))
for name,color,lines in [
 ('alchemy_door',(49,72,75),[(3,3,29,3),(3,29,29,29),(3,3,3,29),(29,3,29,29),(16,4,16,28),(8,16,24,16),(8,16,16,6),(24,16,16,26)]),
 ('alchemy_rune',(71,98,88),[(16,4,28,16),(28,16,16,28),(16,28,4,16),(4,16,16,4),(8,16,24,16)]),
 ('alchemy_archive',(108,86,57),[(5,5,27,5),(5,27,27,27),(5,5,5,27),(27,5,27,27),(9,9,23,9),(9,13,20,13),(9,17,23,17),(9,21,20,21)])]:
 a=Art(32,32);a.noise(0,0,32,32,color,random.Random(name),7)
 for x,y,X,Y in lines:a.line(x,y,X,Y,(222,210,146))
 a.save(RP/'textures/blocks'/f'{name}.png');tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 c={'minecraft:geometry':'geometry.lanternmap.block','minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque','face_dimming':True}},'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':{'explosion_resistance':1000},'minecraft:collision_box':True,'minecraft:selection_box':True,'minecraft:loot':'loot_tables/blocks/field_empty.json'}
 if name!='alchemy_door':c['lanternmap:survey_inspect']={};c['minecraft:light_emission']=2 if name=='alchemy_rune' else 1
 emit(BP/'blocks'/f'{name}.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':c}})
emit(terrain,tt)
name='dusk_elixir';im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.polygon([(12,3),(20,3),(20,9),(25,17),(25,26),(21,29),(11,29),(7,26),(7,17),(12,9)],fill=(62,77,73,255),outline=(206,219,182,255));d.rectangle((11,3,21,6),fill=(170,123,71,255));d.polygon([(10,18),(22,18),(22,25),(19,27),(13,27),(10,25)],fill=(131,204,178,255));d.line((12,20,12,25),fill=(230,248,212,255),width=2);d.line((14,11,18,11),fill=(233,239,175,255));im.save(RP/'textures/items'/f'{name}.png')
itp=RP/'textures/item_texture.json';it=json.loads(itp.read_text(encoding='utf8'));it['texture_data']['lanternmap_'+name]={'textures':'textures/items/'+name};emit(itp,it)
emit(BP/'items'/f'{name}.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+name,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+name}},'minecraft:display_name':{'value':'item.lanternmap:'+name+'.name'},'minecraft:max_stack_size':16,'minecraft:food':{'nutrition':1,'saturation_modifier':0.1,'can_always_eat':True},'minecraft:use_animation':'drink','minecraft:use_modifiers':{'use_duration':1.6,'movement_modifier':0.35},'lanternmap:alchemy_consume':{}}}})
emit(BP/'recipes'/f'{name}.json',{'format_version':'1.21.90','minecraft:recipe_shapeless':{'description':{'identifier':N+name},'tags':['lanternmap_alchemy'],'ingredients':[{'item':N+'material_resin'},{'item':N+'material_crystal'}],'result':{'item':N+name,'count':1},'unlock':[{'item':N+'material_resin'}]}})
for lang in ('ja_JP','en_US'):
 p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');labels={'alchemy_door':('光紋の扉','Light-seal door'),'alchemy_rune':('光紋石','Light-seal rune'),'alchemy_archive':('薄明の書庫','Dusk archive')};rows={f'tile.{N}{k}.name':v[0 if lang=='ja_JP' else 1] for k,v in labels.items()};rows[f'item.{N}{name}.name']='薄明薬' if lang=='ja_JP' else 'Dusk elixir';s='\n'.join(x for x in s.splitlines() if x.split('=',1)[0] not in rows)+'\n'+'\n'.join(k+'='+v for k,v in rows.items())+'\n';p.write_text(s,encoding='utf8')
print('Original alchemy archive blocks and native tagged dusk-elixir recipe')

# v0.93 original water-breathing draught: shell and flower, herbal bench only.
name='breathing_elixir';im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
d.polygon([(12,3),(20,3),(20,9),(25,15),(27,24),(23,29),(9,29),(5,24),(7,15),(12,9)],fill=(32,57,82,255),outline=(163,226,242,255))
d.rectangle((11,3,21,6),fill=(150,117,75,255));d.polygon([(8,18),(13,16),(18,18),(24,16),(25,23),(22,27),(10,27),(7,23)],fill=(45,163,218,255))
for x,y,n in [(11,21,2),(18,24,1),(17,13,2),(22,20,1)]:d.ellipse((x,y,x+n*2,y+n*2),outline=(208,247,250,255),width=1)
im.save(RP/'textures/items'/f'{name}.png')
it=json.loads(itp.read_text(encoding='utf8'));it['texture_data']['lanternmap_'+name]={'textures':'textures/items/'+name};emit(itp,it)
emit(BP/'items'/f'{name}.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':N+name,'menu_category':{'category':'items'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_'+name}},'minecraft:display_name':{'value':'item.'+N+name+'.name'},'minecraft:max_stack_size':8,'minecraft:food':{'nutrition':0,'saturation_modifier':0,'can_always_eat':True},'minecraft:use_animation':'drink','minecraft:use_modifiers':{'use_duration':1.6,'movement_modifier':0.35},'lanternmap:breathing_consume':{}}}})
emit(BP/'recipes'/f'{name}.json',{'format_version':'1.21.90','minecraft:recipe_shapeless':{'description':{'identifier':N+name},'tags':['lanternmap_alchemy'],'ingredients':[{'item':N+'material_pipe_shell'},{'item':N+'material_veilflower'}],'result':{'item':N+name,'count':1},'unlock':{'context':'AlwaysUnlocked'}}})
for lang,label in [('ja_JP','水の息の薬'),('en_US','Water-breathing draught')]:
 p=RP/'texts'/f'{lang}.lang';s=p.read_text(encoding='utf8');key='item.'+N+name+'.name';p.write_text('\n'.join(x for x in s.splitlines() if x.split('=',1)[0]!=key)+'\n'+key+'='+label+'\n',encoding='utf8')

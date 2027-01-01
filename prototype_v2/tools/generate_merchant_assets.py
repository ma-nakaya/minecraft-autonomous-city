# -*- coding: utf-8 -*-
from generate_assets import BP,RP,Art,emit,resident_texture
import json,random
resident_texture(4)
def read(p):return json.loads(p.read_text(encoding='utf8'))
name='merchant';N='lanternmap:'
bp=read(BP/'entities/resident.json');e=bp['minecraft:entity']
e['description']['identifier']=N+name
e['description']['properties']={p:v for p,v in e['description']['properties'].items() if p in (N+'working',N+'talking')}
e['components']['minecraft:type_family']={'family':['lanternmap_merchant']}
e['components']['minecraft:interact']['interactions'][0]['interact_text']='action.interact.lanternmap.shop'
emit(BP/'entities/merchant.json',bp)
emit(RP/'entity/merchant.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':N+name,'materials':{'default':'entity'},'textures':{'default':'textures/entity/resident_4'},'geometry':{'default':'geometry.lanternmap.resident'},'animations':{'idle':'animation.lanternmap.resident.idle','walk':'animation.lanternmap.resident.walk','talk':'animation.lanternmap.resident.talk'},'scripts':{'animate':[{'idle':'!query.property(\'lanternmap:talking\') && query.modified_move_speed <= 0.02'},{'walk':'query.modified_move_speed > 0.02'},{'talk':"query.property('lanternmap:talking')"}]},'render_controllers':['controller.render.lanternmap.merchant']}}})
emit(RP/'render_controllers/merchant.render.json',{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.merchant':{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
door=read(BP/'blocks/alchemy_door.json');b=door['minecraft:block'];b['description']['identifier']=N+'shop_door';b['components']['minecraft:material_instances']['*']['texture']='lanternmap_shop_door';emit(BP/'blocks/shop_door.json',door)
a=Art(32,32);rng=random.Random(645)
a.noise(0,0,32,32,(84,62,44),rng,8)
for x in (2,29):a.rect(x,0,2,32,(164,124,70))
for y in (1,15,30):a.rect(0,y,32,2,(153,117,70))
a.rect(4,5,24,9,(51,97,91));a.rect(5,6,22,7,(89,155,149));a.rect(4,20,24,9,(113,80,51));a.rect(25,17,3,3,(224,188,113))
a.save(RP/'textures/blocks/shop_door.png')
t=read(RP/'textures/terrain_texture.json');t['texture_data']['lanternmap_shop_door']={'textures':'textures/blocks/shop_door'};emit(RP/'textures/terrain_texture.json',t)
for lang,vals in [('ja_JP',{'entity.lanternmap:merchant.name':'商店のリコ','action.interact.lanternmap.shop':'買い物','tile.lanternmap:shop_door.name':'商店の自動扉'}),('en_US',{'entity.lanternmap:merchant.name':'Riko, shopkeeper','action.interact.lanternmap.shop':'Shop','tile.lanternmap:shop_door.name':'Shop Door'})]:
 p=RP/'texts'/f'{lang}.lang';rows=p.read_text(encoding='utf8').splitlines();rows=[row for row in rows if row.split('=',1)[0] not in vals];rows.extend(k+'='+v for k,v in vals.items());p.write_text('\n'.join(rows)+'\n',encoding='utf8')
print('Original Riko merchant palette and automatic shop door')

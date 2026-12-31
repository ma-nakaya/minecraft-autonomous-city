"""Original weathered signal relay and reusable wind lens; no external assets."""
from generate_assets import BP,RP,Art,shade,emit,cube,bone,geometry
from PIL import Image,ImageDraw
import json,random
N="lanternmap:"
tt_path=RP/"textures/terrain_texture.json";tt=json.loads(tt_path.read_text(encoding="utf8"))
for active in (False,True):
 name="wind_relay_"+("on" if active else "off");color=(69,174,168) if active else (101,84,65)
 a=Art(32,32);a.noise(0,0,32,32,color,random.Random(name),7)
 for j in (1,9,20,30):a.line(j,0,j,31,shade(color,-21))
 for j in (3,14,28):a.line(0,j,31,j,shade(color,25))
 a.save(RP/"textures/blocks"/(name+".png"));tt["texture_data"]["lanternmap_"+name]={"textures":"textures/blocks/"+name}
 parts=[([-6,0,-6],[12,2,12]),([-3,2,-3],[6,5,6]),([-6,7,-2],[12,2,4]),([-1,7,-1],[2,7,2]),([-5,11,-1],[10,2,2]),([-3,10,-3],[6,6,6])]
 emit(RP/"models/blocks"/(name+".geo.json"),geometry(name,[bone("root",[0,0,0],[cube(o,h,(0,0),uvsize=(32,32)) for o,h in parts])],32,32,2,2,[0,.5,0]))
 c={"minecraft:geometry":"geometry.lanternmap."+name,"minecraft:material_instances":{"*":{"texture":"lanternmap_"+name,"render_method":"opaque","face_dimming":False}},"minecraft:collision_box":False,"minecraft:selection_box":{"origin":[-7,0,-7],"size":[14,16,14]},"minecraft:destructible_by_mining":{"seconds_to_destroy":2},"minecraft:destructible_by_explosion":{"explosion_resistance":100},"minecraft:loot":"loot_tables/blocks/field_empty.json","lanternmap:field_interact":{},"minecraft:light_emission":10 if active else 0}
 emit(BP/"blocks"/(name+".json"),{"format_version":"1.21.90","minecraft:block":{"description":{"identifier":N+name},"components":c}})
emit(tt_path,tt)
name="wind_lens";ip=RP/"textures/item_texture.json";it=json.loads(ip.read_text(encoding="utf8"))
im=Image.new("RGBA",(32,32));d=ImageDraw.Draw(im)
d.polygon([(4,14),(9,7),(20,4),(28,14),(24,24),(11,27),(4,20)],fill=(35,44,52,255))
d.ellipse((8,7,25,24),fill=(182,133,72),outline=(240,189,106),width=2)
d.ellipse((11,10,22,21),fill=(83,168,181),outline=(38,90,102),width=2);d.line((12,18,18,12),fill=(195,248,236),width=2)
im.save(RP/"textures/items"/(name+".png"));it["texture_data"]["lanternmap_"+name]={"textures":"textures/items/"+name};emit(ip,it)
emit(BP/"items"/(name+".json"),{"format_version":"1.21.90","minecraft:item":{"description":{"identifier":N+name,"menu_category":{"category":"equipment"}},"components":{"minecraft:icon":{"textures":{"default":"lanternmap_"+name}},"minecraft:display_name":{"value":"item."+N+name+".name"},"minecraft:max_stack_size":1,"minecraft:hand_equipped":True}}})
emit(BP/"recipes"/(name+".json"),{"format_version":"1.21.90","minecraft:recipe_shaped":{"description":{"identifier":N+name},"tags":["lanternmap_field"],"pattern":["RC"," W"],"key":{"R":{"item":N+"material_resin"},"C":{"item":N+"material_crystal"},"W":{"item":N+"material_wood"}},"result":{"item":N+name,"count":1},"unlock":[{"item":N+"material_crystal"}]}})
for lang,names in [("ja_JP",("停止した風見台","風を読む風見台","風見のレンズ")),("en_US",("Dormant wind relay","Active wind relay","Wind lens"))]:
 p=RP/"texts"/(lang+".lang");lines=p.read_text(encoding="utf8").splitlines()
 keys=["tile."+N+"wind_relay_off.name","tile."+N+"wind_relay_on.name","item."+N+"wind_lens.name"]
 lines=[l for l in lines if l.split("=",1)[0] not in keys];lines.extend(k+"="+v for k,v in zip(keys,names));p.write_text("\n".join(lines)+"\n",encoding="utf8")
print("Generated original wind relay and wind lens")

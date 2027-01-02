"""Original models/icons for resource exploration and native crafting."""
from generate_assets import BP,RP,Art,shade,emit,cube,bone,geometry
import random,json
N="lanternmap:"
defs={
 "wood_trade_crate":((137,90,48),[([-7,0,-7],[14,2,14]),([-7,2,-7],[2,6,14]),([5,2,-7],[2,6,14]),([-5,2,-7],[10,6,2]),([-5,2,5],[10,6,2]),([-5,8,-4],[10,3,3]),([-5,8,1],[10,3,3])],False,0),
 "parts_trade_crate":((96,129,131),[([-7,0,-7],[14,2,14]),([-7,2,-7],[2,6,14]),([5,2,-7],[2,6,14]),([-5,2,-7],[10,6,2]),([-5,2,5],[10,6,2]),([-5,7,-4],[10,2,8]),([-5,9,-4],[10,2,8])],False,0),
 "grain_ripe":((202,158,63),[([-7,0,-7],[14,2,14]),([-5,2,-4],[2,9,2]),([2,2,-4],[2,10,2]),([-2,2,2],[2,11,2]),([-6,8,-5],[4,3,4]),([1,10,-5],[4,3,4]),([-3,11,1],[4,3,4])],False,0),
 "grain_bed":((100,65,42),[([-7,0,-7],[14,2,14]),([-4,2,-4],[1,3,1]),([3,2,2],[1,3,1])],False,0),
 "empty_crate":((82,59,43),[([-7,0,-7],[14,2,14]),([-7,2,-7],[2,8,14]),([5,2,-7],[2,8,14]),([-5,2,-7],[10,8,2]),([-5,2,5],[10,8,2])],False,0),
 "grain_crate":((164,131,70),[([-7,0,-7],[14,2,14]),([-7,2,-7],[2,8,14]),([5,2,-7],[2,8,14]),([-5,2,-7],[10,8,2]),([-5,2,5],[10,8,2]),([-5,2,-5],[10,9,10])],False,0),
 "meal_crate":((127,91,53),[([-7,0,-7],[14,2,14]),([-7,2,-7],[2,8,14]),([5,2,-7],[2,8,14]),([-5,2,-7],[10,8,2]),([-5,2,5],[10,8,2]),([-4,7,-4],[4,5,8]),([1,7,-4],[4,5,8])],False,0),
 "gather_wood":((104,74,48),[([-6,0,-2],[12,2,4]),([-2,2,-6],[4,2,12]),([-6,4,-1],[8,1.5,2.6])],False,0),
 "gather_resin":((191,117,43),[([-5,0,-5],[10,2,10]),([-3,2,-3],[6,4,6]),([-1,6,-1],[2,3,2])],False,2),
 "gather_crystal":((80,166,170),[([-5,0,-5],[10,2,10]),([-4,2,-3],[3,7,3]),([1,2,-1],[3,9,3]),([-1,2,3],[3,5,3])],False,5),
 "field_bench":((101,77,53),[([-7,0,-7],[3,10,3]),([4,0,-7],[3,10,3]),([-7,0,4],[3,10,3]),([4,0,4],[3,10,3]),([-7,10,-7],[14,3,14]),([-5,13,-5],[10,1,6]),([2,13,3],[5,2,3])],True,0),
 "field_relic":((60,100,109),[([-6,0,-4],[12,3,8]),([-5,3,-3],[10,2,6]),([-4,5,-2],[8,10,4]),([-5,15,-3],[10,1,6]),([-3,7,-2.5],[6,6,.5])],False,4)
}
tp=RP/"textures/terrain_texture.json";tt=json.loads(tp.read_text(encoding="utf8"))
empty="loot_tables/blocks/field_empty.json";emit(BP/empty,{"pools":[]})
for name,(col,parts,solid,light) in defs.items():
 a=Art(32,32);rng=random.Random("field:"+name);a.noise(0,0,32,32,col,rng,8)
 for j in range(2,31,7):a.line(j,0,j-1,31,shade(col,-25))
 for j in (2,14,25):a.line(0,j,31,j,shade(col,18))
 if name in ("gather_crystal","field_relic"):
  for x,y in [(5,5),(18,12),(10,24)]:a.rect(x,y,3,4,shade(col,45))
 a.save(RP/"textures/blocks"/(name+".png"));tt["texture_data"]["lanternmap_"+name]={"textures":"textures/blocks/"+name}
 emit(RP/"models/blocks"/(name+".geo.json"),geometry(name,[bone("root",[0,0,0],[cube(o,h,(0,0),uvsize=(32,32)) for o,h in parts])],32,32,2,2,[0,.5,0]))
 c={"minecraft:geometry":"geometry.lanternmap."+name,"minecraft:material_instances":{"*":{"texture":"lanternmap_"+name,"render_method":"opaque","face_dimming":False}},"minecraft:collision_box":{"origin":[-7,0,-7],"size":[14,13,14]} if solid else False,"minecraft:selection_box":{"origin":[-7,0,-7],"size":[14,16 if name in ("field_bench","field_relic") else 11,14]},"minecraft:destructible_by_mining":{"seconds_to_destroy":2},"minecraft:destructible_by_explosion":{"explosion_resistance":100},"minecraft:loot":empty}
 if light:c["minecraft:light_emission"]=light
 if name=="field_bench":c["lanternmap:field_interact"]={};c["minecraft:crafting_table"]={"crafting_tags":["crafting_table","lanternmap_field"],"table_name":"tile.lanternmap:field_bench.name"}
 else:c["lanternmap:field_interact"]={}
 emit(BP/"blocks"/(name+".json"),{"format_version":"1.21.90","minecraft:block":{"description":{"identifier":N+name},"components":c}})
emit(tp,tt)
ip=RP/"textures/item_texture.json";it=json.loads(ip.read_text(encoding="utf8"))
from PIL import Image,ImageDraw
items={"trail_ration":("旅糧","Trail ration", (178,132,69)),"material_wood":("落ち枝","Fallen branch",(107,75,51)),"material_resin":("樹脂","Amber resin",(211,137,53)),"material_crystal":("灯晶","Glow crystal",(82,180,184)),"field_lantern":("調査灯","Survey lantern",(73,117,122))}
for name,(ja,en,col) in items.items():
 im=Image.new("RGBA",(32,32));d=ImageDraw.Draw(im);outline=(30,42,44,255)
 if name=="material_wood":
  d.polygon([(3,26),(6,19),(23,5),(29,9),(27,15),(10,30)],fill=outline);d.polygon([(5,24),(24,7),(27,10),(10,27)],fill=col);d.line((11,21,24,10),fill=(153,113,81),width=2)
 elif name=="material_resin":
  d.polygon([(16,3),(27,17),(25,25),(16,30),(7,25),(5,17)],fill=outline);d.polygon([(16,6),(24,17),(22,25),(16,27),(9,23),(8,17)],fill=col);d.ellipse((13,10,17,18),fill=(255,214,111))
 elif name=="trail_ration":
  d.rounded_rectangle((5,7,27,26),radius=5,fill=outline);d.rounded_rectangle((7,9,25,24),radius=4,fill=col);d.line((9,12,22,12),fill=(245,207,131),width=3);d.line((15,8,15,25),fill=(95,74,43),width=2);d.ellipse((12,14,18,20),fill=(231,194,111))
 elif name=="material_crystal":
  d.polygon([(15,2),(24,8),(27,20),(18,30),(7,24),(5,11)],fill=outline);d.polygon([(15,5),(21,10),(24,19),(17,27),(10,23),(8,12)],fill=col);d.polygon([(15,5),(12,16),(17,27),(24,19),(21,10)],fill=(126,222,216))
 else:
  d.rectangle((12,2,20,5),fill=outline);d.rectangle((13,3,19,4),fill=(207,173,96));d.rounded_rectangle((5,6,27,29),radius=4,fill=outline);d.rectangle((8,9,24,25),fill=col);d.rectangle((12,12,20,22),fill=(243,213,111));d.rectangle((8,25,24,28),fill=(164,110,51));d.line((16,9,16,25),fill=(229,178,70),width=1)
 fp=RP/"textures/items"/(name+".png");fp.parent.mkdir(parents=True,exist_ok=True);im.save(fp)
 it["texture_data"]["lanternmap_"+name]={"textures":"textures/items/"+name}
 emit(BP/"items"/(name+".json"),{"format_version":"1.21.90","minecraft:item":{"description":{"identifier":N+name,"menu_category":{"category":"equipment" if name=="field_lantern" else "items"}},"components":{"minecraft:icon":{"textures":{"default":"lanternmap_"+name}},"minecraft:display_name":{"value":"item."+N+name+".name"},"minecraft:max_stack_size":1 if name=="field_lantern" else 64,"minecraft:hand_equipped":name=="field_lantern",**({"minecraft:food":{"nutrition":4,"saturation_modifier":0.5,"can_always_eat":False},"minecraft:use_modifiers":{"use_duration":1.6,"movement_modifier":0.35},"minecraft:use_animation":"eat"} if name=="trail_ration" else {})}}})
emit(ip,it)
for name,pattern,keys,result in [
 ("field_lantern",[" C ","RWR"],{"C":"material_crystal","R":"material_resin","W":"material_wood"},"field_lantern"),
 ("field_staff",[" W","WW"],{"W":"material_wood"},"branch_staff")]:
 if name=="field_lantern":pattern=[" C","RW"] # 1 of each for first discovery
 emit(BP/"recipes"/(name+".json"),{"format_version":"1.21.90","minecraft:recipe_shaped":{"description":{"identifier":N+name},"tags":["lanternmap_field"],"pattern":pattern,"key":{k:{"item":N+v} for k,v in keys.items()},"result":{"item":N+result,"count":1},"unlock":{"context":"AlwaysUnlocked"}}})
# Four renewable branches become one bound construction material; native crafting
# consumes the actual item and preserves the existing whistle/staff paths.
emit(BP/"recipes/field_beam.json",{"format_version":"1.21.90","minecraft:recipe_shapeless":{"description":{"identifier":N+"field_beam"},"tags":["lanternmap_field","crafting_table"],"ingredients":[{"item":N+"material_wood"}]*4,"result":{"item":N+"beam","count":1},"unlock":{"context":"AlwaysUnlocked"}}})
blocks={"wood_trade_crate":("取引所の薪材箱","Trade wood crate"),"parts_trade_crate":("工房の加工部材箱","Workshop parts crate"),"grain_ripe":("穀物畑（収穫可）","Ripe grain"),"grain_bed":("穀物畑（育成中）","Grain bed"),"empty_crate":("空の共同箱","Empty communal crate"),"grain_crate":("共同穀物箱","Grain crate"),"meal_crate":("共同食事箱","Meal crate"),"gather_wood":("落ち枝の集まり","Fallen branches"),"gather_resin":("樹脂の塊","Amber deposit"),"gather_crystal":("灯晶の露頭","Glow crystal deposit"),"field_bench":("旅人の作業台","Traveller workbench"),"field_relic":("旧宿場の夜光碑","Old waystation night inscription")}
for i,lang in enumerate(("ja_JP","en_US")):
 p=RP/"texts"/(lang+".lang");lines=p.read_text(encoding="utf8").splitlines()
 pairs={"tile."+N+k+".name":v[i] for k,v in blocks.items()};pairs.update({"item."+N+k+".name":v[i] for k,v in items.items()})
 lines=[l for l in lines if l.split("=",1)[0] not in pairs];lines.extend(k+"="+v for k,v in pairs.items());p.write_text("\n".join(lines)+"\n",encoding="utf8")
print("Generated 5 original field blocks, 4 items, and 2 native recipes")

"""Five original puzzle markers and a distinct ancient guardian. No external assets."""
from generate_assets import BP,RP,Art,shade,emit,cube,bone,geometry
from PIL import Image,ImageDraw
import json,random
N="lanternmap:"
tt_path=RP/"textures/terrain_texture.json";tt=json.loads(tt_path.read_text(encoding="utf8"))
defs={
 "trial_board":((114,102,78),"継ぎ手の石碑","Wayfarer monument",[(8,5,24,5),(8,9,24,9),(8,13,23,13),(8,17,24,17),(8,21,20,21)]),
 "trial_root":((84,140,91),"根の碑","Root rune",[(16,4,16,24),(16,19,6,28),(16,19,26,28),(16,12,8,18),(16,12,24,18)]),
 "trial_light":((176,137,48),"光の碑","Light rune",[(16,3,16,29),(3,16,29,16),(7,7,25,25),(7,25,25,7)]),
 "trial_wind":((83,143,166),"風の碑","Wind rune",[(3,10,24,10),(8,16,29,16),(3,22,22,22),(22,10,27,6),(27,16,30,12)]),
 "trial_gate":((111,90,151),"試練の門","Trial gate rune",[(6,27,6,6),(26,6,26,27),(6,6,26,6),(10,14,22,14),(10,20,22,20)]),
 "trial_root_plate":((75,117,91),"根の重し台","Root pressure stone",[(4,4,28,4),(4,28,28,28),(4,4,4,28),(28,4,28,28),(8,16,24,16),(16,8,16,24)]),
 "trial_lens_dark":((75,72,63),"灯火台（消灯）","Unlit lens",[(8,8,24,8),(8,24,24,24),(8,8,8,24),(24,8,24,24)]),
 "trial_lens_lit":((221,174,54),"灯火台（点灯）","Lit lens",[(16,3,16,29),(3,16,29,16),(7,7,25,25),(7,25,25,7)]),
 "trial_vane_north":((75,130,169),"風見：北","Vane - North",[(16,26,16,6),(16,6,8,14),(16,6,24,14)]),
 "trial_vane_south":((181,115,61),"風見：南","Vane - South",[(16,6,16,26),(16,26,8,18),(16,26,24,18)]),
 "trial_vane_east":((74,173,124),"風見：東","Vane - East",[(6,16,26,16),(26,16,18,8),(26,16,18,24)]),
 "trial_shrine_tile":((74,80,98),"祠の床石","Shrine basalt tile",[(1,1,30,1),(1,30,30,30),(1,1,1,30),(30,1,30,30),(5,5,27,5),(5,27,27,27)]),
 "trial_shrine_wall":((68,79,98),"祠の彫刻壁","Shrine carved wall",[(3,1,3,31),(29,1,29,31),(7,5,25,5),(7,26,25,26),(16,6,16,26),(8,16,24,16)]),
 "trial_shrine_inlay":((104,90,57),"祠の黄銅紋","Shrine brass inlay",[(4,4,28,4),(4,28,28,28),(4,4,4,28),(28,4,28,28),(0,16,32,16),(16,0,16,32),(8,8,24,24),(24,8,8,24)]),
 "trial_shrine_lamp":((161,120,57),"祠の結晶灯","Shrine crystal sconce",[(3,3,29,3),(3,29,29,29),(3,3,3,29),(29,3,29,29),(16,3,16,29),(3,16,29,16)]),
 "trial_shrine_exit":((65,143,137),"帰還碑","Shrine return stone",[(5,16,27,16),(5,16,13,8),(5,16,13,24),(24,7,24,25)]),
 "trial_shrine_altar":((126,86,155),"古門の祭壇","Ancient shrine altar",[(16,3,29,16),(29,16,16,29),(16,29,3,16),(3,16,16,3),(8,16,24,16),(16,8,16,24)])
}
for name,(col,ja,en,lines) in defs.items():
 a=Art(32,32);a.noise(0,0,32,32,col,random.Random(name),9)
 for x,y,X,Y in lines:a.line(x,y,X,Y,(248,222,151))
 a.save(RP/"textures/blocks"/(name+".png"));tt["texture_data"]["lanternmap_"+name]={"textures":"textures/blocks/"+name}
 parts=[([-6,0,-6],[12,2,12]),([-5,2,-2],[10,12,4]),([-6,14,-3],[12,2,6])]
 if name.startswith("trial_lens_"):parts=[([-7,0,-7],[14,3,14]),([-4,3,-4],[8,8,8]),([-6,11,-2],[12,5,4])]
 if name=="trial_shrine_altar":parts=[([-7,0,-7],[14,3,14]),([-5,3,-5],[10,7,10]),([-7,10,-7],[14,4,14]),([-2,14,-2],[4,2,4])]
 if name.startswith("trial_vane_"):parts=[([-6,0,-6],[12,2,12]),([-1,2,-1],[2,10,2]),([-7,12,-2],[14,4,4])]
 emit(RP/"models/blocks"/(name+".geo.json"),geometry(name,[bone("root",[0,0,0],[cube(o,h,(0,0),uvsize=(32,32)) for o,h in parts])],32,32,2,2,[0,.5,0]))
 c={"minecraft:geometry":"geometry.lanternmap."+name,"minecraft:material_instances":{"*":{"texture":"lanternmap_"+name,"render_method":"opaque","face_dimming":False}},"minecraft:collision_box":False,"minecraft:selection_box":{"origin":[-6,0,-6],"size":[12,16,12]},"minecraft:destructible_by_mining":{"seconds_to_destroy":2},"minecraft:destructible_by_explosion":{"explosion_resistance":100},"minecraft:loot":"loot_tables/blocks/field_empty.json","lanternmap:survey_inspect":{},"minecraft:light_emission":2 if name!="trial_gate" else 4}
 format_version="1.21.90"
 if name=="trial_root_plate":c["minecraft:geometry"]="geometry.lanternmap.block";c["minecraft:collision_box"]=True;c["minecraft:selection_box"]={"origin":[-8,0,-8],"size":[16,16,16]}
 if name.startswith(("trial_lens_","trial_vane_","trial_shrine_")) or name=="trial_root_plate":c["minecraft:destructible_by_mining"]=False
 if name in ("trial_shrine_tile","trial_shrine_wall","trial_shrine_inlay","trial_shrine_lamp"):
  c["minecraft:geometry"]="geometry.lanternmap.block";c["minecraft:collision_box"]=True;c["minecraft:selection_box"]={"origin":[-8,0,-8],"size":[16,16,16]};c.pop(N+"survey_inspect",None);c["minecraft:light_emission"]=14 if name=="trial_shrine_lamp" else 2 if name=="trial_shrine_inlay" else 0;c["minecraft:destructible_by_explosion"]={"explosion_resistance":1000}

 if name=="trial_lens_lit":c["minecraft:light_emission"]=12
 if name=="trial_lens_dark":c["minecraft:light_emission"]=0
 if name=="trial_vane_east":
  format_version="1.26.0";c["minecraft:redstone_producer"]={"power":15,"connected_faces":["east"],"strongly_powered_face":"east"};c["minecraft:light_emission"]=6
 if name=="trial_wind":
  format_version="1.26.0";c["minecraft:redstone_consumer"]={"min_power":0,"propagates_power":False};c[N+"trial_redstone"]={}
 emit(BP/"blocks"/(name+".json"),{"format_version":format_version,"minecraft:block":{"description":{"identifier":N+name},"components":c}})
emit(tt_path,tt)
name="trial_guardian"
bp=json.loads((BP/"entities/rekkyu.json").read_text(encoding="utf8"));e=bp["minecraft:entity"];e["description"]["identifier"]=N+name;e["components"]["minecraft:type_family"]={"family":["lanternmap_trial",name]};e["components"]["minecraft:health"]={"value":32,"max":32};e["description"]["properties"][N+"emerging"]={"type":"bool","default":False,"client_sync":True};emit(BP/"entities"/(name+".json"),bp)
g=json.loads((RP/"models/entity/rekkyu.geo.json").read_text(encoding="utf8"));g["minecraft:geometry"][0]["description"]["identifier"]="geometry.lanternmap."+name
g["minecraft:geometry"][0]["bones"].append({"name":"stone_ring","pivot":[0,20,0],"parent":"thorax","cubes":[{"origin":[-11,15,-8],"size":[3,8,16],"uv":[0,96]},{"origin":[8,15,-8],"size":[3,8,16],"uv":[40,96]}]})
emit(RP/"models/entity"/(name+".geo.json"),g)
im=Image.new("RGBA",(128,128));pix=im.load();rng=random.Random(name)
for y in range(128):
 for x in range(128):
  col=(168,136,67) if (x//6+y//7)%6==0 or 48<=y<61 else (69,91,105)
  v=rng.randint(-9,9);pix[x,y]=tuple(max(0,min(255,c+v)) for c in col)+(255,)
im.save(RP/"textures/entity"/(name+".png"))
client=json.loads((RP/"entity/rekkyu.entity.json").read_text(encoding="utf8")); desc=client["minecraft:client_entity"]["description"];desc["identifier"]=N+name;desc["textures"]={"default":"textures/entity/"+name};desc["geometry"]={"default":"geometry.lanternmap."+name};desc["animations"]["emerge"]="animation.lanternmap.trial_guardian.emerge";p="query.property('lanternmap:emerging')";desc["scripts"]["animate"]=[{"idle":"!"+p},{"move":"!"+p+" && query.modified_move_speed > 0.02"},{"alert":"!"+p+" && query.property('lanternmap:alert')"},{"emerge":p}];emit(RP/"entity"/(name+".entity.json"),client)
# Original stone guardian awakens, ring opens and the jaw snaps before combat starts.
anims={"format_version":"1.8.0","animations":{"animation.lanternmap.trial_guardian.emerge":{"loop":"hold_on_last_frame","animation_length":2.6,"bones":{
 "root":{"position":{"0.0":[0,-9,0],"0.55":[0,-9,0],"1.3":[0,-4,0],"1.9":[0,0,0],"2.6":[0,0,0]}},
 "thorax":{"rotation":{"0.0":[18,0,0],"0.6":[18,0,0],"1.5":[-9,0,0],"2.0":[-3,0,0],"2.6":[0,0,0]}},
 "jaw":{"rotation":{"0.0":[0,0,0],"1.1":[8,0,0],"1.55":[35,0,0],"1.9":[20,0,0],"2.6":[0,0,0]}},
 "crest":{"rotation":{"0.0":[25,0,0],"1.5":[-15,0,0],"2.6":[0,0,0]}},
 "stone_ring":{"rotation":{"0.0":[0,0,0],"0.65":[0,50,0],"1.1":[0,140,0],"1.9":[0,300,0],"2.6":[0,360,0]}},
 **{f"leg{i}":{"rotation":{"0.0":[18 if i%2==0 else -18,0,0],"0.7":[18 if i%2==0 else -18,0,0],"1.6":[-8 if i%2==0 else 8,0,0],"2.6":[0,0,0]}} for i in range(4)}}}}};emit(RP/"animations/trial_guardian.animation.json",anims)
for i,lang in enumerate(("ja_JP","en_US")):
 p=RP/"texts"/(lang+".lang");lines=p.read_text(encoding="utf8").splitlines();pairs={"tile."+N+k+".name":v[i+1] for k,v in defs.items()};pairs["entity."+N+name+".name"]=("古門の守り手","Ancient gate guardian")[i]
 lines=[l for l in lines if l.split("=",1)[0] not in pairs];lines.extend(k+"="+v for k,v in pairs.items());p.write_text("\n".join(lines)+"\n",encoding="utf8")
print("Generated trial markers, root pad, lens, wind vane, and Ancient Gate Guardian")

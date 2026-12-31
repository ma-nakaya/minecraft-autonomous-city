"""Original carved caches; call after the main resource generator."""
import json
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
RP=ROOT/"resource_pack"; BP=ROOT/"behavior_pack"
def dump(p,data):
    p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,indent=2)+"\n",encoding="utf-8")
def cube(o,s,uv):
    return {"origin":o,"size":s,"uv":{face:{"uv":uv,"uv_size":[8,8]} for face in ("north","south","east","west","up","down")}}
geometry={"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.lanternmap.cache","texture_width":32,"texture_height":32,"visible_bounds_width":2,"visible_bounds_height":2,"visible_bounds_offset":[0,0.5,0]},"bones":[{"name":"base","pivot":[0,0,0],"cubes":[
    cube([-6,0,-5],[12,2,10],[0,8]),
    cube([-6,2,-5],[12,6,10],[0,0]),
    cube([-7,8,-6],[14,2,12],[8,0]),
    cube([-5,10,-4],[10,1,8],[0,0]),
    cube([-5,1,-5.5],[2,9,11],[0,8]),
    cube([3,1,-5.5],[2,9,11],[0,8]),
    cube([-1.5,4,-6],[3,4,1],[8,8]),
    cube([-1.5,4,5],[3,4,1],[8,8]),
]}]}]}
dump(RP/"models/blocks/cache.geo.json",geometry)
atlas_path=RP/"textures/terrain_texture.json"
atlas=json.loads(atlas_path.read_text(encoding="utf-8"))
for name,wood,metal,latch in [
    ("cache",(84,68,47),(57,71,68),(187,146,77)),
    ("locked_cache",(57,70,72),(41,52,59),(219,174,91)),
]:
    im=Image.new("RGBA",(32,32),(*wood,255));d=ImageDraw.Draw(im)
    for y in range(8):
        for x in range(8):
            c=tuple(max(0,min(255,v+((x*7+y*11)%13)-6)) for v in wood)
            d.point((x,y),fill=(*c,255))
    d.line((0,2,7,2),fill=tuple(max(0,v-17) for v in wood),width=1)
    d.line((0,6,7,6),fill=tuple(max(0,v-17) for v in wood),width=1)
    d.rectangle((8,0,15,7),fill=wood,outline=metal)
    d.line((9,1,14,1),fill=tuple(min(255,v+25) for v in wood))
    d.rectangle((0,8,7,15),fill=metal,outline=tuple(min(255,v+34) for v in metal))
    for x,y in [(1,9),(6,9),(1,14),(6,14)]:d.point((x,y),fill=latch)
    d.rectangle((8,8,15,15),fill=metal,outline=latch)
    d.rectangle((10,10,13,13),fill=latch);d.point((11,11),fill=(25,24,19));d.point((11,12),fill=(25,24,19))
    im.save(RP/"textures/blocks"/(name+".png"))
    key="lanternmap_"+name
    atlas["texture_data"][key]={"textures":"textures/blocks/"+name}
    dump(BP/"blocks"/(name+".json"),{"format_version":"1.21.90","minecraft:block":{"description":{"identifier":"lanternmap:"+name},"components":{
        "minecraft:geometry":"geometry.lanternmap.cache",
        "lanternmap:cache_open":{},
        "minecraft:material_instances":{"*":{"texture":key,"render_method":"opaque","face_dimming":True}},
        "minecraft:collision_box":{"origin":[-7,0,-6],"size":[14,11,12]},
        "minecraft:selection_box":{"origin":[-7,0,-6],"size":[14,11,12]},
        "minecraft:destructible_by_mining":False,"minecraft:destructible_by_explosion":False,
    }}})
dump(atlas_path,atlas)

for lang in ["ja_JP","en_US"]:
 p=RP/"texts"/(lang+".lang");lines=p.read_text(encoding="utf8").splitlines()
 for name,ja,en in [("cache","隠し箱","Hidden Cache"),("locked_cache","鍵付きの箱","Locked Cache")]:
  k="tile.lanternmap:"+name+".name="
  lines=[x for x in lines if not x.startswith(k)];lines.append(k+(ja if lang=="ja_JP" else en))
 p.write_text("\n".join(lines)+"\n",encoding="utf8")

"""Original one-cell physical circuit case. Geometry descends into the wire's
cell, not neighboring walk or operation cells. Use only after measured fit and
native signal + client rendering verification. Reference Microsoft Learn
Advanced Block Visuals: maximum extent 30px; anchored in base 16px cube."""
from pathlib import Path
import json
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];BP=R/'behavior_pack';RP=R/'resource_pack'
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
D=RP/'models/blocks';identifier='geometry.lanternmap.wire_case'
def cube(o,s):return dict(origin=o,size=s,uv={k:{'uv':[0,0],'uv_size':[16,16]} for k in ('north','south','east','west','up','down')})
# Lower housing entirely within the redstone cell directly below the placed
# block; the top cap occupies its own real cell. Width/depth 16, height 20.
g={'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':identifier,'texture_width':16,'texture_height':16,'visible_bounds_width':2,'visible_bounds_height':3,'visible_bounds_offset':[0,0,0]},'bones':[{'name':'housing','pivot':[0,0,0],'cubes':[cube([-8,-16,-8],[16,17,16]),cube([-7,1,-7],[14,3,14])]}]}]}
write(D/'wire_case.geo.json',g)
b={'format_version':'1.21.90','minecraft:block':{'description':{'identifier':'lanternmap:wire_case'},'components':{'minecraft:geometry':identifier,'minecraft:material_instances':{'*':{'texture':'lanternmap_wire_case','render_method':'opaque','face_dimming':True}},'minecraft:collision_box':{'origin':[-8,0,-8],'size':[16,4,16]},'minecraft:selection_box':{'origin':[-8,0,-8],'size':[16,4,16]},'minecraft:destructible_by_mining':False,'minecraft:destructible_by_explosion':False}}}
write(BP/'blocks/wire_case.json',b)
p=RP/'textures/terrain_texture.json';j=json.loads(p.read_text(encoding='utf8'));j['texture_data']['lanternmap_wire_case']={'textures':'textures/blocks/wire_case'};write(p,j)
im=Image.new('RGB',(16,16),(38,72,98));d=ImageDraw.Draw(im);d.rectangle((0,0,15,15),outline=(18,34,48));d.rectangle((2,2,13,13),outline=(111,146,158));d.line((3,4,12,4),fill=(198,151,70),width=1);d.line((3,11,12,11),fill=(198,151,70),width=1)
for x in (2,13):
 for y in (2,13):d.point((x,y),fill=(242,207,125))
im.save(RP/'textures/blocks/wire_case.png')

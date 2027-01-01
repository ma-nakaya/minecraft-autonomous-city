"""Generate the original opening cargo board and local breadcrumb particle."""
from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
def write(rel,data):
    path=root/rel
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
write('behavior_pack/blocks/dispatch_tag.json',{'format_version': '1.21.90', 'minecraft:block': {'description': {'identifier': 'lanternmap:dispatch_tag'}, 'components': {'minecraft:geometry': 'geometry.lanternmap.dispatch_tag', 'minecraft:material_instances': {'*': {'texture': 'lanternmap_plaster', 'render_method': 'opaque', 'face_dimming': False}}, 'minecraft:destructible_by_mining': {'seconds_to_destroy': 1.4}, 'minecraft:destructible_by_explosion': {'explosion_resistance': 8}, 'minecraft:collision_box': False, 'minecraft:selection_box': {'origin': [-6, 0, -3], 'size': [12, 10, 6]}, 'minecraft:light_emission': 5, 'lanternmap:opening_inspect': {}}}})
write('resource_pack/models/blocks/dispatch_tag.geo.json',{'format_version': '1.12.0', 'minecraft:geometry': [{'description': {'identifier': 'geometry.lanternmap.dispatch_tag', 'texture_width': 32, 'texture_height': 32, 'visible_bounds_width': 2, 'visible_bounds_height': 2, 'visible_bounds_offset': [0, 0.5, 0]}, 'bones': [{'name': 'root', 'pivot': [0, 0, 0], 'cubes': [{'origin': [-6, 0, -3], 'size': [12, 1, 6], 'uv': {'north': {'uv': [0, 0], 'uv_size': [16, 16]}, 'south': {'uv': [0, 0], 'uv_size': [16, 16]}, 'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [0, 0], 'uv_size': [16, 16]}, 'up': {'uv': [0, 0], 'uv_size': [16, 16]}, 'down': {'uv': [0, 0], 'uv_size': [16, 16]}}}, {'origin': [-5, 1, -1], 'size': [10, 8, 2], 'uv': {'north': {'uv': [0, 0], 'uv_size': [16, 16]}, 'south': {'uv': [0, 0], 'uv_size': [16, 16]}, 'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [0, 0], 'uv_size': [16, 16]}, 'up': {'uv': [0, 0], 'uv_size': [16, 16]}, 'down': {'uv': [0, 0], 'uv_size': [16, 16]}}}, {'origin': [-3, 3, -2], 'size': [6, 1, 1], 'uv': {'north': {'uv': [0, 0], 'uv_size': [16, 16]}, 'south': {'uv': [0, 0], 'uv_size': [16, 16]}, 'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [0, 0], 'uv_size': [16, 16]}, 'up': {'uv': [0, 0], 'uv_size': [16, 16]}, 'down': {'uv': [0, 0], 'uv_size': [16, 16]}}}, {'origin': [-3, 5, -2], 'size': [6, 1, 1], 'uv': {'north': {'uv': [0, 0], 'uv_size': [16, 16]}, 'south': {'uv': [0, 0], 'uv_size': [16, 16]}, 'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [0, 0], 'uv_size': [16, 16]}, 'up': {'uv': [0, 0], 'uv_size': [16, 16]}, 'down': {'uv': [0, 0], 'uv_size': [16, 16]}}}, {'origin': [-3, 7, -2], 'size': [4, 1, 1], 'uv': {'north': {'uv': [0, 0], 'uv_size': [16, 16]}, 'south': {'uv': [0, 0], 'uv_size': [16, 16]}, 'east': {'uv': [0, 0], 'uv_size': [16, 16]}, 'west': {'uv': [0, 0], 'uv_size': [16, 16]}, 'up': {'uv': [0, 0], 'uv_size': [16, 16]}, 'down': {'uv': [0, 0], 'uv_size': [16, 16]}}}]}]}]})
write('resource_pack/particles/opening_glint.particle.json',{'format_version': '1.10.0', 'particle_effect': {'description': {'identifier': 'lanternmap:opening_glint', 'basic_render_parameters': {'material': 'particles_blend', 'texture': 'textures/particle/work_fitting_chip'}}, 'components': {'minecraft:emitter_rate_instant': {'num_particles': 2}, 'minecraft:emitter_lifetime_once': {'active_time': 0.06}, 'minecraft:emitter_shape_sphere': {'radius': 0.18, 'direction': 'outwards'}, 'minecraft:particle_initial_speed': 0.06, 'minecraft:particle_lifetime_expression': {'max_lifetime': 1.9}, 'minecraft:particle_motion_dynamic': {'linear_acceleration': [0, 0.08, 0], 'linear_drag_coefficient': 0.9}, 'minecraft:particle_appearance_billboard': {'size': [0.2, 0.2], 'facing_camera_mode': 'lookat_xyz', 'uv': {'texture_width': 16, 'texture_height': 16, 'uv': [0, 0], 'uv_size': [16, 16]}}, 'minecraft:particle_appearance_tinting': {'color': [1, 1, 1, 'math.clamp(1-variable.particle_age/variable.particle_lifetime,0,1)']}}}})

for lang,label in [("ja_JP","古い荷札"),("en_US","Old cargo label")]:
    f=root/"resource_pack"/"texts"/(lang+".lang")
    key="tile.lanternmap:dispatch_tag.name="
    lines=[x for x in f.read_text(encoding="utf-8").splitlines() if not x.startswith(key)]
    f.write_text("\n".join(lines)+"\n"+key+label+"\n",encoding="utf-8")
print("Generated original cargo label and opening particle")

# Distinct bronze-blue investigation plaque; no extra image or vanilla model.
block=json.loads((root/"behavior_pack/blocks/dispatch_tag.json").read_text(encoding="utf-8"))
b=block["minecraft:block"];b["description"]["identifier"]="lanternmap:survey_tag"
c=b["components"];c["minecraft:geometry"]="geometry.lanternmap.survey_tag";c["minecraft:material_instances"]["*"]["texture"]="lanternmap_metal"
c.pop("lanternmap:opening_inspect",None);c["lanternmap:survey_inspect"]={};c["minecraft:light_emission"]=7;c["minecraft:selection_box"]={"origin":[-7,0,-7],"size":[14,16,14]}
write("behavior_pack/blocks/survey_tag.json",block)
geom=json.loads((root/"resource_pack/models/blocks/dispatch_tag.geo.json").read_text(encoding="utf-8"))
geom["minecraft:geometry"][0]["description"]["identifier"]="geometry.lanternmap.survey_tag"
for cube in geom["minecraft:geometry"][0]["bones"][0]["cubes"]:
    cube["origin"][1]=round(cube["origin"][1]*1.5,2)
    cube["size"][1]=round(cube["size"][1]*1.5,2)
write("resource_pack/models/blocks/survey_tag.geo.json",geom)
for lang,label in [("ja_JP","調査札"),("en_US","Survey plaque")]:
    f=root/"resource_pack"/"texts"/(lang+".lang");key="tile.lanternmap:survey_tag.name="
    lines=[x for x in f.read_text(encoding="utf-8").splitlines() if not x.startswith(key)]
    f.write_text("\n".join(lines)+"\n"+key+label+"\n",encoding="utf-8")

# The real lower valve has a native interact component in addition to hit routing.
v=json.loads((root/"behavior_pack/blocks/utility_valve.json").read_text(encoding="utf-8"))
v["format_version"]="1.21.90";v["minecraft:block"]["components"]["lanternmap:facility_inspect"]={}
write("behavior_pack/blocks/utility_valve.json",v)

# A torn delivery tag with an erased name strip and intact wax seal.
from PIL import Image,ImageDraw
b=json.loads((root/'behavior_pack/blocks/dispatch_tag.json').read_text(encoding='utf8'));b=b['minecraft:block'];b['description']['identifier']='lanternmap:faded_tag';c=b['components'];c['minecraft:geometry']='geometry.lanternmap.faded_tag';c['minecraft:material_instances']['*']['texture']='lanternmap_faded_tag';c['minecraft:light_emission']=0
write('behavior_pack/blocks/faded_tag.json',{'format_version':'1.21.90','minecraft:block':b})
g=json.loads((root/'resource_pack/models/blocks/dispatch_tag.geo.json').read_text(encoding='utf8'));g['minecraft:geometry'][0]['description']['identifier']='geometry.lanternmap.faded_tag'
write('resource_pack/models/blocks/faded_tag.geo.json',g)
im=Image.new('RGBA',(32,32),(136,99,66,255));draw=ImageDraw.Draw(im);draw.rectangle((0,0,15,15),fill=(225,206,153,255));draw.rectangle((1,1,14,14),outline=(150,113,77,255));draw.rectangle((3,3,12,5),fill=(176,172,153,255));draw.line((3,9,10,9),fill=(88,75,57,255));draw.line((3,11,7,11),fill=(88,75,57,255));draw.ellipse((10,10,13,13),fill=(133,54,43,255));im.save(root/'resource_pack/textures/blocks/faded_tag.png')
path=root/'resource_pack/textures/terrain_texture.json';v=json.loads(path.read_text(encoding='utf8'));v['texture_data']['lanternmap_faded_tag']={'textures':'textures/blocks/faded_tag'};write('resource_pack/textures/terrain_texture.json',v)
for lang,label in [('ja_JP','かすれた荷札'),('en_US','Faded delivery tag')]:
 f=root/'resource_pack/texts'/(lang+'.lang');key='tile.lanternmap:faded_tag.name=';lines=[x for x in f.read_text(encoding='utf8').splitlines() if not x.startswith(key)];f.write_text('\n'.join(lines)+'\n'+key+label+'\n',encoding='utf8')

# Accessible custom switch transfers the tap to the actual native lever.
write('behavior_pack/blocks/opening_switch.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':'lanternmap:opening_switch'},'components':{'minecraft:geometry':'geometry.lanternmap.opening_switch','minecraft:material_instances':{'*':{'texture':'lanternmap_opening_switch','render_method':'opaque','face_dimming':False}},'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-7,0,-7],'size':[14,14,14]},'minecraft:destructible_by_mining':False,'lanternmap:opening_inspect':{}}}})
write('resource_pack/models/blocks/opening_switch.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.lanternmap.opening_switch','texture_width':32,'texture_height':32,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':[{'origin':[-6,0,-6],'size':[7,3,7],'uv':[0,0]},{'origin':[-2,3,-2],'size':[4,7,4],'uv':[0,0]},{'origin':[-5,10,-3],'size':[10,3,6],'uv':[0,0]}]}]}]})
im=Image.new('RGBA',(32,32),(130,92,45,255));dr=ImageDraw.Draw(im);dr.rectangle((1,1,30,30),fill=(211,155,65,255),outline=(64,68,60,255),width=2);dr.rectangle((8,8,23,23),fill=(247,211,113,255),outline=(120,83,35,255));im.save(root/'resource_pack/textures/blocks/opening_switch.png')
path=root/'resource_pack/textures/terrain_texture.json';v=json.loads(path.read_text(encoding='utf8'));v['texture_data']['lanternmap_opening_switch']={'textures':'textures/blocks/opening_switch'};write('resource_pack/textures/terrain_texture.json',v)
for lang,label in [('ja_JP','配達台のスイッチ'),('en_US','Delivery lamp switch')]:
 f=root/'resource_pack/texts'/(lang+'.lang');key='tile.lanternmap:opening_switch.name=';lines=[x for x in f.read_text(encoding='utf8').splitlines() if not x.startswith(key)];f.write_text('\n'.join(lines)+'\n'+key+label+'\n',encoding='utf8')

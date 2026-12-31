"""Deterministic original work-particle sprites and definitions. No external assets/dependencies."""
import json, struct, zlib, math
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
RP=ROOT/"resource_pack"
S=16
CONFIGS={
    # meal preparation: two wisps of warm steam
    "meal_steam": dict(count=2,life=.72,size=[.14,.18],speed=.20,accel=.38,color=(220,211,181),kind="steam"),
    # metal/wood fittings: two warm, non-emissive shavings
    "fitting_chip": dict(count=3,life=.44,size=[.065,.095],speed=.45,accel=-.95,color=(197,151,84),kind="chip"),
    # dispatch/parcel: low dust around crate
    "parcel_dust": dict(count=2,life=.64,size=[.14,.12],speed=.22,accel=.12,color=(178,153,115),kind="dust"),
    # lamp oil preparation: small amber drops, not flames
    "oil_drop": dict(count=2,life=.62,size=[.07,.10],speed=.22,accel=-.65,color=(217,170,92),kind="drop"),
}
def chunk(tag,payload):
    return struct.pack(">I",len(payload))+tag+payload+struct.pack(">I",zlib.crc32(tag+payload)&0xffffffff)
def pixel(x,y,c):
    u=(x-7.5)/6.5; v=(y-7.5)/6.5
    kind=c["kind"]; color=c["color"]
    if kind=="steam":
        center=.14*math.sin(v*3.6)
        d=math.sqrt(((u-center)*1.7)**2+(v*.82)**2)
        alpha=round(max(0,1-d)**1.4*150)
    elif kind=="dust":
        d=math.sqrt((u*.9)**2+(v*1.35)**2)
        alpha=round(max(0,1-d)**1.15*150)
    elif kind=="chip":
        # two tapered diagonal planar shavings, rough warm edge
        d=abs(u+v*.45)
        alpha=210 if d<.24 and abs(v)<.80 else 85 if d<.38 and abs(v)<.9 else 0
    else:
        d=math.sqrt((u*1.25)**2+((v-.13)*.94)**2)
        alpha=round(max(0,1-d)**.72*230)
    if x in (0,15) or y in (0,15): alpha=0
    light=1.0+max(0,.09*(1-v))
    return bytes((*[min(255,round(a*light)) for a in color],alpha))
def png(c):
    raw=b"".join(b"\0"+b"".join(pixel(x,y,c) for x in range(S)) for y in range(S))
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",S,S,8,6,0,0,0))+chunk(b"IDAT",zlib.compress(raw,9))+chunk(b"IEND",b"")
def effect(name,c):
    return {"format_version":"1.10.0","particle_effect":{
        "description":{"identifier":"lanternmap:work_"+name,"basic_render_parameters":{"material":"particles_blend","texture":"textures/particle/work_"+name}},
        "components":{
            "minecraft:emitter_rate_instant":{"num_particles":c["count"]},
            "minecraft:emitter_lifetime_once":{"active_time":.06},
            "minecraft:emitter_shape_sphere":{"radius":.07,"direction":"outwards"},
            "minecraft:particle_initial_speed":c["speed"],
            "minecraft:particle_lifetime_expression":{"max_lifetime":c["life"]},
            "minecraft:particle_motion_dynamic":{"linear_acceleration":[0,c["accel"],0],"linear_drag_coefficient":.9},
            "minecraft:particle_appearance_billboard":{"size":c["size"],"facing_camera_mode":"lookat_xyz","uv":{"texture_width":S,"texture_height":S,"uv":[0,0],"uv_size":[S,S]}},
            "minecraft:particle_appearance_tinting":{"color":[1,1,1,"math.clamp(1-variable.particle_age/variable.particle_lifetime,0,1)"]},
        }}}
def main():
    (RP/"particles").mkdir(exist_ok=True)
    (RP/"textures/particle").mkdir(parents=True,exist_ok=True)
    for name,c in CONFIGS.items():
        (RP/"particles"/("work_"+name+".particle.json")).write_text(json.dumps(effect(name,c),indent=2)+"\n",encoding="utf-8")
        (RP/"textures/particle"/("work_"+name+".png")).write_bytes(png(c))
if __name__=="__main__": main()

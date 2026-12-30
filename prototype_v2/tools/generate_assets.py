"""Generate original Lanternmap art. Python >=3.9, standard library only.
Writes BP/RP content. No external textures, imports, or files.
"""
import json, struct, zlib, random, hashlib
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
BP=BASE/"behavior_pack"
RP=BASE/"resource_pack"
def emit(path,obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def rgba(c): return (*c,255) if len(c)==3 else tuple(c)
def shade(c,n): return tuple(max(0,min(255,i+n)) for i in c[:3])+((c[3],) if len(c)>3 else (255,))
class Art:
    def __init__(self,w,h,c=(0,0,0,0)):
        self.w,self.h=w,h
        self.p=[list(rgba(c)) for _ in range(w*h)]
    def px(self,x,y,c):
        if 0<=x<self.w and 0<=y<self.h:self.p[y*self.w+x]=list(rgba(c))
    def rect(self,x,y,w,h,c):
        for yy in range(y,y+h):
            for xx in range(x,x+w):self.px(xx,yy,c)
    def line(self,x1,y1,x2,y2,c):
        n=max(abs(x2-x1),abs(y2-y1),1)
        for i in range(n+1):self.px(round(x1+(x2-x1)*i/n),round(y1+(y2-y1)*i/n),c)
    def noise(self,x,y,w,h,c,rng,mag=8):
        for yy in range(y,y+h):
            for xx in range(x,x+w):self.px(xx,yy,shade(c,rng.randint(-mag,mag)))
    def save(self,path):
        def chunk(k,b):return struct.pack(">I",len(b))+k+b+struct.pack(">I",zlib.crc32(k+b)&0xffffffff)
        data=b"".join(b"\0"+bytes(v for p in self.p[y*self.w:(y+1)*self.w] for v in p) for y in range(self.h))
        png=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",self.w,self.h,8,6,0,0,0))+chunk(b"IDAT",zlib.compress(data,9))+chunk(b"IEND",b"")
        path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(png)
def panel(a,x,y,size,col,rng,trim=None):
    a.noise(x,y,size,size,col,rng,7)
    a.line(x,y,x+size-1,y,shade(col,15))
    a.line(x,y,x,y+size-1,shade(col,9))
    a.line(x,y+size-1,x+size-1,y+size-1,shade(col,-24))
    if trim:
        a.rect(x+1,y+size-3,size-2,2,trim)
        a.rect(x+size-3,y+2,2,size-6,shade(trim,-18))
BLOCKS={
 "ground":((74,87,70),"pebbles"),
 "stone":((97,110,108),"ashlar"),
 "plaster":((184,169,134),"plaster"),
 "beam":((83,55,46),"grain"),
 "roof":((105,58,73),"tiles"),
 "path":((124,113,84),"ashlar"),
 "lamp":((192,124,59),"lamp"),
 "glass":((70,128,135),"glass"),
 "bed":((92,91,128),"linen"),
 "bed_foot":((92,91,128),"linen_foot"),
 "metal":((66,91,99),"metal"),
 "moss":((58,101,85),"moss"),
 "foliage":((58,96,77),"foliage"),
}
def tile(name,c,kind):
    a=Art(32,32);r=random.Random("lanternmap:"+name)
    a.noise(0,0,32,32,c,r,8)
    if kind in ("ashlar","tiles"):
        step=8 if kind=="tiles" else 12
        for y in range(0,32,step):
            a.rect(0,y,32,1,shade(c,-35));a.rect(0,y+1,32,1,shade(c,14))
            for x in range((y//step%2)*8,32,16):
                a.rect(x,y,1,step,shade(c,-24))
        if kind=="tiles":
            for y in range(2,32,step): a.rect(0,y,32,2,shade(c,6))
    elif kind=="grain":
        for x in range(2,32,5):
            a.line(x,0,x-2,31,shade(c,r.randint(-20,16)))
        a.rect(1,0,2,32,shade(c,-19));a.rect(29,0,2,32,shade(c,17))
    elif kind=="plaster":
        for _ in range(16):
            x,y=r.randrange(32),r.randrange(32)
            a.rect(x,y,2,1,shade(c,-12))
        a.rect(0,0,32,1,shade(c,8))
    elif kind in ("pebbles","moss","foliage"):
        for _ in range(45):
            x,y=r.randrange(32),r.randrange(32)
            a.rect(x,y,r.randrange(1,4),r.randrange(1,3),shade(c,r.randint(-21,23)))
        if kind=="foliage":
            for x in range(3,30,7):
                a.line(x,30,x+3,2,shade(c,-20))
                a.line(x+1,15,x+6,11,shade(c,30))
    elif kind=="metal":
        a.rect(0,0,32,2,shade(c,20));a.rect(0,30,32,2,shade(c,-25))
        for x in (3,27):
            for y in (4,26):a.rect(x,y,2,2,(175,137,89))
    elif kind=="lamp":
        a.rect(0,0,32,32,(48,51,53));a.rect(5,3,22,26,(144,82,41));a.rect(8,5,16,22,(230,159,57))
        a.rect(11,8,10,16,(255,219,120));a.line(4,28,27,28,(94,65,46));a.rect(14,4,3,24,(111,76,53))
    elif kind=="glass":
        a.rect(0,0,32,32,(57,105,112));a.rect(2,2,28,28,(90,142,143,155))
        for i in (4,15):a.line(i,25,i+12,3,(172,212,206,180))
        a.rect(15,0,2,32,(69,94,94))
    elif kind in ("linen","linen_foot"):
        a.rect(0,0,32,6,(214,192,151) if kind=="linen" else (61,62,94));a.rect(0,26,32,6,(61,62,94))
        for x in (4,26):a.rect(x,6,2,20,(183,151,93))
        for i in range(10):a.line(11,9+i,20,9+i,shade(c,(i%4)*5))
    return a
def face_uv(x,y,w,h):
    return {d:{"uv":[x,y],"uv_size":[w,h]} for d in ("north","east","south","west","up","down")}
def cube(origin,size,tile=(0,0),uvsize=(16,16),pivot=None,rotation=None):
    c={"origin":origin,"size":size,"uv":face_uv(*tile,*uvsize)}
    if pivot is not None:c["pivot"]=pivot
    if rotation is not None:c["rotation"]=rotation
    return c
def bone(name,pivot,cubes,parent=None):
    d={"name":name,"pivot":pivot,"cubes":cubes}
    if parent:d["parent"]=parent
    return d
def geometry(identifier,bones,tw=128,th=128,ww=3,hh=3,off=[0,1,0]):
    return {"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.lanternmap."+identifier,"texture_width":tw,"texture_height":th,"visible_bounds_width":ww,"visible_bounds_height":hh,"visible_bounds_offset":off},"bones":bones}]}
def create_blocks():
    td={}
    for n,(c,k) in BLOCKS.items():
        tile(n,c,k).save(RP/"textures/blocks"/(n+".png"));td["lanternmap_"+n]={"textures":"textures/blocks/"+n}
        geo=n if n in ("bed","bed_foot") else "block"
        comp={"minecraft:geometry":"geometry.lanternmap."+geo,"minecraft:material_instances":{"*":{"texture":"lanternmap_"+n,"render_method":"alpha_test" if n=="glass" else "opaque","face_dimming":True}},"minecraft:destructible_by_mining":{"seconds_to_destroy":1.4},"minecraft:destructible_by_explosion":{"explosion_resistance":4}}
        if n=="lamp":comp["minecraft:light_emission"]=13
        if n=="glass":comp["minecraft:light_dampening"]=0
        if n in ("bed","bed_foot"):
            comp["minecraft:collision_box"]={"origin":[-8,0,-8],"size":[16,7,16]}
            comp["minecraft:selection_box"]={"origin":[-8,0,-8],"size":[16,7,16]}
        emit(BP/"blocks"/(n+".json"),{"format_version":"1.21.0","minecraft:block":{"description":{"identifier":"lanternmap:"+n},"components":comp}})
    emit(RP/"textures/terrain_texture.json",{"resource_pack_name":"lanternmap","texture_name":"atlas.terrain","padding":8,"num_mip_levels":4,"texture_data":td})
    emit(RP/"blocks.json",{"format_version":[1,1,0],**{"lanternmap:"+n:{"sound":"wood" if n in ("beam","bed","bed_foot") else "stone"} for n in BLOCKS}})
    emit(RP/"models/blocks/block.geo.json",geometry("block",[bone("root",[0,0,0],[cube([-8,0,-8],[16,16,16],(0,0),(32,32))])],32,32,2,2,[0,.5,0]))
    # Two adjacent bed cells share a continuous frame and 7-pixel mattress top.
    # Head is aligned to the map's negative-Z end, with a raised pillow only there.
    for bed_name in ("bed","bed_foot"):
        beds=[cube([-8,2,-8],[16,2,16],(0,26),(32,6)),
              cube([-8,4,-8],[16,3,16],(0,6),(32,20))]
        end=-7 if bed_name=="bed" else 4
        for x in (-7,4):beds.append(cube([x,0,end],[3,2,3],(0,26),(8,6)))
        if bed_name=="bed":
            beds.append(cube([-7,7,-7],[14,2,5],(0,0),(32,6)))
        emit(RP/"models/blocks"/(bed_name+".geo.json"),geometry(bed_name,[bone("root",[0,0,0],beds)],32,32,2,2,[0,.5,0]))
# Surface texture atlas: each bone uses a unique pixel art panel. Face panel includes two eyes,
# brows and stitched kerchief; fabric patterns, bands and patinated brass are drawn by hand.
PALETTES=[
 ((77,111,131),(168,92,67),(200,159,117),(47,36,44),(225,180,94)), # Nagi: blue shawl, copper braid
 ((56,111,104),(198,140,62),(178,130,91),(51,48,44),(237,203,140)), # Mitsu: sea green, brass
 ((92,82,112),(54,71,89),(155,104,80),(62,53,47),(193,158,105)), # Oru: violet leather
 ((115,120,80),(189,98,89),(206,160,123),(43,43,51),(226,204,148)), # Yuno: olive, coral
]
def resident_texture(i):
    coat,accent,skin,hair,metal=PALETTES[i];a=Art(128,128);r=random.Random(i+1371)
    for x,y,col in [(0,0,coat),(16,0,accent),(32,0,skin),(48,0,hair),(64,0,metal),(80,0,shade(coat,-22)),(96,0,(53,51,64)),(112,0,(76,48,47)),(0,16,shade(coat,8)),(16,16,shade(accent,12)),(32,16,skin),(48,16,hair),(64,16,metal),(80,16,shade(coat,-20))]:
        panel(a,x,y,16,col,r)
    # face eyes + eyebrows + nose (north face), others use skin-only panel
    a.rect(34,7,4,3,shade(hair,-22));a.rect(42,7,4,3,shade(hair,-22))
    a.px(35,8,(226,219,184));a.px(43,8,(226,219,184))
    a.line(34,5,38,5,hair);a.line(42,5,46,5,hair);a.rect(39,10,2,2,shade(skin,-17));a.rect(38,13,4,1,shade(skin,-40))
    # woven coat and ornamental stitching
    for x in (2,12):a.rect(x,1,1,14,metal)
    for y in (3,7,11):a.rect(7,y,2,2,metal)
    for x in range(18,31,4):a.line(x,1,x-1,14,shade(accent,21))
    a.rect(66,2,12,12,shade(metal,-45));a.rect(68,4,8,8,metal)
    a.rect(71,7,2,2,shade(metal,24))
    for x in (50,55,60):a.line(x,17,x-1,30,shade(hair,17))
    a.rect(97,13,14,2,(136,101,65));a.rect(113,13,14,2,(154,112,71))
    a.save(RP/"textures/entity"/("resident_"+str(i)+".png"))
def resident_geometry():
    h=cube([-4,22,-3],[8,8,6],(32,16))
    h["uv"]["north"]={"uv":[32,0],"uv_size":[16,16]}
    bones=[
      bone("root",[0,1,0],[]),
      bone("hips",[0,13,0],[cube([-4.2,9,-3],[8.4,6,6],(80,0))],"root"),
      bone("torso",[0,13,0],[cube([-5,14,-3.3],[10,8,6.6],(0,0)),cube([-5.2,20.8,-3.6],[10.4,2,7.2],(16,0)),cube([-4.3,13,-3.6],[8.6,2,7.2],(64,0)),cube([-4,12,-4],[8,1,8],(16,16))],"hips"),
      bone("head",[0,22,0],[h,cube([-4.2,29,-3.3],[8.4,2,6.6],(48,0)),cube([-4.3,25,2.4],[8.6,5,1.5],(48,16)),cube([-4.5,26,-3.5],[1.6,4,6.8],(48,16)),cube([2.9,27,-3.4],[1.4,3,6.5],(48,16))],"torso"),
      bone("leftarm",[5.1,20.5,0.2],[cube([5,14,-2],[3.3,7,4],(0,16)),cube([5.2,11,-1.7],[3,3,3.4],(32,16)),cube([5,13.7,-2.1],[3.3,1.5,4.2],(16,16))],"torso"),
      bone("rightarm",[-5.1,20.5,0.2],[cube([-8.3,14,-2],[3.3,7,4],(0,16)),cube([-8.2,11,-1.7],[3,3,3.4],(32,16)),cube([-8.3,13.7,-2.1],[3.3,1.5,4.2],(16,16))],"torso"),
      bone("leftleg",[2.5,12,0],[cube([.6,4,-2.1],[3.8,8,4.2],(80,16)),cube([.4,0,-3.2],[4.2,5,5.7],(96,0))],"hips"),
      bone("rightleg",[-2.5,12,0],[cube([-4.4,4,-2.1],[3.8,8,4.2],(80,16)),cube([-4.6,0,-3.2],[4.2,5,5.7],(96,0))],"hips"),
      bone("satchel",[-3,15,2.9],[cube([-5,12,3],[4,5,2.5],(112,0)),cube([-5.1,16.5,3],[4.2,1.1,2.8],(64,16))],"torso")
    ]
    # Per-person physical silhouette, not merely a texture swap. Same bone names keep
    # walking and sleeping motion consistent; head ornaments, coats and bags are different.
    variants=[
      {"head":[cube([-4,21.5,2.7],[2.2,7.4,2.0],(48,16)),cube([-4,20,3],[2.2,2,2.2],(16,0))],"torso":[cube([-5.8,20,-3],[11.6,2,6.3],(16,0)),cube([-2.5,16,-4.3],[1.6,4.7,1.3],(16,16))]},
      {"head":[cube([-4.5,26,-3.9],[9,2,1.1],(64,0)),cube([-4.5,26,-4.6],[3.2,2.2,1.4],(96,0)),cube([1.3,26,-4.6],[3.2,2.2,1.4],(96,0))],"torso":[cube([-3,13,-4.5],[6,7,1.5],(16,0)),cube([-2.8,12,-5],[2.2,2.6,1.1],(64,0))]},
      {"torso":[cube([-6.5,18,-3],[2.3,3,6],(80,16)),cube([4.2,18,-3],[2.3,3,6],(80,16)),cube([-4.1,14,3.3],[8.2,7,3.8],(112,0)),cube([-4.3,20.6,3.1],[8.6,2.2,4.3],(64,16))],"head":[cube([-4.3,29.8,-3.4],[8.6,1.7,6.8],(80,0)),cube([-6,29.4,-4],[12,1.1,8],(112,0))]},
      {"head":[cube([-5,26,1.5],[1.3,4.4,3],(16,0)),cube([3.7,26,1.5],[1.3,4.4,3],(16,0)),cube([-1.5,30,-1.8],[3,2.4,3.6],(48,16))],"torso":[cube([-5.7,20.4,-3.8],[11.4,1.5,7.8],(16,0)),cube([-5.2,12,3.4],[10.4,8.7,1.6],(0,16)),cube([-1.5,17,-4.4],[3,2.2,1.2],(64,0))]}
    ]
    emit(RP/"models/entity/resident.geo.json",geometry("resident",bones,128,128,3,3,[0,1.1,0]))
    for i,extras in enumerate(variants):
        individual=json.loads(json.dumps(bones))
        for b in individual:b["cubes"]+=extras.get(b["name"],[])
        emit(RP/"models/entity"/("resident_"+str(i)+".geo.json"),geometry("resident_"+str(i),individual,128,128,3,3,[0,1.1,0]))
def monster_texture():
    a=Art(128,128);r=random.Random("kokuashi")
    for x,y,col in [(0,0,(46,67,79)),(16,0,(83,125,129)),(32,0,(171,146,99)),(48,0,(62,43,62)),(64,0,(110,76,110)),(80,0,(166,174,146)),(96,0,(41,45,58)),(112,0,(122,180,160))]:
        panel(a,x,y,16,col,r)
        for j in (4,11):a.line(x+1,y+j,x+14,y+j,shade(col,19))
    # shell growth rings and luminous membrane
    for j in (1,5,9,13):
        a.line(16+j,1,16+7,8,shade((83,125,129),25))
        a.line(16+7,8,16+j,14,shade((83,125,129),-20))
    for x in range(66,79,3):
        a.line(x,1,x-1,14,(177,177,136))
        a.px(x,8,(217,248,184))
    a.save(RP/"textures/entity/kokuashi.png")
def monster_geometry():
    bones=[bone("root",[0,10,0],[]),bone("chassis",[0,22,0],[cube([-4,18,-5],[8,7,10],(0,0)),cube([-5,25,-6],[10,3,12],(16,0)),cube([-4,15,-5],[8,3,10],(48,0))],"root"),
      bone("membrane",[0,23,-5],[cube([-4,11,-6],[8,12,1],(64,0)),cube([-3,6,-6],[6,5,1],(112,0)),cube([-1,4,-6],[2,2,1],(80,0))],"chassis")]
    # Four asymmetrical overlapping shell petals opening around longitudinal axis
    for s in (-1,1):
        side="l" if s>0 else "r"
        for j,z in enumerate((-5,1)):
            px=s*3
            bones.append(bone("shell_"+side+str(j),[px,27,z],[cube([0 if s>0 else -7,26,z-4],[7,3,7],(16,0),pivot=[px,27,z],rotation=[0,0,s*-12]),cube([4 if s>0 else -7,27,z-3],[3,1,5],(32,0))],"chassis"))
        for j,z in enumerate((-5,0,5)):
            x=s*4; knee=s*(10+(j==1)*2)
            nm="leg_"+side+str(j)
            bones.append(bone(nm,[x,20,z],[cube([x if s>0 else knee,19,z-1],[abs(knee-x),2,2],(0,0)),cube([knee-1,17,z-1],[2,3,2],(32,0))],"chassis"))
            bones.append(bone(nm+"_shin",[knee,18,z],[cube([knee-1,2,z-1],[2,16,2],(96,0),pivot=[knee,18,z],rotation=[0,0,-s*12]),cube([knee-2,0,z-1],[4,3,2],(80,0))],nm))
    emit(RP/"models/entity/kokuashi.geo.json",geometry("kokuashi",bones,128,128,5,4,[0,1.3,0]))
def entities():
    res={"format_version":"1.21.0","minecraft:entity":{"description":{"identifier":"lanternmap:resident","is_spawnable":False,"is_summonable":True,"properties":{"lanternmap:variant":{"type":"int","range":[0,3],"default":0,"client_sync":True},"lanternmap:lying":{"type":"bool","default":False,"client_sync":True}}},"components":{"minecraft:type_family":{"family":["lanternmap_resident"]},"minecraft:health":{"value":30,"max":30},"minecraft:collision_box":{"width":.65,"height":1.9},"minecraft:physics":{"has_gravity":True,"has_collision":True},"minecraft:movement":{"value":.2},"minecraft:movement.basic":{},"minecraft:jump.static":{},"minecraft:navigation.walk":{"can_path_over_water":False,"can_pass_doors":True,"can_open_doors":True,"avoid_water":True,"avoid_damage_blocks":True},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:nameable":{"always_show":True},"minecraft:persistent":{}}}}
    mon={"format_version":"1.21.0","minecraft:entity":{"description":{"identifier":"lanternmap:kokuashi","is_spawnable":False,"is_summonable":True,"properties":{"lanternmap:alert":{"type":"bool","default":False,"client_sync":True}}},"components":{"minecraft:type_family":{"family":["lanternmap_kokuashi"]},"minecraft:health":{"value":36,"max":36},"minecraft:collision_box":{"width":1.45,"height":1.7},"minecraft:physics":{"has_gravity":True,"has_collision":True},"minecraft:movement":{"value":.11},"minecraft:movement.basic":{},"minecraft:jump.static":{},"minecraft:navigation.walk":{"avoid_water":True,"avoid_damage_blocks":True},"minecraft:behavior.random_stroll":{"priority":3,"speed_multiplier":.6,"xz_dist":6,"y_dist":2},"minecraft:behavior.random_look_around":{"priority":4},"minecraft:persistent":{}}}}
    resident=res["minecraft:entity"]
    resident["components"]["minecraft:interact"]={"interactions":[{"cooldown":0.0,"use_item":False,"swing":False,"interact_text":"action.interact.lanternmap.talk","on_interact":{"filters":{"test":"is_family","subject":"other","value":"player"},"event":"lanternmap:talk","target":"self"}}]}
    resident["events"]={"lanternmap:talk":{}}
    emit(BP/"entities/resident.json",res);emit(BP/"entities/kokuashi.json",mon)
    def client(id,textures,animations,controller):
        return {"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"lanternmap:"+id,"materials":{"default":"entity_alphatest"},"textures":textures,"geometry":{"default":"geometry.lanternmap."+id,**({"form"+str(i):"geometry.lanternmap.resident_"+str(i) for i in range(4)} if id=="resident" else {})},"animations":animations,"scripts":{"animate":["behavior"]},"render_controllers":[controller]}}}
    emit(RP/"entity/resident.entity.json",client("resident",{"skin"+str(i):"textures/entity/resident_"+str(i) for i in range(4)},{"walk":"animation.lanternmap.resident.walk","idle":"animation.lanternmap.resident.idle","lie":"animation.lanternmap.resident.lie","behavior":"controller.animation.lanternmap.resident"},"controller.render.lanternmap.resident"))
    emit(RP/"entity/kokuashi.entity.json",client("kokuashi",{"default":"textures/entity/kokuashi"},{"walk":"animation.lanternmap.kokuashi.walk","idle":"animation.lanternmap.kokuashi.idle","alert":"animation.lanternmap.kokuashi.alert","behavior":"controller.animation.lanternmap.kokuashi"},"controller.render.lanternmap.kokuashi"))
    emit(RP/"render_controllers/lanternmap.render_controllers.json",{"format_version":"1.8.0","render_controllers":{"controller.render.lanternmap.resident":{"arrays":{"textures":{"Array.skins":["Texture.skin0","Texture.skin1","Texture.skin2","Texture.skin3"]},"geometries":{"Array.forms":["Geometry.form0","Geometry.form1","Geometry.form2","Geometry.form3"]}},"geometry":"Array.forms[query.property('lanternmap:variant')]","materials":[{"*":"Material.default"}],"textures":["Array.skins[query.property('lanternmap:variant')]"]},"controller.render.lanternmap.kokuashi":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]}}})
    anims={
      "animation.lanternmap.resident.idle":{"loop":True,"bones":{"torso":{"rotation":[0,0,"math.sin(query.anim_time * 120) * 1.2"]},"head":{"rotation":[0,"math.sin(query.anim_time * 50) * 4",0]}}},
      "animation.lanternmap.resident.walk":{"loop":True,"bones":{"rightleg":{"rotation":["math.cos(query.anim_time * 500) * 32",0,0]},"leftleg":{"rotation":["math.cos(query.anim_time * 500 + 180) * 32",0,0]},"rightarm":{"rotation":["math.cos(query.anim_time * 500 + 180) * 22",0,0]},"leftarm":{"rotation":["math.cos(query.anim_time * 500) * 22",0,0]},"torso":{"rotation":[2,0,0]}}},
      "animation.lanternmap.resident.lie":{"loop":True,"bones":{"root":{"rotation":[90,0,0],"position":[0,5.9,-14],"scale":[0.92,0.92,0.92]},"rightarm":{"rotation":[0,0,9]},"leftarm":{"rotation":[0,0,-9]}}},
      "animation.lanternmap.kokuashi.idle":{"loop":True,"bones":{"membrane":{"rotation":["math.sin(query.anim_time * 180) * 9",0,"math.sin(query.anim_time * 170) * 7"]},**{"shell_"+s+str(j):{"rotation":[0,0,f"math.sin(query.anim_time * 120 + {j*30}) * {10 if s=='l' else -10}"]} for s in ("l","r") for j in range(2)}}},
      "animation.lanternmap.kokuashi.alert":{"loop":True,"bones":{"chassis":{"position":[0,"math.sin(query.anim_time * 250) * 1.2",0]},"membrane":{"rotation":["math.sin(query.anim_time * 440) * 20",0,"math.sin(query.anim_time * 350) * 12"],"scale":[1.1,1.25,1]} ,**{"shell_"+s+str(j):{"rotation":[0,0,f"{36 if s=='l' else -36} + math.sin(query.anim_time * 280 + {j*30}) * 12"]} for s in ("l","r") for j in range(2)}}},
      "animation.lanternmap.kokuashi.walk":{"loop":True,"bones":{**{"leg_"+s+str(j):{"rotation":[f"math.cos(query.anim_time * 320 + {j*120+(180 if s=='r' else 0)}) * 20",0,0]} for s in ("l","r") for j in range(3)},**{"leg_"+s+str(j)+"_shin":{"rotation":[f"math.sin(query.anim_time * 320 + {j*120+(180 if s=='r' else 0)}) * 17",0,0]} for s in ("l","r") for j in range(3)},"membrane":{"rotation":["math.sin(query.anim_time * 320) * 10",0,0]}}}
    }
    emit(RP/"animations/lanternmap.animation.json",{"format_version":"1.8.0","animations":anims})
    moving="query.modified_move_speed > 0.03"
    lying="query.property('lanternmap:lying')"
    emit(RP/"animation_controllers/lanternmap.animation_controllers.json",{"format_version":"1.10.0","animation_controllers":{
      "controller.animation.lanternmap.resident":{"initial_state":"idle","states":{"idle":{"animations":["idle"],"transitions":[{"lie":lying},{"walk":moving}],"blend_transition":.12},"walk":{"animations":["walk"],"transitions":[{"lie":lying},{"idle":"!("+moving+")"}],"blend_transition":.12},"lie":{"animations":["lie"],"transitions":[{"idle":"!"+lying}],"blend_transition":.12}}},
      "controller.animation.lanternmap.kokuashi":{"initial_state":"idle","states":{"idle":{"animations":["idle"],"transitions":[{"alert":"query.property('lanternmap:alert')"},{"walk":moving}],"blend_transition":.2},"walk":{"animations":["walk"],"transitions":[{"alert":"query.property('lanternmap:alert')"},{"idle":"!("+moving+")"}],"blend_transition":.2},"alert":{"animations":["alert"],"transitions":[{"idle":"!query.property('lanternmap:alert')"}],"blend_transition":.12}}}
    }})
def language():
    names={"ground":"風紋土","stone":"灯街道石","plaster":"絹灰壁","beam":"赤樹梁","roof":"縞瓦","path":"敷路石","lamp":"共鳴灯","glass":"霞硝子","bed":"宿布の寝台","metal":"青錆鋼","moss":"翠苔石","foliage":"棘葉"}
    names["bed_foot"]="\u5bdd\u53f0\uff08\u8db3\u5074\uff09"
    for lang in ("ja_JP","en_US"):
        lines=["entity.lanternmap:resident.name="+("住民" if lang=="ja_JP" else "Resident"),"entity.lanternmap:kokuashi.name="+("刻脚" if lang=="ja_JP" else "Kokuashi")]
        lines.append("action.interact.lanternmap.talk="+("\u8a71\u3059" if lang=="ja_JP" else "Talk"))
        for k,n in names.items():lines.append("tile.lanternmap:"+k+".name="+(n if lang=="ja_JP" else k.capitalize()))
        path=RP/"texts"/(lang+".lang");path.parent.mkdir(parents=True,exist_ok=True);path.write_text("\n".join(lines)+"\n",encoding="utf-8")
    emit(RP/"texts/languages.json",["ja_JP","en_US"])
def main():
    create_blocks()
    for i in range(4):resident_texture(i)
    resident_geometry();monster_texture();monster_geometry();entities();language()
    print("Generated",len(BLOCKS),"original blocks, four resident palettes, resident and Kokuashi models/animations.")
if __name__=="__main__":main()

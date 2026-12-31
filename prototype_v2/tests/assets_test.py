"""Offline asset contract verification. Does not prove renderer compatibility."""
import json, struct, hashlib, zlib, subprocess, sys
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
RP=BASE/"resource_pack"
BP=BASE/"behavior_pack"
def read(p):return json.loads(p.read_text(encoding="utf-8"))
def png(path, size, opaque=False):
    b=path.read_bytes()
    assert b[:8]==b"\x89PNG\r\n\x1a\n",path
    assert struct.unpack(">II",b[16:24])==size,path
    p=8;ids=[]
    while p<len(b):
        n,=struct.unpack(">I",b[p:p+4]);typ=b[p+4:p+8];data=b[p+8:p+8+n]
        crc,=struct.unpack(">I",b[p+8+n:p+12+n])
        assert crc==zlib.crc32(typ+data)&0xffffffff,path
        if typ==b"IDAT":ids.append(data)
        p+=12+n
    pixels=zlib.decompress(b"".join(ids))
    assert len(pixels)==size[1]*(1+size[0]*4),path
    if opaque:
        stride=1+size[0]*4
        assert all(pixels[y*stride]==0 and all(a==255 for a in pixels[y*stride+4:(y+1)*stride:4]) for y in range(size[1])),path
def validate():
    texture=read(RP/"textures/terrain_texture.json")["texture_data"]
    geometry={}
    for path in RP.glob("models/**/*.json"):
        for obj in read(path)["minecraft:geometry"]:
            desc=obj["description"];geometry[desc["identifier"]]=obj
            assert all(
                u[0]>=0 and u[1]>=0 and u[0]+s[0]<=desc["texture_width"] and u[1]+s[1]<=desc["texture_height"]
                for bone in obj["bones"] for cube in bone.get("cubes",[])
                for face in cube["uv"].values() for u,s in [(face["uv"],face["uv_size"])]
            ),path
    blocks=["ground","stone","plaster","beam","roof","path","lamp","glass","bed","bed_foot","metal","moss","foliage"]
    for name in blocks:
        entity=read(BP/"blocks"/(name+".json"))["minecraft:block"]
        assert entity["description"]["identifier"]=="lanternmap:"+name
        comp=entity["components"]
        assert comp["minecraft:geometry"] in geometry
        if name in ("bed","bed_foot"):
            assert comp["minecraft:collision_box"]=={"origin":[-8,0,-8],"size":[16,7,16]}
            assert comp["minecraft:selection_box"]==comp["minecraft:collision_box"]
            cubes=geometry[comp["minecraft:geometry"]]["bones"][0]["cubes"]
            assert any(c["origin"]==[-8,4,-8] and c["size"]==[16,3,16] for c in cubes)
            assert any(c["origin"][1]==7 for c in cubes)==(name=="bed"),name
        tex=comp["minecraft:material_instances"]["*"]["texture"]
        png(RP/(texture[tex]["textures"]+".png"),(32,32))
    anims=read(RP/"animations/lanternmap.animation.json")["animations"]
    controllers=read(RP/"animation_controllers/lanternmap.animation_controllers.json")["animation_controllers"]
    renders=read(RP/"render_controllers/lanternmap.render_controllers.json")["render_controllers"]
    for name in ("resident","kokuashi"):
        entity=read(BP/"entities"/(name+".json"))["minecraft:entity"]
        client=read(RP/"entity"/(name+".entity.json"))["minecraft:client_entity"]["description"]
        assert entity["description"]["identifier"]==client["identifier"]=="lanternmap:"+name
        assert entity["description"]["is_summonable"]
        if name=="resident":
            assert not any(k.startswith("minecraft:behavior.") for k in entity["components"])
            interaction=entity["components"]["minecraft:interact"]["interactions"][0]
            assert interaction["interact_text"]=="action.interact.lanternmap.talk"
            assert interaction["use_item"] is False and interaction["swing"] is False
            assert interaction["on_interact"]["target"]=="self"
            assert entity["events"][interaction["on_interact"]["event"]]=={}
            assert all("action.interact.lanternmap.talk=" in (RP/"texts"/(lang+".lang")).read_text(encoding="utf-8") for lang in ("ja_JP","en_US"))
            props=entity["description"]["properties"]
            assert props["lanternmap:lying"]=={"type":"bool","default":False,"client_sync":True}
            assert props["lanternmap:variant"]["range"]==[0,3]
        if name=="kokuashi":
            assert entity["description"]["properties"]["lanternmap:alert"]=={"type":"bool","default":False,"client_sync":True}
            assert "alert" in client["animations"]
        obj=geometry[client["geometry"]["default"]]
        names={b["name"] for b in obj["bones"]}
        if name=="resident":
            # Offline mathematical envelope for lying model. Positive X rotation
            # turns local +Y into local +Z. Renderer yaw mapping still requires client QA.
            from math import radians,cos,sin
            from itertools import product
            pose=anims["animation.lanternmap.resident.lie"]["bones"]
            rootpose=pose["root"]
            assert rootpose["rotation"]==[90,0,0]
            for i in range(4):
                assert client["geometry"]["form"+str(i)]=="geometry.lanternmap.resident_"+str(i)
                variant=geometry[client["geometry"]["form"+str(i)]]
                assert {b["name"] for b in variant["bones"]}==names
                for b in variant["bones"]:
                    for cube in b["cubes"]:
                        for flags in product((0,1),repeat=3):
                            x,y,z=[o+f*size for o,f,size in zip(cube["origin"],flags,cube["size"])]
                            if b["name"] in ("rightarm","leftarm"):
                                a=radians(pose[b["name"]]["rotation"][2]);px,py,_=b["pivot"]
                                x,y=px+(x-px)*cos(a)-(y-py)*sin(a),py+(x-px)*sin(a)+(y-py)*cos(a)
                            sx,sy,sz=rootpose["scale"];tx,ty,tz=rootpose["position"]
                            # Root pivot (0,1,0); mattress at entity feet y=0.
                            xx=x*sx+tx;yy=1-z*sz+ty;zz=(y-1)*sy+tz
                            assert -8 <= xx <= 8 and 0 <= yy <= 16 and -16 <= zz <= 16,(i,b["name"],xx,yy,zz)
                assert sum(len(b["cubes"]) for b in variant["bones"])>=35
            assert len({json.dumps(geometry[client["geometry"]["form"+str(i)]]["bones"],sort_keys=True) for i in range(4)})==4
            assert obj["bones"]==geometry[client["geometry"]["form0"]]["bones"]
            assert client["materials"]["default"]=="entity"
            assert renders[client["render_controllers"][0]]["arrays"]["geometries"]["Array.forms"]==["Geometry.form"+str(i) for i in range(4)]
        for texturepath in client["textures"].values():png(RP/(texturepath+".png"),(128,128),opaque=name=="resident")
        for anim in client["animations"].values():
            if anim in anims:
                assert set(anims[anim]["bones"]).issubset(names),anim
            else:assert anim in controllers,anim
        for render in client["render_controllers"]:assert render in renders,render
    pngs=list(RP.glob("textures/**/*.png"))
    assert len(pngs)==18,len(pngs)
    assert len({hashlib.sha256(p.read_bytes()).hexdigest() for p in pngs})==len(pngs),"texture duplicates"
    return {str(p.relative_to(BASE)):hashlib.sha256(p.read_bytes()).hexdigest() for p in pngs}
if __name__=="__main__":
    before=validate()
    subprocess.run([sys.executable,str(BASE/"tools"/"generate_assets.py")],check=True,cwd=BASE)
    assert before==validate(),"nondeterministic PNG content"
    print("PASS: geometry UVs, texture paths, animation/model bindings, 13 custom blocks, 2 entities, 18 distinct valid deterministic PNGs")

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
            for bone in obj["bones"]:
                for cube in bone.get("cubes",[]):
                    uv=cube["uv"]
                    if isinstance(uv,list):
                        w,h,d=cube["size"]
                        assert uv[0]>=0 and uv[1]>=0 and uv[0]+2*(w+d)<=desc["texture_width"] and uv[1]+h+d<=desc["texture_height"],path
                    else:
                        assert all(u[0]>=0 and u[1]>=0 and u[0]+s[0]<=desc["texture_width"] and u[1]+s[1]<=desc["texture_height"] for face in uv.values() for u,s in [(face["uv"],face["uv_size"])]),path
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
            assert props["lanternmap:carrying"]=={"type":"int","range":[0,3],"default":0,"client_sync":True}
            for prop in ("lanternmap:working","lanternmap:talking","lanternmap:civic_work"):
                assert props[prop]=={"type":"bool","default":False,"client_sync":True}
            for alias in ["talk","carry","carrywalk"]+["work"+str(i) for i in range(4)]:
                assert client["animations"][alias] in anims
        if name=="kokuashi":
            assert entity["description"]["properties"]["lanternmap:alert"]=={"type":"bool","default":False,"client_sync":True}
            assert "alert" in client["animations"]
        obj=geometry[client["geometry"]["default"]]
        names={b["name"] for b in obj["bones"]}
        if name=="resident":
            # Offline baked geometry is in the physical mattress frame (not client capture).
            from math import radians,cos,sin
            from itertools import product
            pose=anims["animation.lanternmap.resident.lie"]["bones"]
            rootpose=pose["root"]
            assert rootpose["rotation"]==[0,0,0] and rootpose["position"]==[0,0,0]
            for i in range(4):
                assert client["geometry"]["form"+str(i)]=="geometry.lanternmap.resident_"+str(i)
                variant=geometry[client["geometry"]["form"+str(i)]]
                assert {b["name"] for b in variant["bones"]}==names
                props_bones={b["name"]:b for b in variant["bones"]}
                for side in ("left","right"):
                    prop=props_bones["work_tool_"+side]
                    assert prop["parent"]==side+"arm" and prop["cubes"]
                for cargo in ("cargo_wood","cargo_parts","cargo_grain"):
                    assert props_bones[cargo]["parent"]=="torso" and len(props_bones[cargo]["cubes"])>=4
                sleep=geometry[client["geometry"]["sleep"+str(i)]]
                cubes=sleep["bones"][0]["cubes"]
                assert sleep["bones"][0]["name"]=="root"
                low=[min(c["origin"][j] for c in cubes) for j in range(3)]
                high=[max(c["origin"][j]+c["size"][j] for c in cubes) for j in range(3)]
                assert -8<=low[0]<=0<=high[0]<=8
                assert 0<=low[1]<=.1 and high[1]<10
                assert -16<=low[2]<-10<10<high[2]<=16
                assert abs(low[2]+high[2])<.01 # precisely centered along mattress
                assert all(c["origin"][1]>=0 for c in cubes)
                assert sum(len(b["cubes"]) for b in variant["bones"])>=35
            assert len({json.dumps(geometry[client["geometry"]["form"+str(i)]]["bones"],sort_keys=True) for i in range(4)})==4
            assert obj["bones"]==geometry[client["geometry"]["form0"]]["bones"]
            assert client["materials"]["default"]=="entity"
            states=controllers[client["animations"]["behavior"]]["states"]
            assert set(states)=={"idle","lie","walk","work","talk","carry","carrywalk"}
            assert states["work"]["animations"]==[{"work"+str(i):"query.property('lanternmap:variant') == "+str(i)} for i in range(4)]
            visibility=renders[client["render_controllers"][0]]["part_visibility"]
            assert list(visibility[0])==["work_tool*"]
            def condition(expr, lying, talking, moving, working, carrying=0, civic=False, variant=0):
                import re
                for prop,value in (("lying",lying),("talking",talking),("working",working),("carrying",carrying),("civic_work",civic),("variant",variant)):
                    expr=expr.replace("query.property('lanternmap:"+prop+"')",str(value))
                expr=expr.replace("query.modified_move_speed",str(.1 if moving else 0))
                expr=expr.replace("&&"," and ").replace("||"," or ")
                expr=re.sub(r"!(?!=)"," not ",expr)
                return eval(expr.strip(),{"__builtins__":{}},{})
            for lying,talking,moving,working in product((False,True),repeat=4):
              for carrying in (0,1,2,3):
                expected="lie" if lying else ("carrywalk" if moving else "carry") if carrying else "talk" if talking else "walk" if moving else "work" if working else "idle"
                for state,data in states.items():
                    targets=[target for tr in data["transitions"] for target,expr in tr.items() if condition(expr,lying,talking,moving,working,carrying)]
                    assert targets==([] if expected==state else [expected]),(state,expected,targets)
                assert condition(visibility[0]["work_tool*"],lying,talking,moving,working,carrying)==(expected=="work")
                assert condition(visibility[1]["cargo_wood"],lying,talking,moving,working,carrying)==(carrying==1 and not lying)
                assert condition(visibility[2]["cargo_parts"],lying,talking,moving,working,carrying)==(carrying==2 and not lying)
                assert condition(visibility[3]["cargo_grain"],lying,talking,moving,working,carrying)==(carrying==3 and not lying)
            assert renders[client["render_controllers"][0]]["arrays"]["geometries"]["Array.forms"]==["Geometry.form"+str(i) for i in range(4)]+["Geometry.sleep"+str(i) for i in range(4)]
        for texturepath in client["textures"].values():png(RP/(texturepath+".png"),(128,128),opaque=name=="resident")
        for anim in client["animations"].values():
            if anim in anims:
                assert set(anims[anim]["bones"]).issubset(names),anim
            else:assert anim in controllers,anim
        for render in client["render_controllers"]:assert render in renders,render
    # Trial markers use distinct original models, textures and native tap component.
    for name in ["trial_board","trial_root","trial_light","trial_wind","trial_gate"]:
        block=read(BP/"blocks"/(name+".json"))["minecraft:block"]
        c=block["components"];assert block["description"]["identifier"]=="lanternmap:"+name
        assert c["minecraft:geometry"] in geometry and "lanternmap:survey_inspect" in c
        tex=c["minecraft:material_instances"]["*"]["texture"];assert tex in texture
        png(RP/(texture[tex]["textures"]+".png"),(32,32))
    guardian=read(BP/"entities/trial_guardian.json")["minecraft:entity"]
    assert guardian["description"]["identifier"]=="lanternmap:trial_guardian" and guardian["components"]["minecraft:health"]["max"]==32
    client=read(RP/"entity/trial_guardian.entity.json")["minecraft:client_entity"]["description"]
    assert client["identifier"]=="lanternmap:trial_guardian"
    assert client["geometry"]["default"] in geometry
    names={b["name"] for b in geometry[client["geometry"]["default"]]["bones"]}
    assert "stone_ring" in names
    for tex in client["textures"].values():png(RP/(tex+".png"),(128,128))
    trial_anims={**read(RP/"animations/rekkyu.animation.json")["animations"],**read(RP/"animations/trial_guardian.animation.json")["animations"]}
    trial_renders=read(RP/"render_controllers/rekkyu.render.json")["render_controllers"]
    for anim in client["animations"].values():assert anim in trial_anims and set(trial_anims[anim]["bones"]).issubset(names)
    for render in client["render_controllers"]:assert render in trial_renders
    for name in ("coast_sand","coast_saltgrass","coast_fanreed"):
        block=read(BP/"blocks"/(name+".json"))["minecraft:block"]
        c=block["components"];assert block["description"]["identifier"]=="lanternmap:"+name
        assert c["minecraft:geometry"] in geometry
        if name!="coast_sand":assert c["minecraft:collision_box"] is False
        tex=c["minecraft:material_instances"]["*"]["texture"];assert tex in texture
        png(RP/(texture[tex]["textures"]+".png"),(32,32))
    # Native renewable building material and public workbench contract.
    recipe=read(BP/"recipes/field_beam.json")["minecraft:recipe_shapeless"]
    assert recipe["ingredients"]==[{"item":"lanternmap:material_wood"}]*4 and recipe["result"]=={"item":"lanternmap:beam","count":1}
    assert set(recipe["tags"])=={"crafting_table","lanternmap_field"}
    bench=read(BP/"blocks/field_bench.json")["minecraft:block"]["components"]["minecraft:crafting_table"]
    assert set(recipe["tags"])<=set(bench["crafting_tags"])
    # Original abyss glider geometry, animated bones and deterministic sound bindings.
    e=read(BP/"entities/abyss_glider.json")["minecraft:entity"]
    c=read(RP/"entity/abyss_glider.entity.json")["minecraft:client_entity"]["description"]
    assert e["description"]["identifier"]==c["identifier"]=="lanternmap:abyss_glider"
    g=geometry[c["geometry"]["default"]];bones={b["name"] for b in g["bones"]}
    assert {"jaw","tail1","tail2","tail3","fin_left","fin_right"}<=bones
    png(RP/(c["textures"]["default"]+".png"),(256,256))
    for v in read(RP/"animations/abyss_glider.animation.json")["animations"].values():assert set(v["bones"])<=bones
    import wave
    defs=read(RP/"sounds/sound_definitions.json")["sound_definitions"]
    assert set(defs)=={"lanternmap.abyss_call","lanternmap.abyss_windup","lanternmap.current"}|{f"lanternmap.music.{scene}_loop" for scene in ("town","field","harbor","sea","danger")}
    for key,item in defs.items():
        with wave.open(str(RP/(item["sounds"][0]["name"]+".wav")),"rb") as f:
            assert f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==22050 and f.getnframes()>22050
            if key.startswith("lanternmap.music."):
                assert 55*22050<f.getnframes()<100*22050 and item["category"]=="music" and item["sounds"][0]["stream"]
    import numpy as np
    for key,item in defs.items():
        if not key.startswith("lanternmap.music."):continue
        p=RP/(item["sounds"][0]["name"]+".wav")
        with wave.open(str(p),"rb") as f: pcm=np.frombuffer(f.readframes(f.getnframes()),dtype="<i2").astype(float)/32768
        assert .65<np.max(np.abs(pcm))<.8 and .03<np.sqrt(np.mean(pcm**2))<.4
        # A cyclic buffer must have neither a sample step nor a silent seam.
        assert abs(pcm[0]-pcm[-1])<.002
        cyclic=np.concatenate([pcm[-2205:],pcm,pcm[:2205]])
        # 100ms rolling windows around loop and internal transitions; no artificial pause.
        tracks=json.loads((BP/"scripts/music_tracks.js").read_text(encoding="utf8").split(" = ",1)[1].rstrip(";\n"))
        meta=next(r for rows in tracks.values() for r in rows if r["id"]==key)
        assert meta["loop"] and len(meta["seams"])==2
        for seam in meta["seams"]:
            at=2205+seam
            for offset in (-2205,-1102,0,1102):
                segment=cyclic[at+offset:at+offset+1102]
                assert np.sqrt(np.mean(segment**2))>.004,(key,seam,offset)
    og=read(BP/"entities/outer_stalker.json")["minecraft:entity"]
    oc=read(RP/"entity/outer_stalker.entity.json")["minecraft:client_entity"]["description"]
    assert og["components"]["minecraft:health"]["max"]==180 and oc["identifier"]=="lanternmap:outer_stalker"
    assert oc["geometry"]["default"] in geometry
    png(RP/(oc["textures"]["default"]+".png"),(128,128))
    for name in ("veilback","cinderling"):
        c=read(RP/("entity/"+name+".entity.json"))["minecraft:client_entity"]["description"]
        assert c["geometry"]["default"] in geometry
        png(RP/(c["textures"]["default"]+".png"),(96,96))
        assert read(BP/("entities/"+name+".json"))["minecraft:entity"]["components"]["minecraft:persistent"]=={}
    for name in ("veilflower","amberroot"):
        b=read(BP/("blocks/east_"+name+".json"))["minecraft:block"]["components"]
        assert b["minecraft:geometry"] in geometry and b["minecraft:collision_box"] is False
        png(RP/("textures/blocks/east_"+name+".png"),(32,32))
        png(RP/("textures/items/material_"+name+".png"),(32,32))
    png(RP/"textures/items/scent_lantern.png",(32,32))
    for name in ("sluice_rail","sluice_plate_off","sluice_plate_on","sluice_weight","sluice_door","sluice_valve","sluice_valve_open","sluice_indicator_off","sluice_indicator_on","sluice_reset"):
        b=read(BP/("blocks/"+name+".json"))["minecraft:block"]["components"]
        assert b["minecraft:geometry"] in geometry
        png(RP/("textures/blocks/"+name+".png"),(32,32))
    png(RP/"textures/items/sluice_seal.png",(32,32))
    pipe=read(BP/"entities/pipe_shell.json")["minecraft:entity"]
    pc=read(RP/"entity/pipe_shell.entity.json")["minecraft:client_entity"]["description"]
    assert pipe["components"]["minecraft:health"]=={"value":6,"max":6}
    assert pipe["description"]["properties"]["lanternmap:warning"]["client_sync"] is True
    assert pc["geometry"]["default"] in geometry
    bones={b["name"] for b in geometry[pc["geometry"]["default"]]["bones"]}
    for v in read(RP/"animations/pipe_shell.animation.json")["animations"].values():assert set(v["bones"])<=bones
    png(RP/"textures/entity/pipe_shell.png",(96,96))
    png(RP/"textures/items/material_pipe_shell.png",(32,32))
    for name in ("cloud_swift","sailfin"):
        e=read(BP/("entities/"+name+".json"))["minecraft:entity"]
        client=read(RP/("entity/"+name+".entity.json"))["minecraft:client_entity"]["description"]
        assert e["description"]["identifier"]==client["identifier"]=="lanternmap:"+name
        assert not e["components"]["minecraft:physics"]["has_gravity"]
        assert e["components"]["minecraft:damage_sensor"]["triggers"][0]["deals_damage"] is False
        assert "minecraft:loot" not in e["components"]
        assert client["geometry"]["default"] in geometry
        bones={b["name"] for b in geometry[client["geometry"]["default"]]["bones"]}
        anim=read(RP/("animations/"+name+".animation.json"))["animations"]
        assert client["animations"]["flight"] in anim
        assert set(anim[client["animations"]["flight"]]["bones"])<=bones
        assert {"left","right"}<=set(anim[client["animations"]["flight"]]["bones"])
        png(RP/("textures/entity/"+name+".png"),(64,64))
    rock=read(BP/"blocks/claw_rock.json")["minecraft:block"]["components"]
    assert rock["minecraft:geometry"] in geometry and "lanternmap:field_interact" in rock
    png(RP/"textures/blocks/claw_rock.png",(16,16),True)
    assert (RP/"textures/blocks/claw_rock.png").read_bytes()!=(RP/"textures/blocks/stone.png").read_bytes()
    pngs=list(RP.glob("textures/**/*.png"))
    # New game items expand the atlas. Validate referenced textures rather than
    # freezing the count from an old release.
    assert len(pngs)>=90,len(pngs)
    def paths(value):
        if isinstance(value,str):yield value
        elif isinstance(value,list):
            for v in value:yield from paths(v)
        elif isinstance(value,dict):
            if "path" in value:yield from paths(value["path"])
            elif "textures" in value:yield from paths(value["textures"])
    for atlas in ("terrain_texture.json","item_texture.json"):
        for k,v in read(RP/"textures"/atlas)["texture_data"].items():
            tex=list(paths(v))
            assert tex,(atlas,k)
            for name in tex:assert (RP/(name+".png")).is_file(),(atlas,k,name)
    from PIL import Image
    for p in pngs:
        with Image.open(p) as im:im.verify()
    assert len({hashlib.sha256(p.read_bytes()).hexdigest() for p in pngs})==len(pngs),"texture duplicates"
    return {str(p.relative_to(BASE)):hashlib.sha256(p.read_bytes()).hexdigest() for p in pngs+list(RP.glob("sounds/**/*.wav"))}
if __name__=="__main__":
    before=validate()
    subprocess.run([sys.executable,str(BASE/"build.py")],check=True,cwd=BASE)
    assert before==validate(),"nondeterministic PNG or WAV content"
    print("PASS: geometry UVs, texture paths, animation/model bindings, base blocks and resident/creature bindings; extended distinct deterministic PNGs")

#!/usr/bin/env python3
"""就寝姿勢の切り分けリグ (sleepdiag) を生成する。

本番住民 (BP/RP 1.0.13) の「横臥アニメーションがクライアントで再生されず、
ベッド上空に直立で浮く」不具合の切り分け用。変数を1つずつ変えた4変種+対照を
navtest に並べ、本人の1枚のスクリーンショットで判定できるようにする。

変種:
  A 現行方式   : 本番クライアントエンティティの忠実コピー (format 1.8.0,
                 animation_controllers 配列, villager系3コントローラ+sleep)
  B 形式変更   : format 1.10.0 + scripts.animate で全コントローラを駆動
                 (実働している diag たまりび と同じ流儀)
  C 競合除去   : 1.8.0 のまま、sleep コントローラ単独 (villager系を外す)
  D 姿勢切替   : アニメーションを使わず、プロパティでレンダーコントローラが
                 ジオメトリ自体を横臥版 (body 静的回転 -90°) へ切り替える
  E 対照       : A と同構成だがプロパティを立てない (床に直立のはず)

全変種とも BP 側は同一 (プロパティ autocity:lying, client_sync)。
位置は本番 tryEnterSleep と同じ: 足側セル中心+頭方向0.15, y=足セル+0.78, yaw=180°
(頭側が +z のベッド配置)。
"""
import json
import os
import shutil
import uuid

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.abspath(os.path.join(ROOT, "..", ".."))
BP_DIR = os.path.join(ROOT, "bp")
RP_DIR = os.path.join(ROOT, "rp")


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def save(obj, p):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))


def u():
    return str(uuid.uuid4())


# ---------- BP ----------
bp_header = u()
bp_manifest = {
    "format_version": 2,
    "header": {
        "name": "Autocity SleepDiag BP",
        "description": "Sleeping-pose bisection rig for autocity residents (navtest only)",
        "uuid": bp_header,
        "version": [1, 0, 0],
        "min_engine_version": [1, 21, 0],
    },
    "modules": [
        {"type": "data", "uuid": u(), "version": [1, 0, 0]},
        {
            "type": "script",
            "language": "javascript",
            "entry": "scripts/main.js",
            "uuid": u(),
            "version": [1, 0, 0],
        },
    ],
    "dependencies": [{"module_name": "@minecraft/server", "version": "1.16.0"}],
}
save(bp_manifest, os.path.join(BP_DIR, "manifest.json"))

BP_ENTITY_TMPL = {
    "format_version": "1.21.0",
    "minecraft:entity": {
        "description": {
            "identifier": "",  # filled per variant
            "is_spawnable": True,
            "is_summonable": True,
            "properties": {
                "autocity:lying": {"type": "bool", "client_sync": True, "default": False}
            },
        },
        "component_groups": {
            "sleepdiag:pose": {
                "minecraft:movement": {"value": 0.0},
                "minecraft:physics": {"has_gravity": False, "has_collision": True},
            }
        },
        "components": {
            "minecraft:collision_box": {"width": 0.6, "height": 1.9},
            "minecraft:health": {"max": 20, "value": 20},
            "minecraft:movement": {"value": 0.0},
            "minecraft:movement.basic": {},
            "minecraft:physics": {},
            "minecraft:variant": {"value": 0},
            "minecraft:skin_id": {"value": 0},
            "minecraft:nameable": {"allow_name_tag_renaming": True, "always_show": True},
            "minecraft:type_family": {"family": ["autocity_resident", "sleepdiag", "mob"]},
        },
        "events": {
            "sleepdiag:pose_on": {"add": {"component_groups": ["sleepdiag:pose"]}},
            "minecraft:entity_spawned": {},
        },
    },
}

for v in "abcde":
    ent = json.loads(json.dumps(BP_ENTITY_TMPL))
    ent["minecraft:entity"]["description"]["identifier"] = f"sleepdiag:{v}"
    save(ent, os.path.join(BP_DIR, "entities", f"{v}.json"))

# ---------- RP: 本番ファイルの複製 (ジオメトリ/テクスチャ/RC/アニメ/コントローラ) ----------
prod_client = load(os.path.join(PROJ, "resource_pack", "entity", "autocity_resident.entity.json"))
prod_desc = prod_client["minecraft:client_entity"]["description"]

for sub in ["models/entity", "animations", "animation_controllers", "render_controllers", "entity"]:
    os.makedirs(os.path.join(RP_DIR, sub), exist_ok=True)

shutil.copy(
    os.path.join(PROJ, "resource_pack", "models", "entity", "autocity_resident.geo.json"),
    os.path.join(RP_DIR, "models", "entity", "autocity_resident.geo.json"),
)
os.makedirs(os.path.join(RP_DIR, "textures", "entity", "residents"), exist_ok=True)
for name in ["aoi", "tetsuya", "shiori", "kaito", "megu", "souta", "ritsu", "daichi"]:
    shutil.copy(
        os.path.join(PROJ, "resource_pack", "textures", "entity", "residents", f"{name}.png"),
        os.path.join(RP_DIR, "textures", "entity", "residents", f"{name}.png"),
    )
shutil.copy(
    os.path.join(PROJ, "resource_pack", "animations", "autocity_resident.animation.json"),
    os.path.join(RP_DIR, "animations", "autocity_resident.animation.json"),
)
shutil.copy(
    os.path.join(
        PROJ, "resource_pack", "animation_controllers", "autocity_resident.animation_controllers.json"
    ),
    os.path.join(RP_DIR, "animation_controllers", "autocity_resident.animation_controllers.json"),
)
# レンダーコントローラは本番のものをそのまま (ファイル名だけ変える)
rc = load(os.path.join(PROJ, "resource_pack", "render_controllers", "autocity_resident.render_controllers.json")) \
    if os.path.exists(os.path.join(PROJ, "resource_pack", "render_controllers", "autocity_resident.render_controllers.json")) \
    else None
rc_files = os.listdir(os.path.join(PROJ, "resource_pack", "render_controllers"))
for fn in rc_files:
    shutil.copy(
        os.path.join(PROJ, "resource_pack", "render_controllers", fn),
        os.path.join(RP_DIR, "render_controllers", fn),
    )

# D 用: 横臥ジオメトリ (body ボーンに静的回転 -90° を焼き込んだ複製)
geo = load(os.path.join(PROJ, "resource_pack", "models", "entity", "autocity_resident.geo.json"))
for g in geo["minecraft:geometry"]:
    g["description"]["identifier"] = "geometry.sleepdiag_resident_lying"
    for b in g["bones"]:
        if b["name"] == "body":
            b["rotation"] = [-90, 0, 0]
save(geo, os.path.join(RP_DIR, "models", "entity", "sleepdiag_resident_lying.geo.json"))

# D 用: レンダーコントローラ (プロパティでジオメトリ切替)
rc_prod = None
for fn in rc_files:
    d = load(os.path.join(PROJ, "resource_pack", "render_controllers", fn))
    if "controller.render.autocity_resident" in d.get("render_controllers", {}):
        rc_prod = d["render_controllers"]["controller.render.autocity_resident"]
rc_d = json.loads(json.dumps(rc_prod))
rc_d["geometry"] = "query.property('autocity:lying') ? Geometry.lying : Geometry.default"
save(
    {"format_version": "1.8.0", "render_controllers": {"controller.render.sleepdiag_d": rc_d}},
    os.path.join(RP_DIR, "render_controllers", "sleepdiag_d.render_controllers.json"),
)

# ---------- クライアントエンティティ変種 ----------
base_anims = dict(prod_desc["animations"])  # general/move/.../autocity_sleep の写像


def client_entity(identifier, fmt, desc_extra):
    desc = {
        "identifier": identifier,
        "materials": dict(prod_desc["materials"]),
        "textures": dict(prod_desc["textures"]),
        "geometry": dict(prod_desc["geometry"]),
        "spawn_egg": dict(prod_desc["spawn_egg"]),
        "render_controllers": list(prod_desc["render_controllers"]),
    }
    desc.update(desc_extra)
    return {"format_version": fmt, "minecraft:client_entity": {"description": desc}}


# A: 本番の忠実コピー (identifier だけ変更)
a_desc = json.loads(json.dumps(prod_desc))
a_desc["identifier"] = "sleepdiag:a"
save({"format_version": prod_client["format_version"],
      "minecraft:client_entity": {"description": a_desc}},
     os.path.join(RP_DIR, "entity", "a.entity.json"))

# E: A と同一
e_desc = json.loads(json.dumps(a_desc))
e_desc["identifier"] = "sleepdiag:e"
save({"format_version": prod_client["format_version"],
      "minecraft:client_entity": {"description": e_desc}},
     os.path.join(RP_DIR, "entity", "e.entity.json"))

# B: 1.10.0 + scripts.animate (コントローラは animations 写像経由で駆動)
# 注: villager系コントローラは内部でアニメーションの短縮名 (general/move/raise_arms)
# を参照するため、コントローラ側の別名は ctrl_* に分ける (同名にすると自己参照になる)。
b_anims = dict(base_anims)
b_anims.update({
    "ctrl_general": "controller.animation.villager_v2.general",
    "ctrl_move": "controller.animation.villager_v2.move",
    "ctrl_raise_arms": "controller.animation.villager_v2.raise_arms",
    "sleep_pose": "controller.animation.autocity.sleep",
})
save(client_entity("sleepdiag:b", "1.10.0", {
    "animations": b_anims,
    "scripts": {
        "scale": prod_desc["scripts"]["scale"],
        "animate": ["ctrl_general", "ctrl_move", "ctrl_raise_arms", "sleep_pose"],
    },
}), os.path.join(RP_DIR, "entity", "b.entity.json"))

# C: 1.8.0 のまま sleep コントローラ単独
save(client_entity("sleepdiag:c", "1.8.0", {
    "animations": dict(base_anims),
    "animation_controllers": [{"sleep_pose": "controller.animation.autocity.sleep"}],
    "scripts": dict(prod_desc["scripts"]),
}), os.path.join(RP_DIR, "entity", "c.entity.json"))

# D: 1.10.0 + animate (villager系のみ) + ジオメトリ切替 RC
d_geo = dict(prod_desc["geometry"])
d_geo["lying"] = "geometry.sleepdiag_resident_lying"
save(client_entity("sleepdiag:d", "1.10.0", {
    "animations": b_anims,
    "geometry": d_geo,
    "render_controllers": ["controller.render.sleepdiag_d"],
    "scripts": {
        "scale": prod_desc["scripts"]["scale"],
        "animate": ["ctrl_general", "ctrl_move", "ctrl_raise_arms"],
    },
}), os.path.join(RP_DIR, "entity", "d.entity.json"))

# ---------- RP manifest ----------
rp_manifest = {
    "format_version": 2,
    "header": {
        "name": "Autocity SleepDiag RP",
        "description": "Sleeping-pose bisection rig resources (navtest only)",
        "uuid": u(),
        "version": [1, 0, 0],
        "min_engine_version": [1, 21, 0],
    },
    "modules": [{"type": "resources", "uuid": u(), "version": [1, 0, 0]}],
}
save(rp_manifest, os.path.join(RP_DIR, "manifest.json"))

print("BP header uuid:", bp_header)
print("RP header uuid:", rp_manifest["header"]["uuid"])
print("rig generated under", ROOT)

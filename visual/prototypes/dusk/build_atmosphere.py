#!/usr/bin/env python3
"""自律都市 画風「夕影」: 霧とバイオーム色 (水面色) の RP 上書きを生成する。

根拠は公式 bedrock-samples (BDS 1.26 世代) のバニラ RP 実ファイル。
- fogs/<biome>_fog_setting.json: バニラは大半の地上バイオームで水の霧だけを
  定義し、空気の霧は fog_default に委ねている。夕影では default の空気霧を
  紫灰 #574E6B に寄せて距離を詰め、街の周辺バイオームには空気霧を明示する。
- biomes_client.json と biomes/*.client_biome.json: 水面色を深い青緑
  #155E63 に統一する (草・葉のティントはエンジン内部の表で RP からは
  変えられないため、テクスチャ側で逆算して寄せている。VISUAL_DESIGN 参照)。
時刻そのものは固定しない (住民の生活リズムはゲーム内時刻で判定される)。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
RP = ROOT / "resource_pack"

WATER_SURFACE = "#155E63"   # 深い青緑 (水面)
WATER_FOG = "#14424E"       # 水中の霧
FOG_AIR = "#574E6B"          # 夕闇の紫灰 (空気の霧)
FOG_AIR_FOREST = "#524A66"  # 森は少し濃く
FOG_WEATHER = "#4A4256"      # 天候時の霧 = 澱みの紫灰


def water_fog():
    return {
        "fog_start": 0.0,
        "fog_end": 30.0,
        "fog_color": WATER_FOG,
        "render_distance_type": "fixed",
        "transition_fog": {
            "init_fog": {"fog_start": 0.0, "fog_end": 0.01,
                         "fog_color": WATER_FOG, "render_distance_type": "fixed"},
            "min_percent": 0.25, "mid_seconds": 5, "mid_percent": 0.6, "max_seconds": 30,
        },
    }


def air_fog(color=FOG_AIR, start=0.55, end=0.95):
    return {"fog_start": start, "fog_end": end, "fog_color": color,
            "render_distance_type": "render"}


def write_fog(filename, identifier, distance):
    data = {"format_version": "1.16.100",
            "minecraft:fog_settings": {"description": {"identifier": identifier},
                                       "distance": distance}}
    path = RP / "fogs" / filename
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print("fog:", filename, identifier)


# default: 空気・水・天候を夕影に。溶岩はバニラ値のまま (色 #991A00、距離も実ファイルどおり)
write_fog("default_fog_setting.json", "minecraft:fog_default", {
    "air": air_fog(),
    "water": water_fog(),
    "weather": {"fog_start": 0.20, "fog_end": 0.62, "fog_color": FOG_WEATHER,
                "render_distance_type": "render"},
    "lava": {"fog_start": 0.0, "fog_end": 0.64, "fog_color": "#991A00",
             "render_distance_type": "fixed"},
    "lava_resistance": {"fog_start": 2.0, "fog_end": 4.0, "fog_color": "#991A00",
                        "render_distance_type": "fixed"},
})

# 街と周辺のバイオーム: 空気霧を明示 + 水の霧を青緑に
BIOME_FOGS = [
    ("plains_fog_setting.json", "minecraft:fog_plains", air_fog()),
    ("sunflower_plains_fog_setting.json", "minecraft:fog_sunflower_plains", air_fog()),
    ("forest_fog_setting.json", "minecraft:fog_forest", air_fog(FOG_AIR_FOREST, 0.50, 0.92)),
    ("forest_hills_fog_setting.json", "minecraft:fog_forest_hills", air_fog(FOG_AIR_FOREST, 0.50, 0.92)),
    ("flower_forest_fog_setting.json", "minecraft:fog_flower_forest", air_fog(FOG_AIR_FOREST, 0.50, 0.92)),
    ("birch_forest_fog_setting.json", "minecraft:fog_birch_forest", air_fog()),
    ("birch_forest_hills_fog_setting.json", "minecraft:fog_birch_forest_hills", air_fog()),
    ("river_fog_setting.json", "minecraft:fog_river", air_fog()),
    ("beach_fog_setting.json", "minecraft:fog_beach", air_fog()),
    ("ocean_fog_setting.json", "minecraft:fog_ocean", air_fog()),
]
for filename, identifier, air in BIOME_FOGS:
    write_fog(filename, identifier, {"air": air, "water": water_fog()})

# ---------------------------------------------------------------- biomes_client.json
BIOMES_CLIENT = {
    "default": {"water_surface_color": WATER_SURFACE, "water_surface_transparency": 0.75,
                "fog_identifier": "minecraft:fog_default",
                "remove_all_prior_fog": False, "inherit_from_prior_fog": False},
    "minecraft:plains": {"water_surface_color": WATER_SURFACE,
                         "fog_identifier": "minecraft:fog_plains", "inherit_from_prior_fog": False},
    "minecraft:sunflower_plains": {"water_surface_color": WATER_SURFACE,
                                   "fog_identifier": "minecraft:fog_sunflower_plains",
                                   "inherit_from_prior_fog": False},
    "minecraft:forest": {"water_surface_color": WATER_SURFACE,
                         "fog_identifier": "minecraft:fog_forest", "inherit_from_prior_fog": False},
    "minecraft:forest_hills": {"water_surface_color": WATER_SURFACE,
                               "fog_identifier": "minecraft:fog_forest_hills",
                               "inherit_from_prior_fog": False},
    "minecraft:birch_forest": {"water_surface_color": WATER_SURFACE,
                               "fog_identifier": "minecraft:fog_birch_forest",
                               "inherit_from_prior_fog": False},
    "minecraft:birch_forest_hills": {"water_surface_color": WATER_SURFACE,
                                     "fog_identifier": "minecraft:fog_birch_forest_hills",
                                     "inherit_from_prior_fog": False},
    "minecraft:flower_forest": {"water_surface_color": WATER_SURFACE,
                                "fog_identifier": "minecraft:fog_flower_forest",
                                "inherit_from_prior_fog": False},
    "minecraft:river": {"water_surface_color": WATER_SURFACE,
                        "fog_identifier": "minecraft:fog_river", "inherit_from_prior_fog": False},
    "minecraft:beach": {"water_surface_color": WATER_SURFACE,
                        "fog_identifier": "minecraft:fog_beach", "inherit_from_prior_fog": False},
    "minecraft:ocean": {"water_surface_color": WATER_SURFACE,
                        "fog_identifier": "minecraft:fog_ocean", "inherit_from_prior_fog": False},
}
(RP / "biomes_client.json").write_text(
    json.dumps({"biomes": BIOMES_CLIENT}, indent=2), encoding="utf-8")
print("biomes_client.json:", len(BIOMES_CLIENT), "entries")

# ---------------------------------------------------------------- client_biome 上書き
AMBIENT = {"underwater_addition": {"asset": "ambient.underwater.additions", "chance": 0.01},
           "underwater_loop": "ambient.underwater.loop"}
# (ファイル名, identifier, fog_identifier, biome_music or None)
CLIENT_BIOMES = [
    ("plains", "minecraft:plains", "minecraft:fog_plains", None),
    ("sunflower_plains", "minecraft:sunflower_plains", "minecraft:fog_sunflower_plains", None),
    ("forest", "minecraft:forest", "minecraft:fog_forest", {"music_definition": "forest"}),
    ("forest_hills", "minecraft:forest_hills", "minecraft:fog_forest_hills", None),
    ("birch_forest", "minecraft:birch_forest", "minecraft:fog_birch_forest",
     {"music_definition": "birch_forest"}),
    ("birch_forest_hills", "minecraft:birch_forest_hills", "minecraft:fog_birch_forest_hills",
     {"music_definition": "birch_forest_hills"}),
    ("flower_forest", "minecraft:flower_forest", "minecraft:fog_flower_forest",
     {"music_definition": "flower_forest"}),
    ("meadow", "minecraft:meadow", "minecraft:fog_default", {"music_definition": "meadow"}),
    ("river", "minecraft:river", "minecraft:fog_river", {"underwater_music": True}),
    ("beach", "minecraft:beach", "minecraft:fog_beach", None),
    ("ocean", "minecraft:ocean", "minecraft:fog_ocean", {"underwater_music": True}),
]
for name, identifier, fog_id, music in CLIENT_BIOMES:
    comps = {
        "minecraft:fog_appearance": {"fog_identifier": fog_id},
        "minecraft:water_appearance": {"surface_color": WATER_SURFACE},
    }
    if music:
        comps["minecraft:biome_music"] = music
    comps.update({
        "minecraft:atmosphere_identifier": {"atmosphere_identifier": "minecraft:default_atmospherics"},
        "minecraft:color_grading_identifier": {"color_grading_identifier": "minecraft:default_color_grading"},
        "minecraft:lighting_identifier": {"lighting_identifier": "minecraft:default_lighting"},
        "minecraft:water_identifier": {"water_identifier": "minecraft:default_water"},
        "minecraft:ambient_sounds": AMBIENT,
    })
    data = {"format_version": "1.21.120",
            "minecraft:client_biome": {"description": {"identifier": identifier},
                                       "components": comps}}
    path = RP / "biomes" / f"{name}.client_biome.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print("client_biome:", path.name)
print("done")

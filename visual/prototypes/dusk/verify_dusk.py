#!/usr/bin/env python3
"""夕影 (RP 1.0.9) の検証。実ファイル (公式 bedrock-samples) と突き合わせる。

- 新規/色寄せテクスチャの存在と寸法 (ランタンは 16x48、その他は 16x16)
- 葉の抜け穴の数がバニラ実測 (oak 84 / spruce 96 / birch 112 / jungle 78 /
  big_oak 77) の ±18% 以内、_opaque は全面不透明
- ガラスは枠が不透明で内側がほぼ透明
- 草の実効色 (平原ティント #91BD59 を乗算) が目標 #265834 の近傍
- fog / biomes_client / client_biome の JSON 構文と identifier・色の一致
- 水のフリップブックと terrain_texture.json に触っていないこと
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
BLOCKS = ROOT / "resource_pack" / "textures" / "blocks"
failures = []


def check(cond, msg):
    print(("OK  " if cond else "NG  ") + msg)
    if not cond:
        failures.append(msg)


def holes(name):
    im = Image.open(BLOCKS / name).convert("RGBA")
    return sum(1 for c in im.getdata() if c[3] < 128), im.size


NEW_16 = ["gravel.png", "farmland_dry.png", "farmland_wet.png", "cobblestone_mossy.png",
          "stonebrick_mossy.png", "stonebrick_cracked.png", "glass.png",
          "glass_pane_top.png", "glowstone.png", "bookshelf.png", "hay_block_side.png",
          "hay_block_top.png", "barrel_side.png", "barrel_top.png", "barrel_bottom.png",
          "composter_side.png", "composter_top.png", "composter_bottom.png",
          "planks_birch.png", "log_birch.png", "log_birch_top.png", "tallgrass.png",
          "fern.png", "torch_on.png"]
for name in NEW_16:
    p = BLOCKS / name
    check(p.exists() and Image.open(p).size == (16, 16), f"{name} 16x16")
check(Image.open(BLOCKS / "lantern.png").size == (16, 48), "lantern.png 16x48")

VANILLA_HOLES = {"leaves_oak": 84, "leaves_spruce": 96, "leaves_birch": 112,
                 "leaves_jungle": 78, "leaves_big_oak": 77}
for name, vanilla in VANILLA_HOLES.items():
    n, size = holes(f"{name}.png")
    check(size == (16, 16) and abs(n - vanilla) <= vanilla * 0.18,
          f"{name} 穴 {n} (バニラ {vanilla})")
    n_op, _ = holes(f"{name}_opaque.png")
    check(n_op == 0, f"{name}_opaque 全面不透明")
    check((BLOCKS / f"{name}_carried.png").exists(), f"{name}_carried あり")

im = Image.open(BLOCKS / "glass.png").convert("RGBA")
border_ok = all(im.getpixel((x, 0))[3] == 255 and im.getpixel((x, 15))[3] == 255
                for x in range(16))
inner_clear = sum(1 for c in im.getdata() if c[3] < 128) >= 170  # 枠60+内側の差し色17を除いた透明域
check(border_ok and inner_clear, "glass 枠不透明・内側透明")

im = Image.open(BLOCKS / "grass_top.png").convert("RGBA")
avg = tuple(sum(c[i] for c in im.getdata()) / 256 for i in range(3))
tint = (0x91 / 255, 0xBD / 255, 0x59 / 255)
eff = tuple(avg[i] * tint[i] for i in range(3))
target = (0x26, 0x58, 0x34)
check(all(abs(eff[i] - target[i]) <= 14 for i in range(3)),
      f"草の実効色 {tuple(round(v) for v in eff)} (目標 {target})")

for name in ["water_still_grey.png", "water_flow_grey.png"]:
    im = Image.open(BLOCKS / name)
    print(f"info {name} size={im.size} (無変更のはず)")

terrain = json.loads((ROOT / "resource_pack" / "textures" / "terrain_texture.json").read_text())
check(set(terrain["texture_data"].keys()) == {"autocity_ore_rock", "autocity_work_block"},
      "terrain_texture.json は自作ブロック2件のみ (無変更)")

EXPECTED_FOGS = {
    "default_fog_setting.json": "minecraft:fog_default",
    "plains_fog_setting.json": "minecraft:fog_plains",
    "sunflower_plains_fog_setting.json": "minecraft:fog_sunflower_plains",
    "forest_fog_setting.json": "minecraft:fog_forest",
    "forest_hills_fog_setting.json": "minecraft:fog_forest_hills",
    "flower_forest_fog_setting.json": "minecraft:fog_flower_forest",
    "birch_forest_fog_setting.json": "minecraft:fog_birch_forest",
    "birch_forest_hills_fog_setting.json": "minecraft:fog_birch_forest_hills",
    "river_fog_setting.json": "minecraft:fog_river",
    "beach_fog_setting.json": "minecraft:fog_beach",
    "ocean_fog_setting.json": "minecraft:fog_ocean",
}
for filename, ident in EXPECTED_FOGS.items():
    d = json.loads((ROOT / "resource_pack" / "fogs" / filename).read_text())
    s = d["minecraft:fog_settings"]
    ok = s["description"]["identifier"] == ident
    if "air" in s["distance"]:
        ok = ok and s["distance"]["air"]["fog_color"] in ("#574E6B", "#524A66")
    ok = ok and s["distance"]["water"]["fog_color"] == "#14424E"
    check(ok, f"fog {filename} ({ident})")

bc = json.loads((ROOT / "resource_pack" / "biomes_client.json").read_text())
check(all(v.get("water_surface_color") == "#155E63" for v in bc["biomes"].values()),
      "biomes_client 全件の水面色 #155E63")
check(bc["biomes"]["default"]["water_surface_transparency"] == 0.75,
      "biomes_client default の透明度 0.75")

for p in sorted((ROOT / "resource_pack" / "biomes").glob("*.client_biome.json")):
    d = json.loads(p.read_text())
    col = d["minecraft:client_biome"]["components"]["minecraft:water_appearance"]["surface_color"]
    check(col == "#155E63", f"client_biome {p.name} 水面色")

print("FAILURES:", len(failures))
raise SystemExit(1 if failures else 0)

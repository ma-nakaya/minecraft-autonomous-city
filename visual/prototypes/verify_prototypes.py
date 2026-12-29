#!/usr/bin/env python3
"""試作アセットの検証: JSON構文 / PNG寸法 / ジオメトリUV整合 / terrain対応。"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).parent
ok, ng = [], []


def check(cond, label):
    (ok if cond else ng).append(label)
    print(("OK  " if cond else "NG  ") + label)


# JSON 構文
jsons = list(ROOT.rglob("*.json"))
for p in jsons:
    try:
        json.loads(p.read_text(encoding="utf-8"))
        check(True, f"JSON構文 {p.relative_to(ROOT)}")
    except Exception as e:
        check(False, f"JSON構文 {p.relative_to(ROOT)}: {e}")

# 住民テクスチャ: 64x64 (バニラ村人 villager_v2 と同一寸法)
res = sorted((ROOT / "residents/textures/entity/residents").glob("*.png"))
check(len(res) == 8, f"住民テクスチャ 8件 (実数 {len(res)})")
for p in res:
    with Image.open(p) as im:
        check(im.size == (64, 64), f"住民 {p.name} 寸法 {im.size} == (64, 64)")

# 澱み憑き獣: テクスチャ 64x32 + ジオメトリ UV 整合
geo = json.loads((ROOT / "yodomi_hound/models/entity/yodomi_hound.geo.json").read_text(encoding="utf-8"))
g = geo["minecraft:geometry"][0]
tw, th = g["description"]["texture_width"], g["description"]["texture_height"]
with Image.open(ROOT / "yodomi_hound/textures/entity/yodomi_hound.png") as im:
    check(im.size == (tw, th), f"澱み憑き獣テクスチャ寸法 {im.size} == ジオメトリ宣言 ({tw}, {th})")


def footprint(u, v, w, h, d):
    return (u, v, u + 2 * d + 2 * w, v + d + h)


rects = []
for bone in g["bones"]:
    for cube in bone.get("cubes", []):
        w, h, d = cube["size"]
        r = footprint(*cube["uv"], w, h, d)
        rects.append((f"{bone['name']}/{cube['uv']}", r))
        check(0 <= r[0] and 0 <= r[1] and r[2] <= tw and r[3] <= th,
              f"UV範囲内 {bone['name']} uv={cube['uv']} -> {r}")
overlap = 0
shared = 0
for i in range(len(rects)):
    for j in range(i + 1, len(rects)):
        a, b = rects[i][1], rects[j][1]
        if a == b:
            shared += 1  # 完全一致は共有UV (脚4本・棘3本・尾) として意図的
        elif a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]:
            overlap += 1
            print(f"  部分重なり: {rects[i][0]} x {rects[j][0]}")
check(overlap == 0, f"UV部分重なり {overlap} 件 (共有UV {shared} 組は意図的)")

# ブロック: 16x16 + terrain_texture 対応
tj = json.loads((ROOT / "blocks/terrain_texture.json").read_text(encoding="utf-8"))
td = tj["texture_data"]
bl = sorted((ROOT / "blocks/textures/blocks").glob("*.png"))
check(len(bl) == len(td), f"ブロックテクスチャ {len(bl)} 件 == terrain_texture 登録 {len(td)} 件")
for p in bl:
    with Image.open(p) as im:
        check(im.size == (16, 16), f"ブロック {p.name} 寸法 {im.size} == (16, 16)")
    check(p.stem in td and td[p.stem]["textures"] == f"textures/blocks/{p.stem}",
          f"terrain対応 {p.stem}")

print(f"\n合格 {len(ok)} / 不合格 {len(ng)}")

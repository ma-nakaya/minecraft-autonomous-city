#!/usr/bin/env python3
"""自律都市: 生成コード (mcfunction 群) のシミュレーション検証。

mcfunction を実行順にブロックマップへ展開し、実機の監査ロジック
(scripts/main.js の auditEntrances / verifyCityFootprint / CITY_MARKERS) を
そのまま移植して判定する。成功カウントでなく「ブロックマップの実測」が根拠。
あわせて fill の体積上限、script が参照するセルの初期状態、住宅の設計 lint
(柱・棟・窓・扉・ベッド・職場ブロック) を検査する。

使い方: python3 tools/sim_city.py
終了コード: 0 = 全合格、1 = 不合格あり
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# ベースライン比較用に環境変数で差し替え可能 (通常は作業ツリーを見る)
FUNC_DIR = Path(os.environ.get("AUTOCITY_FUNC_DIR", ROOT / "behavior_pack" / "functions"))
MAIN_JS = Path(os.environ.get("AUTOCITY_MAIN_JS", ROOT / "behavior_pack" / "scripts" / "main.js"))

# 実行順 (setup の tellraw の指示どおり + script がフラグで実行する冪等関数)
ORDER = ["setup", "setup_city2", "setup_dungeon", "setup_chapter1",
         "setup_freedom", "setup_lights", "setup_repairs"]

PASSABLE = {
    "minecraft:air",
    "minecraft:grass", "minecraft:short_grass", "minecraft:tall_grass",
    "minecraft:fern", "minecraft:large_fern", "minecraft:dead_bush",
    "minecraft:dandelion", "minecraft:poppy", "minecraft:red_flower", "minecraft:yellow_flower",
    "minecraft:azure_bluet", "minecraft:oxeye_daisy", "minecraft:cornflower",
    "minecraft:lily_of_the_valley", "minecraft:wither_rose", "minecraft:blue_orchid",
    "minecraft:allium", "minecraft:red_tulip", "minecraft:orange_tulip",
    "minecraft:white_tulip", "minecraft:pink_tulip",
    "minecraft:sunflower", "minecraft:lilac", "minecraft:rose_bush", "minecraft:peony",
    "minecraft:double_plant", "minecraft:snow_layer", "minecraft:vine",
}
LIQUID = {"minecraft:water", "minecraft:flowing_water", "minecraft:lava", "minecraft:flowing_lava"}
FILL_LIMIT = 32768


def load_js_arrays():
    """main.js から ENTRANCES / STAND_POINTS / CITY_MARKERS を抽出して返す。"""
    js = r"""
const fs = require("fs");
const s = fs.readFileSync(process.argv[1], "utf8");
function grab(name) {
  const m = s.match(new RegExp("const " + name + " = (\\[[\\s\\S]*?\\n\\]);"));
  return eval(m[1]);
}
console.log(JSON.stringify({
  ENTRANCES: grab("ENTRANCES"),
  STAND_POINTS: grab("STAND_POINTS"),
  CITY_MARKERS: grab("CITY_MARKERS"),
}));
"""
    out = subprocess.run(["node", "-e", js, str(MAIN_JS)], capture_output=True, text=True)
    if out.returncode != 0:
        raise RuntimeError(f"main.js からの配列抽出に失敗: {out.stderr}")
    return json.loads(out.stdout)


def build_block_map():
    blocks = {}
    fill_violations = []
    for name in ORDER:
        path = FUNC_DIR / f"{name}.mcfunction"
        for raw in path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            cmd = parts[0]
            if cmd == "fill":
                x1, y1, z1, x2, y2, z2 = (int(v) for v in parts[1:7])
                block = "minecraft:" + parts[7]
                vol = (abs(x2 - x1) + 1) * (abs(y2 - y1) + 1) * (abs(z2 - z1) + 1)
                if vol > FILL_LIMIT:
                    fill_violations.append(f"{name}: fill {parts[1:7]} 体積 {vol} > {FILL_LIMIT}")
                for x in range(min(x1, x2), max(x1, x2) + 1):
                    for y in range(min(y1, y2), max(y1, y2) + 1):
                        for z in range(min(z1, z2), max(z1, z2) + 1):
                            blocks[(x, y, z)] = block
            elif cmd == "setblock":
                x, y, z = (int(v) for v in parts[1:4])
                blocks[(x, y, z)] = "minecraft:" + parts[4]
    return blocks, fill_violations


def get(blocks, x, y, z):
    return blocks.get((x, y, z), "minecraft:air")


# --- main.js の columnSurface の移植 (ハーフブロックは下付きとして扱う) ---
def column_surface(blocks, x, z, base_y):
    for y in range(base_y + 3, base_y - 5, -1):
        t = get(blocks, x, y, z)
        if t in PASSABLE or t in LIQUID:
            continue
        if t.endswith("sign") or ("door" in t and "trapdoor" not in t):
            continue
        top = y + 1
        obstacle = False
        if t.endswith("_fence") or t.endswith("_wall"):
            top = y + 1.5
            obstacle = True
        elif t.endswith("_slab") and not t.endswith("_double_slab"):
            top = y + 0.5
        return {"topY": top, "type": t, "blockY": y, "obstacle": obstacle}
    return {"topY": None, "type": None, "blockY": None, "obstacle": False}


def is_walkable_cell(t):
    if t in PASSABLE:
        return True
    if t.endswith("sign"):
        return True
    if "door" in t and "trapdoor" not in t:
        return True
    return False


def audit_entrances(blocks, entrances):
    results = []
    for ent in entrances:
        problems = []
        cols = []
        path = [tuple(p) for p in ent["path"]]
        door_idx = ent.get("doorIdx", -1)
        sealed = ent.get("sealed", False)
        for i, (cx, cz) in enumerate(path):
            if sealed and i == door_idx:
                cols.append(None)
                continue
            s = column_surface(blocks, cx, cz, ent["baseY"])
            if s["topY"] is None:
                problems.append(f"({cx},{cz}) 床が読めない")
                cols.append(None)
                continue
            cols.append(s)
            obstacle_noted = False
            if s["obstacle"]:
                problems.append(f"({cx},{cz}) 動線上の障害物={s['type']}")
                obstacle_noted = True
            for yy in (ent["baseY"] + 1, ent["baseY"] + 2):
                t = get(blocks, cx, yy, cz)
                if not obstacle_noted and (t.endswith("_fence") or t.endswith("_wall")):
                    problems.append(f"({cx},{cz}) 動線上の障害物={t} (y{yy})")
                    obstacle_noted = True
            if i != door_idx:
                import math
                c1 = math.ceil(s["topY"])
                for yy in (c1, c1 + 1):
                    t = get(blocks, cx, yy, cz)
                    if not is_walkable_cell(t):
                        problems.append(f"({cx},{cz}) y{yy}={t} が頭上/足元を塞ぐ")
        for i in range(len(path) - 1):
            if sealed and (i == door_idx or i + 1 == door_idx):
                continue
            a, b = cols[i], cols[i + 1]
            if not a or not b:
                continue
            d = b["topY"] - a["topY"]
            if d > 0.6:
                problems.append(f"{path[i]}→{path[i + 1]} 段差 +{d:.1f} (ジャンプ必須)")
            if d < -3.5:
                problems.append(f"{path[i]}→{path[i + 1]} 落差 {-d:.1f}")
        if sealed:
            s1 = get(blocks, 44, 64, 8)
            s2 = get(blocks, 44, 65, 8)
            if not (s1 == "minecraft:obsidian" and s2 == "minecraft:obsidian"):
                problems.append(f"封印セルが想定外 ({s1}/{s2})")
        results.append((ent["label"], problems))
    return results


def verify_footprint(blocks, stand_points):
    results = []
    for p in stand_points:
        problems = []
        floor = get(blocks, p["x"], p["floorY"], p["z"])
        feet = get(blocks, p["x"], p["floorY"] + p.get("feetDy", 1), p["z"])
        head = get(blocks, p["x"], p["floorY"] + p.get("headDy", 2), p["z"])
        exp = p.get("expectFloor")
        if exp:
            if floor != exp:
                problems.append(f"床={floor} (期待 {exp})")
        elif floor in PASSABLE or floor in LIQUID:
            problems.append(f"床が固体でない ({floor})")
        if feet not in PASSABLE:
            problems.append(f"足元={feet}")
        if head not in PASSABLE:
            problems.append(f"頭={head}")
        top_max = p.get("topMax")
        if top_max is not None:
            for y in range(120, top_max, -1):
                t = get(blocks, p["x"], y, p["z"])
                if t not in PASSABLE and t not in LIQUID:
                    problems.append(f"屋根より上に固体 y{y}={t}")
                    break
        results.append((p["label"], problems))
    return results


def main():
    arrays = load_js_arrays()
    blocks, fill_violations = build_block_map()
    failures = []

    print(f"== fill 体積上限 ({FILL_LIMIT}) ==")
    if fill_violations:
        for v in fill_violations:
            print(f"  NG: {v}")
        failures += fill_violations
    else:
        print("  全 fill が上限以下")

    print(f"== 入口監査 ({len(arrays['ENTRANCES'])} 件) ==")
    ent_results = audit_entrances(blocks, arrays["ENTRANCES"])
    for label, problems in ent_results:
        if problems:
            print(f"  NG {label}: {' / '.join(problems)}")
            failures.append(f"入口 {label}")
        else:
            print(f"  合格 {label}")

    print(f"== 立ち入り検証 ({len(arrays['STAND_POINTS'])} 件) ==")
    fp_results = verify_footprint(blocks, arrays["STAND_POINTS"])
    fp_ng = 0
    for label, problems in fp_results:
        if problems:
            print(f"  NG {label}: {' / '.join(problems)}")
            failures.append(f"立ち入り {label}")
            fp_ng += 1
    print(f"  合格 {len(fp_results) - fp_ng}/{len(fp_results)}")

    print("== 街の目印 (CITY_MARKERS) ==")
    for m in arrays["CITY_MARKERS"]:
        pos = m["pos"]
        t = get(blocks, pos["x"], pos["y"], pos["z"])
        ok = t == m["expect"]
        print(f"  {'合格' if ok else 'NG'} {m['label']}: {t} (期待 {m['expect']})")
        if not ok:
            failures.append(f"目印 {m['label']}")

    print("== script 参照セルの初期状態 ==")
    cell_checks = [
        # (説明, x, y, z, 期待する型 or "air")
        ("試練の碑の看板", 43, 65, 11, "minecraft:standing_sign"),
        ("約束の箱", 6, 64, 15, "minecraft:chest"),
        ("工作キットの箱", 12, 64, 15, "minecraft:chest"),
        ("封印 (下)", 44, 64, 8, "minecraft:obsidian"),
        ("封印 (上)", 44, 65, 8, "minecraft:obsidian"),
        ("井戸の満水マス (中央)", 8, 64, 8, "air"),
        ("井戸の満水マス (東)", 9, 64, 8, "air"),
        ("井戸の亀裂 (初期)", 7, 64, 6, "minecraft:cracked_stone_bricks"),
        ("井戸の亀裂の穴 (初期)", 8, 64, 6, "air"),
        ("温室の天窓 1", 133, 70, 74, "air"),
        ("温室の天窓 2", 134, 70, 74, "air"),
        ("温室の天窓 3", 135, 70, 74, "air"),
        ("温室の天窓 4", 134, 70, 73, "air"),
        ("温室の天窓 5", 134, 70, 75, "air"),
        ("苗床の溝 A", 132, 64, 72, "air"),
        ("苗床の溝 B", 132, 64, 74, "air"),
        ("苗床の溝 C", 132, 64, 76, "air"),
        ("結末A の配置先 (塔前)", 43, 64, 6, "air"),
        ("結末A の配置先 (塔前2)", 43, 64, 10, "air"),
        ("水門の東壁 (結末A の上書き先)", 42, 64, 8, "minecraft:stone_bricks"),
        ("結末B の水", 40, 64, 8, "air"),
        ("結末B のレバー", 40, 65, 10, "air"),
        ("結末B の梁", 40, 66, 8, "air"),
        ("古記録の看板 (図書室)", 10, 65, -13, "minecraft:standing_sign"),
    ]
    for desc, x, y, z, expect in cell_checks:
        t = get(blocks, x, y, z)
        want = "minecraft:air" if expect == "air" else expect
        ok = t == want
        print(f"  {'合格' if ok else 'NG'} {desc} ({x},{y},{z}): {t} (期待 {want})")
        if not ok:
            failures.append(f"参照セル {desc}")

    print("== 住民の持ち場・室内 (足元と空き) ==")
    posts = [(-11, -8), (-1, -8), (9, -8), (19, -8), (-11, 18), (-1, 18), (9, 18), (19, 18)]
    for (px, pz) in posts:
        # 足元 (y65) と頭 (y66) が空いていて、y64 か y63 に支持があること
        # (南側の持ち場は段が z19 側にあるため、足は地表面 y63 の上に落ち着く)
        support = get(blocks, px, 64, pz) not in PASSABLE or get(blocks, px, 63, pz) not in PASSABLE
        feet = get(blocks, px, 65, pz)
        head = get(blocks, px, 66, pz)
        ok = support and feet in PASSABLE and head in PASSABLE
        print(f"  {'合格' if ok else 'NG'} 持ち場 ({px},{pz}): 支持={'あり' if support else 'なし'} 足元={feet} 頭={head}")
        if not ok:
            failures.append(f"持ち場 ({px},{pz})")

    print("== 住宅の設計 lint (柱・棟・窓・室内の空き) ==")
    sys.path.insert(0, str(ROOT / "tools"))
    import gen_houses
    all_houses = gen_houses.HOUSES_HARUNO + gen_houses.HOUSES_MINASE
    for h in all_houses:
        x0, z0 = h["x0"], h["z0"]
        x1, z1 = x0 + 6, z0 + 5
        top = h.get("wall_top", 67)
        base = top + 1
        problems = []
        # 四隅の柱
        for cx in (x0, x1):
            for cz in (z0, z1):
                if get(blocks, cx, 65, cz) != "minecraft:" + h["post"]:
                    problems.append(f"柱 ({cx},65,{cz}) が {get(blocks, cx, 65, cz)}")
        # 棟 (2 列) と軒
        for rz in (z0 + 2, z0 + 3):
            if get(blocks, x0 + 3, base + 2, rz) != "minecraft:" + h["roof"]:
                problems.append(f"棟 ({x0 + 3},{base + 2},{rz}) が {get(blocks, x0 + 3, base + 2, rz)}")
        # 窓が 1 枚以上ガラスになっているか
        glass = sum(1 for x in range(x0, x1 + 1) for z in range(z0, z1 + 1)
                    for y in (65, 66, 67) if get(blocks, x, y, z) == "minecraft:glass_pane")
        if glass == 0:
            problems.append("窓 (glass_pane) が無い")
        # 室内 (内側の空気層) に屋根や壁が落ちていないか
        allowed = {"minecraft:air", "minecraft:bed", "minecraft:lantern", "minecraft:standing_sign",
                   "minecraft:bookshelf"} | {"minecraft:" + b for b in gen_houses.WORK_BLOCKS.values()}
        for x in range(x0 + 1, x1):
            for z in range(z0 + 1, z1):
                for y in range(65, top + 1):
                    t = get(blocks, x, y, z)
                    if t not in allowed:
                        problems.append(f"室内 ({x},{y},{z}) に {t}")
        # 扉・ベッド・職場ブロック
        front_z = z1 if h["side"] == "S" else z0
        if get(blocks, x0 + 3, 65, front_z) != "minecraft:wooden_door":
            problems.append("扉が無い")
        if get(blocks, x0 + 1, 65, z0 + 2) != "minecraft:bed":
            problems.append("ベッドが無い")
        work_z = z0 + 1 if h["side"] == "S" else z0 + 4
        if get(blocks, x0 + 3, 65, work_z) != "minecraft:" + gen_houses.WORK_BLOCKS[h["key"]]:
            problems.append("職場ブロックが無い")
        if problems:
            print(f"  NG {h['key']} ({h['name']}): {' / '.join(sorted(set(problems))[:6])}")
            failures.append(f"設計lint {h['key']}")
        else:
            print(f"  合格 {h['key']} ({h['name']}): 柱・棟・窓 {glass} 枚・室内クリア")

    print()
    if failures:
        print(f"結果: 不合格 {len(failures)} 件")
        return 1
    print("結果: 全項目合格")
    return 0


if __name__ == "__main__":
    sys.exit(main())

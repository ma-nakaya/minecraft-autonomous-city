#!/usr/bin/env python3
"""自律都市: 住宅セクション (setup.mcfunction / setup_chapter1.mcfunction 用) の生成器。

2026-12-30 の「豆腐建築」作り替えで導入。11軒とも寸法は従来どおり
(7x6, 床 y64, 扉・ベッド・職場ブロック・住民持ち場の参照座標は不変) で、
屋根を平板から切妻に変え、石の基礎・柱・窓・家ごとの素材と付属物で
個性を持たせた。共通文法:

  - 床: 内側はオーク板、周囲 1 列は石材 (基礎の帯として見せる)
  - 壁: y65..壁上端 (通常 67、聖職者の家だけ 68)。四隅は柱 (原木/石材)
  - 屋根: 切妻。壁の上に段状の勾配 ( full block )、軒はハーフブロックで
    1 マス出し、妻面は三角形に壁材で塞ぎ、棟の両端に梁材の突き出し
  - 窓: ガラス板。側壁・正面・背面に型を持たせ、家ごとに変奏する

使い方: python3 tools/gen_houses.py haruno   -> 家1..8 のセクション
        python3 tools/gen_houses.py minase   -> ミナセ家1..3 のセクション
出力されたテキストを各 mcfunction の該当箇所へそのまま貼る。
"""

import sys

# door_side: "S" = 扉は z0+5 の壁 (外は z0+6 側)、"N" = 扉は z0 の壁 (外は z0-1 側)
HOUSES_HARUNO = [
    dict(key="家1", name="農民アオイ", x0=-14, z0=-14, side="S",
         wall="oak_planks", post="oak_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="standard",
         extras=[
             "# 玄関の庇 (柱2本 + ハーフブロックの小屋根) と、外の堆肥箱。"
             "柱は扉の中心から ±2 マスに広げる (扉前の動線を柵の隙間にしない。"
             "2026-12-30: ±1 マスだと住民が柱の間に挟まる実測があったため)",
             "fill -13 64 -8 -13 66 -8 oak_fence",
             "fill -9 64 -8 -9 66 -8 oak_fence",
             "fill -13 67 -8 -9 67 -8 spruce_slab",
             "setblock -15 64 -11 composter",
         ]),
    dict(key="家2", name="鍛冶屋テツヤ", x0=-4, z0=-14, side="S",
         wall="stone_bricks", post="cobblestone", roof="stone_bricks", eave="stone_brick_slab",
         ring="stone_bricks", windows="forge",
         mid=[
             "# 火元まわりは石の土間にする (建築レビュー F9)。溶鉱炉の下と周囲 4 マス",
             "setblock -2 64 -13 stone_bricks",
             "setblock -1 64 -13 stone_bricks",
             "setblock 0 64 -13 stone_bricks",
             "setblock -1 64 -12 stone_bricks",
         ],
         extras=[
             "# 煙突 (屋根を貫いて立ち上げ、焚き火で煙を出す) と、外の金床",
             "fill -1 68 -13 -1 72 -13 stone_bricks",
             "setblock -1 73 -13 campfire",
             "setblock 0 64 -8 anvil",
         ]),
    dict(key="家3", name="司書シオリ", x0=6, z0=-14, side="S",
         wall="oak_planks", post="spruce_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="library",
         extras=[
             "# 図書室: 背面の壁際に本棚を並べ、古記録の看板 (script が文面を書く) を置く",
             "# 注意: (7,65,-13) はベッドの足側セル。本棚を置くと足側が上書きされて片割れになり、",
             "# スクリプト就寝がベッドを特定できなくなる (2026-12-31 実測で確定)。このマスには置かない",
             "setblock 8 65 -13 bookshelf",
             "setblock 11 65 -13 bookshelf",
             "setblock 7 66 -13 bookshelf",
             "setblock 8 66 -13 bookshelf",
             "setblock 11 66 -13 bookshelf",
             "setblock 10 65 -13 standing_sign",
         ]),
    dict(key="家4", name="漁師カイト", x0=16, z0=-14, side="S",
         wall="oak_planks", post="oak_log", roof="oak_planks", eave="oak_slab",
         ring="stone_bricks", windows="standard",
         mid=[
             "# 正面と背面の壁の最上段だけトウヒ板の帯にする",
             "fill 16 67 -14 22 67 -14 spruce_planks",
             "fill 16 67 -9 22 67 -9 spruce_planks",
         ],
         extras=[
             "# 玄関前のデッキ (段と同じ高さのハーフブロック) と水の大釜",
             "setblock 18 64 -8 oak_slab",
             "setblock 20 64 -8 oak_slab",
             "setblock 17 64 -8 cauldron",
         ]),
    dict(key="家5", name="羊飼いメグ", x0=-14, z0=20, side="N",
         wall="oak_planks", post="oak_log", roof="oak_planks", eave="oak_slab",
         ring="stone_bricks", windows="standard",
         mid=[
             "# 壁の最上段は 4 面ともトウヒ板の帯にする",
             "fill -14 67 20 -8 67 20 spruce_planks",
             "fill -14 67 25 -8 67 25 spruce_planks",
             "fill -14 67 20 -14 67 25 spruce_planks",
             "fill -8 67 20 -8 67 25 spruce_planks",
         ],
         extras=[
             "# 家畜小屋に面した玄関の庇と、壁際の干し草。"
             "柱は扉の中心から ±2 マス (家1と同じ理由: 柱の間に住民が挟まる対策)",
             "fill -13 64 19 -13 66 19 oak_fence",
             "fill -9 64 19 -9 66 19 oak_fence",
             "fill -13 67 19 -9 67 19 spruce_slab",
             "setblock -15 64 21 hay_block",
             "setblock -15 64 23 hay_block",
         ]),
    dict(key="家6", name="聖職者ソウタ", x0=-4, z0=20, side="N",
         wall="birch_planks", post="oak_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="cleric", wall_top=68,
         extras=[
             "# 扉の上にグロウストーンの灯り (礼拝堂の印)",
             "setblock -1 68 20 glowstone",
         ]),
    dict(key="家7", name="製図家リツ", x0=6, z0=20, side="N",
         wall="oak_planks", post="spruce_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="standard",
         extras=[
             "# 屋根の正面側の勾配に天窓 (ガラス) を 2 枚入れる",
             "setblock 8 69 21 glass",
             "setblock 10 69 21 glass",
             "# 正面の縁側: 両端の柱とハーフブロックの屋根",
             "fill 6 64 19 6 66 19 oak_fence",
             "fill 12 64 19 12 66 19 oak_fence",
             "fill 6 67 19 12 67 19 spruce_slab",
         ]),
    dict(key="家8", name="石工ダイチ", x0=16, z0=20, side="N",
         wall="oak_planks", post="stone_bricks", roof="spruce_planks", eave="spruce_slab",
         ring="cobblestone", windows="standard",
         mid=[
             "# 壁の最下段は 4 面とも丸石の帯にする (石工の家の構え)",
             "fill 16 65 20 22 65 20 cobblestone",
             "fill 16 65 25 22 65 25 cobblestone",
             "fill 16 65 20 16 65 25 cobblestone",
             "fill 22 65 20 22 65 25 cobblestone",
         ],
         extras=[
             "# 東の壁際に石材の置き場",
             "setblock 23 64 21 stone",
             "setblock 23 64 22 cobblestone",
             "setblock 23 65 21 stone_bricks",
         ]),
]

HOUSES_MINASE = [
    dict(key="ミナセ家1", name="エルフの農家", x0=116, z0=62, side="S",
         wall="oak_planks", post="oak_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="standard",
         extras=[
             "# 正面の両角に葉の茂み",
             "setblock 115 64 68 oak_leaves",
             "setblock 123 64 68 oak_leaves",
         ]),
    dict(key="ミナセ家2", name="エルフの農家", x0=130, z0=62, side="S",
         wall="oak_planks", post="oak_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="standard",
         extras=[
             "# 玄関の庇 (柱2本 + ハーフブロックの小屋根)。"
             "柱は扉の中心から ±2 マス (ハルノ家1・家5と同じ理由: 挟まり対策)",
             "fill 131 64 68 131 66 68 oak_fence",
             "fill 135 64 68 135 66 68 oak_fence",
             "fill 131 67 68 135 67 68 spruce_slab",
         ]),
    dict(key="ミナセ家3", name="エルフの農家", x0=116, z0=92, side="N",
         wall="oak_planks", post="oak_log", roof="spruce_planks", eave="spruce_slab",
         ring="stone_bricks", windows="standard",
         extras=[
             "# 背面の両角に葉の茂みと、東の壁際の樽",
             "setblock 115 64 98 oak_leaves",
             "setblock 123 64 98 oak_leaves",
             "setblock 123 64 93 barrel",
         ]),
]

# 職場ブロック (家ごとに異なる。座標は従来どおり)
WORK_BLOCKS = {
    "家1": "composter", "家2": "blast_furnace", "家3": "lectern", "家4": "barrel",
    "家5": "loom", "家6": "brewing_stand", "家7": "cartography_table", "家8": "stonecutter_block",
    "ミナセ家1": "composter", "ミナセ家2": "composter", "ミナセ家3": "barrel",
}


def emit(h):
    x0, z0, side = h["x0"], h["z0"], h["side"]
    x1, z1 = x0 + 6, z0 + 5
    top = h.get("wall_top", 67)
    base = top + 1  # 屋根の最下段 (壁の上の段)
    door_x = x0 + 3
    front_z = z1 if side == "S" else z0
    back_z = z0 if side == "S" else z1
    work_z = z0 + 1 if side == "S" else z0 + 4   # 背面の壁際の内側
    lamp_z = z0 + 4 if side == "S" else z0 + 1
    L = []
    L.append(f"# {h['key']}: {h['name']} (角 {x0},{z0})")
    # 床: 全面オーク板 -> 周囲 1 列を石材 (基礎) に替える
    L.append(f"fill {x0} 64 {z0} {x1} 64 {z1} oak_planks")
    L.append(f"fill {x0} 64 {z0} {x1} 64 {z0} {h['ring']}")
    L.append(f"fill {x0} 64 {z1} {x1} 64 {z1} {h['ring']}")
    L.append(f"fill {x0} 64 {z0} {x0} 64 {z1} {h['ring']}")
    L.append(f"fill {x1} 64 {z0} {x1} 64 {z1} {h['ring']}")
    # 壁
    L.append(f"fill {x0} 65 {z0} {x1} {top} {z0} {h['wall']}")
    L.append(f"fill {x0} 65 {z1} {x1} {top} {z1} {h['wall']}")
    L.append(f"fill {x0} 65 {z0} {x0} {top} {z1} {h['wall']}")
    L.append(f"fill {x1} 65 {z0} {x1} {top} {z1} {h['wall']}")
    # 家ごとの帯 (壁の上書き)
    for line in h.get("mid", []):
        L.append(line)
    # 四隅の柱
    for cx in (x0, x1):
        for cz in (z0, z1):
            L.append(f"fill {cx} 65 {cz} {cx} {top} {cz} {h['post']}")
    # 窓 (ガラス板)
    wins = []
    style = h["windows"]
    if style == "standard":
        wins += [(x0, 66, z0 + 2), (x0, 66, z0 + 3), (x1, 66, z0 + 2), (x1, 66, z0 + 3)]
        wins += [(x0 + 1, 66, front_z), (x0 + 5, 66, front_z)]
        wins += [(x0 + 2, 66, back_z), (x0 + 4, 66, back_z)]
    elif style == "forge":
        wins += [(x0, 66, z0 + 2), (x1, 66, z0 + 2)]
        wins += [(x0 + 1, 66, front_z), (x0 + 5, 66, front_z)]
    elif style == "library":
        wins += [(x0, 65, z0 + 2), (x0, 66, z0 + 2), (x0, 65, z0 + 3), (x0, 66, z0 + 3)]
        wins += [(x1, 65, z0 + 2), (x1, 66, z0 + 2), (x1, 65, z0 + 3), (x1, 66, z0 + 3)]
        wins += [(x0 + 1, 65, front_z), (x0 + 1, 66, front_z), (x0 + 5, 65, front_z), (x0 + 5, 66, front_z)]
        wins += [(x0 + 2, 66, back_z), (x0 + 4, 66, back_z)]
    elif style == "cleric":
        wins += [(x0 + 1, 66, front_z), (x0 + 1, 67, front_z), (x0 + 5, 66, front_z), (x0 + 5, 67, front_z)]
        wins += [(x0, 66, z0 + 2), (x0, 67, z0 + 2), (x1, 66, z0 + 2), (x1, 67, z0 + 2)]
        wins += [(x0 + 2, 67, back_z), (x0 + 4, 67, back_z)]
    for (wx, wy, wz) in wins:
        L.append(f"setblock {wx} {wy} {wz} glass_pane")
    # 切妻屋根: 勾配 (full block) + 軒 (ハーフブロック) + 妻面 + 棟の梁端
    L.append(f"fill {x0 - 1} {base} {z0} {x1 + 1} {base} {z0} {h['roof']}")
    L.append(f"fill {x0 - 1} {base} {z1} {x1 + 1} {base} {z1} {h['roof']}")
    L.append(f"fill {x0 - 1} {base + 1} {z0 + 1} {x1 + 1} {base + 1} {z0 + 1} {h['roof']}")
    L.append(f"fill {x0 - 1} {base + 1} {z0 + 4} {x1 + 1} {base + 1} {z0 + 4} {h['roof']}")
    L.append(f"fill {x0 - 1} {base + 2} {z0 + 2} {x1 + 1} {base + 2} {z0 + 2} {h['roof']}")
    L.append(f"fill {x0 - 1} {base + 2} {z0 + 3} {x1 + 1} {base + 2} {z0 + 3} {h['roof']}")
    L.append(f"fill {x0 - 1} {base} {z0 - 1} {x1 + 1} {base} {z0 - 1} {h['eave']}")
    L.append(f"fill {x0 - 1} {base} {z1 + 1} {x1 + 1} {base} {z1 + 1} {h['eave']}")
    for gx in (x0, x1):
        L.append(f"fill {gx} {base} {z0 + 1} {gx} {base} {z0 + 4} {h['wall']}")
        L.append(f"fill {gx} {base + 1} {z0 + 2} {gx} {base + 1} {z0 + 3} {h['wall']}")
    L.append(f"setblock {x0 - 1} {base + 3} {z0 + 2} {h['post']}")
    L.append(f"setblock {x1 + 1} {base + 3} {z0 + 2} {h['post']}")
    # 扉・ベッド・職場ブロック・ランタン (座標は従来どおり)
    L.append(f"setblock {door_x} 65 {front_z} air")
    L.append(f"setblock {door_x} 66 {front_z} air")
    L.append(f"setblock {door_x} 65 {front_z} wooden_door")
    L.append(f"setblock {x0 + 1} 65 {z0 + 2} bed")
    L.append(f"setblock {door_x} 65 {work_z} {WORK_BLOCKS[h['key']]}")
    L.append(f"setblock {x0 + 5} 65 {lamp_z} lantern")
    for line in h.get("extras", []):
        L.append(line)
    return "\n".join(L)


def main():
    which = sys.argv[1] if len(sys.argv) > 1 else "haruno"
    houses = HOUSES_HARUNO if which == "haruno" else HOUSES_MINASE
    print("\n\n".join(emit(h) for h in houses))


if __name__ == "__main__":
    main()

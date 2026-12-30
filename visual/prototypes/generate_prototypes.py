#!/usr/bin/env python3
"""自律都市 見た目試作アセット生成スクリプト。

- 住民8人: バニラ村人 (villager_v2) の 64x64 UV レイアウトに従った全面テクスチャ。
  HOME-SERVER の BDS ではバニラ素材が __brarchive 格納で素の PNG を取り出せないため、
  土台は UV 仕様どおりに再構成して描画している (組み込み時に実ファイルとの差分確認が必要)。
- 澱みの敵「よどみがり」: オオカミの骨格・寸法感を土台に自作したジオメトリ (64x32 テクスチャ)。
- ブロック: 16x16、世界パレットへ寄せた差し替え試作。
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).parent


def jitter(rng, color, amt=8):
    return tuple(max(0, min(255, c + rng.randint(-amt, amt))) for c in color)


def fill_noise(img, box, color, rng, amt=8):
    x0, y0, x1, y1 = box
    px = img.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            px[x, y] = jitter(rng, color, amt) + (255,)


def rect(img, box, color):
    d = ImageDraw.Draw(img)
    d.rectangle([box[0], box[1], box[2] - 1, box[3] - 1], fill=color + (255,))


# ---------------------------------------------------------------- residents
# villager_v2 64x64 レイアウト (公式 bedrock-samples の実ジオメトリ villager_v2.geo.json で実測)
# 頭 [8,10,8] uv(0,0): top(8,0) bottom(16,0) right(0,8) front(8,8) left(16,8) back(24,8) 各8x10
#   ※頭は 8x8 ではなく 8x10。前面は (8,8)-(16,18)
# 鼻 [2,4,2] uv(24,0) / かぶり物 [8,10,8] uv(32,0, inflate 0.5): 透明にしないと頭全体を覆う
# つば [16,16,1] uv(30,47): front(31,48)-(47,64) 他。不透明にすると全員に板が出る
# 体1 [8,12,6] uv(16,20): front(22,26)-(30,38) / ローブ [8,18,6] uv(0,38): front(6,44)-(14,62)
# 組んだ腕 [8,4,4] uv(40,38): front(44,42)-(52,46) / 横の腕 [4,8,4] uv(44,22): front(48,26)-(52,34)
# 脚 [4,12,4] uv(0,22): front(4,26)-(8,38)
HEAD_FRONT = (8, 8, 16, 18)
BODY_FRONT = (22, 26, 30, 38)

# 頭 [8,10,8] uv(0,0) の6面 (top, bottom, right, front, left, back)
HEAD_FACES = ((8, 0, 16, 8), (16, 0, 24, 8), (0, 8, 8, 18),
              (8, 8, 16, 18), (16, 8, 24, 18), (24, 8, 32, 18))
# 鼻 [2,4,2] uv(24,0) の6面
NOSE_FACES = ((26, 0, 28, 2), (28, 0, 30, 2), (24, 2, 26, 6),
              (26, 2, 28, 6), (28, 2, 30, 6), (30, 2, 32, 6))
# かぶり物レイヤ [8,10,8] uv(32,0) の6面 (front は顔を覆うので原則透明)
HELMET_FACES = ((40, 0, 48, 8), (48, 0, 56, 8), (32, 8, 40, 18),
                (40, 8, 48, 18), (48, 8, 56, 18), (56, 8, 64, 18))
# つば [16,16,1] uv(30,47) の6面
BRIM_FACES = ((31, 47, 47, 48), (47, 47, 63, 48), (30, 48, 31, 64),
              (31, 48, 47, 64), (47, 48, 48, 64), (48, 48, 64, 64))
# ローブ [8,18,6] uv(0,38) の6面
ROBE_FACES = ((6, 38, 14, 44), (14, 38, 22, 44), (0, 44, 6, 62),
              (6, 44, 14, 62), (14, 44, 20, 62), (20, 44, 26, 62))
# 組んだ腕 [8,4,4] uv(40,38) の6面
ARMSX_FACES = ((44, 38, 52, 42), (52, 38, 60, 42), (40, 42, 44, 46),
               (44, 42, 52, 46), (52, 42, 56, 46), (56, 42, 64, 46))
# 横の腕 [4,8,4] uv(44,22) の6面
ARM_FACES = ((48, 22, 52, 26), (52, 22, 56, 26), (44, 26, 48, 34),
             (48, 26, 52, 34), (52, 26, 56, 34), (56, 26, 60, 34))
# 脚 [4,12,4] uv(0,22) の6面
LEG_FACES = ((4, 22, 8, 26), (8, 22, 12, 26), (0, 26, 4, 38),
             (4, 26, 8, 38), (8, 26, 12, 38), (12, 26, 16, 38))

RESIDENTS = [
    # key, 表示名, 肌, ローブ, 前掛け/差し色, 袖, 裾, 頭の処理, 顔の個体差
    dict(key="aoi", skin=(196, 148, 104), robe=(233, 222, 196), apron=(88, 122, 58),
         sleeve=(233, 222, 196), skirt=(206, 190, 156), head="strawhat", face="blush"),
    dict(key="tetsuya", skin=(178, 128, 88), robe=(92, 70, 52), apron=(46, 36, 30),
         sleeve=(92, 70, 52), skirt=(70, 54, 40), head="headband", face="soot"),
    dict(key="shiori", skin=(206, 160, 118), robe=(238, 233, 218), apron=(62, 110, 108),
         sleeve=(238, 233, 218), skirt=(214, 208, 190), head="hair_dark", face="glasses"),
    dict(key="kaito", skin=(188, 138, 96), robe=(70, 108, 138), apron=(44, 74, 96),
         sleeve=(70, 108, 138), skirt=(54, 84, 108), head="cap", face="none"),
    dict(key="megu", skin=(204, 158, 116), robe=(240, 232, 214), apron=(196, 130, 140),
         sleeve=(240, 232, 214), skirt=(216, 200, 172), head="hair_light", face="blush2"),
    dict(key="souta", skin=(192, 144, 102), robe=(88, 56, 112), apron=(216, 164, 62),
         sleeve=(88, 56, 112), skirt=(66, 42, 86), head="hood", face="none"),
    dict(key="ritsu", skin=(198, 150, 106), robe=(172, 140, 94), apron=(96, 72, 46),
         sleeve=(172, 140, 94), skirt=(146, 116, 76), head="hair_grey", face="monocle"),
    dict(key="daichi", skin=(184, 132, 92), robe=(128, 118, 106), apron=(110, 106, 98),
         sleeve=(128, 118, 106), skirt=(102, 94, 84), head="hair_short", face="dust"),
]


def draw_resident(spec):
    rng = random.Random(spec["key"])
    # 土台は透明。使用しない面 (かぶり物レイヤ・つば等) が不透明だと
    # 実ジオメトリ側で頭や体を覆ってしまうため、面ごとに明示して塗る。
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    skin = spec["skin"]
    # 頭 [8,10,8]: 全面を肌
    for box in HEAD_FACES:
        fill_noise(img, box, skin, rng, 6)
    # 鼻 [2,4,2]: 肌を少し落とす
    nose = tuple(max(0, c - 10) for c in skin)
    for box in NOSE_FACES:
        fill_noise(img, box, nose, rng, 6)
    # 体1 [8,12,6] uv(16,20): ローブ
    fill_noise(img, (16, 20, 44, 38), spec["robe"], rng, 6)
    # 前掛け (前面 22,26)-(30,38)
    fill_noise(img, (23, 27, 29, 38), spec["apron"], rng, 6)
    # ベルト帯
    rect(img, (16, 31, 44, 33), tuple(max(0, c - 42) for c in spec["robe"]))
    # ローブ [8,18,6] uv(0,38): 裾色 + 下端の影
    for box in ROBE_FACES:
        fill_noise(img, box, spec["skirt"], rng, 6)
    rect(img, (0, 60, 26, 62), tuple(max(0, c - 42) for c in spec["skirt"]))
    # 組んだ腕 [8,4,4] uv(40,38): 袖 + 前面中央下に手
    for box in ARMSX_FACES:
        fill_noise(img, box, spec["sleeve"], rng, 6)
    fill_noise(img, (46, 44, 50, 46), skin, rng, 6)
    # 横の腕 [4,8,4] uv(44,22): 袖 + 下端は手
    for box in ARM_FACES:
        fill_noise(img, box, spec["sleeve"], rng, 6)
    fill_noise(img, (44, 32, 60, 34), skin, rng, 6)
    # 脚 [4,12,4] uv(0,22): ズボン (裾色を落とす) + 靴
    pants = tuple(max(0, c - 30) for c in spec["skirt"])
    for box in LEG_FACES:
        fill_noise(img, box, pants, rng, 6)
    rect(img, (0, 36, 16, 38), (74, 56, 40))
    # 顔: 眉 (一文字) と目。前面は (8,8)-(16,18) (8x10) に合わせた位置
    rect(img, (9, 12, 15, 13), (96, 66, 40))
    for ex in (10, 13):
        rect(img, (ex, 13, ex + 1, 15), (38, 62, 34))
    head = spec["head"]
    if head == "strawhat":
        straw = (216, 178, 92)
        for box in ((8, 0, 16, 8), (0, 8, 8, 11), (8, 8, 16, 11),
                    (16, 8, 24, 11), (24, 8, 32, 11)):
            fill_noise(img, box, straw, rng, 8)
        rect(img, (0, 10, 32, 11), (190, 152, 70))
        # つばは brim ボーンの面へ (前面・上面・背面を麦色、下面は影色)
        for box in BRIM_FACES:
            fill_noise(img, box, straw, rng, 8)
        fill_noise(img, (47, 47, 63, 48), (190, 152, 70), rng, 8)
    elif head == "headband":
        for box in ((8, 0, 16, 8), (0, 8, 8, 10), (8, 8, 16, 10),
                    (16, 8, 24, 10), (24, 8, 32, 10)):
            fill_noise(img, box, (70, 50, 36), rng, 6)
        for box in ((0, 10, 8, 12), (8, 10, 16, 12), (16, 10, 24, 12),
                    (24, 10, 32, 12)):
            rect(img, box, (163, 51, 39))
    elif head == "cap":
        capc = (74, 96, 110)
        for box in ((8, 0, 16, 8), (0, 8, 8, 10), (8, 8, 16, 10),
                    (16, 8, 24, 10), (24, 8, 32, 10)):
            fill_noise(img, box, capc, rng, 6)
        rect(img, (8, 10, 16, 11), tuple(max(0, c - 18) for c in capc))
    elif head == "hood":
        # かぶり物レイヤの側面・背面・上面だけローブ色 (前面は透明で顔を出す)
        for box in ((40, 0, 48, 8), (48, 0, 56, 8), (32, 8, 40, 18),
                    (48, 8, 56, 18), (56, 8, 64, 18)):
            fill_noise(img, box, spec["robe"], rng, 6)
        fill_noise(img, (8, 8, 16, 10), tuple(max(0, c - 42) for c in spec["robe"]), rng, 6)
    elif head.startswith("hair"):
        colors = {"hair_dark": (74, 52, 34), "hair_light": (168, 128, 82),
                  "hair_grey": (140, 128, 112), "hair_short": (66, 48, 34)}
        c = colors[head]
        for box in ((8, 0, 16, 8), (0, 8, 8, 11), (8, 8, 16, 11),
                    (16, 8, 24, 11), (24, 8, 32, 14)):
            fill_noise(img, box, c, rng, 6)
        if head != "hair_short":
            fill_noise(img, (5, 11, 8, 18), c, rng, 6)    # 右面の前際
            fill_noise(img, (16, 11, 19, 18), c, rng, 6)  # 左面の前際
    face = spec["face"]
    if face in ("blush", "blush2"):
        for bx in (8, 14):
            rect(img, (bx, 14, bx + 1, 15), (214, 130, 110))
    elif face == "soot":
        for (sx, sy) in ((9, 15), (14, 10), (15, 14)):
            rect(img, (sx, sy, sx + 1, sy + 1), (52, 44, 40))
    elif face == "glasses":
        d = ImageDraw.Draw(img)
        d.rectangle([9, 12, 11, 15], outline=(30, 30, 30, 255))
        d.rectangle([12, 12, 14, 15], outline=(30, 30, 30, 255))
        rect(img, (11, 13, 12, 14), (30, 30, 30))
    elif face == "monocle":
        d = ImageDraw.Draw(img)
        d.rectangle([12, 12, 14, 15], outline=(216, 164, 62, 255))
        rect(img, (13, 15, 14, 17), (216, 164, 62))
    elif face == "dust":
        for (sx, sy) in ((8, 14), (15, 15), (9, 10)):
            rect(img, (sx, sy, sx + 1, sy + 1), (168, 160, 148))
    out = ROOT / "residents/textures/entity/residents" / f"{spec['key']}.png"
    img.save(out)
    return out


# ---------------------------------------------------------------- yodomi hound
# 自作ジオメトリと対になる UV 配置 (64x32)。generate_geometry() と一致させること。
HOUND_UV = {  # name: (u, v, w, h, d)  box サイズ
    "head": (0, 0, 6, 6, 7),
    "body": (0, 13, 6, 7, 12),
    "mane": (37, 0, 7, 6, 5),
    "muzzle": (37, 12, 3, 3, 4),
    "leg": (52, 12, 2, 8, 2),
    "ear1": (37, 20, 2, 2, 1),
    "ear2": (44, 20, 2, 2, 1),
    "spikes": (52, 23, 1, 3, 1),
    "tail": (44, 23, 2, 7, 2),
}
FUR = (74, 66, 86)        # 澱みの紫灰
FUR_DARK = (52, 46, 62)
FUR_BELLY = (96, 88, 108)
CRYSTAL = (148, 96, 214)  # 澱みの結晶 (棘)


def box_faces(u, v, w, h, d):
    """box UV の各面の矩形 (x0,y0,x1,y1) を返す"""
    return {
        "top": (u + d, v, u + d + w, v + d),
        "bottom": (u + d + w, v, u + d + w + w, v + d),
        "right": (u, v + d, u + d, v + d + h),
        "front": (u + d, v + d, u + d + w, v + d + h),
        "left": (u + d + w, v + d, u + d + w + d, v + d + h),
        "back": (u + d + w + d, v + d, u + d + w + d + w, v + d + h),
    }


def draw_hound():
    rng = random.Random("yodomi_hound")
    img = Image.new("RGBA", (64, 32), FUR + (255,))
    for name, (u, v, w, h, d) in HOUND_UV.items():
        faces = box_faces(u, v, w, h, d)
        base = CRYSTAL if name == "spikes" else FUR
        for fname, r in faces.items():
            c = base
            if fname == "bottom":
                c = FUR_BELLY if name in ("body", "mane") else tuple(max(0, x - 14) for x in base)
            if fname == "top" and name in ("body", "mane"):
                c = FUR_DARK
            fill_noise(img, r, c, rng, 7)
    # 頭の前面: 光る琥珀の目 + 澱みの亀裂
    f = box_faces(*HOUND_UV["head"][:2], *HOUND_UV["head"][2:])["front"]
    for ex in (f[0] + 1, f[0] + 4):
        rect(img, (ex, f[1] + 2, ex + 1, f[1] + 3), (255, 186, 64))
    rect(img, (f[0] + 2, f[1] + 4, f[0] + 4, f[1] + 5), (30, 24, 38))
    # 体の上面: 背骨に沿う澱みの筋
    t = box_faces(*HOUND_UV["body"][:2], *HOUND_UV["body"][2:])["top"]
    rect(img, (t[0] + 2, t[1], t[0] + 4, t[3]), (110, 74, 160))
    out = ROOT / "yodomi_hound/textures/entity/yodomi_hound.png"
    img.save(out)
    return out


def hound_geometry():
    def cube(origin, size, uv_key, rotation=None, pivot=None):
        u, v, w, h, d = HOUND_UV[uv_key]
        c = {"origin": origin, "size": size, "uv": [u, v]}
        if rotation:
            c["pivot"] = pivot
            c["rotation"] = rotation
        return c

    geo = {
        "format_version": "1.12.0",
        "minecraft:geometry": [{
            "description": {
                "identifier": "geometry.yodomi_hound",
                "texture_width": 64,
                "texture_height": 32,
                "visible_bounds_width": 3,
                "visible_bounds_height": 2.5,
                "visible_bounds_offset": [0, 0.75, 0],
            },
            "bones": [
                {"name": "root", "pivot": [0, 0, 0]},
                {"name": "body", "parent": "root", "pivot": [0, 8, 0], "cubes": [
                    cube([-3, 8, -7], [6, 7, 12], "body"),
                    cube([-3.5, 10, -8], [7, 6, 5], "mane"),
                    cube([-0.5, 15, -4], [1, 3, 1], "spikes"),
                    cube([-0.5, 15, -1], [1, 3, 1], "spikes"),
                    cube([-0.5, 15, 2], [1, 3, 1], "spikes"),
                ]},
                {"name": "head", "parent": "body", "pivot": [0, 13, -7], "cubes": [
                    cube([-3, 10, -14], [6, 6, 7], "head"),
                    cube([-1.5, 9, -18], [3, 3, 4], "muzzle"),
                    cube([-2.8, 16, -12], [2, 2, 1], "ear1"),
                    cube([0.8, 16, -12], [2, 2, 1], "ear2"),
                ]},
                {"name": "leg0", "parent": "root", "pivot": [-2, 8, -6], "cubes": [cube([-2.5, 0, -6], [2, 8, 2], "leg")]},
                {"name": "leg1", "parent": "root", "pivot": [2, 8, -6], "cubes": [cube([0.5, 0, -6], [2, 8, 2], "leg")]},
                {"name": "leg2", "parent": "root", "pivot": [-2, 8, 3], "cubes": [cube([-2.5, 0, 2.5], [2, 8, 2], "leg")]},
                {"name": "leg3", "parent": "root", "pivot": [2, 8, 3], "cubes": [cube([0.5, 0, 2.5], [2, 8, 2], "leg")]},
                {"name": "tail", "parent": "body", "pivot": [0, 12, 5], "cubes": [
                    cube([-1, 5, 5], [2, 7, 2], "tail", rotation=[-35, 0, 0], pivot=[0, 12, 5]),
                ]},
            ],
        }],
    }
    p = ROOT / "yodomi_hound/models/entity/yodomi_hound.geo.json"
    p.write_text(json.dumps(geo, indent=2), encoding="utf-8")
    return p


def hound_entity():
    ent = {
        "format_version": "1.10.0",
        "minecraft:client_entity": {
            "description": {
                "identifier": "autocity:yodomi_hound",
                "materials": {"default": "entity"},
                "textures": {"default": "textures/entity/yodomi_hound"},
                "geometry": {"default": "geometry.yodomi_hound"},
                "animations": {
                    "walk": "animation.wolf.walk",
                    "look_at_target": "animation.common.look_at_target",
                },
                "animation_controllers": [
                    {"general": "controller.animation.wolf.general"},
                    {"move": "controller.animation.wolf.move"},
                ],
                "render_controllers": ["controller.render.default"],
                "spawn_egg": {"base_color": "#4a4256", "overlay_color": "#945fd6"},
            }
        },
    }
    p = ROOT / "yodomi_hound/entity/yodomi_hound.entity.json"
    p.write_text(json.dumps(ent, indent=2), encoding="utf-8")
    return p


# ---------------------------------------------------------------- blocks
def block_base(rng, color, amt=7):
    img = Image.new("RGBA", (16, 16), color + (255,))
    px = img.load()
    for y in range(16):
        for x in range(16):
            px[x, y] = jitter(rng, color, amt) + (255,)
    return img


def draw_blocks():
    out_dir = ROOT / "blocks/textures/blocks"
    made = {}

    def save(name, img):
        p = out_dir / f"{name}.png"
        img.save(p)
        made[name] = p

    rng = random.Random("blocks")
    # 草の上面: 彩度を落とした深緑、斑入り
    img = block_base(rng, (94, 138, 62), 10)
    px = img.load()
    for _ in range(28):
        px[rng.randrange(16), rng.randrange(16)] = (74, 116, 48, 255)
    for _ in range(14):
        px[rng.randrange(16), rng.randrange(16)] = (116, 156, 76, 255)
    save("grass_block_top", img)
    # 土: 暖かい茶、柔らかい塊
    img = block_base(rng, (134, 96, 60), 9)
    px = img.load()
    for _ in range(16):
        x, y = rng.randrange(15), rng.randrange(15)
        for dx, dy in ((0, 0), (1, 0), (0, 1)):
            px[x + dx, y + dy] = (112, 78, 46, 255)
    save("dirt", img)
    # 草ブロック側面: 土 + 上部の草垂れ
    img = Image.open(out_dir / "dirt.png").copy() if (out_dir / "dirt.png").exists() else block_base(rng, (134, 96, 60), 9)
    d = ImageDraw.Draw(img)
    for x in range(16):
        depth = rng.choice((3, 3, 4, 4, 5))
        for y in range(depth):
            img.putpixel((x, y), jitter(rng, (94, 138, 62), 9) + (255,))
    save("grass_block_side", img)
    # 小道: 踏み固めた明るい土
    img = block_base(rng, (156, 124, 78), 6)
    px = img.load()
    for _ in range(12):
        px[rng.randrange(16), rng.randrange(16)] = (140, 108, 62, 255)
    save("dirt_path_top", img)
    # 砂: 淡い黄、細粒
    save("sand", block_base(rng, (216, 204, 152), 5))
    # 石: 青みの少ない中灰、節理は弱く
    img = block_base(rng, (126, 124, 120), 6)
    d = ImageDraw.Draw(img)
    d.line([2, 5, 8, 7, 13, 6], fill=(108, 106, 102, 255))
    d.line([4, 12, 9, 11], fill=(110, 108, 104, 255))
    save("stone", img)
    # 石レンガ: 大判レンガ、暖灰、目地は深く
    img = block_base(rng, (110, 106, 100), 4)
    px = img.load()
    mortar = (88, 84, 78)
    brick = (132, 128, 120)
    for row in range(4):
        y0 = row * 4
        off = 0 if row % 2 == 0 else 4
        for bx in (-4, 4, 12):
            x0 = bx + off
            for y in range(y0, y0 + 3):
                for x in range(max(0, x0), min(16, x0 + 7)):
                    px[x, y] = jitter(rng, brick, 6) + (255,)
        for x in range(16):
            px[x, y0 + 3] = jitter(rng, mortar, 4) + (255,)
    save("stone_bricks", img)
    # 丸石: 丸みのある石塊
    img = block_base(rng, (104, 102, 98), 5)
    px = img.load()
    for (cx, cy, r, c) in ((3, 3, 3, (140, 138, 132)), (10, 4, 4, (128, 126, 120)),
                           (5, 10, 4, (134, 132, 126)), (12, 11, 3, (142, 140, 134)),
                           (13, 13, 2, (120, 118, 112))):
        for y in range(16):
            for x in range(16):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    px[x, y] = jitter(rng, c, 6) + (255,)
    save("cobblestone", img)
    # 原木側面: 縦の樹皮、暖かい茶
    img = block_base(rng, (104, 82, 50), 6)
    px = img.load()
    for x in (1, 5, 9, 13):
        for y in range(16):
            px[x, y] = jitter(rng, (84, 64, 38), 5) + (255,)
    for x in (3, 11):
        for y in range(0, 16, 3):
            px[x, y] = jitter(rng, (122, 98, 62), 5) + (255,)
    save("oak_log_side", img)
    # 原木上面: 年輪
    img = block_base(rng, (176, 144, 92), 5)
    px = img.load()
    for y in range(16):
        for x in range(16):
            dist = max(abs(x - 7.5), abs(y - 7.5))
            if int(dist) % 2 == 0:
                px[x, y] = jitter(rng, (156, 124, 74), 5) + (255,)
            if x in (0, 15) or y in (0, 15):
                px[x, y] = jitter(rng, (104, 82, 50), 5) + (255,)
    save("oak_log_top", img)
    # 板材 (オーク): 横板4段、蜂蜜色
    img = block_base(rng, (162, 126, 72), 6)
    px = img.load()
    for y in (3, 7, 11, 15):
        for x in range(16):
            px[x, y] = (128, 96, 52, 255)
    for (nx, ny) in ((2, 1), (13, 5), (5, 9), (11, 13)):
        px[nx, ny] = (110, 82, 44, 255)
    save("oak_planks", img)
    # トウヒ板材: 屋根材。暗い焦げ茶
    img = block_base(rng, (94, 70, 44), 6)
    px = img.load()
    for y in (3, 7, 11, 15):
        for x in range(16):
            px[x, y] = (70, 52, 32, 255)
    save("spruce_planks", img)
    # トウヒ原木側面
    img = block_base(rng, (74, 56, 36), 6)
    px = img.load()
    for x in (2, 7, 12):
        for y in range(16):
            px[x, y] = jitter(rng, (56, 42, 26), 5) + (255,)
    save("spruce_log_side", img)
    # 水 (静止画1フレーム試作): 深い青、弱い流れ筋。本組み込みでは flipbook 化する
    img = block_base(rng, (58, 104, 168), 5)
    px = img.load()
    for y in (3, 9, 13):
        for x in range(2, 14, 3):
            px[x, y] = (86, 132, 196, 255)
    save("water_still", img)
    return made


def terrain_json(names):
    data = {
        "resource_pack_name": "autocity_visual_proto",
        "texture_name": "atlas.terrain",
        "padding": 8,
        "num_mip_levels": 4,
        "texture_data": {n: {"textures": f"textures/blocks/{n}"} for n in names},
    }
    p = ROOT / "blocks/terrain_texture.json"
    p.write_text(json.dumps(data, indent=2), encoding="utf-8")
    blocks = {
        "_comment": "組み込み時に resource_pack/blocks.json へマージする断片 (試作)",
        "format_version": [1, 1, 0],
        "minecraft:grass_block": {"textures": {"up": "grass_block_top", "down": "dirt", "side": "grass_block_side"}},
        "minecraft:dirt": {"textures": "dirt"},
        "minecraft:dirt_path": {"textures": {"up": "dirt_path_top", "down": "dirt", "side": "grass_block_side"}},
        "minecraft:sand": {"textures": "sand"},
        "minecraft:stone": {"textures": "stone"},
        "minecraft:stone_bricks": {"textures": "stone_bricks"},
        "minecraft:cobblestone": {"textures": "cobblestone"},
        "minecraft:oak_log": {"textures": {"up": "oak_log_top", "down": "oak_log_top", "side": "oak_log_side"}},
        "minecraft:oak_planks": {"textures": "oak_planks"},
        "minecraft:spruce_planks": {"textures": "spruce_planks"},
        "minecraft:spruce_log": {"textures": {"up": "oak_log_top", "down": "oak_log_top", "side": "spruce_log_side"}},
    }
    q = ROOT / "blocks/blocks_fragment.json"
    q.write_text(json.dumps(blocks, indent=2, ensure_ascii=False), encoding="utf-8")
    return p


def main():
    for spec in RESIDENTS:
        print("resident:", draw_resident(spec).name)
    print("hound tex:", draw_hound().name)
    print("hound geo:", hound_geometry().name)
    print("hound ent:", hound_entity().name)
    made = draw_blocks()
    print("blocks:", len(made), sorted(made))
    print("terrain:", terrain_json(sorted(made)).name)


if __name__ == "__main__":
    main()

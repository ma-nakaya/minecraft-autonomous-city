#!/usr/bin/env python3
"""種族NPC 3体 生成器 (検証用ワールド向け)。

STORY_BIBLE §1.5 / §5.12 の種族設計に基づく:
  - リザードマン「ザハル」: カゼワタリの隊商。長い吻と尾、鱗、隊商の装い。
  - ダークエルフ「エルナ」: シズミヤ跡/ユキミの記録係。長身・長い耳・暗い肌。
    悪の種族ではない (設計どおり、記号的な悪役表現はしない)。
  - ドワーフ「バルグ」: スミオカ/ヒバナの工匠。低身長・がっしり・髭。

出力 (visual/prototypes/races/ 以下):
  models/entity/<name>.geo.json
  textures/entity/<name>.png   (64x64 RGBA, PIL書き出し = 既存診断パックと同一形式)
  entity/<name>.entity.json    (クライアント定義)
  entity/<name>.bp.json        (サーバー定義の控え)

ジオメトリはバニラ生物の流用ではなく各種族の特徴を骨格から作る。
UV はこの生成器で定義する実ジオメトリの面配置そのものから取る。
"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 64, 64


class Tex:
    def __init__(self):
        self.img = Image.new("RGBA", (TEX_W, TEX_H), (0, 0, 0, 0))
        self.px = self.img.load()

    def rect(self, u, v, w, h, color):
        for y in range(v, v + h):
            for x in range(u, u + w):
                if 0 <= x < TEX_W and 0 <= y < TEX_H:
                    self.px[x, y] = color

    def dot(self, u, v, color):
        if 0 <= u < TEX_W and 0 <= v < TEX_H:
            self.px[u, v] = color


def faces(uv, size):
    u0, v0 = uv
    w, h, d = size
    return {
        "up":    (u0 + d,         v0,         w, d),
        "down":  (u0 + d + w,     v0,         w, d),
        "west":  (u0,             v0 + d,     d, h),
        "north": (u0 + d,         v0 + d,     w, h),
        "east":  (u0 + d + w,     v0 + d,     d, h),
        "south": (u0 + d + w + d, v0 + d,     w, h),
    }


def paint_all(tex, uv, size, color):
    for r in faces(uv, size).values():
        tex.rect(*r, color)


def check_uv(uv, size):
    u, v = uv
    w, h, d = size
    assert u + 2 * (d + w) <= TEX_W, f"uv width overflow {uv} {size}"
    assert v + d + h <= TEX_H, f"uv height overflow {uv} {size}"


def cube(origin, size, uv, pivot=None, rotation=None):
    check_uv(uv, size)
    c = {"origin": origin, "size": size, "uv": uv}
    if pivot is not None:
        c["pivot"] = pivot
    if rotation is not None:
        c["rotation"] = rotation
    return c


def bone(name, parent, pivot, cubes=None, rotation=None):
    b = {"name": name, "pivot": pivot}
    if parent:
        b["parent"] = parent
    if rotation is not None:
        b["rotation"] = rotation
    if cubes:
        b["cubes"] = cubes
    return b


def geo(identifier, bones, vbw, vbh, vbo):
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": identifier,
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": vbw,
                    "visible_bounds_height": vbh,
                    "visible_bounds_offset": vbo,
                },
                "bones": bones,
            }
        ],
    }


def scale_dots(tex, rect_, base_colors, step=3):
    """鱗模様: 面内に交互のドットを打つ。"""
    u, v, w, h = rect_
    for yy in range(h):
        for xx in range(w):
            if (xx + (yy % 2) * 2) % step == 0 and (yy % 2 == 0):
                tex.dot(u + xx, v + yy, base_colors[(xx // step) % len(base_colors)])


# =====================================================================
# リザードマン「ザハル」 (カゼワタリ隊商)
# =====================================================================
LZ = {
    "scale":   (86, 120, 58, 255),
    "scale_d": (60, 90, 42, 255),
    "scale_l": (110, 146, 74, 255),
    "belly":   (198, 180, 122, 255),
    "snout":   (140, 158, 92, 255),
    "crest":   (206, 112, 52, 255),
    "eye":     (24, 20, 10, 255),
    "eye_gl":  (240, 200, 90, 255),
    "cloth":   (156, 74, 46, 255),   # 隊商の差し色 (錆赤)
    "cloth_d": (120, 56, 36, 255),
    "pants":   (104, 82, 56, 255),
    "belt":    (70, 50, 30, 255),
    "brass":   (206, 164, 74, 255),
}


def lizard_texture():
    t = Tex()
    P = LZ
    # 頭 [8,8,8] uv(0,0)
    uv, size = (0, 0), (8, 8, 8)
    paint_all(t, uv, size, P["scale"])
    f = faces(uv, size)
    t.rect(*f["up"], P["scale_d"])
    for s in ("west", "east", "south"):
        scale_dots(t, f[s], [P["scale_d"]])
    u, v, w, h = f["north"]  # 顔: 目 (正面の両側・上寄り)
    t.rect(u + 1, v + 2, 1, 2, P["eye_gl"])
    t.rect(u + w - 2, v + 2, 1, 2, P["eye_gl"])
    t.dot(u + 1, v + 3, P["eye"])
    t.dot(u + w - 2, v + 3, P["eye"])
    # 吻 [5,3,6] uv(34,0): 明るい緑、鼻孔と口
    uv, size = (34, 0), (5, 3, 6)
    paint_all(t, uv, size, P["snout"])
    f = faces(uv, size)
    u, v, w, h = f["north"]
    t.dot(u + 1, v, P["eye"])
    t.dot(u + w - 2, v, P["eye"])
    t.rect(u, v + h - 1, w, 1, P["scale_d"])
    t.rect(*f["up"], P["snout"])
    t.dot(u, v, P["eye"])
    # 背びれ状の鶏冠 [1,3,6] uv(34,10)
    paint_all(t, (34, 10), (1, 3, 6), P["crest"])
    # 胴 [9,11,5] uv(0,17): 背は濃く鱗、腹は生成りの腹板、腰に帯と真鍮の留め
    uv, size = (0, 17), (9, 11, 5)
    paint_all(t, uv, size, P["scale"])
    f = faces(uv, size)
    t.rect(*f["south"], P["scale_d"])
    scale_dots(t, f["south"], [P["scale_d"]])
    for s in ("west", "east"):
        scale_dots(t, f[s], [P["scale_d"]])
    u, v, w, h = f["north"]
    t.rect(u + 2, v, 5, h - 2, P["belly"])            # 腹板
    for i in range(1, h - 2):                          # 腹板の横縞
        if i % 3 == 0:
            t.rect(u + 2, v + i, 5, 1, P["snout"])
    t.rect(u, v, w, 3, P["cloth"])                     # 肩から胸の隊商布
    t.rect(u, v + h - 2, w, 2, P["belt"])              # 帯
    t.rect(u + 4, v + h - 2, 2, 2, P["brass"])         # 留め金
    for s in ("west", "east"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 2, w, 2, P["belt"])
    # 腕 [3,11,3] uv(30,17): 緑の腕、下部は布の腕巻き
    uv, size = (30, 17), (3, 11, 3)
    paint_all(t, uv, size, P["scale"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 5, w, 3, P["cloth"])
        t.rect(u, v + h - 2, w, 2, P["scale_l"])
    # 脚 [4,11,4] uv(0,34): ズボン + 裸足の緑
    uv, size = (0, 34), (4, 11, 4)
    paint_all(t, uv, size, P["pants"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 3, w, 3, P["scale"])
    # 尾1 [3,3,9] uv(18,34) / 尾2 [2,2,8] uv(44,34)
    paint_all(t, (18, 34), (3, 3, 9), P["scale"])
    f = faces((18, 34), (3, 3, 9))
    t.rect(*f["up"], P["scale_d"])
    t.rect(*f["down"], P["belly"])
    paint_all(t, (44, 34), (2, 2, 8), P["scale"])
    f = faces((44, 34), (2, 2, 8))
    t.rect(*f["up"], P["scale_d"])
    t.rect(*f["down"], P["belly"])
    return t.img


def lizard_geo():
    bones = [
        bone("root", None, [0, 0, 0]),
        bone("body", "root", [0, 11, 0], [
            cube([-4.5, 11, -2.5], [9, 11, 5], [0, 17]),
        ]),
        bone("head", "body", [0, 22, 0], [
            cube([-4, 22, -4], [8, 8, 8], [0, 0]),
            cube([-2.5, 23, -10], [5, 3, 6], [34, 0]),
            cube([-0.5, 29, -3], [1, 3, 6], [34, 10]),
        ]),
        bone("arm_l", "body", [-5.5, 21, 0], [
            cube([-7.5, 11, -1.5], [3, 11, 3], [30, 17]),
        ]),
        bone("arm_r", "body", [5.5, 21, 0], [
            cube([4.5, 11, -1.5], [3, 11, 3], [30, 17]),
        ]),
        bone("leg_l", "root", [-2, 11, 0], [
            cube([-4, 0, -2], [4, 11, 4], [0, 34]),
        ]),
        bone("leg_r", "root", [2, 11, 0], [
            cube([0, 0, -2], [4, 11, 4], [0, 34]),
        ]),
        bone("tail1", "body", [0, 13, 2.5], [
            cube([-1.5, 11.5, 2], [3, 3, 9], [18, 34]),
        ], rotation=[18, 0, 0]),
        bone("tail2", "tail1", [0, 12.5, 10.8], [
            cube([-1, 11.3, 10.5], [2, 2, 8], [44, 34]),
        ], rotation=[10, 0, 0]),
    ]
    return geo("geometry.autocity_diag.lizardman", bones, 3.0, 2.6, [0, 1.0, 0])


# =====================================================================
# ダークエルフ「エルナ」 (記録係)
# =====================================================================
DE = {
    "skin":    (96, 78, 102, 255),
    "skin_d":  (78, 62, 86, 255),
    "hair":    (208, 206, 222, 255),
    "hair_d":  (168, 166, 188, 255),
    "eye":     (206, 192, 235, 255),
    "eye_d":   (40, 32, 52, 255),
    "robe":    (54, 52, 96, 255),
    "robe_d":  (40, 38, 74, 255),
    "trim":    (178, 182, 205, 255),
    "accent":  (74, 128, 128, 255),
    "boot":    (44, 40, 58, 255),
}


def darkelf_texture():
    t = Tex()
    P = DE
    # 頭 [8,9,8] uv(0,0): 肌、髪は上と横の上部
    uv, size = (0, 0), (8, 9, 8)
    paint_all(t, uv, size, P["skin"])
    f = faces(uv, size)
    t.rect(*f["up"], P["hair"])
    for s in ("west", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v, w, 4, P["hair"])
        t.rect(u, v + 4, w, 1, P["hair_d"])
    u, v, w, h = f["north"]
    t.rect(u, v, w, 2, P["hair"])                      # 前髪
    t.rect(u + 1, v + 4, 1, 2, P["eye"])                # 目: 淡い銀紫
    t.rect(u + w - 2, v + 4, 1, 2, P["eye"])
    t.dot(u + 1, v + 5, P["eye_d"])
    t.dot(u + w - 2, v + 5, P["eye_d"])
    # 後ろ髪 [8,12,2] uv(34,0)
    uv, size = (34, 0), (8, 12, 2)
    paint_all(t, uv, size, P["hair"])
    f = faces(uv, size)
    u, v, w, h = f["south"]
    for i in range(0, w, 2):
        t.rect(u + i, v, 1, h, P["hair_d"])
    # 耳 [1,6,2] uv(56,0): 肌、先端は少し濃く
    uv, size = (56, 0), (1, 6, 2)
    paint_all(t, uv, size, P["skin"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v, w, 1, P["skin_d"])
    # 胴 [7,11,4] uv(0,18): 深い藍のローブ、銀の縁取り、封蝋色の差し色
    uv, size = (0, 18), (7, 11, 4)
    paint_all(t, uv, size, P["robe"])
    f = faces(uv, size)
    u, v, w, h = f["north"]
    t.rect(u + 3, v, 1, h, P["trim"])                   # 前立ての銀線
    t.rect(u, v + 3, w, 1, P["robe_d"])
    t.rect(u + 2, v + 6, 3, 2, P["accent"])             # 記録係の印 (青緑)
    t.rect(u, v + h - 2, w, 2, P["robe_d"])
    for s in ("west", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 2, w, 2, P["robe_d"])
    # 裾 [8,6,5] uv(24,18)
    uv, size = (24, 18), (8, 6, 5)
    paint_all(t, uv, size, P["robe_d"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 1, w, 1, P["trim"])
    # 腕 [3,11,3] uv(0,34): 袖はローブ色、手は肌
    uv, size = (0, 34), (3, 11, 3)
    paint_all(t, uv, size, P["robe"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 3, w, 3, P["skin"])
    # 脚 [4,13,4] uv(14,34): ローブ下の脚、足元はブーツ
    uv, size = (14, 34), (4, 13, 4)
    paint_all(t, uv, size, P["robe_d"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 4, w, 4, P["boot"])
    return t.img


def darkelf_geo():
    bones = [
        bone("root", None, [0, 0, 0]),
        bone("body", "root", [0, 13, 0], [
            cube([-3.5, 13, -2], [7, 11, 4], [0, 18]),
            cube([-4, 8, -2.5], [8, 6, 5], [24, 18]),
        ]),
        bone("head", "body", [0, 24, 0], [
            cube([-4, 24, -4], [8, 9, 8], [0, 0]),
            cube([-4, 21.5, 3], [8, 12, 2], [34, 0]),
        ]),
        bone("ear_l", "head", [4, 29, 0], [
            cube([3.5, 29, -1], [1, 6, 2], [56, 0]),
        ], rotation=[0, 0, -22]),
        bone("ear_r", "head", [-4, 29, 0], [
            cube([-4.5, 29, -1], [1, 6, 2], [56, 0]),
        ], rotation=[0, 0, 22]),
        bone("arm_l", "body", [-4.5, 23, 0], [
            cube([-6, 13, -1.5], [3, 11, 3], [0, 34]),
        ]),
        bone("arm_r", "body", [4.5, 23, 0], [
            cube([3, 13, -1.5], [3, 11, 3], [0, 34]),
        ]),
        bone("leg_l", "root", [-2, 13, 0], [
            cube([-4, 0, -2], [4, 13, 4], [14, 34]),
        ]),
        bone("leg_r", "root", [2, 13, 0], [
            cube([0, 0, -2], [4, 13, 4], [14, 34]),
        ]),
    ]
    return geo("geometry.autocity_diag.darkelf", bones, 3.0, 2.8, [0, 1.1, 0])


# =====================================================================
# ドワーフ「バルグ」 (工匠)
# =====================================================================
DW = {
    "skin":    (200, 152, 112, 255),
    "skin_d":  (172, 126, 88, 255),
    "beard":   (156, 84, 42, 255),
    "beard_d": (122, 62, 30, 255),
    "eye":     (30, 24, 18, 255),
    "tunic":   (122, 86, 52, 255),
    "apron":   (92, 90, 96, 255),
    "apron_d": (70, 68, 74, 255),
    "belt":    (58, 40, 24, 255),
    "brass":   (212, 172, 74, 255),
    "pants":   (84, 74, 66, 255),
    "boot":    (52, 40, 30, 255),
    "strap":   (140, 100, 58, 255),
}


def dwarf_texture():
    t = Tex()
    P = DW
    # 頭 [9,8,9] uv(0,0): 肌、頭頂と横は髭と同系の髪、下部は髭へつなぐ
    uv, size = (0, 0), (9, 8, 9)
    paint_all(t, uv, size, P["skin"])
    f = faces(uv, size)
    t.rect(*f["up"], P["beard"])
    for s in ("west", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v, w, 3, P["beard"])
        t.rect(u, v + h - 3, w, 3, P["beard_d"])
    u, v, w, h = f["north"]
    t.rect(u, v, w, 2, P["beard"])                      # 前髪
    t.rect(u + 1, v + 3, 2, 1, P["beard_d"])            # 太い眉
    t.rect(u + w - 3, v + 3, 2, 1, P["beard_d"])
    t.rect(u + 1, v + 4, 1, 1, P["eye"])
    t.rect(u + w - 2, v + 4, 1, 1, P["eye"])
    t.rect(u, v + h - 3, w, 3, P["beard"])              # 口元から髭へ
    # 髭 [8,7,2] uv(38,0): 銅色、編み目と真鍮の留め
    uv, size = (38, 0), (8, 7, 2)
    paint_all(t, uv, size, P["beard"])
    f = faces(uv, size)
    u, v, w, h = f["north"]
    for i in range(0, w, 2):
        t.rect(u + i, v, 1, h, P["beard_d"])
    t.rect(u + 1, v + 3, 1, 1, P["brass"])
    t.rect(u + w - 2, v + 3, 1, 1, P["brass"])
    t.rect(u + 3, v + h - 2, 2, 1, P["brass"])
    # 鼻 [2,2,2] uv(38,10)
    paint_all(t, (38, 10), (2, 2, 2), P["skin_d"])
    # 胴 [10,10,6] uv(0,18): 革の上着、前面は鍛冶エプロン、帯と真鍮バックル
    uv, size = (0, 18), (10, 10, 6)
    paint_all(t, uv, size, P["tunic"])
    f = faces(uv, size)
    u, v, w, h = f["north"]
    t.rect(u + 2, v + 3, 6, 7, P["apron"])
    t.rect(u + 2, v + 3, 6, 1, P["apron_d"])
    t.rect(u + 4, v, 2, 3, P["strap"])                  # エプロンの肩紐
    t.rect(u, v + h - 3, w, 2, P["belt"])
    t.rect(u + 4, v + h - 3, 2, 2, P["brass"])
    for s in ("west", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 3, w, 2, P["belt"])
    # 腕 [4,9,4] uv(34,18): 太い腕、袖口から肌の前腕
    uv, size = (34, 18), (4, 9, 4)
    paint_all(t, uv, size, P["tunic"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 4, w, 4, P["skin"])
    # 脚 [5,6,5] uv(0,35): ズボンとブーツ
    uv, size = (0, 35), (5, 6, 5)
    paint_all(t, uv, size, P["pants"])
    f = faces(uv, size)
    for s in ("west", "north", "east", "south"):
        u, v, w, h = f[s]
        t.rect(u, v + h - 3, w, 3, P["boot"])
    return t.img


def dwarf_geo():
    bones = [
        bone("root", None, [0, 0, 0]),
        bone("body", "root", [0, 6, 0], [
            cube([-5, 6, -3], [10, 10, 6], [0, 18]),
        ]),
        bone("head", "body", [0, 16, 0], [
            cube([-4.5, 16, -4.5], [9, 8, 9], [0, 0]),
            cube([-1, 18.5, -5.5], [2, 2, 2], [38, 10]),
        ]),
        bone("beard", "head", [0, 17, -4], [
            cube([-4, 10.5, -5.5], [8, 7, 2], [38, 0]),
        ]),
        bone("arm_l", "body", [-6, 15, 0], [
            cube([-8, 6, -2], [4, 9, 4], [34, 18]),
        ]),
        bone("arm_r", "body", [6, 15, 0], [
            cube([4, 6, -2], [4, 9, 4], [34, 18]),
        ]),
        bone("leg_l", "root", [-2.5, 6, 0], [
            cube([-5, 0, -2.5], [5, 6, 5], [0, 35]),
        ]),
        bone("leg_r", "root", [2.5, 6, 0], [
            cube([0, 0, -2.5], [5, 6, 5], [0, 35]),
        ]),
    ]
    return geo("geometry.autocity_diag.dwarf", bones, 3.0, 2.2, [0, 0.8, 0])


RACES = [
    ("lizardman", lizard_geo, lizard_texture, "#5A783A", "#CE6E34"),
    ("darkelf", darkelf_geo, darkelf_texture, "#60506A", "#D0CEDE"),
    ("dwarf", dwarf_geo, dwarf_texture, "#C89870", "#9C542A"),
]


def client_entity(name, egg_base, egg_overlay):
    return {
        "format_version": "1.10.0",
        "minecraft:client_entity": {
            "description": {
                "identifier": f"autocity_diag:{name}",
                "materials": {"default": "entity_alphatest"},
                "textures": {"default": f"textures/entity/{name}"},
                "geometry": {"default": f"geometry.autocity_diag.{name}"},
                "animations": {
                    "idle": f"animation.autocity_diag.{name}.idle",
                    "walk": f"animation.autocity_diag.{name}.walk",
                    "general": f"controller.animation.autocity_diag.{name}",
                },
                "scripts": {"animate": ["general"]},
                "render_controllers": ["controller.render.autocity_diag.direct"],
                "spawn_egg": {"base_color": egg_base, "overlay_color": egg_overlay},
            }
        },
    }


def main():
    for sub in ("models/entity", "textures/entity", "entity"):
        os.makedirs(os.path.join(HERE, sub), exist_ok=True)
    for name, geo_fn, tex_fn, egg_b, egg_o in RACES:
        with open(os.path.join(HERE, "models", "entity", f"{name}.geo.json"), "w") as f:
            json.dump(geo_fn(), f, indent=1)
        tex_fn().save(os.path.join(HERE, "textures", "entity", f"{name}.png"))
        with open(os.path.join(HERE, "entity", f"{name}.entity.json"), "w") as f:
            json.dump(client_entity(name, egg_b, egg_o), f, indent=1)
        print(f"wrote {name}: geometry + texture + client entity")


if __name__ == "__main__":
    main()

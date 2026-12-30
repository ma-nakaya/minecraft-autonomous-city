#!/usr/bin/env python3
"""花角シカ「はなづの」生成器。

STORY_BIBLE §5.10 / VISUAL_DESIGN §3 の魔獣「花角シカ はなづの」を、
バニラ生物の流用・変形ではない完全新規ジオメトリで起こす。
角は太く枝分かれし、花と蔓を絡ませる。角の花が土地（芽の柱）の状態表現。

出力:
  models/entity/hanazuno.geo.json   (Blockbench 形式 = Bedrock geo)
  textures/entity/hanazuno.png      (128x64, RGBA, 非インターレース)
  entity/hanazuno.entity.json       (クライアント定義)
  entity/hanazuno.bp.json           (サーバー定義の控え)

PNG は既存パックと同一の書き出し (IHDR/IDAT/IEND, color type 6, bit depth 8)。
"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 128, 64

# ---- パレット (VISUAL_DESIGN §0/§3: 茶 + 花の季節色) ----
BODY = (138, 104, 68, 255)       # 茶
BODY_DARK = (122, 90, 56, 255)   # 背の濃茶
BELLY = (201, 174, 126, 255)     # 腹・喉の生成り
RUMP = (217, 196, 154, 255)      # 尻の斑 (シカの目印)
LEG_LOW = (110, 82, 51, 255)
HOOF = (51, 38, 26, 255)
HEAD = (154, 120, 80, 255)
MUZZLE = (217, 196, 154, 255)
NOSE = (46, 33, 24, 255)
EYE = (26, 18, 11, 255)
GLINT = (245, 240, 230, 255)
EAR_IN = (201, 143, 122, 255)
BARK = (107, 74, 46, 255)        # 角の幹
BARK_LT = (125, 90, 54, 255)     # 角の先
VINE = (94, 138, 62, 255)        # 蔓の緑
PETAL = (229, 139, 177, 255)     # 花弁の桃
PETAL_LT = (247, 232, 240, 255)
CENTER = (255, 217, 77, 255)     # 花芯の黄
CALYX = (94, 138, 62, 255)       # 萼の緑
SPOT = (226, 205, 160, 255)      # 体側の淡い斑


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
    """box UV の各面の矩形 (u, v, w, h) を返す。"""
    u0, v0 = uv
    w, h, d = size
    return {
        "up":    (u0 + d,         v0,         w, d),
        "down":  (u0 + d + w,     v0,         w, d),
        "west":  (u0,             v0 + d,     d, h),   # x- 面
        "north": (u0 + d,         v0 + d,     w, h),   # z- 面 (正面)
        "east":  (u0 + d + w,     v0 + d,     d, h),   # x+ 面
        "south": (u0 + d + w + d, v0 + d,     w, h),   # z+ 面 (背面)
    }


def paint_all(tex, uv, size, color):
    for r in faces(uv, size).values():
        tex.rect(*r, color)


def build_texture():
    t = Tex()

    # --- 胴 (8,8,14) uv(0,0) ---
    uv, size = (0, 0), (8, 8, 14)
    f = faces(uv, size)
    paint_all(t, uv, size, BODY)
    t.rect(*f["up"], BODY_DARK)                       # 背は濃く
    t.rect(*f["down"], BELLY)
    for side in ("west", "east"):                     # 腹側を生成りに
        u, v, w, h = f[side]
        t.rect(u, v + h - 3, w, 3, BELLY)
        for (du, dv) in ((3, 2), (7, 1), (10, 3), (5, 4)):  # 淡い斑
            t.dot(u + du, v + dv, SPOT)
    u, v, w, h = f["south"]                           # 尻の斑 (シカの鏡)
    t.rect(u + 2, v + 1, w - 4, h - 2, RUMP)
    u, v, w, h = f["north"]                           # 胸は少し明るく
    t.rect(u, v + h - 3, w, 3, BELLY)

    # --- 首 (4,7,5) uv(44,0) ---
    uv, size = (44, 0), (4, 7, 5)
    f = faces(uv, size)
    paint_all(t, uv, size, BODY)
    t.rect(*f["north"], BELLY)                        # 喉は生成り

    # --- 頭 (6,6,6) uv(62,0) ---
    uv, size = (62, 0), (6, 6, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, HEAD)
    u, v, w, h = f["north"]                           # 顔の下半分は口元色
    t.rect(u, v + 3, w, 3, MUZZLE)
    u, v, w, h = f["up"]                              # 頭頂は少し濃く
    t.rect(u, v, w, h, BODY)
    # 目: 側面の正面寄り上方。west面は u が +z→-z、east面は -z→+z の向き
    u, v, w, h = f["west"]
    t.rect(u + w - 2, v + 2, 1, 2, EYE)
    t.dot(u + w - 2, v + 2, GLINT)
    u, v, w, h = f["east"]
    t.rect(u + 1, v + 2, 1, 2, EYE)
    t.dot(u + 1, v + 2, GLINT)

    # --- 鼻先 (4,3,4) uv(86,0) ---
    uv, size = (86, 0), (4, 3, 4)
    f = faces(uv, size)
    paint_all(t, uv, size, MUZZLE)
    t.rect(*f["north"], NOSE)                         # 鼻は濃色

    # --- 耳 (3,2,1) uv(104,0) ---
    uv, size = (104, 0), (3, 2, 1)
    f = faces(uv, size)
    paint_all(t, uv, size, HEAD)
    t.rect(*f["south"], EAR_IN)                       # 耳の内側

    # --- 脚 (3,11,3) uv(0,22) 4本共有 ---
    uv, size = (0, 22), (3, 11, 3)
    f = faces(uv, size)
    paint_all(t, uv, size, BODY)
    for side in ("west", "north", "east", "south"):
        u, v, w, h = f[side]
        t.rect(u, v + h - 4, w, 2, LEG_LOW)
        t.rect(u, v + h - 2, w, 2, HOOF)              # 蹄

    # --- 尾 (2,6,2) uv(12,22) ---
    uv, size = (12, 22), (2, 6, 2)
    f = faces(uv, size)
    paint_all(t, uv, size, BODY_DARK)
    t.rect(*f["down"], RUMP)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        t.rect(u, v + h - 2, w, 2, RUMP)              # 尾の裏は白

    # --- 角の幹 (2,7,2) uv(20,22) / 上部 (2,5,2) uv(28,22) / 枝 (1,4,1) uv(36,22) ---
    for uv, size, base in (((20, 22), (2, 7, 2), BARK), ((28, 22), (2, 5, 2), BARK), ((36, 22), (1, 4, 1), BARK_LT)):
        f = faces(uv, size)
        paint_all(t, uv, size, base)
        for side in ("west", "north"):                # 蔓が絡む緑の筋
            u, v, w, h = f[side]
            for i in range(h):
                t.dot(u + (i % w), v + i, VINE)

    # --- 花 (3,3,3) uv(44,22) ---
    uv, size = (44, 22), (3, 3, 3)
    f = faces(uv, size)
    paint_all(t, uv, size, PETAL)
    u, v, w, h = f["up"]                              # 上面: 花弁+芯
    t.rect(u, v, w, h, PETAL_LT)
    t.dot(u + 1, v + 1, CENTER)
    t.rect(*f["down"], CALYX)
    for side in ("west", "north", "east", "south"):
        u, v, w, h = f[side]
        t.dot(u + 1, v + 1, PETAL_LT)

    return t.img


def cube(origin, size, uv, pivot=None, rotation=None):
    c = {"origin": origin, "size": size, "uv": uv}
    if pivot is not None:
        c["pivot"] = pivot
    if rotation is not None:
        c["rotation"] = rotation
    return c


def antler(side):
    """side=+1: +x 側の角 / -1: -x 側。頭ボーンの子として返すボーン定義。
    pivot / cube origin は全てモデル空間の絶対座標 (Bedrock geo の規約)。"""
    s = side
    name = "antler_l" if s > 0 else "antler_r"
    bx = 2 * s            # 角の付け根の x 中心
    ox = bx - 1           # 幅2キューブの origin x
    return [
        {
            "name": name,
            "parent": "head",
            "pivot": [bx, 27, -8.5],
            "rotation": [10, 0, -12 * s],
            "cubes": [
                cube([ox, 27, -9.5], [2, 7, 2], [20, 22]),
                cube([bx - 0.5, 29.5, -12], [1, 4, 1], [36, 22],
                     pivot=[bx, 29.5, -9.5], rotation=[-35, 0, 0]),
                cube([bx - 1.5, 33.5, -10], [3, 3, 3], [44, 22]),
            ],
        },
        {
            "name": name + "_tip",
            "parent": name,
            "pivot": [bx, 33.5, -8.5],
            "rotation": [28, 0, 0],
            "cubes": [
                cube([ox, 33.5, -9.5], [2, 5, 2], [28, 22]),
                cube([bx - 0.5, 35, -12], [1, 4, 1], [36, 22],
                     pivot=[bx, 35, -9.5], rotation=[-35, 0, 0]),
                cube([bx - 1.5, 38, -10], [3, 3, 3], [44, 22]),
            ],
        },
    ]


def build_geometry():
    bones = [
        {"name": "root", "pivot": [0, 0, 0]},
        {
            "name": "body", "parent": "root", "pivot": [0, 15, 0],
            "cubes": [
                cube([-4, 11, -7], [8, 8, 14], [0, 0]),
                cube([-3, 19, -4], [3, 2, 3], [44, 22]),   # 背の花
                cube([1, 19, 2], [3, 2, 3], [44, 22]),      # 背の花
            ],
        },
        {
            # 首の付け根の前傾。Bedrock では -Z 正面のモデルは +X 回転で前方へ倒れる
            # (バニラ sniffer の dig=+65° が頭を地面へ向ける向き)。-30 だと後ろへ反る。
            "name": "neck_base", "parent": "body", "pivot": [0, 17, -6],
            "rotation": [30, 0, 0],
        },
        {
            "name": "neck", "parent": "neck_base", "pivot": [0, 17, -6],
            "cubes": [cube([-2, 16, -8.5], [4, 7, 5], [44, 0])],
        },
        {
            "name": "head", "parent": "neck", "pivot": [0, 23.5, -8],
            "cubes": [
                cube([-3, 21.5, -11], [6, 6, 6], [62, 0]),
                cube([-2, 21, -15], [4, 3, 4], [86, 0]),
            ],
        },
        {
            "name": "ear_l", "parent": "head", "pivot": [2.5, 26.8, -8],
            "rotation": [0, 0, -18],
            "cubes": [cube([2.5, 26.8, -8.5], [3, 2, 1], [104, 0])],
        },
        {
            "name": "ear_r", "parent": "head", "pivot": [-2.5, 26.8, -8],
            "rotation": [0, 0, 18],
            "cubes": [cube([-5.5, 26.8, -8.5], [3, 2, 1], [104, 0])],
        },
    ]
    bones += antler(+1)
    bones += antler(-1)
    for name, px, pz in (("leg_fl", -2.5, -5), ("leg_fr", 2.5, -5),
                         ("leg_bl", -2.5, 5), ("leg_br", 2.5, 5)):
        bones.append({
            "name": name, "parent": "root", "pivot": [px, 11, pz],
            "cubes": [cube([px - 1.5, 0, pz - 1.5], [3, 11, 3], [0, 22])],
        })
    bones.append({
        "name": "tail", "parent": "body", "pivot": [0, 17.5, 7],
        "rotation": [18, 0, 0],
        "cubes": [cube([-1, 12, 6.5], [2, 6, 2], [12, 22])],
    })
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.hanazuno",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 3.5,
                    "visible_bounds_height": 3,
                    "visible_bounds_offset": [0, 1.2, 0],
                },
                "bones": bones,
            }
        ],
    }


def main():
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "entity"), exist_ok=True)
    with open(os.path.join(HERE, "models", "entity", "hanazuno.geo.json"), "w") as f:
        json.dump(build_geometry(), f, indent=1)
    img = build_texture()
    img.save(os.path.join(HERE, "textures", "entity", "hanazuno.png"))
    print("wrote geometry + texture")


if __name__ == "__main__":
    main()

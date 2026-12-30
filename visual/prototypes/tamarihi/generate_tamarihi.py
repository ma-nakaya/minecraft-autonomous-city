#!/usr/bin/env python3
"""澱み火獣「たまりび」生成器。

STORY_BIBLE §5.10 / VISUAL_DESIGN §3 の敵性存在「澱み憑き獣よどみがり」の
上位個体。澱みが濃い土地に棲み、澱みの焔（紫と琥珀の炎）を吐く。
バニラ生物の流用・変形ではない完全新規ジオメトリ。

造形: 黒紫灰の四足獣。肩が盛り上がり頭は低く垂れ、大きな顎を持つ。
体の各所に灯る亀裂（結晶紫と琥珀）、背には澱みの結晶棘、目は琥珀に光る。

出力:
  models/entity/tamarihi.geo.json    (Blockbench 形式 = Bedrock geo)
  textures/entity/tamarihi.png       (128x64, RGBA, sRGB チャンク付き)
  textures/particle/yodomi_flame.png (32x32 炎スプライト, sRGB 付き)
  textures/particle/yodomi_soft.png  (32x32 柔らかい円スプライト, sRGB 付き)

PNG はバニラ実ファイルと同じチャンク構成 (IHDR -> sRGB -> IDAT -> IEND)。
"""
import io
import json
import math
import os
import struct
import zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 128, 64

# ---- パレット (VISUAL_DESIGN: 紫灰 + 結晶紫 + 琥珀) ----
BASE = (74, 66, 86, 255)         # 紫灰の体
BASE_DARK = (54, 47, 66, 255)    # 背・影
BASE_DEEP = (40, 35, 50, 255)    # 最も暗い部分
MIST = (92, 82, 108, 255)        # 靄のような明るい斑
BELLY = (60, 53, 72, 255)
LEG = (58, 51, 70, 255)
LEG_LOW = (38, 33, 46, 255)
CRACK_VIOLET = (148, 95, 214, 255)   # 結晶紫 #945FD6
CRACK_AMBER = (255, 186, 64, 255)    # 琥珀 #FFBA40
CRACK_HOT = (255, 243, 196, 255)     # 亀裂の芯
EYE = (255, 186, 64, 255)
GLINT = (255, 250, 235, 255)
MOUTH = (26, 12, 20, 255)            # 口内の闇
TEETH = (216, 207, 234, 255)         # 骨色の牙
CLAW = (198, 190, 214, 255)
CRY_LT = (178, 138, 235, 255)
CRY_MD = (148, 95, 214, 255)
CRY_DK = (104, 60, 168, 255)


def save_png_vanilla(img, path):
    """バニラ実ファイルと同じチャンク構成 (IHDR -> sRGB -> IDAT -> IEND) で書く。"""
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    data = buf.getvalue()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    ihdr_len = struct.unpack(">I", data[8:12])[0]
    ihdr_end = 8 + 4 + 4 + ihdr_len + 4
    srgb = b"\x00"
    chunk = (struct.pack(">I", 1) + b"sRGB" + srgb
             + struct.pack(">I", zlib.crc32(b"sRGB" + srgb) & 0xFFFFFFFF))
    with open(path, "wb") as f:
        f.write(data[:ihdr_end] + chunk + data[ihdr_end:])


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
        "west":  (u0,             v0 + d,     d, h),
        "north": (u0 + d,         v0 + d,     w, h),
        "east":  (u0 + d + w,     v0 + d,     d, h),
        "south": (u0 + d + w + d, v0 + d,     w, h),
    }


def paint_all(tex, uv, size, color):
    for r in faces(uv, size).values():
        tex.rect(*r, color)


def crack(tex, rect, pts, core_every=3):
    """面の矩形内に相対座標の折れ線で灯る亀裂を描く。"""
    u0, v0, w, h = rect

    def plot(x, y, color):
        if 0 <= x < w and 0 <= y < h:
            tex.dot(u0 + x, v0 + y, color)

    for i in range(len(pts) - 1):
        x1, y1 = pts[i]
        x2, y2 = pts[i + 1]
        steps = max(abs(x2 - x1), abs(y2 - y1), 1)
        for s in range(steps + 1):
            x = round(x1 + (x2 - x1) * s / steps)
            y = round(y1 + (y2 - y1) * s / steps)
            plot(x, y, CRACK_VIOLET)
    for i, (x, y) in enumerate(pts):
        if i % core_every == 1:
            plot(x, y, CRACK_AMBER)
        if i == len(pts) // 2:
            plot(x, y, CRACK_HOT)


def mist_patches(tex, rect, seed, count=14):
    """靄のような色斑を散らす (決定的な疑似乱数)。"""
    u0, v0, w, h = rect
    for i in range(count):
        fx = math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
        fy = math.sin(seed * 39.346 + i * 11.135) * 24634.6345
        x = int((fx - math.floor(fx)) * w)
        y = int((fy - math.floor(fy)) * h)
        tex.dot(u0 + x, v0 + y, MIST if i % 3 else BASE_DEEP)


def crystal_paint(tex, uv, size):
    """結晶: 上ほど明るい縦グラデーション + きらめき。"""
    f = faces(uv, size)
    paint_all(tex, uv, size, CRY_MD)
    for name in ("west", "north", "east", "south"):
        u, v, w, h = f[name]
        for row in range(h):
            c = CRY_LT if row < h * 0.34 else (CRY_MD if row < h * 0.72 else CRY_DK)
            tex.rect(u, v + row, w, 1, c)
        tex.dot(u + (w // 2), v + 1, GLINT)
    tex.rect(*f["up"], CRY_LT)
    tex.rect(*f["down"], CRY_DK)


def build_texture():
    t = Tex()

    # --- 胴 (10,9,17) uv(0,0) ---
    uv, size = (0, 0), (10, 9, 17)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE)
    t.rect(*f["up"], BASE_DARK)
    t.rect(*f["down"], BELLY)
    for side in ("west", "east"):
        crack(t, f[side], [(1, 6), (5, 4), (8, 5), (12, 3), (15, 4)])
        crack(t, f[side], [(3, 8), (7, 7), (11, 8)], core_every=2)
        mist_patches(t, f[side], 3.1)
    crack(t, f["south"], [(2, 2), (5, 4), (8, 3)])
    crack(t, f["north"], [(1, 5), (4, 3), (7, 4), (9, 2)], core_every=2)

    # --- 肩の盛り上がり (7,4,8) uv(56,0) ---
    uv, size = (56, 0), (7, 4, 8)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE_DARK)
    crack(t, f["west"], [(1, 2), (4, 1), (6, 2)])
    crack(t, f["east"], [(1, 1), (3, 2), (6, 1)])
    crack(t, f["up"], [(2, 2), (4, 4), (6, 3)], core_every=2)
    mist_patches(t, f["west"], 7.7, 8)

    # --- 首 (5,5,7) uv(88,0) ---
    uv, size = (88, 0), (5, 5, 7)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE)
    t.rect(*f["north"], BASE_DARK)          # 喉は暗く
    crack(t, f["west"], [(1, 3), (3, 2), (5, 3)], core_every=2)
    crack(t, f["east"], [(1, 2), (4, 3)], core_every=2)

    # --- 頭骨 (7,6,7) uv(0,27) ---
    uv, size = (0, 27), (7, 6, 7)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE_DARK)
    u, v, w, h = f["north"]                  # 顔
    t.rect(u, v, w, 1, BASE_DEEP)            # 眉の影
    for ex in (u + 1, u + w - 3):            # 琥珀の目 2x2 + きらめき
        t.rect(ex, v + 2, 2, 2, EYE)
        t.dot(ex, v + 2, GLINT)
    t.rect(u + 3, v + 5, 1, 1, BASE_DEEP)    # 鼻梁の窪み
    for side in ("west", "east"):            # 側面にも小さい副眼の光
        u2, v2, w2, h2 = f[side]
        t.rect(u2 + 1, v2 + 2, 1, 1, EYE)
    crack(t, f["up"], [(1, 1), (3, 3), (5, 2)], core_every=2)

    # --- 眉庇 (8,2,4) uv(30,27) ---
    uv, size = (30, 27), (8, 2, 4)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE_DEEP)
    t.rect(*f["down"], CRACK_VIOLET)         # 庇の下端がほのかに灯る

    # --- 鼻先 (5,3,6) uv(56,27) ---
    uv, size = (56, 27), (5, 3, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE_DARK)
    u, v, w, h = f["north"]
    t.dot(u, v + 1, BASE_DEEP)               # 鼻孔
    t.dot(u + w - 1, v + 1, BASE_DEEP)
    t.rect(u, v + h - 1, w, 1, MOUTH)        # 口の線
    u, v, w, h = f["down"]                   # 上の牙 (下面の前端)
    for i in range(0, w, 2):
        t.dot(u + i, v, TEETH)

    # --- 顎 (5,2,6) uv(80,27) ---
    uv, size = (80, 27), (5, 2, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE)
    t.rect(*f["up"], MOUTH)                  # 口内
    u, v, w, h = f["up"]                     # 下の牙 (上面の前端)
    for i in range(0, w, 2):
        t.dot(u + i, v, TEETH)
    crack(t, f["west"], [(1, 1), (3, 0), (5, 1)], core_every=2)
    crack(t, f["east"], [(1, 0), (4, 1)], core_every=2)

    # --- 脚 (4,10,4) uv(106,27) 4本共有 ---
    uv, size = (106, 27), (4, 10, 4)
    f = faces(uv, size)
    paint_all(t, uv, size, LEG)
    for side in ("west", "north", "east", "south"):
        u, v, w, h = f[side]
        t.rect(u, v + h - 3, w, 3, LEG_LOW)
        t.rect(u, v + h - 1, w, 1, BASE_DEEP)
    crack(t, f["north"], [(0, 2), (2, 4), (3, 6)], core_every=2)

    # --- 足 (4,2,6) uv(0,42) ---
    uv, size = (0, 42), (4, 2, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, LEG_LOW)
    u, v, w, h = f["north"]                  # 爪 3本
    for cx in (u, u + 1, u + 3):
        t.dot(cx, v + h - 1, CLAW)

    # --- 背の結晶棘 (2,6,2) uv(22,42) ---
    crystal_paint(t, (22, 42), (2, 6, 2))

    # --- 尾 (3,3,9) uv(32,42) ---
    uv, size = (32, 42), (3, 3, 9)
    f = faces(uv, size)
    paint_all(t, uv, size, BASE_DARK)
    for side in ("west", "east", "up"):
        u, v, w, h = f[side]
        t.rect(u + w - 3, v, 1, h, CRACK_VIOLET)   # 先端寄りの灯る輪
        t.dot(u + w - 3, v + 1, CRACK_AMBER)

    # --- 尾先の結晶塊 (3,5,3) uv(58,42) ---
    crystal_paint(t, (58, 42), (3, 5, 3))

    # --- 角 (1,3,1) uv(72,42) ---
    crystal_paint(t, (72, 42), (1, 3, 1))

    return t.img


def radial_sprite(size, stops):
    """中心から外へ stops [(r, (rgba))] を補間する円形スプライト。"""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2.0
    for y in range(size):
        for x in range(size):
            r = math.hypot(x - c, y - c) / c
            if r > 1.0:
                continue
            for i in range(len(stops) - 1):
                r1, col1 = stops[i]
                r2, col2 = stops[i + 1]
                if r1 <= r <= r2:
                    f = 0.0 if r2 == r1 else (r - r1) / (r2 - r1)
                    px[x, y] = tuple(
                        round(col1[k] + (col2[k] - col1[k]) * f) for k in range(4)
                    )
                    break
    return img


def build_sprites():
    flame = radial_sprite(32, [
        (0.0, (255, 246, 210, 255)),
        (0.35, (255, 190, 80, 235)),
        (0.7, (230, 110, 40, 150)),
        (1.0, (120, 40, 90, 0)),
    ])
    soft = radial_sprite(32, [
        (0.0, (255, 255, 255, 235)),
        (0.5, (255, 255, 255, 130)),
        (1.0, (255, 255, 255, 0)),
    ])
    return flame, soft


def cube(origin, size, uv, pivot=None, rotation=None):
    c = {"origin": origin, "size": size, "uv": uv}
    if pivot is not None:
        c["pivot"] = pivot
    if rotation is not None:
        c["rotation"] = rotation
    return c


def build_geometry():
    bones = [
        {"name": "root", "pivot": [0, 0, 0]},
        {
            "name": "body", "parent": "root", "pivot": [0, 13, 1],
            "locators": {"back": [0, 19.5, -2]},
            "cubes": [
                cube([-5, 9, -8], [10, 9, 17], [0, 0]),
                cube([-3, 17, -7], [7, 4, 8], [56, 0]),
            ],
        },
        {
            "name": "spines", "parent": "body", "pivot": [0, 18, 0],
            "cubes": [
                cube([-1, 18, -6], [2, 6, 2], [22, 42],
                     pivot=[0, 18, -5], rotation=[-10, 0, 0]),
                cube([-1, 18, -1], [2, 6, 2], [22, 42]),
                cube([-1, 18, 4], [2, 6, 2], [22, 42],
                     pivot=[0, 18, 5], rotation=[10, 0, 0]),
                cube([4.6, 15.5, -3], [1, 3, 1], [72, 42],
                     pivot=[4.8, 15.5, -2.5], rotation=[0, 0, -25]),
                cube([-5.6, 15.5, -3], [1, 3, 1], [72, 42],
                     pivot=[-4.8, 15.5, -2.5], rotation=[0, 0, 25]),
            ],
        },
        {
            # 首の土台の前傾 (実証済みの符号: +X で前が下がる)
            "name": "neck_base", "parent": "body", "pivot": [0, 14, -7],
            "rotation": [20, 0, 0],
        },
        {
            "name": "neck", "parent": "neck_base", "pivot": [0, 14, -7],
            "cubes": [cube([-2.5, 11, -14], [5, 5, 7], [88, 0])],
        },
        {
            "name": "head", "parent": "neck", "pivot": [0, 13, -13],
            "locators": {"mouth": [0, 11.8, -25.5]},
            "cubes": [
                cube([-3.5, 11.5, -20], [7, 6, 7], [0, 27]),
                cube([-4, 16, -20.5], [8, 2, 4], [30, 27]),
                cube([-2.5, 11, -26], [5, 3, 6], [56, 27]),
                cube([2.8, 17, -18.5], [1, 3, 1], [72, 42],
                     pivot=[3, 17, -18], rotation=[0, 0, -20]),
                cube([-3.8, 17, -18.5], [1, 3, 1], [72, 42],
                     pivot=[-3, 17, -18], rotation=[0, 0, 20]),
            ],
        },
        {
            "name": "jaw", "parent": "head", "pivot": [0, 11.8, -19],
            "cubes": [cube([-2.5, 9.6, -25], [5, 2, 6], [80, 27])],
        },
    ]
    for name, px, pz in (("leg_fl", -3.2, -5), ("leg_fr", 3.2, -5),
                         ("leg_bl", -3.2, 5.5), ("leg_br", 3.2, 5.5)):
        bones.append({
            "name": name, "parent": "root", "pivot": [px, 10, pz],
            "cubes": [
                cube([px - 2, 0, pz - 2], [4, 10, 4], [106, 27]),
                cube([px - 2, 0, pz - 3], [4, 2, 6], [0, 42]),
            ],
        })
    bones.append({
        "name": "tail", "parent": "body", "pivot": [0, 14.5, 9],
        "rotation": [-8, 0, 0],
        "cubes": [cube([-1.5, 13, 9], [3, 3, 9], [32, 42])],
    })
    bones.append({
        "name": "tail_tip", "parent": "tail", "pivot": [0, 14.5, 17],
        "cubes": [
            cube([-1.5, 13, 16.5], [3, 5, 3], [58, 42],
                 pivot=[0, 14.5, 17], rotation=[10, 0, 0]),
        ],
    })
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.tamarihi",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 4.5,
                    "visible_bounds_height": 3.5,
                    "visible_bounds_offset": [0, 1.4, 0],
                },
                "bones": bones,
            }
        ],
    }


def main():
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "particle"), exist_ok=True)
    with open(os.path.join(HERE, "models", "entity", "tamarihi.geo.json"), "w") as f:
        json.dump(build_geometry(), f, indent=1)
    save_png_vanilla(build_texture(),
                     os.path.join(HERE, "textures", "entity", "tamarihi.png"))
    flame, soft = build_sprites()
    save_png_vanilla(flame, os.path.join(HERE, "textures", "particle", "yodomi_flame.png"))
    save_png_vanilla(soft, os.path.join(HERE, "textures", "particle", "yodomi_soft.png"))
    print("wrote geometry + texture + particle sprites")


if __name__ == "__main__":
    main()

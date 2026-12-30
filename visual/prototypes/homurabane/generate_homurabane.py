#!/usr/bin/env python3
"""焔翼飛竜「ほむらばね」生成器。

モンスターハンターの文法（大型飛竜・部位・攻撃パターン・怒り・部位破壊）を
持つ独自デザインのボス飛竜。カプコンの素材は使わず、造形・配色は全て新規。
石板色の鱗、銅色の腹板、燃える喉、後ろへ反る一対の角、棘の尾扇が特徴。

頭部の傷・怒りはテクスチャ4種（通常／傷／怒り／怒り+傷）を
レンダーコントローラーの配列で切り替える。尻尾の切断は tail_tip ボーンの
スケール 0 で表現し、切断片は別エンティティ (homura_tailtip) で落とす。

出力:
  models/entity/homurabane.geo.json
  textures/entity/homurabane.png / homurabane_scar.png /
                  homurabane_enraged.png / homurabane_enraged_scar.png
  textures/entity/homura_fireball.png
  models/entity/homura_fireball.geo.json / homura_tailtip.geo.json
テクスチャはバニラ実ファイルと同じチャンク構成 (IHDR -> sRGB -> IDAT -> IEND)。
"""
import io
import json
import os
import struct
import zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 256, 128

# ---- パレット ----
SCALE = (74, 90, 99, 255)        # 石板色の鱗
SCALE_D = (50, 64, 74, 255)
SCALE_DD = (36, 47, 55, 255)
SCALE_L = (99, 116, 124, 255)
BELLY = (176, 113, 60, 255)      # 銅色の腹板
BELLY_D = (138, 84, 42, 255)
THROAT = (216, 132, 52, 255)     # 燃える喉
THROAT_D = (178, 96, 34, 255)
MEMBRANE = (124, 90, 84, 255)    # 翼膜: くすんだ茜
MEMBRANE_D = (92, 62, 60, 255)
HORN = (216, 205, 180, 255)      # 角・棘: 象牙
HORN_D = (176, 164, 138, 255)
EYE = (255, 186, 64, 255)        # 琥珀の目
EYE_D = (24, 16, 10, 255)
EYE_RAGE = (255, 46, 24, 255)
EYE_RAGE_CORE = (255, 190, 120, 255)
TEETH = (238, 232, 214, 255)
SCAR = (228, 216, 198, 255)
EMBER = (255, 110, 30, 255)


def save_png(img, path):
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


class Tex:
    def __init__(self, w=TEX_W, h=TEX_H):
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()
        self.w, self.h = w, h

    def rect(self, u, v, w, h, color):
        for y in range(v, v + h):
            for x in range(u, u + w):
                if 0 <= x < self.w and 0 <= y < self.h:
                    self.px[x, y] = color

    def dot(self, u, v, color):
        if 0 <= u < self.w and 0 <= v < self.h:
            self.px[u, v] = color


def paint_all(t, uv, size, color):
    for r in faces(uv, size).values():
        t.rect(*r, color)


def scale_rows(t, rect, base, dark, rows=4):
    """鱗の段々: 横縞 + ずらした点。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, base)
    step = max(2, h // rows)
    for i in range(rows + 1):
        y = v + step * i - 1
        if 0 <= y - v < h:
            t.rect(u, y, w, 1, dark)
    for row in range(rows):
        off = 2 if row % 2 == 0 else 5
        for x in range(off, w, 7):
            t.dot(u + x, v + row * step + 1, dark)


def belly_plates(t, rect, base, dark):
    """腹板: 横帯の板金状。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, base)
    for x in range(0, w, 5):
        t.rect(u + x, v, 1, h, dark)
    t.rect(u, v, w, 1, dark)
    t.rect(u, v + h - 1, w, 1, dark)


# UV 配置 (build_geometry と一致させること)
UV = {
    "body": ((0, 0), (16, 14, 26)),
    "chest": ((88, 0), (14, 13, 10)),
    "hips": ((140, 0), (14, 12, 10)),
    "neck": ((192, 0), (8, 9, 12)),
    "head": ((0, 44), (11, 10, 14)),
    "jaw": ((54, 44), (9, 3, 12)),
    "horn": ((100, 44), (3, 3, 14)),
    "spike": ((138, 44), (2, 6, 2)),
    "wing_arm": ((0, 72), (22, 3, 8)),
    "wing_fore": ((64, 72), (20, 2, 6)),
    "membrane": ((120, 72), (18, 1, 12)),
    "thigh": ((184, 72), (6, 12, 7)),
    "shin": ((214, 72), (5, 11, 5)),
    "foot": ((0, 88), (6, 3, 9)),
    "tail_base": ((36, 88), (10, 9, 16)),
    "tail_mid": ((92, 88), (8, 7, 16)),
    "tail_tip": ((144, 88), (4, 10, 14)),
    "spine": ((184, 92), (3, 7, 3)),
}


def build_base_texture():
    t = Tex()
    # 胴
    uv, size = UV["body"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE, SCALE_D)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    belly_plates(t, f["down"], BELLY, BELLY_D)
    t.rect(*f["south"], SCALE_D)
    # 胸
    uv, size = UV["chest"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    belly_plates(t, f["north"], THROAT, THROAT_D)   # 前面は燃える喉
    belly_plates(t, f["down"], BELLY, BELLY_D)
    # 腰
    uv, size = UV["hips"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE, SCALE_D)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    # 首
    uv, size = UV["neck"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    belly_plates(t, f["north"], THROAT, THROAT_D)   # 喉の前面
    t.rect(*f["down"], SCALE_D)
    # 頭
    uv, size = UV["head"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=3)
    t.rect(*f["north"], SCALE)                       # 顔面
    u, v, w, h = f["north"]
    t.rect(u, v, w, 2, SCALE_D)                      # 眉の張り出し
    t.rect(u + 2, v + h - 3, 2, 2, SCALE_DD)         # 鼻孔
    t.rect(u + w - 4, v + h - 3, 2, 2, SCALE_DD)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        scale_rows(t, f[side], SCALE, SCALE_D, rows=3)
        # 目: 前寄り・上方。west は u 小側が前, east は u 大側が前
        if side == "west":
            ex = u + 2
        else:
            ex = u + w - 5
        t.rect(ex, v + 2, 3, 2, EYE)
        t.dot(ex + 1, v + 2, EYE_D)
        t.rect(ex - 1 if side == "west" else ex + 3, v + 1, 1, 1, SCALE_DD)  # 眉角
    t.rect(*f["down"], SCALE_DD)
    # 顎
    uv, size = UV["jaw"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        for x in range(1, w - 1, 3):                 # 牙: 上縁に白点
            t.dot(u + x, v, TEETH)
            t.dot(u + x, v + 1, TEETH)
    t.rect(*f["down"], SCALE_DD)
    # 角・棘 (象牙 + 輪)
    for key in ("horn", "spike"):
        uv, size = UV[key]
        paint_all(t, uv, size, HORN)
        for name, r in faces(uv, size).items():
            u, v, w, h = r
            if name in ("west", "east", "north", "south"):
                for y in range(3, h, 4):
                    t.rect(u, v + y, w, 1, HORN_D)
    # 翼の腕・前腕
    uv, size = UV["wing_arm"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=2)
    uv, size = UV["wing_fore"]
    paint_all(t, uv, size, SCALE_D)
    # 翼膜: 放射状の指の筋
    uv, size = UV["membrane"]
    f = faces(uv, size)
    for name in ("up", "down"):
        u, v, w, h = f[name]
        t.rect(u, v, w, h, MEMBRANE)
        for i, x in enumerate(range(0, w, 3)):
            t.rect(u + x, v, 1, h, MEMBRANE_D)
        t.rect(u, v + h - 1, w, 1, MEMBRANE_D)
        t.rect(u, v, w, 1, SCALE_D)
    for name in ("west", "east", "north", "south"):
        t.rect(*f[name], MEMBRANE_D)
    # 脚
    uv, size = UV["thigh"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    uv, size = UV["shin"]
    paint_all(t, uv, size, SCALE_D)
    uv, size = UV["foot"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    u, v, w, h = f["north"]                          # 爪: 前面下に3本
    for i in range(3):
        t.rect(u + 1 + i * 2, v + h - 2, 1, 2, HORN)
    # 尾
    for key in ("tail_base", "tail_mid"):
        uv, size = UV[key]
        f = faces(uv, size)
        paint_all(t, uv, size, SCALE)
        scale_rows(t, f["up"], SCALE, SCALE_D, rows=3)
        scale_rows(t, f["west"], SCALE, SCALE_D, rows=3)
        scale_rows(t, f["east"], SCALE, SCALE_D, rows=3)
        t.rect(*f["down"], BELLY_D)
    uv, size = UV["tail_tip"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    u, v, w, h = f["west"]                           # 尾扇: 膜 + 骨の縁
    t.rect(u, v, w, h, MEMBRANE)
    t.rect(u, v, 2, h, HORN_D)
    t.rect(u + w - 2, v, 2, h, HORN_D)
    u, v, w, h = f["east"]
    t.rect(u, v, w, h, MEMBRANE)
    t.rect(u, v, 2, h, HORN_D)
    t.rect(u + w - 2, v, 2, h, HORN_D)
    t.rect(*f["up"], HORN_D)
    # 背棘
    uv, size = UV["spine"]
    paint_all(t, uv, size, HORN_D)
    return t.img


def draw_scar(img):
    """頭部 west 面に斜めの傷 (3本の平行線) + 角の欠け。"""
    t = Tex()
    t.img = img.copy()
    t.px = t.img.load()
    uv, size = UV["head"]
    f = faces(uv, size)
    u, v, w, h = f["west"]
    for i in range(3):
        for k in range(7):
            t.dot(u + 2 + i * 3 + k // 2, v + 1 + k, SCAR)
            t.dot(u + 3 + i * 3 + k // 2, v + 1 + k, SCAR)
    uv, size = UV["horn"]
    f = faces(uv, size)
    u, v, w, h = f["west"]
    t.rect(u, v + h - 3, w, 2, SCALE_DD)
    return t.img


def apply_enrage(img):
    """全体を赤黒く + 目を赤く発光 + 首と胴に燃える亀裂。"""
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (min(255, int(r * 1.10)), int(g * 0.80), int(b * 0.76), a)
    t = Tex()
    t.img = img
    t.px = img.load()
    # 目を赤く
    uv, size = UV["head"]
    f = faces(uv, size)
    for side in ("west", "east"):
        u, v, ww, hh = f[side]
        ex = u + 2 if side == "west" else u + ww - 5
        t.rect(ex - 1, v + 1, 5, 4, (120, 20, 8, 255))
        t.rect(ex, v + 2, 3, 2, EYE_RAGE)
        t.dot(ex + 1, v + 2, EYE_RAGE_CORE)
    # 燃える亀裂: 首の側面と胴の側面に折れ線
    for key in ("neck", "body"):
        uv, size = UV[key]
        f = faces(uv, size)
        for side in ("west", "east"):
            u, v, ww, hh = f[side]
            x, y = u + 2, v + 2
            for i in range(min(ww - 4, hh * 2)):
                t.dot(x, y, EMBER)
                x += 1
                if i % 3 == 2:
                    y += 1
                if y >= v + hh - 1:
                    break
    return img


def build_fireball_texture():
    t = Tex(64, 64)
    # core [8,8,8] uv(0,0)
    uv, size = (0, 0), (8, 8, 8)
    for name, r in faces(uv, size).items():
        u, v, w, h = r
        t.rect(u, v, w, h, (255, 140, 30, 255))
        t.rect(u + w // 4, v + h // 4, w // 2, h // 2, (255, 214, 110, 255))
    # outer [13,13,13] uv(0,20)
    uv, size = (0, 20), (13, 13, 13)
    for name, r in faces(uv, size).items():
        u, v, w, h = r
        t.rect(u, v, w, h, (232, 84, 14, 255))
        t.rect(u + 2, v + 2, w - 4, h - 4, (255, 140, 30, 255))
    return t.img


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
            "name": "body", "parent": "root", "pivot": [0, 20, 0],
            "cubes": [
                cube([-8, 14, -9], [16, 14, 26], UV["body"][0]),
                cube([-7, 15, -17], [14, 13, 10], UV["chest"][0]),
                cube([-7, 15, 13], [14, 12, 10], UV["hips"][0]),
                cube([-1.5, 28, -5], [3, 7, 3], UV["spine"][0], pivot=[0, 28, -3.5], rotation=[-14, 0, 0]),
                cube([-1.5, 28, 2], [3, 7, 3], UV["spine"][0], pivot=[0, 28, 3.5], rotation=[-14, 0, 0]),
                cube([-1.5, 27, 9], [3, 7, 3], UV["spine"][0], pivot=[0, 27, 10.5], rotation=[-14, 0, 0]),
                cube([-1.5, 26, 15], [3, 7, 3], UV["spine"][0], pivot=[0, 26, 16.5], rotation=[-14, 0, 0]),
            ],
        },
        {"name": "neck_base", "parent": "body", "pivot": [0, 25, -13]},
        {
            "name": "neck", "parent": "neck_base", "pivot": [0, 25, -13],
            "cubes": [cube([-4, 23, -21], [8, 9, 12], UV["neck"][0])],
        },
        {
            "name": "head", "parent": "neck", "pivot": [0, 30, -19],
            "cubes": [
                cube([-5.5, 27, -31], [11, 10, 14], UV["head"][0]),
                cube([3, 34, -22], [3, 3, 14], UV["horn"][0], pivot=[4.5, 35, -21], rotation=[55, 0, -14]),
                cube([-6, 34, -22], [3, 3, 14], UV["horn"][0], pivot=[-4.5, 35, -21], rotation=[55, 0, 14]),
                cube([-1, 36, -25], [2, 6, 2], UV["spike"][0], pivot=[0, 36, -24], rotation=[-28, 0, 0]),
                cube([-1, 36, -20], [2, 5, 2], UV["spike"][0], pivot=[0, 36, -19], rotation=[-20, 0, 0]),
            ],
        },
        {
            "name": "jaw", "parent": "head", "pivot": [0, 27, -20],
            "cubes": [
                cube([-4.5, 24, -30], [9, 3, 12], UV["jaw"][0]),
                cube([-1, 21.5, -28], [2, 3, 2], UV["spike"][0], pivot=[0, 24, -27], rotation=[16, 0, 0]),
            ],
        },
        {
            "name": "wing_l", "parent": "body", "pivot": [7, 26, -4],
            "cubes": [cube([7, 25, -8], [22, 3, 8], UV["wing_arm"][0])],
        },
        {
            "name": "wing_l_mid", "parent": "wing_l", "pivot": [29, 26, -4],
            "cubes": [
                cube([29, 25, -7], [20, 2, 6], UV["wing_fore"][0]),
                cube([27, 24, -1], [20, 1, 13], UV["membrane"][0]),
                cube([29, 21, -6], [2, 5, 2], UV["spike"][0], pivot=[30, 26, -5], rotation=[0, 0, 10]),
            ],
        },
        {
            "name": "wing_l_tip", "parent": "wing_l_mid", "pivot": [49, 26, -4],
            "cubes": [
                cube([49, 25, -6], [16, 1, 4], UV["wing_fore"][0]),
                cube([47, 24, -3], [16, 1, 11], UV["membrane"][0]),
            ],
        },
        {
            "name": "wing_r", "parent": "body", "pivot": [-7, 26, -4],
            "cubes": [cube([-29, 25, -8], [22, 3, 8], UV["wing_arm"][0])],
        },
        {
            "name": "wing_r_mid", "parent": "wing_r", "pivot": [-29, 26, -4],
            "cubes": [
                cube([-49, 25, -7], [20, 2, 6], UV["wing_fore"][0]),
                cube([-47, 24, -1], [20, 1, 13], UV["membrane"][0]),
                cube([-31, 21, -6], [2, 5, 2], UV["spike"][0], pivot=[-30, 26, -5], rotation=[0, 0, -10]),
            ],
        },
        {
            "name": "wing_r_tip", "parent": "wing_r_mid", "pivot": [-49, 26, -4],
            "cubes": [
                cube([-65, 25, -6], [16, 1, 4], UV["wing_fore"][0]),
                cube([-63, 24, -3], [16, 1, 11], UV["membrane"][0]),
            ],
        },
        {
            "name": "leg_l", "parent": "body", "pivot": [6, 17, 9],
            "cubes": [cube([3, 7, 5], [6, 12, 7], UV["thigh"][0])],
        },
        {
            "name": "leg_l_shin", "parent": "leg_l", "pivot": [6, 8, 8],
            "cubes": [
                cube([3.5, 1, 6], [5, 8, 5], UV["shin"][0]),
                cube([3, 0, 0], [6, 3, 8], UV["foot"][0]),
            ],
        },
        {
            "name": "leg_r", "parent": "body", "pivot": [-6, 17, 9],
            "cubes": [cube([-9, 7, 5], [6, 12, 7], UV["thigh"][0])],
        },
        {
            "name": "leg_r_shin", "parent": "leg_r", "pivot": [-6, 8, 8],
            "cubes": [
                cube([-8.5, 1, 6], [5, 8, 5], UV["shin"][0]),
                cube([-9, 0, 0], [6, 3, 8], UV["foot"][0]),
            ],
        },
        {
            "name": "tail_base", "parent": "body", "pivot": [0, 22, 20],
            "cubes": [
                cube([-5, 17, 18], [10, 9, 16], UV["tail_base"][0]),
                cube([-1.5, 26, 22], [3, 6, 3], UV["spine"][0], pivot=[0, 26, 23], rotation=[-18, 0, 0]),
            ],
        },
        {
            "name": "tail_mid", "parent": "tail_base", "pivot": [0, 21, 32],
            "cubes": [
                cube([-4, 17, 32], [8, 7, 16], UV["tail_mid"][0]),
                cube([-1.5, 24, 36], [3, 5, 3], UV["spine"][0], pivot=[0, 24, 37], rotation=[-18, 0, 0]),
            ],
        },
        {
            "name": "tail_tip", "parent": "tail_mid", "pivot": [0, 20, 46],
            "cubes": [
                cube([-2, 14, 44], [4, 10, 14], UV["tail_tip"][0]),
                cube([2, 17, 50], [3, 3, 8], UV["horn"][0], pivot=[2, 18, 50], rotation=[0, 35, 0]),
                cube([-5, 17, 50], [3, 3, 8], UV["horn"][0], pivot=[-3, 18, 50], rotation=[0, -35, 0]),
            ],
        },
    ]
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.homurabane",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 11,
                    "visible_bounds_height": 5,
                    "visible_bounds_offset": [0, 1.6, 0],
                },
                "bones": bones,
            }
        ],
    }


def build_fireball_geometry():
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.homura_fireball",
                    "texture_width": 64,
                    "texture_height": 64,
                    "visible_bounds_width": 2,
                    "visible_bounds_height": 2,
                    "visible_bounds_offset": [0, 0, 0],
                },
                "bones": [
                    {
                        "name": "root", "pivot": [0, 0, 0],
                        "cubes": [
                            cube([-4, -4, -4], [8, 8, 8], [0, 0]),
                            cube([-6.5, -6.5, -6.5], [13, 13, 13], [0, 20]),
                        ],
                    }
                ],
            }
        ],
    }


def build_tailtip_geometry():
    """切断された尾の先端だけのジオメトリ (本体と同じアトラス座標)。"""
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.homura_tailtip",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 3,
                    "visible_bounds_height": 2,
                    "visible_bounds_offset": [0, 0.5, 0],
                },
                "bones": [
                    {
                        "name": "tail_tip", "pivot": [0, 6, 0],
                        "cubes": [
                            cube([-2, 0, -7], [4, 10, 14], UV["tail_tip"][0]),
                            cube([2, 3, -1], [3, 3, 8], UV["horn"][0], pivot=[2, 4, -1], rotation=[0, 35, 0]),
                            cube([-5, 3, -1], [3, 3, 8], UV["horn"][0], pivot=[-3, 4, -1], rotation=[0, -35, 0]),
                        ],
                    }
                ],
            }
        ],
    }


def check_uv():
    for name, (uv, size) in UV.items():
        w, h, d = size
        assert uv[0] + 2 * w + 2 * d <= TEX_W, f"{name} u overflow"
        assert uv[1] + d + h <= TEX_H, f"{name} v overflow"


def main():
    check_uv()
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    base = build_base_texture()
    save_png(base, os.path.join(HERE, "textures", "entity", "homurabane.png"))
    save_png(draw_scar(base.copy()), os.path.join(HERE, "textures", "entity", "homurabane_scar.png"))
    save_png(apply_enrage(base.copy()), os.path.join(HERE, "textures", "entity", "homurabane_enraged.png"))
    save_png(draw_scar(apply_enrage(base.copy())), os.path.join(HERE, "textures", "entity", "homurabane_enraged_scar.png"))
    save_png(build_fireball_texture(), os.path.join(HERE, "textures", "entity", "homura_fireball.png"))
    for name, geo in (("homurabane", build_geometry()),
                      ("homura_fireball", build_fireball_geometry()),
                      ("homura_tailtip", build_tailtip_geometry())):
        with open(os.path.join(HERE, "models", "entity", f"{name}.geo.json"), "w") as f:
            json.dump(geo, f, indent=1)
    print("wrote homurabane geometry + textures")


if __name__ == "__main__":
    main()

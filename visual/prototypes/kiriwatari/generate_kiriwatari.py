#!/usr/bin/env python3
"""霧運び大鳥「きりわたり」生成器。

STORY_BIBLE §5.11（風の柱の召喚獣候補＝霧と風を運ぶ大鳥）を、
バニラ生物の流用・変形ではない完全新規ジオメトリで起こす。
長い首・角・尾扇を持つ大鳥で、検証エリア上空を旋回する。
飛行そのものは診断スクリプト側の操舵で実現し、こちらは造形と羽ばたき。

出力:
  models/entity/kiriwatari.geo.json
  textures/entity/kiriwatari.png   (128x64, RGBA, 非インターレース, sRGB チャンク付き)
  entity/kiriwatari.entity.json    (クライアント定義)
  entity/kiriwatari.bp.json        (サーバー定義の控え)
"""
import io
import json
import os
import struct
import zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 128, 64

# ---- パレット (VISUAL_DESIGN §5 風を読む者と同系: 空色 + 白) ----
FEATHER = (159, 182, 196, 255)     # 空色がかった灰青
FEATHER_D = (110, 140, 165, 255)   # 翼の濃い青
FEATHER_DD = (84, 116, 145, 255)
BELLY = (237, 242, 240, 255)       # 白い腹
WING_UP = (126, 158, 182, 255)
WING_TIP = (237, 242, 240, 255)    # 翼端の白
BEAK = (176, 141, 87, 255)         # 嘴の黄土
HORN = (62, 66, 74, 255)           # 角の暗い岩色
EYE = (255, 186, 64, 255)          # 琥珀の目
EYE_D = (26, 18, 11, 255)
CREST = (84, 116, 145, 255)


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


def feather_rows(tex, rect, base, dark, rows=3):
    """側面に羽根の段々を描く。"""
    u, v, w, h = rect
    tex.rect(u, v, w, h, base)
    step = max(2, h // rows)
    for i in range(rows):
        tex.rect(u, v + step * i + step - 1, w, 1, dark)
    for x in range(0, w, 4):
        tex.dot(u + x, v + 1, dark)


def build_texture():
    t = Tex()

    # --- 胴 [10,8,14] uv(0,0) ---
    uv, size = (0, 0), (10, 8, 14)
    f = faces(uv, size)
    paint_all(t, uv, size, FEATHER)
    t.rect(*f["down"], BELLY)
    for side in ("west", "east"):
        feather_rows(t, f[side], FEATHER, FEATHER_D)
        u, v, w, h = f[side]
        t.rect(u, v + h - 2, w, 2, BELLY)
    t.rect(*f["north"], BELLY)  # 胸は白

    # --- 胸 [8,7,4] uv(50,0) ---
    uv, size = (50, 0), (8, 7, 4)
    paint_all(t, uv, size, BELLY)
    f = faces(uv, size)
    t.rect(*f["up"], FEATHER)

    # --- 首 [4,5,6] uv(76,0) ---
    uv, size = (76, 0), (4, 5, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, FEATHER)
    t.rect(*f["north"], BELLY)

    # --- 頭 [6,6,6] uv(98,0) ---
    uv, size = (98, 0), (6, 6, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, FEATHER)
    t.rect(*f["up"], FEATHER_D)
    for side in ("west", "east"):  # 目: 正面寄り上方に琥珀
        u, v, w, h = f[side]
        if side == "west":
            t.rect(u + 1, v + 2, 2, 2, EYE)
            t.dot(u + 1, v + 2, EYE_D)
        else:
            t.rect(u + w - 3, v + 2, 2, 2, EYE)
            t.dot(u + w - 2, v + 2, EYE_D)

    # --- 嘴 [4,2,4] uv(50,13) ---
    paint_all(t, (50, 13), (4, 2, 4), BEAK)

    # --- 角 [1,6,1] uv(68,13) ---
    paint_all(t, (68, 13), (1, 6, 1), HORN)

    # --- 冠羽 [2,4,1] uv(74,13) ---
    paint_all(t, (74, 13), (2, 4, 1), CREST)

    # --- 翼・内 [11,1,9] uv(0,24) ---
    uv, size = (0, 24), (11, 1, 9)
    f = faces(uv, size)
    paint_all(t, uv, size, WING_UP)
    t.rect(*f["down"], BELLY)
    u, v, w, h = f["up"]
    for i in range(3):
        t.rect(u + 3 + i * 3, v, 1, h, FEATHER_DD)

    # --- 翼・外 [12,1,7] uv(42,24) ---
    uv, size = (42, 24), (12, 1, 7)
    f = faces(uv, size)
    paint_all(t, uv, size, FEATHER_D)
    t.rect(*f["down"], FEATHER)
    u, v, w, h = f["up"]
    t.rect(u + w - 3, v, 3, h, WING_TIP)

    # --- 風切羽 [4,1,2] uv(82,24) ---
    paint_all(t, (82, 24), (4, 1, 2), FEATHER_DD)

    # --- 尾柄 [4,3,8] uv(0,36) ---
    paint_all(t, (0, 36), (4, 3, 8), FEATHER)

    # --- 尾扇 [14,1,6] uv(26,36) ---
    uv, size = (26, 36), (14, 1, 6)
    f = faces(uv, size)
    paint_all(t, uv, size, FEATHER_D)
    u, v, w, h = f["up"]
    t.rect(u, v, w, 1, WING_TIP)
    t.rect(u, v + h - 1, w, 1, WING_TIP)
    t.rect(*f["down"], FEATHER)

    # --- 足 [2,3,2] uv(100,24) ---
    paint_all(t, (100, 24), (2, 3, 2), BEAK)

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
            "name": "body", "parent": "root", "pivot": [0, 15, 0],
            "cubes": [
                cube([-5, 11, -7], [10, 8, 14], [0, 0]),
                cube([-4, 10, -10], [8, 7, 4], [50, 0]),
                cube([1, 9, -3], [2, 3, 2], [100, 24]),
                cube([-3, 9, -3], [2, 3, 2], [100, 24]),
            ],
        },
        {"name": "neck_base", "parent": "body", "pivot": [0, 16, -6]},
        {
            "name": "neck", "parent": "neck_base", "pivot": [0, 16, -6],
            "cubes": [cube([-2, 14, -11], [4, 5, 6], [76, 0])],
        },
        {
            "name": "head", "parent": "neck", "pivot": [0, 17, -10],
            "cubes": [
                cube([-3, 15, -16], [6, 6, 6], [98, 0]),
                cube([-2, 15, -20], [4, 2, 4], [50, 13]),
                cube([-1, 14, -19], [2, 1, 3], [50, 13]),
                cube([1, 20, -13], [1, 6, 1], [68, 13],
                     pivot=[1.5, 20, -12.5], rotation=[40, 0, -12]),
                cube([-2, 20, -13], [1, 6, 1], [68, 13],
                     pivot=[-1.5, 20, -12.5], rotation=[40, 0, 12]),
                cube([-1, 20, -11], [2, 4, 1], [74, 13],
                     pivot=[0, 20, -11], rotation=[-30, 0, 0]),
            ],
        },
        {
            "name": "wing_l", "parent": "body", "pivot": [5, 17, -1],
            "cubes": [cube([5, 17, -5], [11, 1, 9], [0, 24])],
        },
        {
            "name": "wing_l_tip", "parent": "wing_l", "pivot": [16, 17, -1],
            "cubes": [
                cube([16, 17, -4], [12, 1, 7], [42, 24]),
                cube([27, 17, -4], [4, 1, 2], [82, 24]),
                cube([27, 17, -1], [4, 1, 2], [82, 24]),
                cube([27, 17, 2], [4, 1, 2], [82, 24]),
            ],
        },
        {
            "name": "wing_r", "parent": "body", "pivot": [-5, 17, -1],
            "cubes": [cube([-16, 17, -5], [11, 1, 9], [0, 24])],
        },
        {
            "name": "wing_r_tip", "parent": "wing_r", "pivot": [-16, 17, -1],
            "cubes": [
                cube([-28, 17, -4], [12, 1, 7], [42, 24]),
                cube([-31, 17, -4], [4, 1, 2], [82, 24]),
                cube([-31, 17, -1], [4, 1, 2], [82, 24]),
                cube([-31, 17, 2], [4, 1, 2], [82, 24]),
            ],
        },
        {
            "name": "tail_base", "parent": "body", "pivot": [0, 15, 6],
            "cubes": [cube([-2, 14, 6], [4, 3, 8], [0, 36])],
        },
        {
            "name": "tail_fan", "parent": "tail_base", "pivot": [0, 15, 13],
            "cubes": [cube([-7, 14, 12], [14, 1, 6], [26, 36])],
        },
    ]
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.kiriwatari",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 6,
                    "visible_bounds_height": 3.5,
                    "visible_bounds_offset": [0, 1, 0],
                },
                "bones": bones,
            }
        ],
    }


def main():
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "entity"), exist_ok=True)
    with open(os.path.join(HERE, "models", "entity", "kiriwatari.geo.json"), "w") as f:
        json.dump(build_geometry(), f, indent=1)
    save_png(build_texture(), os.path.join(HERE, "textures", "entity", "kiriwatari.png"))
    print("wrote geometry + texture")


if __name__ == "__main__":
    main()

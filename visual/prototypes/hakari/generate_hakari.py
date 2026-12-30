#!/usr/bin/env python3
"""門番測量機「はかり」生成器。

STORY_BIBLE §5.10 / VISUAL_DESIGN §4 の保守機械「門番測量機 はかり」を、
完全新規ジオメトリで起こす。石と真鍮の複合材、水準器の柱と振り子、
両脇の歯車、封鎖用の腕木が動く部分。
歯車・振り子・腕木・風見の動きはアニメーション側 (Molang) で回す。

出力:
  models/entity/hakari.geo.json
  textures/entity/hakari.png   (128x64, RGBA, 非インターレース, sRGB チャンク付き)
  entity/hakari.entity.json    (クライアント定義)
  entity/hakari.bp.json        (サーバー定義の控え)
"""
import io
import json
import os
import struct
import zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 128, 64

# ---- パレット (VISUAL_DESIGN §4: 石 + 真鍮 + 計器の赤) ----
STONE = (141, 141, 132, 255)
STONE_D = (110, 110, 102, 255)
STONE_L = (168, 168, 158, 255)
BRASS = (176, 141, 74, 255)
BRASS_D = (138, 109, 53, 255)
IRON = (74, 74, 80, 255)
RUST = (146, 96, 58, 255)
EYE_RED = (198, 52, 44, 255)
EYE_CORE = (255, 214, 170, 255)
GLASS = (186, 226, 214, 255)      # 水準器の気泡管


def save_png(img, path):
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


def rivets(tex, rect, color):
    u, v, w, h = rect
    for (du, dv) in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)):
        tex.dot(u + du, v + dv, color)


def build_texture():
    t = Tex()

    # --- 筐体 [18,11,18] uv(0,0) ---
    uv, size = (0, 0), (18, 11, 18)
    f = faces(uv, size)
    paint_all(t, uv, size, STONE)
    t.rect(*f["up"], STONE_L)
    t.rect(*f["down"], STONE_D)
    for side in ("west", "east", "south", "north"):
        u, v, w, h = f[side]
        t.rect(u, v, w, 2, STONE_D)            # 上端の継ぎ目
        t.rect(u, v + h - 2, w, 2, STONE_D)    # 下端の継ぎ目
        rivets(t, f[side], IRON)
        t.dot(u + 3, v + 5, RUST)              # 錆の染み
        t.dot(u + w - 4, v + 7, RUST)

    # --- 真鍮バンド [19,2,19] uv(0,30) ---
    uv, size = (0, 30), (19, 2, 19)
    f = faces(uv, size)
    paint_all(t, uv, size, BRASS)
    for side in ("west", "east", "south", "north"):
        u, v, w, h = f[side]
        t.rect(u, v, w, 1, BRASS_D)
        rivets(t, f[side], STONE_D)

    # --- 前面パネル [12,4,3] uv(74,0): 計器の赤い目 ---
    uv, size = (74, 0), (12, 4, 3)
    f = faces(uv, size)
    paint_all(t, uv, size, IRON)
    u, v, w, h = f["north"]
    t.rect(u, v, w, h, BRASS_D)
    t.rect(u + 4, v + 1, 4, 3, IRON)
    t.rect(u + 5, v + 1, 2, 2, EYE_RED)
    t.dot(u + 5, v + 1, EYE_CORE)
    t.rect(u + 1, v + 1, 2, 2, GLASS)          # 水準器の気泡管
    t.dot(u + 1, v + 1, EYE_CORE)

    # --- 脚 [4,10,4] uv(74,10) ---
    uv, size = (74, 10), (4, 10, 4)
    f = faces(uv, size)
    paint_all(t, uv, size, STONE_D)
    for side in ("west", "north", "east", "south"):
        u, v, w, h = f[side]
        t.rect(u + 1, v, 2, h, BRASS_D)        # 脚の真鍮の芯

    # --- 足 [5,2,5] uv(92,10) ---
    paint_all(t, (92, 10), (5, 2, 5), IRON)

    # --- 歯車・板A [2,10,3] uv(74,27) / 板B [2,3,10] uv(86,27) ---
    for uv, size in (((74, 27), (2, 10, 3)), ((86, 27), (2, 3, 10))):
        f = faces(uv, size)
        paint_all(t, uv, size, BRASS)
        for side in ("west", "east"):
            u, v, w, h = f[side]
            t.rect(u, v, w, h, BRASS_D)
            t.rect(u + w // 2 - 1, v + h // 2 - 1, 2, 2, IRON)

    # --- 柱 [2,11,2] uv(112,0) ---
    paint_all(t, (112, 0), (2, 11, 2), STONE)

    # --- 梁 [16,2,2] uv(74,41) ---
    f = faces((74, 41), (16, 2, 2))
    paint_all(t, (74, 41), (16, 2, 2), STONE)
    t.rect(*f["north"], STONE_L)

    # --- 振り子の棒 [2,11,2] uv(112,14) ---
    paint_all(t, (112, 14), (2, 11, 2), IRON)

    # --- 振り子の重り [6,5,5] uv(74,46) ---
    uv, size = (74, 46), (6, 5, 5)
    f = faces(uv, size)
    paint_all(t, uv, size, BRASS)
    for side in ("west", "north", "east", "south"):
        u, v, w, h = f[side]
        t.rect(u + 2, v + 1, 2, 3, BRASS_D)    # 刻まれた目盛

    # --- 腕木 [2,2,10] uv(104,46): 赤白の封鎖表示 ---
    uv, size = (104, 46), (2, 2, 10)
    f = faces(uv, size)
    paint_all(t, uv, size, BRASS_D)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        for i in range(0, w, 4):
            t.rect(u + i, v, 2, h, EYE_RED)

    # --- 風見 [8,1,2] uv(0,51) ---
    paint_all(t, (0, 51), (8, 1, 2), BRASS)

    # --- ハブ [2,3,3] uv(24,51) ---
    paint_all(t, (24, 51), (2, 3, 3), IRON)

    return t.img


def cube(origin, size, uv):
    return {"origin": origin, "size": size, "uv": uv}


def build_geometry():
    bones = [
        {"name": "root", "pivot": [0, 0, 0]},
    ]
    # 脚 (対角歩行: fl+br / fr+bl)
    for name, px, pz in (("leg_fl", 6, -6), ("leg_fr", -6, -6),
                         ("leg_bl", 6, 6), ("leg_br", -6, 6)):
        bones.append({
            "name": name, "parent": "root", "pivot": [px, 12, pz],
            "cubes": [
                cube([px - 2, 2, pz - 2], [4, 10, 4], [74, 10]),
                cube([px - 2.5, 0, pz - 2.5], [5, 2, 5], [92, 10]),
            ],
        })
    bones.append({
        "name": "body", "parent": "root", "pivot": [0, 18, 0],
        "cubes": [
            cube([-9, 13, -9], [18, 11, 18], [0, 0]),
            cube([-9.5, 12, -9.5], [19, 2, 19], [0, 30]),
            cube([-6, 17, -11], [12, 4, 3], [74, 0]),
            cube([6, 24, -9], [2, 12, 2], [112, 0]),     # 水準器の柱・左
            cube([-8, 24, -9], [2, 12, 2], [112, 0]),    # 水準器の柱・右
            cube([-8, 36, -9], [16, 2, 2], [74, 41]),    # 梁
        ],
    })
    bones.append({
        "name": "gear_l", "parent": "body", "pivot": [10, 18, 0],
        "cubes": [
            cube([9, 13, -1.5], [2, 10, 3], [74, 27]),
            cube([9, 16.5, -5], [2, 3, 10], [86, 27]),
            cube([9.5, 16.5, -1.5], [2, 3, 3], [24, 51]),
        ],
    })
    bones.append({
        "name": "gear_r", "parent": "body", "pivot": [-10, 18, 0],
        "cubes": [
            cube([-11, 13, -1.5], [2, 10, 3], [74, 27]),
            cube([-11, 16.5, -5], [2, 3, 10], [86, 27]),
            cube([-11.5, 16.5, -1.5], [2, 3, 3], [24, 51]),
        ],
    })
    bones.append({
        "name": "pendulum", "parent": "body", "pivot": [0, 37, -8],
        "cubes": [
            cube([-1, 26, -9], [2, 11, 2], [112, 14]),
            cube([-3, 21, -11], [6, 5, 5], [74, 46]),
        ],
    })
    bones.append({
        "name": "gate_arm", "parent": "body", "pivot": [9, 21, -8],
        "cubes": [
            cube([8, 20, -18], [2, 2, 10], [104, 46]),
        ],
    })
    bones.append({
        "name": "vane", "parent": "body", "pivot": [0, 39, -8],
        "cubes": [
            cube([-4, 38, -9], [8, 1, 2], [0, 51]),
            cube([-1, 38, -12], [2, 1, 8], [0, 51]),
        ],
    })
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.hakari",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 4,
                    "visible_bounds_height": 4,
                    "visible_bounds_offset": [0, 1.8, 0],
                },
                "bones": bones,
            }
        ],
    }


def main():
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "entity"), exist_ok=True)
    with open(os.path.join(HERE, "models", "entity", "hakari.geo.json"), "w") as f:
        json.dump(build_geometry(), f, indent=1)
    save_png(build_texture(), os.path.join(HERE, "textures", "entity", "hakari.png"))
    print("wrote geometry + texture")


if __name__ == "__main__":
    main()

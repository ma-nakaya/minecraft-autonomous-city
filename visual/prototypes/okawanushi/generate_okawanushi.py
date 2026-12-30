#!/usr/bin/env python3
"""大河の主「おおかわぬし」生成器。

STORY_BIBLE §5.11（水の柱の召喚獣候補＝大河の主、巨大な水棲の魔獣）を、
完全新規ジオメトリで起こす。全長約100px（BP の scale 1.6 で約10ブロック）。
体節を鎖状に繋ぎ、遊泳アニメーションでうねらせる。
背鰭が水面から出る大きさで、検証ワールドの池を回遊する（操舵はスクリプト側）。

出力:
  models/entity/okawanushi.geo.json
  textures/entity/okawanushi.png   (256x128, RGBA, 非インターレース, sRGB チャンク付き)
  entity/okawanushi.entity.json    (クライアント定義)
  entity/okawanushi.bp.json        (サーバー定義の控え)
"""
import io
import json
import os
import struct
import zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_W, TEX_H = 256, 128

# ---- パレット (水の柱: 藍灰 + 青緑、腹は淡く、目は琥珀) ----
TOP = (30, 66, 84, 255)        # 背の深い藍
SIDE = (47, 93, 114, 255)      # 体側
SIDE_L = (74, 122, 140, 255)   # 鱗の明部
BELLY = (199, 213, 204, 255)   # 腹の淡色
FIN = (110, 151, 168, 255)     # 鰭の膜
FIN_D = (62, 102, 122, 255)    # 鰭の条
EYE = (255, 186, 64, 255)      # 琥珀の目
EYE_D = (26, 18, 11, 255)
WHISKER = (214, 224, 216, 255)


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


def paint_body(tex, uv, size, with_eyes=False):
    """胴体節の共通塗り: 背は深藍、体側は鱗模様、腹は淡色。"""
    f = faces(uv, size)
    paint_all(tex, uv, size, SIDE)
    tex.rect(*f["up"], TOP)
    tex.rect(*f["down"], BELLY)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        tex.rect(u, v + h - 3, w, 3, BELLY)
        # 鱗: ずらした点の列
        for row in range(1, h - 3, 3):
            off = 2 if (row // 3) % 2 else 0
            for x in range(off, w - 1, 5):
                tex.dot(u + x, v + row, SIDE_L)
                tex.dot(u + x + 1, v + row, SIDE_L)
        if with_eyes:
            # 目: 正面 (-z) 寄り・上方。west面は u が +z→-z 方向
            if side == "west":
                tex.rect(u + 1, v + 3, 3, 3, EYE)
                tex.dot(u + 2, v + 4, EYE_D)
            else:
                tex.rect(u + w - 4, v + 3, 3, 3, EYE)
                tex.dot(u + w - 3, v + 4, EYE_D)
    u, v, w, h = f["south"]
    tex.rect(u, v + h - 3, w, 3, BELLY)


def paint_fin(tex, uv, size):
    f = faces(uv, size)
    paint_all(tex, uv, size, FIN)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        for x in range(1, w, 3):
            tex.rect(u + x, v, 1, h, FIN_D)


def build_texture():
    t = Tex()

    # --- 頭 [14,12,16] uv(0,0) ---
    paint_body(t, (0, 0), (14, 12, 16), with_eyes=True)

    # --- 鼻先 [10,7,8] uv(64,0) ---
    uv, size = (64, 0), (10, 7, 8)
    f = faces(uv, size)
    paint_all(t, uv, size, SIDE)
    t.rect(*f["up"], TOP)
    t.rect(*f["down"], BELLY)
    t.rect(*f["north"], BELLY)

    # --- 髭 [1,1,8] uv(104,0) ---
    paint_all(t, (104, 0), (1, 1, 8), WHISKER)

    # --- 中胴 [16,14,24] uv(0,32) ---
    paint_body(t, (0, 32), (16, 14, 24))

    # --- 後胴 [14,12,22] uv(88,32) ---
    paint_body(t, (88, 32), (14, 12, 22))

    # --- 尾柄 [6,7,12] uv(164,32) ---
    paint_body(t, (164, 32), (6, 7, 12))

    # --- 背鰭・大 [2,9,14] uv(0,76) / 背鰭・小 [2,6,10] uv(36,76) ---
    paint_fin(t, (0, 76), (2, 9, 14))
    paint_fin(t, (36, 76), (2, 6, 10))

    # --- 尾鰭 [2,18,10] uv(64,76) ---
    paint_fin(t, (64, 76), (2, 18, 10))

    # --- 胸鰭 [10,1,6] uv(92,76) ---
    paint_fin(t, (92, 76), (10, 1, 6))

    # --- 頭の鰭 [2,6,8] uv(128,76) ---
    paint_fin(t, (128, 76), (2, 6, 8))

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
            "name": "body_front", "parent": "root", "pivot": [0, 8, -22],
            "cubes": [
                cube([-7, 2, -38], [14, 12, 16], [0, 0]),
                cube([-5, 3, -46], [10, 7, 8], [64, 0]),
                cube([-1, 14, -34], [2, 6, 8], [128, 76]),
                cube([4, 4, -52], [1, 1, 8], [104, 0],
                     pivot=[4.5, 4.5, -44], rotation=[0, -25, 0]),
                cube([-5, 4, -52], [1, 1, 8], [104, 0],
                     pivot=[-4.5, 4.5, -44], rotation=[0, 25, 0]),
            ],
        },
        {
            "name": "fin_l", "parent": "body_front", "pivot": [7, 5, -28],
            "rotation": [0, 0, -15],
            "cubes": [cube([7, 4, -31], [10, 1, 6], [92, 76])],
        },
        {
            "name": "fin_r", "parent": "body_front", "pivot": [-7, 5, -28],
            "rotation": [0, 0, 15],
            "cubes": [cube([-17, 4, -31], [10, 1, 6], [92, 76])],
        },
        {
            "name": "body_mid", "parent": "body_front", "pivot": [0, 8, -20],
            "cubes": [
                cube([-8, 1, -20], [16, 14, 24], [0, 32]),
                cube([-1, 15, -16], [2, 9, 14], [0, 76]),
            ],
        },
        {
            "name": "body_rear", "parent": "body_mid", "pivot": [0, 8, 4],
            "cubes": [
                cube([-7, 2, 4], [14, 12, 22], [88, 32]),
                cube([-1, 14, 10], [2, 6, 10], [36, 76]),
            ],
        },
        {
            "name": "tail", "parent": "body_rear", "pivot": [0, 8, 26],
            "cubes": [
                cube([-3, 5, 26], [6, 7, 12], [164, 32]),
                cube([-1, 0, 36], [2, 18, 10], [64, 76]),
            ],
        },
    ]
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.okawanushi",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 8,
                    "visible_bounds_height": 4,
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
    with open(os.path.join(HERE, "models", "entity", "okawanushi.geo.json"), "w") as f:
        json.dump(build_geometry(), f, indent=1)
    save_png(build_texture(), os.path.join(HERE, "textures", "entity", "okawanushi.png"))
    print("wrote geometry + texture")


if __name__ == "__main__":
    main()

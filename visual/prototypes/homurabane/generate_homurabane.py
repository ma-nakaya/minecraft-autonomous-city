#!/usr/bin/env python3
"""焔翼飛竜「ほむらばね」生成器。

モンスターハンターの文法（大型飛竜・部位・攻撃パターン・怒り・部位破壊）を
持つ独自デザインのボス飛竜。カプコンの素材は使わず、造形・配色は全て新規。

造形 (2026-12-30 作り直し): 本人の指摘「鳥みたい」を受け、シルエットを
大鳥/グライダーから飛竜 (ワイバーン) へ寄せた。
- 体幹は太く筋肉質に (胸を厚く下げ、首は太く短く、頭は大きく幅広い吻)
- 脚は太い後脚 + 大きな黒爪。二脚 + 翼腕の構成が読めるプロポーション
- 翼は平らな一枚板にせず、腕の骨格・指の筋・翼爪を持たせ、
  静止/歩行では上に折り畳む (アニメーション側の fold 値と対)
- 背棘は黒く密に並べ、尾は重く棘と尾扇の質量を上げた
- 色は赤い鱗 + 生成りの腹板・翼膜。喉の燃える橙は固有要素として残す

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
SCALE = (158, 44, 36, 255)       # 赤い鱗
SCALE_D = (116, 30, 26, 255)
SCALE_DD = (82, 21, 19, 255)
SCALE_L = (188, 76, 54, 255)
BELLY = (232, 220, 192, 255)     # 生成りの腹板
BELLY_D = (196, 180, 146, 255)
THROAT = (216, 132, 52, 255)     # 燃える喉 (固有要素)
THROAT_D = (178, 96, 34, 255)
MEMBRANE = (226, 214, 188, 255)  # 翼膜: 生成り
MEMBRANE_D = (186, 168, 138, 255)
STRUT = (122, 46, 34, 255)       # 翼の指の筋: 赤茶
HORN = (52, 40, 34, 255)         # 角: 暗い炭茶
HORN_D = (30, 23, 20, 255)
SPIKE = (34, 30, 32, 255)        # 背棘・尾棘: 黒
CLAW = (26, 23, 23, 255)         # 爪: 黒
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
    "body": ((0, 0), (18, 15, 24)),
    "chest": ((88, 0), (16, 16, 11)),
    "hips": ((146, 0), (15, 13, 10)),
    "neck": ((200, 0), (10, 11, 10)),
    "head": ((0, 44), (13, 11, 15)),
    "snout": ((60, 44), (10, 7, 7)),
    "jaw": ((98, 44), (11, 4, 13)),
    "horn": ((150, 44), (4, 4, 19)),
    "spike_blk": ((200, 44), (2, 6, 2)),
    "fang": ((214, 44), (2, 3, 2)),
    "wing_arm": ((0, 76), (20, 4, 9)),
    "wing_fore": ((62, 76), (18, 3, 7)),
    "membrane": ((116, 76), (17, 1, 13)),
    "thigh": ((180, 76), (8, 14, 10)),
    "shin": ((220, 76), (6, 9, 6)),
    "foot": ((0, 104), (7, 3, 11)),
    "claw": ((40, 104), (2, 2, 5)),
    "tail_base": ((58, 100), (11, 10, 18)),
    "tail_mid": ((120, 100), (9, 8, 18)),
    "tail_tip": ((178, 100), (5, 12, 16)),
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
    t.rect(*f["north"], SCALE_D)
    t.rect(*f["south"], SCALE_D)
    # 胸 (前面は燃える喉、下面は生成り)
    uv, size = UV["chest"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD)
    belly_plates(t, f["north"], THROAT, THROAT_D)
    belly_plates(t, f["down"], BELLY, BELLY_D)
    # 腰
    uv, size = UV["hips"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE, SCALE_D)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    t.rect(*f["down"], BELLY_D)
    # 首 (前面は燃える喉)
    uv, size = UV["neck"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    belly_plates(t, f["north"], THROAT, THROAT_D)
    t.rect(*f["down"], SCALE_D)
    # 頭
    uv, size = UV["head"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=3)
    t.rect(*f["north"], SCALE_L)                     # 顔面は明るい赤
    u, v, w, h = f["north"]
    t.rect(u, v, w, 3, SCALE_DD)                      # 重い眉の張り出し
    t.rect(u + 1, v + h - 2, 2, 1, SCALE_DD)          # 鼻孔 (吻側と合わせて)
    t.rect(u + w - 3, v + h - 2, 2, 1, SCALE_DD)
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
    # 吻 (幅広い口先。嘴にしない)
    uv, size = UV["snout"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=2)
    t.rect(*f["north"], SCALE_L)
    u, v, w, h = f["north"]
    t.rect(u + 1, v + h - 3, 2, 2, SCALE_DD)          # 鼻孔
    t.rect(u + w - 3, v + h - 3, 2, 2, SCALE_DD)
    t.rect(u, v + h - 1, w, 1, SCALE_D)               # 口の線
    t.rect(*f["down"], SCALE_D)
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
    # 角 (暗い炭茶 + 輪)
    uv, size = UV["horn"]
    paint_all(t, uv, size, HORN)
    for name, r in faces(uv, size).items():
        u, v, w, h = r
        if name in ("west", "east", "north", "south"):
            for y in range(3, h, 4):
                t.rect(u, v + y, w, 1, HORN_D)
    # 黒棘・牙・爪
    paint_all(t, *UV["spike_blk"], SPIKE)
    paint_all(t, *UV["fang"], TEETH)
    paint_all(t, *UV["claw"], CLAW)
    # 翼の腕・前腕 (暗い赤の鱗)
    uv, size = UV["wing_arm"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=2)
    uv, size = UV["wing_fore"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    scale_rows(t, f["up"], SCALE_D, SCALE_DD, rows=2)
    # 翼膜: 生成り + 放射状の指の筋 + 後縁の影
    uv, size = UV["membrane"]
    f = faces(uv, size)
    for name in ("up", "down"):
        u, v, w, h = f[name]
        t.rect(u, v, w, h, MEMBRANE)
        for x in range(0, w, 3):
            t.rect(u + x, v, 1, h, STRUT)
        for i in range(3):
            t.rect(u, v + h - 1 - i, w, 1, MEMBRANE_D if i < 2 else STRUT)
        t.rect(u, v, w, 1, SCALE_D)
    for name in ("west", "east", "north", "south"):
        t.rect(*f[name], STRUT)
    # 脚 (太い腿は赤い鱗、脛は暗く、足は赤茶)
    uv, size = UV["thigh"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE)
    scale_rows(t, f["west"], SCALE, SCALE_D)
    scale_rows(t, f["east"], SCALE, SCALE_D)
    scale_rows(t, f["north"], SCALE, SCALE_D)
    uv, size = UV["shin"]
    paint_all(t, uv, size, SCALE_D)
    uv, size = UV["foot"]
    paint_all(t, uv, size, SCALE_D)
    # 尾
    for key in ("tail_base", "tail_mid"):
        uv, size = UV[key]
        f = faces(uv, size)
        paint_all(t, uv, size, SCALE)
        scale_rows(t, f["up"], SCALE, SCALE_D, rows=3)
        scale_rows(t, f["west"], SCALE, SCALE_D, rows=3)
        scale_rows(t, f["east"], SCALE, SCALE_D, rows=3)
        belly_plates(t, f["down"], BELLY, BELLY_D)
    uv, size = UV["tail_tip"]
    f = faces(uv, size)
    paint_all(t, uv, size, SCALE_D)
    for side in ("west", "east"):                     # 尾扇: 生成りの膜 + 黒い縁
        u, v, w, h = f[side]
        t.rect(u, v, w, h, MEMBRANE)
        t.rect(u, v, 2, h, SPIKE)
        t.rect(u + w - 2, v, 2, h, SPIKE)
        t.rect(u, v, w, 1, STRUT)
        t.rect(u, v + h - 1, w, 1, STRUT)
    t.rect(*f["up"], SCALE_DD)
    t.rect(*f["down"], SCALE_DD)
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
    """全体を焦げ赤く + 目を赤く発光 + 首と胴に燃える亀裂。"""
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (min(255, int(r * 1.06)), int(g * 0.74), int(b * 0.70), a)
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


def spine_cube(x, y, z, lean=-22):
    """背棘: 黒い小棘を後ろへ倒して置く。"""
    return cube([x, y, z], [2, 6, 2], UV["spike_blk"][0],
                pivot=[x + 1, y, z + 1], rotation=[lean, 0, 0])


def mirror_x(c):
    """+X 側キューブを -X 側へ鏡像化する。"""
    o = list(c["origin"])
    s = c["size"]
    o[0] = -(o[0] + s[0])
    m = {"origin": o, "size": list(s), "uv": c["uv"]}
    if "pivot" in c:
        p = list(c["pivot"])
        p[0] = -p[0]
        m["pivot"] = p
    if "rotation" in c:
        r = list(c["rotation"])
        r[1] = -r[1]
        r[2] = -r[2]
        m["rotation"] = r
    return m


def build_geometry():
    # ---- 翼 (左 = +X 側を定義し、右は鏡像) ----
    wing_l_cubes = [
        cube([5, 25, -11], [7, 7, 11], UV["wing_arm"][0]),      # 肩の筋肉
        cube([8, 27, -10], [20, 4, 9], UV["wing_arm"][0]),      # 腕
    ]
    wing_l_mid_cubes = [
        cube([28, 27, -9], [18, 3, 7], UV["wing_fore"][0]),     # 前腕
        cube([26, 26, -2], [17, 1, 13], UV["membrane"][0]),     # 膜
        cube([28, 27, 2], [16, 1, 2], UV["wing_fore"][0]),      # 指の筋
        cube([28, 27, 7], [16, 1, 2], UV["wing_fore"][0]),      # 指の筋
        cube([26, 21, -8], [3, 6, 3], UV["claw"][0],            # 翼爪 (黒)
             pivot=[28, 27, -7], rotation=[24, 0, -12]),
    ]
    wing_l_tip_cubes = [
        cube([46, 27, -8], [14, 2, 5], UV["wing_fore"][0]),     # 先端の腕
        cube([44, 26, -3], [14, 1, 11], UV["membrane"][0]),     # 先端の膜
        cube([46, 27, 4], [12, 1, 2], UV["wing_fore"][0]),      # 指の筋
    ]
    # ---- 脚 (左 = +X 側) ----
    thigh_l = [cube([3, 6, 4], [8, 14, 10], UV["thigh"][0])]
    shin_l = [
        cube([4, 1, 7], [6, 9, 6], UV["shin"][0]),
        cube([3.5, 0, -2], [7, 3, 11], UV["foot"][0]),
        cube([3.8, 0, -6.5], [2, 2, 5], UV["claw"][0], pivot=[4.8, 2, -2], rotation=[10, 0, 0]),
        cube([6.2, 0, -6.5], [2, 2, 5], UV["claw"][0], pivot=[7.2, 2, -2], rotation=[10, 0, 0]),
        cube([8.6, 0, -6.5], [2, 2, 5], UV["claw"][0], pivot=[9.6, 2, -2], rotation=[10, 0, 0]),
    ]

    bones = [
        {"name": "root", "pivot": [0, 0, 0]},
        {
            "name": "body", "parent": "root", "pivot": [0, 21, 0],
            "cubes": [
                cube([-9, 14, -10], [18, 15, 24], UV["body"][0]),       # 胴 (太く)
                cube([-8, 12, -19], [16, 16, 11], UV["chest"][0]),      # 胸 (厚く・低く)
                cube([-7.5, 15, 10], [15, 13, 10], UV["hips"][0]),      # 腰
                spine_cube(-1, 27, -6), spine_cube(-1, 27, -1),
                spine_cube(-1, 27, 4), spine_cube(-1, 27, 9),
                spine_cube(-1, 26, 14),
            ],
        },
        # 首の付け根に静的な前傾を持たせ、頭を低く構える (neck_base はアニメ対象外)
        {"name": "neck_base", "parent": "body", "pivot": [0, 26, -13], "rotation": [10, 0, 0]},
        {
            "name": "neck", "parent": "neck_base", "pivot": [0, 26, -13],
            "cubes": [
                cube([-5, 22, -22], [10, 11, 10], UV["neck"][0]),       # 太く短い首
                spine_cube(-1, 30, -19, lean=-24), spine_cube(-1, 29, -15, lean=-24),
            ],
        },
        {
            "name": "head", "parent": "neck", "pivot": [0, 29, -19],
            "cubes": [
                cube([-6.5, 25, -33], [13, 11, 15], UV["head"][0]),     # 大きな頭
                cube([-5, 23, -39], [10, 7, 7], UV["snout"][0]),        # 幅広い吻
                cube([-6.5, 35, -32], [13, 3, 7], UV["head"][0]),       # 眉の張り出し
                cube([3, 35, -25], [4, 4, 19], UV["horn"][0],           # 角 (太く長く後ろへ)
                     pivot=[5, 36, -24], rotation=[58, 0, -18]),
                cube([-7, 35, -25], [4, 4, 19], UV["horn"][0],
                     pivot=[-5, 36, -24], rotation=[58, 0, 18]),
                spine_cube(-1, 35, -28, lean=-20), spine_cube(-1, 35, -24, lean=-20),
                spine_cube(-1, 34, -20, lean=-20),
                cube([3, 20, -36], [2, 3, 2], UV["fang"][0]),           # 牙
                cube([-5, 20, -36], [2, 3, 2], UV["fang"][0]),
            ],
        },
        {
            "name": "jaw", "parent": "head", "pivot": [0, 25, -20],
            "cubes": [
                cube([-5.5, 20, -35], [11, 4, 13], UV["jaw"][0]),       # 強い顎
                cube([-1, 17.5, -29], [2, 3, 2], UV["spike_blk"][0],
                     pivot=[0, 20, -28], rotation=[16, 0, 0]),          # 顎棘
            ],
        },
        {
            "name": "wing_l", "parent": "body", "pivot": [8, 28, -6],
            "cubes": wing_l_cubes,
        },
        {
            "name": "wing_l_mid", "parent": "wing_l", "pivot": [28, 28, -6],
            "cubes": wing_l_mid_cubes,
        },
        {
            "name": "wing_l_tip", "parent": "wing_l_mid", "pivot": [46, 28, -6],
            "cubes": wing_l_tip_cubes,
        },
        {
            "name": "wing_r", "parent": "body", "pivot": [-8, 28, -6],
            "cubes": [mirror_x(c) for c in wing_l_cubes],
        },
        {
            "name": "wing_r_mid", "parent": "wing_r", "pivot": [-28, 28, -6],
            "cubes": [mirror_x(c) for c in wing_l_mid_cubes],
        },
        {
            "name": "wing_r_tip", "parent": "wing_r_mid", "pivot": [-46, 28, -6],
            "cubes": [mirror_x(c) for c in wing_l_tip_cubes],
        },
        {
            "name": "leg_l", "parent": "body", "pivot": [7, 18, 8],
            "cubes": thigh_l,
        },
        {
            "name": "leg_l_shin", "parent": "leg_l", "pivot": [7, 9, 9],
            "cubes": shin_l,
        },
        {
            "name": "leg_r", "parent": "body", "pivot": [-7, 18, 8],
            "cubes": [mirror_x(c) for c in thigh_l],
        },
        {
            "name": "leg_r_shin", "parent": "leg_r", "pivot": [-7, 9, 9],
            "cubes": [mirror_x(c) for c in shin_l],
        },
        {
            "name": "tail_base", "parent": "body", "pivot": [0, 23, 16],
            "cubes": [
                cube([-5.5, 18, 14], [11, 10, 18], UV["tail_base"][0]),  # 重い尾の付け根
                spine_cube(-1, 26, 20), spine_cube(-1, 26, 26),
            ],
        },
        {
            "name": "tail_mid", "parent": "tail_base", "pivot": [0, 22, 30],
            "cubes": [
                cube([-4.5, 18, 30], [9, 8, 18], UV["tail_mid"][0]),
                spine_cube(-1, 24, 36), spine_cube(-1, 23, 42),
            ],
        },
        {
            "name": "tail_tip", "parent": "tail_mid", "pivot": [0, 21, 46],
            "cubes": [
                cube([-2.5, 15, 44], [5, 12, 16], UV["tail_tip"][0]),   # 尾扇
                cube([2, 18, 50], [4, 4, 10], UV["spike_blk"][0],
                     pivot=[2, 20, 50], rotation=[0, 35, 0]),            # 尾扇の棘 (黒)
                cube([-6, 18, 50], [4, 4, 10], UV["spike_blk"][0],
                     pivot=[-4, 20, 50], rotation=[0, -35, 0]),
                spine_cube(-1, 25, 50, lean=-16),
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
                    "visible_bounds_width": 12,
                    "visible_bounds_height": 6,
                    "visible_bounds_offset": [0, 2.0, 0],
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
    """切断された尾の先端だけのジオメトリ (本体 tail_tip と同じ造形・同じアトラス座標)。"""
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
                            cube([-2.5, 0, -2], [5, 12, 16], UV["tail_tip"][0]),
                            cube([2, 3, 2], [4, 4, 10], UV["spike_blk"][0],
                                 pivot=[2, 5, 2], rotation=[0, 35, 0]),
                            cube([-6, 3, 2], [4, 4, 10], UV["spike_blk"][0],
                                 pivot=[-4, 5, 2], rotation=[0, -35, 0]),
                            spine_cube(-1, 10, 4, lean=-16),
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

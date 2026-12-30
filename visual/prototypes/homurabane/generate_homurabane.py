#!/usr/bin/env python3
"""焔翼飛竜「ほむらばね」生成器 (参照級・再設計版)。

モンスターハンターの文法（大型飛竜・部位・攻撃パターン・怒り・部位破壊）を
持つ独自デザインのボス飛竜。カプコンの素材は使わず、造形・配色は全て新規。

再設計 (2026-12-30): 本人の指摘「送った写真と似ても似つかない」を受け、
微調整ではなく再設計として作り直した。
- 細かさ: キューブ数を 65 → 200超へ。頭部は吻・下顎・眉・角3節・牙を
  別パーツ化し、首は3節の節構造、尾は節ごとに細くなる構成にした
- 首と頭: neck / neck_2 / neck_3 の3節で長く前に伸ばし、頭を前に構える。
  アニメーション側にも neck_2 / neck_3 の遅れ追随を追加して整合させた
  (tools/diag/rp/animations/homurabane.animation.json 側で対応)
- 翼: 肩→前腕→手の関節構成にし、手から4本の指の支柱が扇状に広がり、
  膜は支柱間のパネル分割 + 後縁の波打ち (一段引いたスカラップパネル) で作る
- 脚: 腿・脛・足・趾 (3趾×基節/先節/爪) を分けた
- 尾: tail_base / tail_mid / tail_tip の節ごとに細くし、先端に扇と棘
- テクスチャ: 256x256 (従来 256x128)。鱗は段々+斑+陰影で単色にしない。
  腹と膜は生成り、棘と爪は黒、角は象牙〜炭茶。喉の燃える橙は固有要素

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
TEX_W, TEX_H = 256, 256

# ---- パレット ----
SCALE = (158, 44, 36, 255)       # 赤い鱗
SCALE_D = (116, 30, 26, 255)
SCALE_DD = (82, 21, 19, 255)
SCALE_L = (196, 84, 58, 255)
SCALE_XL = (224, 122, 84, 255)
BELLY = (233, 221, 193, 255)     # 生成りの腹板
BELLY_D = (198, 182, 148, 255)
BELLY_DD = (164, 148, 116, 255)
THROAT = (219, 128, 46, 255)     # 燃える喉 (固有要素)
THROAT_D = (172, 88, 30, 255)
MEMBRANE = (228, 216, 190, 255)  # 翼膜: 生成り
MEMBRANE_D = (192, 174, 142, 255)
MEMBRANE_DD = (158, 138, 108, 255)
STRUT = (128, 50, 36, 255)       # 翼の指の筋: 赤茶
HORN = (216, 200, 168, 255)      # 角: 象牙 (根元)
HORN_D = (120, 96, 74, 255)      # 角: 先端側の炭茶
HORN_DD = (62, 48, 38, 255)
SPIKE = (36, 31, 33, 255)        # 背棘・尾棘: 黒
SPIKE_L = (74, 66, 70, 255)
CLAW = (28, 24, 24, 255)         # 爪: 黒
EYE = (255, 190, 64, 255)        # 琥珀の目
EYE_D = (26, 16, 8, 255)
EYE_RAGE = (255, 48, 22, 255)
EYE_RAGE_CORE = (255, 196, 120, 255)
TEETH = (240, 234, 216, 255)
SCAR = (232, 219, 200, 255)
EMBER = (255, 116, 28, 255)
EMBER_CORE = (255, 208, 110, 255)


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


# ---- UV パーツ登録と棚詰め配置 ----
# name -> size (w, h, d)。ジオメトリ側のキューブはこの size と一致させること
# (別 size のキューブが流用する場合は、その面が領域内に収まる場合のみ可)。
PARTS = {
    # 胴
    "chest": (22, 18, 16), "chest_f": (18, 14, 6), "torso": (20, 17, 19),
    "hips": (17, 15, 15), "belly": (13, 4, 10), "backplate": (16, 3, 12),
    "plate": (1, 5, 8), "spine": (2, 7, 2), "spine_big": (3, 9, 3),
    "shoulder": (9, 9, 12),
    # 首
    "neck1": (11, 12, 13), "neck2": (10, 11, 12), "neck3": (9, 10, 11),
    "ring1": (12, 13, 3), "ring2": (11, 12, 3), "ring3": (10, 11, 3),
    "throat": (8, 5, 11),
    # 頭
    "skull": (13, 11, 12), "brow": (13, 4, 8), "snout": (10, 7, 8),
    "snout_tip": (8, 5, 5), "jaw": (10, 4, 16), "jaw_tip": (7, 3, 6),
    "horn1": (5, 5, 11), "horn2": (4, 4, 10), "horn3": (3, 3, 9),
    "cheek": (2, 6, 2), "fang": (2, 5, 2), "tooth": (1, 2, 1),
    # 翼
    "wing_arm": (14, 5, 7), "wing_arm2": (10, 4, 6), "wing_fore": (20, 4, 6),
    "fore_tip": (8, 3, 5), "hand": (11, 3, 5),
    "finger_a": (2, 2, 18), "finger_b": (2, 2, 13),
    "membrane_a": (16, 1, 15), "membrane_b": (13, 1, 12),
    "membrane_c": (20, 1, 14), "wing_claw": (3, 7, 3),
    # 脚
    "thigh": (9, 12, 11), "thigh_low": (7, 7, 9), "shin": (5, 9, 6),
    "foot": (7, 3, 10), "toe": (3, 2, 5), "claw": (2, 2, 4),
    # 尾
    "tail1": (11, 10, 14), "tail2": (9, 8, 15), "tail3": (6, 6, 12),
    "fan": (1, 13, 14),
}
UV = {}


def pack_uv():
    """棚詰め: 背の高い順に横へ並べ、256x256 に収まることを保証する。"""
    items = []
    for name, (w, h, d) in PARTS.items():
        items.append((name, 2 * (w + d), d + h))
    items.sort(key=lambda t: -t[2])
    x = y = shelf_h = 0
    for name, fw, fh in items:
        if x + fw > TEX_W:
            x = 0
            y += shelf_h + 1
            shelf_h = 0
        UV[name] = (x, y)
        x += fw + 1
        shelf_h = max(shelf_h, fh)
    assert y + shelf_h <= TEX_H, f"UV overflow: {y + shelf_h} > {TEX_H}"


def part_faces(name):
    return faces(UV[name], PARTS[name])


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


def noise(x, y):
    return ((x * 73856093) ^ (y * 19349663)) % 100


def speckle(t, rect, color, density, seed=0):
    u, v, w, h = rect
    for y in range(v, v + h):
        for x in range(u, u + w):
            if noise(x + seed * 131, y + seed * 57) < density:
                t.dot(x, y, color)


def paint_all(t, name, color):
    for r in part_faces(name).values():
        t.rect(*r, color)


def scale_face(t, rect, base, dark, light, rows=None, speckle_d=7):
    """鱗の段々: 横段 + 段ごとのずれ + 上端の照り + 斑。単色にしない。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, base)
    if rows is None:
        rows = max(3, h // 3)
    step = max(2, h // rows)
    for i in range(rows + 1):
        y = v + step * i - 1
        if 0 <= y - v < h:
            t.rect(u, y, w, 1, dark)
    for row in range(rows):
        y0 = v + row * step
        off = 1 if row % 2 == 0 else 3
        for x in range(off, w - 1, 4):
            t.dot(u + x, y0, light)                    # 鱗の上端の照り
            if x + 2 < w:
                t.dot(u + x + 2, y0 + step - 1, dark)  # 鱗の下影
    speckle(t, rect, dark, speckle_d)
    speckle(t, rect, light, max(2, speckle_d // 2), seed=3)
    # 下端へ向けて僅かに暗く (陰影)
    if h >= 6:
        t.rect(u, v + h - 2, w, 1, dark)
        t.rect(u, v + h - 1, w, 1, dark)


def belly_face(t, rect, base, dark, dd):
    """腹板: 横帯の板 + 縦の継ぎ目 + ふち陰影。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, base)
    for x in range(3, w, 5):
        t.rect(u + x, v, 1, h, dark)
    t.rect(u, v, w, 1, dark)
    t.rect(u, v + h - 1, w, 1, dd)
    t.rect(u, v + 1, w, 1, base)
    speckle(t, rect, dark, 4)


def throat_face(t, rect):
    """燃える喉: 橙のグラデーション + 亀裂の暗線 + 芯の輝き。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, THROAT)
    # 中央が明るい
    for x in range(u + w // 4, u + (3 * w) // 4):
        t.rect(x, v + 1, 1, max(1, h - 2), (232, 152, 62, 255))
    speckle(t, rect, EMBER, 16, seed=5)
    speckle(t, rect, EMBER_CORE, 5, seed=9)
    # 亀裂 (縦の折れ線)
    for cx in (u + 2, u + w // 2, u + w - 3):
        y = v
        x = cx
        while y < v + h:
            t.dot(x, y, THROAT_D)
            y += 1
            if noise(x, y) % 3 == 0:
                x += 1 if noise(y, x) % 2 else -1
    t.rect(u, v + h - 1, w, 1, THROAT_D)


def membrane_face(t, rect, seed=0):
    """翼膜: 生成り + 放射状の繊維 + 後縁へ向かう陰影。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, MEMBRANE)
    # 繊維 (前縁=u小側から放射する縦線を斑で切る)
    for x in range(0, w, 3):
        for y in range(v, v + h):
            if noise(x * 3 + seed, y) % 4 != 0:
                t.dot(u + x, y, MEMBRANE_D)
    # 後縁 (v大側) の陰影
    for i in range(min(4, h)):
        t.rect(u, v + h - 1 - i, w, 1, MEMBRANE_D if i < 2 else MEMBRANE_DD)
    # 前縁は鱗色の帯
    t.rect(u, v, w, 1, STRUT)
    t.rect(u, v, 1, h, MEMBRANE_D)
    t.rect(u + w - 1, v, 1, h, MEMBRANE_D)
    speckle(t, rect, MEMBRANE_DD, 3, seed=seed)


def horn_face(t, rect, vertical_len):
    """角: 象牙→炭茶のグラデーション + 成長輪。
    vertical_len=True の面 (west/east) は u 方向が長さ方向。"""
    u, v, w, h = rect
    t.rect(u, v, w, h, HORN)
    if vertical_len:
        # u が進むほど (先端側ほど) 暗く
        for x in range(w):
            f = x / max(1, w - 1)
            if f > 0.45:
                col = HORN_D if f < 0.8 else HORN_DD
                t.rect(u + x, v, 1, h, col)
        for x in range(3, w, 4):
            t.rect(u + x, v, 1, h, HORN_D)             # 成長輪
    else:
        for y in range(3, h, 4):
            t.rect(u, v + y, w, 1, HORN_D)
    speckle(t, rect, HORN_D, 5)


def paint_scales_part(t, name, base=SCALE, dark=SCALE_D, light=SCALE_L,
                      belly_down=False, rows=None):
    f = part_faces(name)
    paint_all(t, name, base)
    for face in ("up", "west", "east", "north", "south"):
        scale_face(t, f[face], base, dark, light, rows=rows)
    if belly_down:
        belly_face(t, f["down"], BELLY, BELLY_D, BELLY_DD)
    else:
        t.rect(*f["down"], dark)


def build_base_texture():
    t = Tex()
    # ---- 胴系: 赤い鱗 + 生成りの腹 ----
    for name in ("chest", "torso", "hips", "shoulder"):
        paint_scales_part(t, name, belly_down=True)
    paint_scales_part(t, "chest_f", belly_down=True)
    # 胸の前面は燃える喉が覗く
    f = part_faces("chest_f")
    throat_face(t, f["north"])
    belly_face(t, f["down"], BELLY, BELLY_D, BELLY_DD)
    # 背板: 暗い鱗 + 中央の溝
    f = part_faces("backplate")
    paint_all(t, "backplate", SCALE_D)
    for face in ("up", "west", "east", "north", "south"):
        scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=2)
    u, v, w, h = f["up"]
    t.rect(u + w // 2, v, 1, h, SCALE_DD)
    # 腹板
    f = part_faces("belly")
    paint_all(t, "belly", BELLY_D)
    for face in ("up", "west", "east", "north", "south"):
        belly_face(t, f[face], BELLY, BELLY_D, BELLY_DD)
    belly_face(t, f["down"], BELLY, BELLY_D, BELLY_DD)
    # 側面の鱗プレート: 1枚ごとに照りと影
    f = part_faces("plate")
    paint_all(t, "plate", SCALE)
    for face in ("west", "east"):
        scale_face(t, f[face], SCALE, SCALE_D, SCALE_L, rows=2)
    t.rect(*f["up"], SCALE_L)
    t.rect(*f["down"], SCALE_DD)
    # 棘: 黒 + 稜線の照り
    for name in ("spine", "spine_big"):
        f = part_faces(name)
        paint_all(t, name, SPIKE)
        for face in ("west", "east", "north", "south"):
            u, v, w, h = f[face]
            t.rect(u, v, 1, h, SPIKE_L)
            t.rect(u, v + h - 1, w, 1, SPIKE_L)
        t.rect(*f["up"], SPIKE_L)
    # ---- 首系 ----
    for name in ("neck1", "neck2", "neck3"):
        f = part_faces(name)
        paint_all(t, name, SCALE)
        for face in ("up", "west", "east", "south"):
            scale_face(t, f[face], SCALE, SCALE_D, SCALE_L)
        throat_face(t, f["north"])          # 前面は燃える喉
        t.rect(*f["down"], SCALE_D)
    for name in ("ring1", "ring2", "ring3"):
        f = part_faces(name)
        paint_all(t, name, SCALE_D)
        for face in ("west", "east", "north", "south"):
            scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=2)
        t.rect(*f["up"], SCALE_DD)
        throat_face(t, f["north"])
    f = part_faces("throat")
    paint_all(t, "throat", THROAT)
    for face in ("west", "east", "north", "south", "down"):
        throat_face(t, f[face])
    t.rect(*f["up"], SCALE_D)
    # ---- 頭 ----
    f = part_faces("skull")
    paint_all(t, "skull", SCALE)
    scale_face(t, f["up"], SCALE_D, SCALE_DD, SCALE, rows=3)
    t.rect(*f["north"], SCALE_D)
    t.rect(*f["down"], SCALE_DD)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        scale_face(t, f[side], SCALE, SCALE_D, SCALE_L, rows=3)
        # 眉の影: 前上を斜めに暗く
        t.rect(u, v, w, 2, SCALE_DD)
        t.rect(u + (0 if side == "west" else 3), v + 2, w - 3, 1, SCALE_DD)
        # 目: 前寄り・上方。west は u 小側が前, east は u 大側が前
        if side == "west":
            ex = u + 2
        else:
            ex = u + w - 6
        t.rect(ex, v + 3, 4, 3, EYE)
        t.rect(ex + (1 if side == "west" else 2), v + 4, 2, 2, EYE_D)  # 瞳孔 (縦)
        t.dot(ex + (1 if side == "west" else 3), v + 3, (255, 246, 214, 255))  # 照り
        t.rect(ex - 1 if side == "west" else ex + 4, v + 2, 1, 2, SCALE_DD)      # 眉角
    # 眉の張り出し
    f = part_faces("brow")
    paint_all(t, "brow", SCALE_D)
    for face in ("up", "west", "east", "south"):
        scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=2)
    t.rect(*f["north"], SCALE_D)
    u, v, w, h = f["north"]
    t.rect(u, v + h - 2, w, 2, SCALE_DD)     # 目の上の重い影
    t.rect(*f["down"], SCALE_DD)
    # 吻: 顔面は明るく、鼻孔と口の線
    f = part_faces("snout")
    paint_all(t, "snout", SCALE)
    scale_face(t, f["up"], SCALE_D, SCALE_DD, SCALE, rows=2)
    for side in ("west", "east"):
        scale_face(t, f[side], SCALE, SCALE_D, SCALE_L, rows=2)
    t.rect(*f["north"], SCALE_L)
    u, v, w, h = f["north"]
    t.rect(u + 1, v + 1, 2, 2, SCALE_DD)     # 鼻孔
    t.rect(u + w - 3, v + 1, 2, 2, SCALE_DD)
    t.rect(u, v + h - 1, w, 1, SCALE_D)      # 口の線
    t.rect(*f["down"], SCALE_D)
    f = part_faces("snout_tip")
    paint_all(t, "snout_tip", SCALE_L)
    scale_face(t, f["up"], SCALE, SCALE_D, SCALE_L, rows=2)
    t.rect(*f["north"], SCALE_L)
    u, v, w, h = f["north"]
    t.rect(u + 1, v, 2, 3, SCALE_DD)         # 鼻孔 (大きめ)
    t.rect(u + w - 3, v, 2, 3, SCALE_DD)
    t.rect(u, v + h - 1, w, 1, SCALE_D)
    t.rect(*f["down"], SCALE_D)
    # 顎: 暗い赤 + 上縁の歯列ドット
    for name in ("jaw", "jaw_tip"):
        f = part_faces(name)
        paint_all(t, name, SCALE_D)
        for side in ("west", "east"):
            u, v, w, h = f[side]
            scale_face(t, f[side], SCALE_D, SCALE_DD, SCALE, rows=2)
            for x in range(1, w - 1, 3):
                t.dot(u + x, v, TEETH)
                t.dot(u + x, v + 1, TEETH)
        t.rect(*f["down"], SCALE_DD)
        t.rect(*f["up"], SCALE_DD)
    # 角: 象牙→炭茶
    for name in ("horn1", "horn2", "horn3"):
        f = part_faces(name)
        for face in ("west", "east"):
            horn_face(t, f[face], vertical_len=True)
        for face in ("north", "south", "up", "down"):
            horn_face(t, f[face], vertical_len=False)
    # 頬棘・牙・歯
    paint_all(t, "cheek", SPIKE)
    f = part_faces("cheek")
    t.rect(*f["up"], SPIKE_L)
    paint_all(t, "fang", TEETH)
    f = part_faces("fang")
    t.rect(*f["down"], BELLY_D)              # 牙の先は僅かに曇る
    paint_all(t, "tooth", TEETH)
    # ---- 翼 ----
    for name in ("wing_arm", "wing_arm2", "wing_fore", "fore_tip", "hand"):
        f = part_faces(name)
        paint_all(t, name, SCALE_D)
        for face in ("up", "west", "east", "north", "south"):
            scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=2)
        t.rect(*f["down"], SCALE_DD)
    for name in ("finger_a", "finger_b"):
        f = part_faces(name)
        paint_all(t, name, STRUT)
        for face in ("west", "east", "north", "south"):
            u, v, w, h = f[face]
            t.rect(u, v, w, 1, SCALE_DD)
            t.rect(u, v + h - 1, w, 1, SCALE_DD)
            speckle(t, f[face], SCALE_DD, 8)
        t.rect(*f["up"], SCALE_D)
        t.rect(*f["down"], SCALE_DD)
    for i, name in enumerate(("membrane_a", "membrane_b", "membrane_c")):
        f = part_faces(name)
        paint_all(t, name, MEMBRANE)
        membrane_face(t, f["up"], seed=i * 7 + 1)
        membrane_face(t, f["down"], seed=i * 7 + 2)
        for face in ("west", "east", "north", "south"):
            t.rect(*f[face], STRUT)
    f = part_faces("wing_claw")
    paint_all(t, "wing_claw", CLAW)
    t.rect(*f["up"], SPIKE_L)
    # ---- 脚 ----
    f = part_faces("thigh")
    paint_all(t, "thigh", SCALE)
    for face in ("up", "west", "east", "north", "south"):
        scale_face(t, f[face], SCALE, SCALE_D, SCALE_L)
    t.rect(*f["down"], SCALE_D)
    paint_scales_part(t, "thigh_low")
    paint_all(t, "shin", SCALE_D)
    f = part_faces("shin")
    for face in ("west", "east", "north", "south"):
        scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=3)
    paint_all(t, "foot", SCALE_D)
    f = part_faces("foot")
    scale_face(t, f["up"], SCALE_D, SCALE_DD, SCALE, rows=2)
    t.rect(*f["down"], SCALE_DD)
    paint_all(t, "toe", SCALE_D)
    paint_all(t, "claw", CLAW)
    f = part_faces("claw")
    t.rect(*f["up"], SPIKE_L)
    # ---- 尾 ----
    for name in ("tail1", "tail2"):
        f = part_faces(name)
        paint_all(t, name, SCALE)
        for face in ("up", "west", "east", "south"):
            scale_face(t, f[face], SCALE, SCALE_D, SCALE_L, rows=3)
        belly_face(t, f["down"], BELLY, BELLY_D, BELLY_DD)
        t.rect(*f["north"], SCALE_D)
    f = part_faces("tail3")
    paint_all(t, "tail3", SCALE_D)
    for face in ("up", "west", "east", "south"):
        scale_face(t, f[face], SCALE_D, SCALE_DD, SCALE, rows=3)
    t.rect(*f["down"], SCALE_DD)
    # 尾扇: 生成りの膜 + 黒い縁 + 放射の筋
    f = part_faces("fan")
    paint_all(t, "fan", SPIKE)
    for side in ("west", "east"):
        u, v, w, h = f[side]
        t.rect(u + 1, v + 1, w - 2, h - 2, MEMBRANE)
        for x in range(3, w - 2, 4):
            t.rect(u + x, v + 1, 1, h - 2, STRUT)
        for i in range(3):
            t.rect(u + 1, v + h - 2 - i, w - 2, 1, MEMBRANE_D if i < 2 else MEMBRANE_DD)
        t.rect(u + 1, v + 1, w - 2, 1, MEMBRANE_D)
    return t.img


def draw_scar(img):
    """頭部 west 面に斜めの傷 (3本の平行線) + 角2節目に欠け。"""
    t = Tex()
    t.img = img.copy()
    t.px = t.img.load()
    f = part_faces("skull")
    u, v, w, h = f["west"]
    for i in range(3):
        for k in range(8):
            t.dot(u + 2 + i * 3 + k // 2, v + 1 + k, SCAR)
            t.dot(u + 3 + i * 3 + k // 2, v + 1 + k, SCAR)
    f = part_faces("horn2")
    u, v, w, h = f["west"]
    t.rect(u + w - 4, v + 1, 3, 2, SCALE_DD)  # 角の欠け
    return t.img


def _ember_crack(t, rect, seed=0):
    u, v, w, h = rect
    x, y = u + 2, v + 1
    for i in range(min(w - 3, h * 2)):
        t.dot(x, y, EMBER)
        if i % 4 == 2:
            t.dot(x, y, EMBER_CORE)
        x += 1
        if i % 3 == 2:
            y += 1
        if y >= v + h - 1 or x >= u + w - 1:
            break


def apply_enrage(img):
    """全体を焦げ赤く + 目を赤く発光 + 首と胴に燃える亀裂 + 喉を強く灯す。"""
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
    # 目を赤く発光
    f = part_faces("skull")
    for side in ("west", "east"):
        u, v, ww, hh = f[side]
        ex = u + 2 if side == "west" else u + ww - 6
        t.rect(ex - 1, v + 2, 6, 5, (122, 22, 8, 255))
        t.rect(ex, v + 3, 4, 3, EYE_RAGE)
        t.dot(ex + (1 if side == "west" else 2), v + 3, EYE_RAGE_CORE)
    # 燃える亀裂: 首3節と胴の側面
    for name in ("neck1", "neck2", "neck3", "chest", "torso"):
        f = part_faces(name)
        for side in ("west", "east"):
            _ember_crack(t, f[side])
    # 喉はさらに明るく
    f = part_faces("throat")
    for face in ("west", "east", "north", "south", "down"):
        speckle(t, f[face], EMBER_CORE, 14, seed=11)
    return img


def build_fireball_texture():
    t = Tex(64, 64)
    uv, size = (0, 0), (8, 8, 8)
    for name, r in faces(uv, size).items():
        u, v, w, h = r
        t.rect(u, v, w, h, (255, 140, 30, 255))
        t.rect(u + w // 4, v + h // 4, w // 2, h // 2, (255, 214, 110, 255))
    uv, size = (0, 20), (13, 13, 13)
    for name, r in faces(uv, size).items():
        u, v, w, h = r
        t.rect(u, v, w, h, (232, 84, 14, 255))
        t.rect(u + 2, v + 2, w - 4, h - 4, (255, 140, 30, 255))
    return t.img


# ================= ジオメトリ =================

def cube(origin, size, part, pivot=None, rotation=None):
    c = {"origin": [float(v) for v in origin], "size": size, "uv": UV[part]}
    if pivot is not None:
        c["pivot"] = [float(v) for v in pivot]
    if rotation is not None:
        c["rotation"] = rotation
    return c


def spine_at(cx, y, cz, lean=-22, part="spine"):
    """背棘: 黒い棘を後ろへ倒して置く。"""
    w, h, d = PARTS[part]
    return cube([cx - w / 2, y, cz - d / 2], [w, h, d], part,
                pivot=[cx, y, cz], rotation=[lean, 0, 0])


def plate_at(origin, part="plate", rot_z=-10):
    """側面の鱗プレート (中心ピボットで僅かに傾ける)。"""
    size = list(PARTS[part])
    piv = [origin[0] + size[0] / 2, origin[1] + size[1] / 2, origin[2] + size[2] / 2]
    return cube(origin, size, part, pivot=piv, rotation=[0, 0, rot_z])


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


def mirrored(cubes):
    return cubes + [mirror_x(c) for c in cubes]


def build_geometry():
    # ---------- 胴 ----------
    body_cubes = [
        cube([-11, 13, -24], [22, 18, 16], "chest"),            # 胸 (深く)
        cube([-9, 15, -29], [18, 14, 6], "chest_f"),            # 前胸の張り
        cube([-10, 14, -11], [20, 17, 19], "torso"),            # 胴中央
        cube([-8.5, 15, 5], [17, 15, 15], "hips"),              # 腰
        cube([-7, 17, 17], [14, 11, 6], "hips"),                # 腰の後ろの丸み
        cube([-6.5, 10, -23], [13, 4, 10], "belly"),            # 腹板 x4
        cube([-6.5, 10, -12.5], [13, 4, 10], "belly"),
        cube([-6.5, 10.5, -2], [13, 4, 10], "belly"),
        cube([-6.5, 11, 8.5], [13, 4, 10], "belly"),
        cube([-8, 30, -21], [16, 3, 12], "backplate"),          # 背板 x3
        cube([-8, 30, -8], [16, 3, 12], "backplate"),
        cube([-8, 29, 5], [16, 3, 12], "backplate"),
        cube([-7.5, 32.6, -19], [5, 1, 9], "backplate",         # 背の装甲板 x4
             pivot=[-5, 33, -14.5], rotation=[-4, 0, 0]),
        cube([2.5, 32.6, -19], [5, 1, 9], "backplate",
             pivot=[5, 33, -14.5], rotation=[-4, 0, 0]),
        cube([-7.5, 32.6, -6], [5, 1, 9], "backplate",
             pivot=[-5, 33, -1.5], rotation=[-4, 0, 0]),
        cube([2.5, 32.6, -6], [5, 1, 9], "backplate",
             pivot=[5, 33, -1.5], rotation=[-4, 0, 0]),
        spine_at(0, 32, -19, lean=-16),
        spine_at(0, 32, -13, lean=-19),
        spine_at(0, 31.5, -7, lean=-22, part="spine_big"),
        spine_at(0, 32, -1, lean=-24),
        spine_at(0, 31.5, 5, lean=-26, part="spine_big"),
        spine_at(0, 31, 11, lean=-27),
        spine_at(0, 30, 17, lean=-28),
    ]
    # 体側の鱗プレート (胸 2x2 + 胴 2x2、片側分を鏡像)
    flank_l = []
    for yy in (18, 24):
        for zz in (-22, -15):
            flank_l.append(plate_at([11.1, yy, zz]))
    for yy in (17, 23):
        for zz in (-10, -2):
            flank_l.append(plate_at([10.1, yy, zz]))
    body_cubes += mirrored(flank_l)
    body_cubes += [
        cube([5, 25, -15], [9, 9, 12], "shoulder"),             # 肩の隆起
        cube([-14, 25, -15], [9, 9, 12], "shoulder"),
    ]

    # ---------- 首 (3節) ----------
    neck_cubes = [
        cube([-5.5, 23, -28], [11, 12, 13], "neck1"),           # 第1節
        cube([-4.5, 34, -27], [9, 3, 10], "neck1"),             # 上板
        cube([-6, 22.5, -21.5], [12, 13, 3], "ring1"),          # 節の環 x2
        cube([-6, 22.5, -25.5], [12, 13, 3], "ring1"),
        cube([-4, 20, -27], [8, 5, 11], "throat"),              # 燃える喉
        spine_at(0, 36, -24, lean=-22),
        spine_at(0, 36, -19, lean=-24),
    ]
    neck_cubes += mirrored([plate_at([5.4, 26, -25])])
    neck2_cubes = [
        cube([-5, 25, -37], [10, 11, 12], "neck2"),             # 第2節
        cube([-4, 35, -36], [8, 3, 9], "neck2"),
        cube([-5.5, 24.5, -30.5], [11, 12, 3], "ring2"),
        cube([-5.5, 24.5, -34.5], [11, 12, 3], "ring2"),
        cube([-3.5, 22, -36], [7, 4, 10], "throat"),
        spine_at(0, 37, -33, lean=-24),
        spine_at(0, 37, -28, lean=-26),
    ]
    neck2_cubes += mirrored([plate_at([4.9, 28, -33])])
    neck3_cubes = [
        cube([-4.5, 26, -46], [9, 10, 11], "neck3"),            # 第3節
        cube([-3.5, 35, -45], [7, 3, 8], "neck3"),
        cube([-5, 25.5, -40], [10, 11, 3], "ring3"),
        cube([-3, 23, -45], [6, 4, 9], "throat"),
        spine_at(0, 37, -41, lean=-26),
    ]
    neck3_cubes += mirrored([plate_at([4.4, 29, -42])])

    # ---------- 頭 ----------
    head_half = [
        # 角 (3節 + 根元の瘤) ※ +X 側のみ定義し鏡像
        cube([2, 36, -50], [5, 5, 11], "horn1",
             pivot=[4.5, 38, -48], rotation=[46, 0, -14]),
        cube([3, 43, -46], [4, 4, 10], "horn2",
             pivot=[5, 44.5, -44], rotation=[58, 0, -20]),
        cube([4, 50, -41], [3, 3, 9], "horn3",
             pivot=[5.5, 51, -39], rotation=[70, 0, -24]),
        cube([3, 35, -49], [4, 4, 5], "horn1"),
        # 頬棘
        cube([6, 28, -51], [2, 6, 2], "cheek",
             pivot=[7, 33, -50], rotation=[8, 0, -40]),
        # 上顎の牙 + 小歯列
        cube([3.2, 24, -62], [2, 5, 2], "fang",
             pivot=[4.2, 29, -61], rotation=[-6, 0, 0]),
        cube([4.4, 27, -58], [1, 2, 1], "tooth"),
        cube([4.4, 27, -60.5], [1, 2, 1], "tooth"),
        cube([4.4, 27, -63], [1, 2, 1], "tooth"),
        # 目の隆起
        cube([5.8, 33, -55], [1.5, 3, 5], "brow",
             pivot=[6.5, 34.5, -52.5], rotation=[0, 0, -8]),
    ]
    head_cubes = [
        cube([-6.5, 27, -56], [13, 11, 12], "skull"),           # 頭蓋
        cube([-5.5, 28, -46], [11, 9, 5], "skull"),             # 後頭部
        cube([-6.5, 36, -58], [13, 4, 8], "brow"),              # 眉の張り出し
        cube([-3, 39, -54], [6, 2, 7], "brow"),                 # 額の板
        cube([-5, 29, -64], [10, 7, 8], "snout"),               # 吻
        cube([-4, 29.5, -68], [8, 5, 5], "snout_tip"),          # 吻の先
        cube([-1.5, 34, -65], [3, 2, 6], "snout"),              # 鼻の稜
        spine_at(0, 38, -48, lean=-20),
        spine_at(0, 38, -44, lean=-22),
    ] + mirrored(head_half)

    # ---------- 顎 ----------
    jaw_half = [
        cube([3.5, 23, -48], [3, 5, 5], "jaw"),                 # 顎の筋肉
        cube([3.6, 26, -51], [1, 2, 1], "tooth"),
        cube([3.6, 26, -55], [1, 2, 1], "tooth"),
        cube([3.6, 26, -59], [1, 2, 1], "tooth"),
    ]
    jaw_cubes = [
        cube([-5, 22, -61], [10, 4, 16], "jaw"),                # 下顎
        cube([-3.5, 22.5, -66], [7, 3, 6], "jaw_tip"),          # 顎の先
        cube([-1, 18.5, -53], [2, 4, 2], "cheek",               # 顎棘
             pivot=[0, 22.5, -52], rotation=[14, 0, 0]),
    ] + mirrored(jaw_half)

    # ---------- 翼 (左 = +X 側を定義し、右は鏡像) ----------
    wing_l_cubes = [
        cube([5, 25, -16], [9, 9, 12], "shoulder"),             # 肩の筋肉
        cube([11, 28, -13], [14, 5, 7], "wing_arm"),            # 上腕 A
        cube([23, 28.5, -12.5], [10, 4, 6], "wing_arm2"),       # 上腕 B
        cube([13, 32.8, -12], [6, 1, 5], "wing_arm",            # 腕の鱗板
             pivot=[16, 33, -9.5], rotation=[0, 0, -6]),
        cube([20, 32.8, -12], [6, 1, 5], "wing_arm",
             pivot=[23, 33, -9.5], rotation=[0, 0, -6]),
    ]
    wing_l_mid_cubes = [
        cube([31, 28.5, -12], [20, 4, 6], "wing_fore"),         # 前腕
        cube([49, 29, -11.5], [8, 3, 5], "fore_tip"),           # 前腕の先
        cube([48, 22, -13], [3, 7, 3], "wing_claw",             # 翼爪 (大)
             pivot=[49.5, 29, -11.5], rotation=[28, 0, -14]),
        cube([52, 24, -13.5], [2, 4, 2], "wing_claw",           # 翼爪 (小)
             pivot=[53, 28, -12.5], rotation=[22, 0, -10]),
        cube([30, 27.5, -6], [20, 1, 14], "membrane_c"),        # 内側の膜
        cube([32, 28, -1], [16, 1, 2], "finger_b",              # 膜の中骨
             pivot=[40, 28.5, 0], rotation=[0, 4, 0]),
    ]
    wing_l_tip_cubes = [
        cube([53, 28.5, -11], [11, 3, 5], "hand"),              # 手
        # 指の支柱 4本 (根元→先端の2節、扇状に広がる)
        cube([55, 28, -7], [2, 2, 17], "finger_a",
             pivot=[56, 29, -7], rotation=[-6, 6, 0]),
        cube([56.8, 27.4, 9], [2, 2, 12], "finger_b",
             pivot=[57.8, 28.4, 9.9], rotation=[-8, 10, 0]),
        cube([58, 28, -8], [2, 2, 18], "finger_a",
             pivot=[59, 29, -8], rotation=[-6, 22, 0]),
        cube([64.7, 27.4, 8], [2, 2, 13], "finger_b",
             pivot=[65.7, 28.4, 8.7], rotation=[-8, 26, 0]),
        cube([60, 28, -9], [2, 2, 16], "finger_a",
             pivot=[61, 29, -9], rotation=[-6, 40, 0]),
        cube([70.3, 27.4, 2.5], [2, 2, 11], "finger_b",
             pivot=[71.3, 28.4, 3.3], rotation=[-8, 44, 0]),
        cube([61, 28, -10], [2, 2, 13], "finger_b",
             pivot=[62, 29, -10], rotation=[-6, 58, 0]),
        # 膜パネル (支柱間 + 後縁のスカラップ)
        cube([54, 27.5, -5], [16, 1, 15], "membrane_a",
             pivot=[62, 28, 2], rotation=[0, 14, 0]),
        cube([56, 27, -2], [13, 1, 12], "membrane_b",
             pivot=[62, 27.5, 4], rotation=[-10, 18, 0]),
        cube([62, 27.5, -4], [16, 1, 15], "membrane_a",
             pivot=[70, 28, 3], rotation=[0, 32, 0]),
        cube([65, 27, 0], [13, 1, 12], "membrane_b",
             pivot=[71, 27.5, 6], rotation=[-10, 36, 0]),
        cube([64, 27.5, -8], [13, 1, 12], "membrane_b",
             pivot=[70, 28, -2], rotation=[0, 50, 0]),
        cube([56, 28, 0], [12, 1, 2], "finger_b",
             pivot=[62, 28.5, 1], rotation=[0, 16, 0]),
        cube([64, 28, 1], [12, 1, 2], "finger_b",
             pivot=[70, 28.5, 2], rotation=[0, 34, 0]),
    ]

    # ---------- 脚 (左 = +X 側) ----------
    thigh_l = [
        cube([3, 10, 1], [9, 12, 11], "thigh"),                 # 腿
        cube([3.5, 5, 3], [7, 7, 9], "thigh_low"),              # 膝側の細り
        plate_at([11.9, 13, 3]),
    ]
    shin_l = [
        cube([4.5, 1, 6], [5, 9, 6], "shin"),                   # 脛
        cube([4.5, 0, 4], [5, 3, 8], "foot"),                   # 足首
        cube([3.5, 0, -3], [7, 3, 10], "foot"),                 # 足
    ]
    for cx in (4.9, 7.0, 9.1):                                  # 3趾: 基節/先節/爪
        shin_l.append(cube([cx - 1.5, 0, -7], [3, 2, 5], "toe"))
        shin_l.append(cube([cx - 1.25, 0, -10], [2.5, 1.8, 4], "toe"))
        shin_l.append(cube([cx - 1, 0, -13], [2, 2, 4], "claw",
                           pivot=[cx, 2, -9], rotation=[14, 0, 0]))
    shin_l += [
        cube([5.5, 0.5, 11], [2.5, 2, 4], "toe"),               # 後ろ趾
        cube([6, 0.5, 14], [2, 2, 3], "claw",
             pivot=[7, 2.5, 13], rotation=[-10, 0, 0]),
    ]

    # ---------- 尾 ----------
    tail_base_cubes = [
        cube([-5.5, 18, 12], [11, 10, 14], "tail1"),
        cube([-5, 19, 24], [10, 9, 10], "tail1"),
        cube([-5, 16.5, 16], [10, 3, 10], "belly"),             # 尾の下板
        spine_at(0, 27.5, 16, lean=-20),
        spine_at(0, 27.5, 23, lean=-23),
        spine_at(0, 27, 29, lean=-26),
    ]
    tail_base_cubes += mirrored([plate_at([5.4, 22, 18])])
    tail_mid_cubes = [
        cube([-4.5, 18.5, 32], [9, 8, 15], "tail2"),
        cube([-3.5, 19, 45], [7, 7, 10], "tail2"),
        cube([-4, 17, 36], [8, 3, 10], "belly"),
        spine_at(0, 26, 36, lean=-22),
        spine_at(0, 25.5, 43, lean=-25),
        spine_at(0, 25, 50, lean=-28),
    ]
    tail_tip_cubes = [
        cube([-3, 19, 52], [6, 6, 12], "tail3"),                # 最終節
        spine_at(0, 24.5, 56, lean=-24),
        cube([-0.5, 13.5, 59], [1, 13, 14], "fan"),             # 尾扇
        cube([-1, 25, 63], [2, 7, 2], "spine",                  # 扇の上棘
             pivot=[0, 25, 64], rotation=[-30, 0, 0]),
        cube([-1, 8, 63], [2, 6, 2], "cheek",                   # 扇の下棘
             pivot=[0, 14, 64], rotation=[160, 0, 0]),
        cube([-1, 20, 71], [2, 2, 5], "cheek"),                 # 扇の後棘
        cube([-1, 15, 71], [2, 2, 5], "cheek"),
    ]

    bones = [
        {"name": "root", "pivot": [0, 0, 0]},
        {"name": "body", "parent": "root", "pivot": [0, 22, 0], "cubes": body_cubes},
        # 首の付け根に静的な前傾 (neck_base はアニメ対象外)
        {"name": "neck_base", "parent": "body", "pivot": [0, 27, -16], "rotation": [8, 0, 0]},
        {"name": "neck", "parent": "neck_base", "pivot": [0, 27, -16], "cubes": neck_cubes},
        {"name": "neck_2", "parent": "neck", "pivot": [0, 30, -26], "cubes": neck2_cubes},
        {"name": "neck_3", "parent": "neck_2", "pivot": [0, 31, -36], "cubes": neck3_cubes},
        {"name": "head", "parent": "neck_3", "pivot": [0, 31, -45], "cubes": head_cubes},
        {"name": "jaw", "parent": "head", "pivot": [0, 26, -45], "cubes": jaw_cubes},
        {"name": "wing_l", "parent": "body", "pivot": [9, 29, -10], "cubes": wing_l_cubes},
        {"name": "wing_l_mid", "parent": "wing_l", "pivot": [32, 29, -10], "cubes": wing_l_mid_cubes},
        {"name": "wing_l_tip", "parent": "wing_l_mid", "pivot": [55, 29, -10], "cubes": wing_l_tip_cubes},
        {"name": "wing_r", "parent": "body", "pivot": [-9, 29, -10],
         "cubes": [mirror_x(c) for c in wing_l_cubes]},
        {"name": "wing_r_mid", "parent": "wing_r", "pivot": [-32, 29, -10],
         "cubes": [mirror_x(c) for c in wing_l_mid_cubes]},
        {"name": "wing_r_tip", "parent": "wing_r_mid", "pivot": [-55, 29, -10],
         "cubes": [mirror_x(c) for c in wing_l_tip_cubes]},
        {"name": "leg_l", "parent": "body", "pivot": [7, 19, 6], "cubes": thigh_l},
        {"name": "leg_l_shin", "parent": "leg_l", "pivot": [7, 9, 9], "cubes": shin_l},
        {"name": "leg_r", "parent": "body", "pivot": [-7, 19, 6],
         "cubes": [mirror_x(c) for c in thigh_l]},
        {"name": "leg_r_shin", "parent": "leg_r", "pivot": [-7, 9, 9],
         "cubes": [mirror_x(c) for c in shin_l]},
        {"name": "tail_base", "parent": "body", "pivot": [0, 23, 16], "cubes": tail_base_cubes},
        {"name": "tail_mid", "parent": "tail_base", "pivot": [0, 22, 32], "cubes": tail_mid_cubes},
        {"name": "tail_tip", "parent": "tail_mid", "pivot": [0, 21, 50], "cubes": tail_tip_cubes},
    ]
    total = sum(len(b.get("cubes", [])) for b in bones)
    print(f"homurabane cubes: {total}")
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.autocity_diag.homurabane",
                    "texture_width": TEX_W,
                    "texture_height": TEX_H,
                    "visible_bounds_width": 12,
                    "visible_bounds_height": 7,
                    "visible_bounds_offset": [0, 2.5, 0],
                },
                "bones": bones,
            }
        ],
    }, tail_tip_cubes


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
                            {"origin": [-4, -4, -4], "size": [8, 8, 8], "uv": [0, 0]},
                            {"origin": [-6.5, -6.5, -6.5], "size": [13, 13, 13], "uv": [0, 20]},
                        ],
                    }
                ],
            }
        ],
    }


def build_tailtip_geometry(tail_tip_cubes):
    """切断された尾の先端だけのジオメトリ (本体 tail_tip と同じ造形・同じアトラス座標)。
    本体座標から (0,-13,-58) 平行移動して原点付近に置く。"""
    dx, dy, dz = 0, -13, -58
    out = []
    for c in tail_tip_cubes:
        m = {"origin": [c["origin"][0] + dx, c["origin"][1] + dy, c["origin"][2] + dz],
             "size": list(c["size"]), "uv": c["uv"]}
        if "pivot" in c:
            m["pivot"] = [c["pivot"][0] + dx, c["pivot"][1] + dy, c["pivot"][2] + dz]
        if "rotation" in c:
            m["rotation"] = c["rotation"]
        out.append(m)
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
                    {"name": "tail_tip", "pivot": [0, 6, 0], "cubes": out},
                ],
            }
        ],
    }


def main():
    pack_uv()
    os.makedirs(os.path.join(HERE, "models", "entity"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "textures", "entity"), exist_ok=True)
    base = build_base_texture()
    save_png(base, os.path.join(HERE, "textures", "entity", "homurabane.png"))
    save_png(draw_scar(base.copy()), os.path.join(HERE, "textures", "entity", "homurabane_scar.png"))
    save_png(apply_enrage(base.copy()), os.path.join(HERE, "textures", "entity", "homurabane_enraged.png"))
    save_png(draw_scar(apply_enrage(base.copy())), os.path.join(HERE, "textures", "entity", "homurabane_enraged_scar.png"))
    save_png(build_fireball_texture(), os.path.join(HERE, "textures", "entity", "homura_fireball.png"))
    geo, tail_tip_cubes = build_geometry()
    for name, g in (("homurabane", geo),
                    ("homura_fireball", build_fireball_geometry()),
                    ("homura_tailtip", build_tailtip_geometry(tail_tip_cubes))):
        with open(os.path.join(HERE, "models", "entity", f"{name}.geo.json"), "w") as f:
            json.dump(g, f, indent=1)
    print("wrote homurabane geometry + textures")


if __name__ == "__main__":
    main()

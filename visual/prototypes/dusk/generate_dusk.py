#!/usr/bin/env python3
"""自律都市 画風「夕影（ゆうかげ）」テクスチャ生成スクリプト。

本人の指摘「テクスチャやリソースパックもなんかバニラっぽい。黄昏の森とか
雰囲気よいよね」(2026-12-30) への対応。目標は黄昏の森 (Twilight Forest) の
空気感 = 深い夕闇の緑と青緑、紫の差し色、霧と光のにじみ。素材のコピーは
せず、色調と空気感だけを参照し、描画は全て独自に行う。数値の正本は
visual/VISUAL_DESIGN.md の「夕影パレット」。

やること:
  A. 既存の地形テクスチャ14種のうち水を除く13種 + grass_path_side /
     log_spruce_top を夕影側へ寄せる (模様は保持し、チャンネル倍率で色だけ動かす)。
     草と葉はバイオームティントが乗るため、ティント込みの実効色が目標に
     なるよう逆算した倍率を使う (草: 平原ティント #91BD59 を仮定)。
  B. 新規テクスチャを手続き描画する (葉5種+opaque/carried、砂利、耕地、
     苔むし石材、ひび割れ石レンガ、ガラス、ランタン、グロウストーン、
     本棚、干し草、タル、コンポスター、白樺の原木/板材、背の高い草、シダ、松明)。
     葉の抜け穴の密度はバニラ実ファイル (公式 bedrock-samples) の実測に合わせるが、
     模様そのものは独自に描く。

出力先: resource_pack/textures/blocks/ と本フォルダの textures/blocks/ (控え)。
再実行しても色が二重に寄らないよう、A の入力は試作ソース (prototypes/blocks と
dusk/reference) に固定する。
"""
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]  # リポジトリルート
PROTO = ROOT / "visual" / "prototypes" / "blocks" / "textures" / "blocks"
REF = Path(__file__).parent / "reference"
MIRROR = Path(__file__).parent / "textures" / "blocks"
RP_BLOCKS = ROOT / "resource_pack" / "textures" / "blocks"


def jitter(rng, color, amt=8):
    return tuple(max(0, min(255, c + rng.randint(-amt, amt))) for c in color)


def fill_noise(img, color, rng, amt=8):
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            px[x, y] = jitter(rng, color, amt) + (255,)


def scale_colors(img, scale, opaque_only=False):
    """RGB にチャンネル倍率を掛ける。opaque_only のとき透明画素は触らない。"""
    img = img.convert("RGBA")
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = px[x, y]
            if opaque_only and a == 0:
                continue
            px[x, y] = (min(255, int(r * scale[0])), min(255, int(g * scale[1])),
                        min(255, int(b * scale[2])), a)
    return img


def save(img, name):
    MIRROR.mkdir(parents=True, exist_ok=True)
    img.save(MIRROR / name)
    img.save(RP_BLOCKS / name)
    px = [c for c in img.convert("RGBA").getdata() if c[3] > 0]
    avg = tuple(sum(c[i] for c in px) // max(1, len(px)) for i in range(3))
    print(f"{name}: size={img.size} avg={avg}")


# ------------------------------------------------------------------ A. 既存の色寄せ
# 倍率は「現在の平均色 -> 目標の平均色」の比。草は平原ティント (0.569, 0.741, 0.349)
# 込みの実効色が #265834 (38, 88, 52) になるよう逆算した。
RETINT = [
    # (入力, 出力名, 倍率, 透明画素を除くか)
    ("grass_block_top.png", "grass_top.png", (0.72, 0.875, 2.44), False),
    ("grass_block_side.png", "grass_side.png", (0.72, 0.875, 2.44), True),
    ("grass_block_side.png", "grass_side_carried.png", (0.72, 0.875, 2.44), True),
    ("dirt.png", "dirt.png", (0.94, 0.93, 0.92), False),
    ("dirt_path_top.png", "grass_path_top.png", (0.95, 0.94, 0.95), False),
    ("stone.png", "stone.png", (0.93, 0.95, 1.05), False),
    ("stone_bricks.png", "stonebrick.png", (0.93, 0.94, 1.08), False),
    ("cobblestone.png", "cobblestone.png", (0.93, 0.95, 1.05), False),
    ("oak_planks.png", "planks_oak.png", (0.91, 0.89, 0.88), False),
    ("oak_log_side.png", "log_oak.png", (0.93, 0.92, 0.94), False),
    ("oak_log_top.png", "log_oak_top.png", (0.93, 0.92, 0.94), False),
    ("spruce_planks.png", "planks_spruce.png", (0.92, 0.95, 1.06), False),
    ("spruce_log_side.png", "log_spruce.png", (0.92, 0.95, 1.06), False),
    ("sand.png", "sand.png", (0.92, 0.94, 1.04), False),
]
RETINT_REF = [
    ("grass_path_side.png", "grass_path_side.png", (0.95, 0.94, 0.95), True),
    ("log_spruce_top.png", "log_spruce_top.png", (0.92, 0.95, 1.06), False),
]

retinted = {}
for src, out, scale, opaque_only in RETINT:
    img = Image.open(PROTO / src)
    img = scale_colors(img, scale, opaque_only)
    retinted[out] = img
    save(img, out)
for src, out, scale, opaque_only in RETINT_REF:
    img = Image.open(REF / src)
    img = scale_colors(img, scale, opaque_only)
    retinted[out] = img
    save(img, out)


# ------------------------------------------------------------------ B. 新規テクスチャ
def draw_leaves(seed, lit, mid, shadow, hole_ratio, opaque_fill=None, vertical=False):
    """葉の塊で描く。穴の密度は hole_ratio (バニラ実測に合わせる)。"""
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), mid + (255,))
    px = img.load()
    for _ in range(52):
        cx, cy = rng.randrange(16), rng.randrange(16)
        col = rng.choice([lit, lit, mid, mid, shadow])
        cells = [(0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)]
        if vertical:
            cells = [(0, 0), (0, 1), (0, -1), (0, 2), (1, 1)]
        for dx, dy in cells:
            if rng.random() < 0.78:
                px[(cx + dx) % 16, (cy + dy) % 16] = jitter(rng, col, 7) + (255,)
    coords = [(x, y) for x in range(16) for y in range(16)]
    rng.shuffle(coords)
    for x, y in coords[: int(256 * hole_ratio)]:
        if opaque_fill is not None:
            px[x, y] = jitter(rng, opaque_fill, 6) + (255,)
        else:
            px[x, y] = (0, 0, 0, 0)
    return img


# 葉のテクスチャ色は「ティント込みの実効色」から逆算した値。
# オーク/ジャングル/ダークオーク: 平原の葉ティント (0.467, 0.671, 0.184) を仮定し
# 実効で lit #27531F 前後、影は紫寄りの深緑になるように置く。
# トウヒ: 固定ティント (0.39, 0.57, 0.35)、白樺: 固定ティント (0.502, 0.655, 0.333)。
LEAVES = [
    # (名前, lit, mid, shadow, 穴率, 縦筋か)
    ("leaves_oak", (84, 124, 168), (70, 106, 150), (46, 72, 120), 84 / 256, False),
    ("leaves_big_oak", (76, 114, 158), (63, 97, 140), (41, 65, 110), 77 / 256, False),
    ("leaves_jungle", (88, 128, 160), (73, 109, 143), (48, 74, 112), 78 / 256, False),
    ("leaves_spruce", (82, 118, 120), (66, 98, 104), (42, 66, 76), 96 / 256, True),
    ("leaves_birch", (110, 150, 150), (94, 130, 134), (62, 92, 100), 112 / 256, False),
]
for name, lit, mid, shadow, ratio, vertical in LEAVES:
    deep = tuple(max(0, c - 26) for c in shadow)
    img = draw_leaves(name, lit, mid, shadow, ratio, vertical=vertical)
    save(img, f"{name}.png")
    save(img, f"{name}_carried.png")
    img_opaque = draw_leaves(name + "_op", lit, mid, shadow, ratio,
                             opaque_fill=deep, vertical=vertical)
    save(img_opaque, f"{name}_opaque.png")


def draw_gravel(seed="gravel"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (104, 100, 112))
    fill_noise(img, (104, 100, 112), rng, 7)
    px = img.load()
    palette = [(128, 124, 138), (88, 84, 98), (146, 140, 152), (96, 92, 88),
               (118, 112, 104), (84, 96, 84)]
    for _ in range(42):
        cx, cy = rng.randrange(16), rng.randrange(16)
        col = rng.choice(palette)
        for dx, dy in [(0, 0), (1, 0), (0, 1)]:
            if rng.random() < 0.8:
                px[(cx + dx) % 16, (cy + dy) % 16] = jitter(rng, col, 7) + (255,)
    return img


save(draw_gravel(), "gravel.png")


def draw_farmland(seed, ridge, furrow, speck):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), ridge + (255,))
    px = img.load()
    for y in range(16):
        base = furrow if y % 4 == 3 else ridge
        for x in range(16):
            px[x, y] = jitter(rng, base, 7) + (255,)
    for _ in range(26):
        px[rng.randrange(16), rng.randrange(16)] = jitter(rng, speck, 6) + (255,)
    return img


save(draw_farmland("farm_dry", (110, 79, 47), (88, 62, 37), (140, 108, 70)), "farmland_dry.png")
save(draw_farmland("farm_wet", (64, 46, 29), (50, 36, 23), (86, 74, 52)), "farmland_wet.png")


def overlay_moss(base, seed, amount=0.30):
    """自作の石材テクスチャに夕闇の苔 (82, 118, 74) を塊で重ねる。"""
    rng = random.Random(seed)
    img = base.convert("RGBA").copy()
    px = img.load()
    coords = [(x, y) for x in range(16) for y in range(16)
              if rng.random() < amount * (0.4 + y / 16)]
    for x, y in coords:
        px[x, y] = jitter(rng, (82, 118, 74), 10) + (255,)
    return img


save(overlay_moss(retinted["cobblestone.png"], "mossy_cobble"), "cobblestone_mossy.png")
save(overlay_moss(retinted["stonebrick.png"], "mossy_brick"), "stonebrick_mossy.png")


def draw_cracked(base, seed="cracked"):
    rng = random.Random(seed)
    img = base.convert("RGBA").copy()
    d = ImageDraw.Draw(img)
    col = (52, 50, 58, 255)
    for _ in range(3):
        x, y = rng.randrange(3, 13), rng.randrange(2, 6)
        for _ in range(rng.randint(5, 8)):
            nx, ny = x + rng.choice([-1, 0, 1]), min(15, y + rng.choice([1, 1, 0]))
            d.line([x, y, nx, ny], fill=col)
            x, y = nx, ny
    return img


save(draw_cracked(retinted["stonebrick.png"]), "stonebrick_cracked.png")


def draw_glass():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    frame, hi, corner = (159, 180, 168), (199, 214, 204), (110, 127, 120)
    for i in range(16):
        for x, y in [(i, 0), (i, 15), (0, i), (15, i)]:
            px[x, y] = frame + (255,)
    for x, y in [(1, 1), (14, 1), (1, 14), (14, 14), (2, 2), (13, 13)]:
        px[x, y] = corner + (255,)
    for x, y in [(3, 1), (4, 1), (1, 3), (1, 4), (14, 11), (14, 12), (11, 14), (12, 14)]:
        px[x, y] = hi + (255,)
    # かすかな紫の反射 (斜めの筋2本)
    for x, y in [(4, 5), (5, 4), (9, 11), (10, 10), (11, 9)]:
        px[x, y] = (216, 207, 234, 255)
    return img


save(draw_glass(), "glass.png")


def draw_glass_pane_top():
    rng = random.Random("pane")
    img = Image.new("RGBA", (16, 16), (159, 180, 168))
    fill_noise(img, (159, 180, 168), rng, 5)
    px = img.load()
    for x in range(16):
        px[x, 0] = (199, 214, 204, 255)
        px[x, 15] = (110, 127, 120, 255)
    return img


save(draw_glass_pane_top(), "glass_pane_top.png")


def draw_lantern():
    """16x48 (バニラ実寸)。左の柱が本体、右に吊り鎖。灯りは琥珀 #FFBA40 系。"""
    img = Image.new("RGBA", (16, 48), (0, 0, 0, 0))
    px = img.load()
    iron, iron_hi, iron_lo = (43, 39, 49), (69, 63, 79), (26, 23, 31)
    for band, dim in [(0, 0), (1, 14), (2, 14)]:
        y0 = band * 16
        core = [(255, 226, 150), (255, 196, 92), (255, 186, 64), (238, 154, 52)]
        core = [tuple(max(0, c - dim) for c in col) for col in core]
        # 天板と底
        for x in range(1, 6):
            px[x, y0 + 0] = iron_hi + (255,)
            px[x, y0 + 1] = iron + (255,)
            px[x, y0 + 13] = iron + (255,)
            px[x, y0 + 14] = iron_lo + (255,)
        for x in (1, 5):
            for y in range(1, 14):
                px[x, y0 + y] = iron + (255,)
        # 灯りの芯 (x=2..3, y=4..8): 中央が最も明るい
        for y in range(3, 10):
            for x in (2, 3):
                c = core[0] if 4 <= y <= 7 and x == 2 else core[1]
                if y in (3, 9):
                    c = core[3]
                px[x, y0 + y] = c + (255,)
        px[3, y0 + 5] = core[2] + (255,)
        # 吊り鎖 (x=10..12)
        for y in range(0, 15, 3):
            px[11, y0 + y] = iron + (255,)
            px[10, y0 + y + 1] = iron_lo + (255,)
            px[12, y0 + y + 1] = iron_lo + (255,)
    return img


save(draw_lantern(), "lantern.png")


def draw_glowstone(seed="glowstone"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (122, 72, 26))
    fill_noise(img, (122, 72, 26), rng, 9)
    px = img.load()
    for _ in range(30):
        cx, cy = rng.randrange(16), rng.randrange(16)
        col = rng.choice([(255, 186, 64), (255, 214, 120), (238, 154, 52), (74, 40, 16)])
        for dx, dy in [(0, 0), (1, 0), (0, 1)]:
            if rng.random() < 0.8:
                px[(cx + dx) % 16, (cy + dy) % 16] = jitter(rng, col, 8) + (255,)
    return img


save(draw_glowstone(), "glowstone.png")


def draw_bookshelf(seed="shelf"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (110, 82, 46))
    px = img.load()
    wood, wood_lo = (138, 104, 58), (110, 82, 46)
    for y in list(range(0, 3)) + list(range(7, 10)) + list(range(13, 16)):
        for x in range(16):
            px[x, y] = jitter(rng, wood if y % 7 else wood_lo, 6) + (255,)
    spines = [(46, 110, 106), (110, 79, 143), (150, 70, 58), (216, 200, 172),
              (62, 110, 62), (216, 164, 62), (70, 84, 120), (140, 104, 64)]
    for row_y in (3, 10):
        x = 1
        while x < 15:
            w = rng.choice([2, 2, 3])
            col = rng.choice(spines)
            for dx in range(w):
                for y in range(row_y, row_y + 4):
                    if x + dx < 15:
                        px[x + dx, y] = jitter(rng, col, 7) + (255,)
            if rng.random() < 0.4:  # 背表紙の帯
                for dx in range(w):
                    if x + dx < 15:
                        px[x + dx, row_y + 1] = (232, 222, 196, 255)
            x += w + (1 if rng.random() < 0.3 else 0)
    return img


save(draw_bookshelf(), "bookshelf.png")


def draw_hay_side(seed="hay_side"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (186, 148, 64))
    px = img.load()
    for x in range(16):
        col = rng.choice([(196, 158, 72), (176, 138, 58), (204, 168, 84), (160, 124, 48)])
        for y in range(16):
            px[x, y] = jitter(rng, col, 7) + (255,)
    for y in (7, 8):  # 封じ紐の朱の帯
        for x in range(16):
            px[x, y] = jitter(rng, (178, 58, 44), 6) + (255,)
    return img


save(draw_hay_side(), "hay_block_side.png")


def draw_hay_top(seed="hay_top"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (186, 148, 64))
    px = img.load()
    for y in range(16):
        for x in range(16):
            ring = max(abs(x - 7.5), abs(y - 7.5))
            base = (196, 158, 72) if int(ring) % 2 == 0 else (168, 130, 52)
            px[x, y] = jitter(rng, base, 7) + (255,)
    return img


save(draw_hay_top(), "hay_block_top.png")

WOOD = (138, 104, 58)
WOOD_LO = (110, 82, 46)
IRON = (52, 48, 54)


def draw_barrel_side(seed="barrel"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), WOOD)
    px = img.load()
    for x in range(16):
        for y in range(16):
            px[x, y] = jitter(rng, WOOD_LO if x % 4 == 3 else WOOD, 6) + (255,)
    for y in (2, 3, 12, 13):
        for x in range(16):
            px[x, y] = jitter(rng, IRON, 5) + (255,)
    return img


save(draw_barrel_side(), "barrel_side.png")


def draw_barrel_top(seed="barrel_top", bottom=False):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), WOOD_LO if bottom else WOOD)
    px = img.load()
    for y in range(16):
        for x in range(16):
            ring = max(abs(x - 7.5), abs(y - 7.5))
            base = IRON if ring > 6.5 else (WOOD_LO if int(ring) % 2 else WOOD)
            if bottom:
                base = WOOD_LO if base != IRON else IRON
            px[x, y] = jitter(rng, base, 6) + (255,)
    return img


save(draw_barrel_top(), "barrel_top.png")
save(draw_barrel_top(bottom=True), "barrel_bottom.png")


def draw_composter_side(seed="composter"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), WOOD)
    px = img.load()
    for y in range(16):
        for x in range(16):
            base = (40, 30, 20) if y % 4 == 3 else (WOOD_LO if y % 8 < 4 else WOOD)
            px[x, y] = jitter(rng, base, 6) + (255,)
    return img


save(draw_composter_side(), "composter_side.png")


def draw_composter_top(seed="composter_top"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), WOOD)
    px = img.load()
    for y in range(16):
        for x in range(16):
            inner = 2 <= x <= 13 and 2 <= y <= 13
            px[x, y] = jitter(rng, (96, 68, 40) if inner else WOOD_LO, 8) + (255,)
    return img


save(draw_composter_top(), "composter_top.png")


def draw_composter_bottom(seed="composter_bottom"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), WOOD_LO)
    fill_noise(img, WOOD_LO, rng, 6)
    return img


save(draw_composter_bottom(), "composter_bottom.png")


def draw_planks_birch(seed="planks_birch"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (186, 190, 182))
    px = img.load()
    for y in range(16):
        for x in range(16):
            seam = (150, 156, 150) if y % 4 == 3 else (186, 190, 182)
            px[x, y] = jitter(rng, seam, 5) + (255,)
    for x, y in [(3, 1), (11, 5), (6, 9), (13, 13)]:
        px[x, y] = (120, 116, 128, 255)
    return img


save(draw_planks_birch(), "planks_birch.png")


def draw_log_birch(seed="log_birch"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (214, 216, 210))
    px = img.load()
    for y in range(16):
        for x in range(16):
            px[x, y] = jitter(rng, (214, 216, 210), 4) + (255,)
    for _ in range(7):  # 紫灰の横斑 (白樺の目)
        x, y = rng.randrange(13), rng.randrange(16)
        for dx in range(rng.randint(2, 4)):
            px[x + dx, y] = jitter(rng, (110, 106, 122), 6) + (255,)
    return img


save(draw_log_birch(), "log_birch.png")


def draw_log_birch_top(seed="log_birch_top"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (226, 222, 208))
    px = img.load()
    for y in range(16):
        for x in range(16):
            ring = max(abs(x - 7.5), abs(y - 7.5))
            base = (214, 216, 210) if ring > 6.5 else ((226, 222, 208) if int(ring) % 2 else (206, 200, 184))
            px[x, y] = jitter(rng, base, 4) + (255,)
    return img


save(draw_log_birch_top(), "log_birch_top.png")


# 草とシダはティント込みで夕闇の緑になる色 (草テクスチャと同じ逆算値) で描く
GRASS_DRAW = [(67, 119, 149), (58, 106, 134), (80, 134, 160), (48, 90, 118)]


def draw_tallgrass(seed="tallgrass"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for x in range(16):
        h = rng.randint(6, 16)
        col = rng.choice(GRASS_DRAW)
        for y in range(16 - h, 16):
            if y < 16 - h + 2 and rng.random() < 0.5:
                continue
            px[x, y] = jitter(rng, col, 8) + (255,)
    return img


save(draw_tallgrass(), "tallgrass.png")


def draw_fern(seed="fern"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    cols = [(58, 106, 134), (48, 90, 118), (67, 119, 149)]
    for dx in range(-3, 4):
        col = rng.choice(cols)
        steps = 12 - abs(dx)
        for t in range(steps):
            cx = 7.5 + dx * t * 0.42
            cy = 15 - t
            leaf = max(1, 3 - t // 5)
            for lx in range(-leaf, leaf + 1):
                x = int(round(cx + lx))
                if 0 <= x < 16 and rng.random() < 0.9:
                    px[x, cy] = jitter(rng, col, 7) + (255,)
    return img


save(draw_fern(), "fern.png")


def draw_torch(seed="torch"):
    rng = random.Random(seed)
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for y in range(7, 16):  # 柄
        px[7, y] = jitter(rng, (104, 74, 40), 6) + (255,)
        px[8, y] = jitter(rng, (88, 62, 34), 6) + (255,)
    flame = {(7, 2): (255, 226, 150), (8, 2): (255, 214, 120), (7, 3): (255, 196, 92),
             (8, 3): (255, 186, 64), (6, 3): (238, 154, 52), (9, 3): (238, 154, 52),
             (7, 4): (255, 186, 64), (8, 4): (238, 154, 52), (7, 5): (232, 110, 32),
             (8, 5): (232, 110, 32), (7, 6): (200, 84, 26), (8, 6): (200, 84, 26)}
    for (x, y), col in flame.items():
        px[x, y] = col + (255,)
    return img


save(draw_torch(), "torch_on.png")
print("done")

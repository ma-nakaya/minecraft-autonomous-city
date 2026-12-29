#!/usr/bin/env python3
"""自律都市: 家畜4種（牛・豚・羊・鶏）の独自テクスチャ生成。

方針（2026-12-30 本人指示）: 仕組み（AI・繁殖・ドロップ）はバニラのまま、
見た目だけ独自デザインに差し替える。ジオメトリ・エンティティ定義には触らず、
バニラの実パスへテクスチャファイルを置く方式（段階A）。

UV の根拠: Mojang 公式 bedrock-samples (main, BDS 1.26 世代) の実ジオメトリから
全キューブの uv/size を転記し、被覆検証（全フェイス矩形が不透明で塗られていること）
を生成時に assert する。
- 牛: geometry.cow.v2 / cow.warm / cow.cold / cow.baby（64x64、仔は別レイアウト）
- 豚: geometry.pig.v3（64x64、body は二重キューブ＝同一デザインを両層に描く）/
      pig.baby（32x32）
- 羊: geometry.sheep.v1.8 + 毛層（64x64）/ sheep.baby（32x32）
- 鶏: geometry.chicken.v1.12（64x32、warm は同一ジオメトリ）/ chicken.baby（16x16）
鶏 cold は別ジオメトリ（geometry.chicken.cold）で寒冷地専用のため対象外（意図的に触らない）。

世界パレット（VISUAL_DESIGN §0）: 彩度を落とした自然色。深緑・蜂蜜色・暖灰が基調。
家畜は「巡りの色」の側に置く: 乳脂クリーム、蜂蜜色、暖灰、煉瓦朱。
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent / "textures"

# ---------------------------------------------------------------- helpers

def faces(u, v, w, h, d):
    """Bedrock 標準ボックス UV の6面矩形 (x, y, w, h)。"""
    return {
        "up":    (u + d, v, w, d),
        "down":  (u + d + w, v, w, d),
        "west":  (u, v + d, d, h),
        "front": (u + d, v + d, w, h),
        "east":  (u + d + w, v + d, d, h),
        "back":  (u + d + w + d, v + d, w, h),
    }


class Canvas:
    def __init__(self, w, h, seed):
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.dr = ImageDraw.Draw(self.img)
        self.rng = random.Random(seed)
        self.w, self.h = w, h

    def fill(self, rect, color, jitter=5):
        x, y, w, h = rect
        self.dr.rectangle([x, y, x + w - 1, y + h - 1], fill=color + (255,))
        if jitter:
            px = self.img.load()
            for yy in range(y, y + h):
                for xx in range(x, x + w):
                    j = self.rng.randint(-jitter, jitter)
                    r, g, b, a = px[xx, yy]
                    px[xx, yy] = (max(0, min(255, r + j)), max(0, min(255, g + j)),
                                  max(0, min(255, b + j)), a)

    def rect(self, rect, color):
        x, y, w, h = rect
        self.dr.rectangle([x, y, x + w - 1, y + h - 1], fill=color + (255,))

    def px(self, x, y, color):
        self.dr.point((x, y), fill=color + (255,))

    def blob(self, cx, cy, rw, rh, color, jitter=4):
        """段状の有機的な斑（矩形の重なりで作る）。"""
        for dy in range(-rh, rh + 1):
            span = rw - abs(dy) * (rw // (rh + 1)) if rh else rw
            if span < 1:
                continue
            self.fill((cx - span, cy + dy, span * 2, 1), color, jitter)

    def box(self, u, v, w, h, d, color, jitter=5):
        for r in faces(u, v, w, h, d).values():
            self.fill(r, color, jitter)

    def save(self, rel):
        p = OUT / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        self.img.save(p)
        return p


def check_coverage(img, boxes, label):
    """全キューブの全フェイス矩形が不透明で塗られていることを検証する。"""
    px = img.load()
    W, H = img.size
    for (u, v, w, h, d) in boxes:
        for name, (x, y, fw, fh) in faces(u, v, w, h, d).items():
            assert x >= 0 and y >= 0 and x + fw <= W and y + fh <= H, \
                f"{label}: {name} rect out of canvas {(x, y, fw, fh)}"
            for yy in range(y, y + fh):
                for xx in range(x, x + fw):
                    assert px[xx, yy][3] == 255, \
                        f"{label}: unpainted pixel {(xx, yy)} in {name} of box {(u, v, w, h, d)}"
    print(f"coverage OK: {label} ({len(boxes)} boxes)")


# 回転ボディ（bind rotation 90°）の面対応:
#   texture 'front' -> 背（上面） / 'back' -> 腹 / 'up' -> 臀部 / 'down' -> 胸元
#   'west'/'east' -> 両脇腹
def paint_quadruped_body(c, u, v, w, h, d, base, belly, patch, patch_count=3,
                         seed_patches=((0.3, 0.35), (0.65, 0.6), (0.5, 0.2))):
    f = faces(u, v, w, h, d)
    c.fill(f["front"], base)          # 背
    c.fill(f["back"], belly)          # 腹
    c.fill(f["up"], base)             # 臀部
    c.fill(f["down"], belly)          # 胸元（明るめ）
    c.fill(f["west"], base)           # 脇腹
    c.fill(f["east"], base)
    if patch:
        bx, by, bw, bh = f["front"]
        for (fx, fy) in seed_patches[:patch_count]:
            c.blob(bx + int(bw * fx), by + int(bh * fy),
                   max(2, bw // 5), max(2, bh // 6), patch)
        for rect, n in ((f["west"], 1), (f["east"], 1), (f["up"], 1)):
            bx, by, bw, bh = rect
            for i in range(n):
                c.blob(bx + bw // 2, by + bh // 2, max(2, bw // 3),
                       max(2, bh // 5), patch)


# ---------------------------------------------------------------- cow

COW_BOXES_V2 = [(0, 0, 8, 8, 6), (1, 33, 6, 3, 1), (22, 0, 1, 3, 1),
                (18, 4, 12, 18, 10), (52, 0, 4, 6, 1), (0, 16, 4, 12, 4)]
COW_BOXES_WARM = COW_BOXES_V2 + [(27, 0, 4, 2, 2), (39, 0, 2, 2, 2)]
COW_BOXES_COLD = [(0, 0, 8, 8, 6), (9, 33, 6, 3, 1), (0, 32, 2, 6, 2),
                  (18, 4, 12, 18, 10), (20, 32, 12, 18, 10),
                  (52, 0, 4, 6, 1), (0, 16, 4, 12, 4)]
COW_BOXES_BABY = [(0, 0, 8, 6, 12), (0, 18, 6, 6, 5), (8, 29, 1, 2, 1),
                  (4, 29, 1, 2, 1), (12, 29, 4, 3, 1),
                  (22, 27, 3, 6, 3), (34, 27, 3, 6, 3),
                  (22, 18, 3, 6, 3), (34, 18, 3, 6, 3)]

EYE_DK = (38, 28, 22)
EYE_WT = (245, 242, 235)
HOOF = (92, 78, 64)


def paint_cow(palette, boxes, path, ears=False, cold=False):
    base, base_lt, patch, muzzle, muzzle_dk, horn = palette
    c = Canvas(64, 64, hash(path) & 0xFFFF)
    # body
    paint_quadruped_body(c, 18, 4, 12, 18, 10, base, base_lt, patch)
    if cold:
        # ふさふさの外層（inflate）: 明るい毛色＋縦の毛流れ
        paint_quadruped_body(c, 20, 32, 12, 18, 10, base_lt, base_lt, None)
        f = faces(20, 32, 12, 18, 10)
        for rect in (f["front"], f["west"], f["east"]):
            x, y, w, h = rect
            for xx in range(x + 1, x + w, 3):
                c.fill((xx, y, 1, h), base, 6)
    # legs: 下部に patch 色の靴下＋蹄
    lf = faces(0, 16, 4, 12, 4)
    for name in ("west", "front", "east", "back"):
        x, y, w, h = lf[name]
        c.fill((x, y, w, h), base)
        c.fill((x, y + h - 4, w, 3), patch)
        c.fill((x, y + h - 1, w, 1), HOOF)
    c.fill(lf["up"], base); c.fill(lf["down"], HOOF)
    # head
    hf = faces(0, 0, 8, 8, 6)
    for r in hf.values():
        c.fill(r, base)
    c.fill(hf["up"], patch)  # 前髪の斑
    # 目（側面・前端寄り・上寄り）: west は右端、east は左端が顔の前
    wx, wy, ww, wh = hf["west"]
    ex, ey, ew, eh = hf["east"]
    for (exx, eyy) in ((wx + ww - 2, wy + 2), (ex, ey + 2)):
        c.px(exx, eyy, EYE_WT); c.px(exx + 1, eyy, EYE_DK)
        c.px(exx, eyy + 1, EYE_DK); c.px(exx + 1, eyy + 1, EYE_DK)
    # 片目まわりの斑（個体差）
    c.fill((ex, ey, 3, 5), patch)
    c.px(ex, ey + 2, EYE_WT); c.px(ex + 1, ey + 2, EYE_DK)
    c.px(ex, ey + 3, EYE_DK); c.px(ex + 1, ey + 3, EYE_DK)
    # 口元プレート
    mz = (9, 33) if cold else (1, 33)
    mf = faces(mz[0], mz[1], 6, 3, 1)
    for name, r in mf.items():
        c.fill(r, muzzle)
    fx, fy, fw, fh = mf["front"]
    c.px(fx, fy + 1, muzzle_dk); c.px(fx + fw - 1, fy + 1, muzzle_dk)
    c.fill((fx + 2, fy + 2, 2, 1), muzzle_dk)
    # 角
    if cold:
        hf2 = faces(0, 32, 2, 6, 2)
        for r in hf2.values():
            c.fill(r, horn)
    else:
        hf2 = faces(22, 0, 1, 3, 1)
        for name, r in hf2.items():
            c.fill(r, horn)
        x, y, w, h = hf2["front"]
        c.fill((x, y + h - 1, w, 1), muzzle_dk)  # 角の付け根
    # 乳房
    uf = faces(52, 0, 4, 6, 1)
    for r in uf.values():
        c.fill(r, (196, 150, 128))
    # 耳（warm のみ）
    if ears:
        for (eu, ev, ew, eh, ed) in ((27, 0, 4, 2, 2), (39, 0, 2, 2, 2)):
            ef = faces(eu, ev, ew, eh, ed)
            for r in ef.values():
                c.fill(r, patch)
            c.fill(ef["front"], base_lt)
    p = c.save(path)
    check_coverage(c.img, boxes, path)
    return p


def paint_baby_cow(palette, path):
    base, base_lt, patch, muzzle, muzzle_dk, horn = palette
    c = Canvas(64, 64, hash(path) & 0xFFFF)
    # 体（回転なし: up=背, front=胸元, back=臀部）
    bf = faces(0, 0, 8, 6, 12)
    for name, r in bf.items():
        c.fill(r, base_lt if name in ("down", "front") else base)
    c.blob(bf["up"][0] + 4, bf["up"][1] + 6, 2, 3, patch)
    c.blob(bf["west"][0] + 6, bf["west"][1] + 3, 3, 2, patch)
    # 頭
    hf = faces(0, 18, 6, 6, 5)
    for r in hf.values():
        c.fill(r, base)
    fx, fy, fw, fh = hf["front"]
    c.fill((fx, fy + fh - 2, fw, 2), muzzle)  # 口元帯
    c.px(fx + 1, fy + fh - 1, muzzle_dk); c.px(fx + fw - 2, fy + fh - 1, muzzle_dk)
    wx, wy, ww, wh = hf["west"]; ex, ey, ew, eh = hf["east"]
    for (exx, eyy) in ((wx + ww - 2, wy + 1), (ex, ey + 1)):
        c.px(exx, eyy, EYE_WT); c.px(exx + 1, eyy, EYE_DK)
        c.px(exx, eyy + 1, EYE_DK); c.px(exx + 1, eyy + 1, EYE_DK)
    # 小さな角と口元プレート
    for (hu, hv) in ((8, 29), (4, 29)):
        for r in faces(hu, hv, 1, 2, 1).values():
            c.fill(r, horn)
    mf = faces(12, 29, 4, 3, 1)
    for r in mf.values():
        c.fill(r, muzzle)
    fx, fy, fw, fh = mf["front"]
    c.px(fx, fy + 1, muzzle_dk); c.px(fx + fw - 1, fy + 1, muzzle_dk)
    # 脚
    for (lu, lv) in ((22, 27), (34, 27), (22, 18), (34, 18)):
        lf = faces(lu, lv, 3, 6, 3)
        for name in ("west", "front", "east", "back"):
            x, y, w, h = lf[name]
            c.fill((x, y, w, h), base)
            c.fill((x, y + h - 1, w, 1), HOOF)
        c.fill(lf["up"], base); c.fill(lf["down"], HOOF)
    p = c.save(path)
    check_coverage(c.img, COW_BOXES_BABY, path)
    return p


# ---------------------------------------------------------------- pig

PIG_BOXES_V3 = [(0, 0, 8, 8, 8), (16, 16, 4, 3, 1), (28, 8, 10, 16, 8),
                (28, 32, 10, 16, 8), (0, 16, 4, 6, 4)]
PIG_BOXES_BABY = [(0, 0, 7, 6, 9), (0, 15, 7, 6, 6), (6, 27, 3, 2, 1),
                  (23, 4, 2, 2, 2), (0, 4, 2, 2, 2), (0, 0, 2, 2, 2),
                  (23, 0, 2, 2, 2)]


def paint_pig(palette, path, saddle=False):
    base, base_lt, base_dk, mud, snout, snout_dk = palette
    c = Canvas(64, 64, hash(path) & 0xFFFF)
    # 体（二層とも同じデザイン）
    for (bu, bv) in ((28, 8), (28, 32)):
        paint_quadruped_body(c, bu, bv, 10, 16, 8, base, base_lt, None)
        f = faces(bu, bv, 10, 16, 8)
        bx, by, bw, bh = f["west"]
        c.blob(bx + bw // 2, by + bh // 2, 3, 5, mud)      # 片脇の泥はね
        bx, by, bw, bh = f["front"]
        c.blob(bx + bw - 3, by + 3, 2, 2, mud)              # 背の泥点
        if saddle:
            # 背（front 面）の中央に革鞍: 帯＋座面
            sx, sy = bx + bw // 2 - 3, by + bh // 2 - 3
            c.rect((sx, sy, 6, 6), (122, 84, 50))
            c.rect((sx + 1, sy + 1, 4, 4), (146, 106, 66))
            c.rect((sx, sy + 2, 6, 1), (94, 62, 36))
    # 脚: 下半分は泥色（泥遊びの足）
    lf = faces(0, 16, 4, 6, 4)
    for name in ("west", "front", "east", "back"):
        x, y, w, h = lf[name]
        c.fill((x, y, w, h), base)
        c.fill((x, y + h - 3, w, 2), mud)
        c.fill((x, y + h - 1, w, 1), (70, 58, 48))
    c.fill(lf["up"], base); c.fill(lf["down"], (70, 58, 48))
    # 頭
    hf = faces(0, 0, 8, 8, 8)
    for r in hf.values():
        c.fill(r, base)
    c.fill(hf["up"], base_dk)  # 頭頂の色
    fx, fy, fw, fh = hf["front"]
    # 目（正面・白目＋瞳）: 豚はバニラでも正面の目
    for exx in (fx + 1, fx + fw - 3):
        c.rect((exx, fy + 2, 2, 2), EYE_WT)
        c.px(exx + (1 if exx == fx + 1 else 0), fy + 3, EYE_DK)
    # 鼻
    nf = faces(16, 16, 4, 3, 1)
    for r in nf.values():
        c.fill(r, snout)
    fx, fy, fw, fh = nf["front"]
    c.px(fx, fy + 1, snout_dk); c.px(fx + fw - 1, fy + 1, snout_dk)
    p = c.save(path)
    check_coverage(c.img, PIG_BOXES_V3, path)
    return p


def paint_baby_pig(palette, path):
    base, base_lt, base_dk, mud, snout, snout_dk = palette
    c = Canvas(32, 32, hash(path) & 0xFFFF)
    bf = faces(0, 0, 7, 6, 9)
    for name, r in bf.items():
        c.fill(r, base_lt if name == "down" else base)
    hf = faces(0, 15, 7, 6, 6)
    for r in hf.values():
        c.fill(r, base)
    fx, fy, fw, fh = hf["front"]
    for exx in (fx + 1, fx + fw - 2):
        c.px(exx, fy + 1, EYE_WT); c.px(exx, fy + 2, EYE_DK)
    nf = faces(6, 27, 3, 2, 1)
    for r in nf.values():
        c.fill(r, snout)
    fx, fy, fw, fh = nf["front"]
    c.px(fx, fy, snout_dk); c.px(fx + fw - 1, fy, snout_dk)
    for (lu, lv) in ((23, 4), (0, 4), (0, 0), (23, 0)):
        for r in faces(lu, lv, 2, 2, 2).values():
            c.fill(r, base_dk, 3)
    p = c.save(path)
    check_coverage(c.img, PIG_BOXES_BABY, path)
    return p


# ---------------------------------------------------------------- sheep

SHEEP_BOXES = [(0, 0, 6, 6, 8), (28, 8, 8, 16, 6), (0, 16, 4, 12, 4),
               (0, 32, 6, 6, 6), (28, 40, 8, 16, 6), (0, 48, 4, 6, 4)]
SHEEP_BOXES_BABY = [(0, 0, 5, 5, 5), (0, 10, 6, 4, 9), (0, 23, 2, 5, 2),
                    (8, 23, 2, 5, 2), (24, 12, 2, 5, 2), (24, 5, 2, 5, 2)]


def paint_sheep(path):
    face = (107, 93, 79)       # 素顔・脚: 暖灰茶
    face_lt = (128, 112, 95)
    wool = (237, 228, 208)     # 毛: 暖クリーム（染色ティントが効く明度を保つ）
    wool_sh = (219, 206, 180)
    wool_dk = (203, 190, 160)
    c = Canvas(64, 64, hash(path) & 0xFFFF)
    # 素体（刈られた姿）: 顔と脚と腹
    hf = faces(0, 0, 6, 6, 8)
    for r in hf.values():
        c.fill(r, face)
    fx, fy, fw, fh = hf["front"]
    c.fill((fx, fy + fh - 2, fw, 2), face_lt)  # 口元
    wx, wy, ww, wh = hf["west"]; ex, ey, ew, eh = hf["east"]
    for (exx, eyy) in ((wx + ww - 2, wy + 1), (ex, ey + 1)):
        c.px(exx, eyy, EYE_DK); c.px(exx + 1, eyy, EYE_DK)
        c.px(exx, eyy + 1, EYE_DK); c.px(exx + 1, eyy + 1, EYE_WT)
    bf = faces(28, 8, 8, 16, 6)
    for r in bf.values():
        c.fill(r, face_lt)
    lf = faces(0, 16, 4, 12, 4)
    for name in ("west", "front", "east", "back"):
        x, y, w, h = lf[name]
        c.fill((x, y, w, h), face)
        c.fill((x, y + h - 2, w, 2), (84, 72, 60))
    c.fill(lf["up"], face); c.fill(lf["down"], (84, 72, 60))
    # 毛層: 陰影は明度だけで付ける（染色で色が乗るため）
    wf = faces(0, 32, 6, 6, 6)
    for r in wf.values():
        c.fill(r, wool)
    paint_quadruped_body(c, 28, 40, 8, 16, 6, wool, wool_sh, None)
    f = faces(28, 40, 8, 16, 6)
    for rect in (f["front"], f["west"], f["east"], f["up"]):
        x, y, w, h = rect
        c.blob(x + w // 3, y + h // 3, 2, 2, wool_sh)
        c.blob(x + 2 * w // 3, y + 2 * h // 3, 2, 3, wool_sh)
    bx, by, bw, bh = f["back"]
    c.fill((bx, by + bh - 3, bw, 3), wool_dk)  # 腹側の影
    lf2 = faces(0, 48, 4, 6, 4)
    for r in lf2.values():
        c.fill(r, wool)
    p = c.save(path)
    check_coverage(c.img, SHEEP_BOXES, path)
    return p


def paint_baby_sheep(path):
    face = (150, 128, 104)
    wool = (240, 232, 214)
    wool_sh = (224, 212, 186)
    c = Canvas(32, 32, hash(path) & 0xFFFF)
    hf = faces(0, 0, 5, 5, 5)
    for r in hf.values():
        c.fill(r, wool)
    fx, fy, fw, fh = hf["front"]
    c.fill((fx, fy + 2, fw, 3), face)  # 顔面
    c.px(fx + 1, fy + 2, EYE_DK); c.px(fx + fw - 2, fy + 2, EYE_DK)
    c.px(fx + fw // 2, fy + 3, (110, 92, 74))
    bf = faces(0, 10, 6, 4, 9)
    for name, r in bf.items():
        c.fill(r, wool)
        if name in ("front", "west", "east"):
            x, y, w, h = r
            c.blob(x + w // 2, y + h // 2, 2, 1, wool_sh)
    for (lu, lv) in ((0, 23), (8, 23), (24, 12), (24, 5)):
        lf = faces(lu, lv, 2, 5, 2)
        for name in ("west", "front", "east", "back"):
            x, y, w, h = lf[name]
            c.fill((x, y, w, h), wool)
            c.fill((x, y + h - 2, w, 2), face)
        c.fill(lf["up"], wool); c.fill(lf["down"], face)
    p = c.save(path)
    check_coverage(c.img, SHEEP_BOXES_BABY, path)
    return p


# ---------------------------------------------------------------- chicken

CHICKEN_BOXES = [(0, 0, 4, 6, 3), (14, 0, 4, 2, 2), (14, 4, 2, 2, 2),
                 (0, 9, 6, 8, 6), (26, 0, 3, 5, 3), (24, 13, 1, 4, 6)]
CHICKEN_BOXES_BABY = [(0, 0, 4, 4, 4), (10, 8, 2, 1, 1),
                      (0, 2, 1, 2, 0), (0, 0, 1, 0, 1),
                      (2, 2, 1, 2, 0), (0, 1, 1, 0, 1),
                      (4, 8, 1, 0, 2), (6, 8, 1, 0, 2)]


def paint_chicken(palette, path):
    feather, feather_sh, honey, wattle, leg = palette
    c = Canvas(64, 32, hash(path) & 0xFFFF)
    # 頭
    hf = faces(0, 0, 4, 6, 3)
    for r in hf.values():
        c.fill(r, feather)
    wx, wy, ww, wh = hf["west"]; ex, ey, ew, eh = hf["east"]
    c.fill((wx + ww - 1, wy + 1, 1, 2), EYE_DK)   # 側面の目（前端寄り）
    c.fill((ex, ey + 1, 1, 2), EYE_DK)
    # くちばし
    for r in faces(14, 0, 4, 2, 2).values():
        c.fill(r, honey)
    # 肉垂（封じ紐の朱に寄せた煉瓦朱）
    for r in faces(14, 4, 2, 2, 2).values():
        c.fill(r, wattle)
    # 体（回転ボディ: front=背）
    paint_quadruped_body(c, 0, 9, 6, 8, 6, feather, feather, None)
    f = faces(0, 9, 6, 8, 6)
    for rect in (f["west"], f["east"]):
        x, y, w, h = rect
        for i in range(3):  # 羽の段の陰影
            c.fill((x, y + 2 + i * 2, w, 1), feather_sh, 3)
    bx, by, bw, bh = f["front"]
    c.blob(bx + bw - 2, by + bh // 2, 1, 3, feather_sh)  # 尾側の陰
    # 翼: 基部は体色の陰、端は蜂蜜色寄り
    wf = faces(24, 13, 1, 4, 6)
    for name, r in wf.items():
        c.fill(r, feather_sh)
    for name in ("west", "east"):
        x, y, w, h = wf[name]
        c.fill((x, y + h - 1, w, 1), honey, 3)
    # 脚
    for r in faces(26, 0, 3, 5, 3).values():
        c.fill(r, leg)
    p = c.save(path)
    check_coverage(c.img, CHICKEN_BOXES, path)
    return p


def paint_baby_chicken(path):
    chick = (234, 208, 138)
    chick_sh = (222, 192, 116)
    honey = (216, 154, 61)
    c = Canvas(16, 16, hash(path) & 0xFFFF)
    bf = faces(0, 0, 4, 4, 4)
    for name, r in bf.items():
        c.fill(r, chick)
    fx, fy, fw, fh = bf["front"]
    c.px(fx + 1, fy + 1, EYE_DK); c.px(fx + fw - 2, fy + 1, EYE_DK)
    c.fill(bf["up"], (240, 218, 156))
    for r in faces(10, 8, 2, 1, 1).values():
        if r[2] and r[3]:
            c.fill(r, honey)
    # 脚（平面キューブ）と翼（平面）の該当矩形
    for rect in ((0, 2, 1, 2), (1, 2, 1, 2), (2, 2, 1, 2), (3, 2, 1, 2),
                 (1, 0, 1, 1), (2, 0, 1, 1), (1, 1, 1, 1), (2, 1, 1, 1)):
        c.fill(rect, honey)
    for rect in ((6, 8, 1, 2), (7, 8, 1, 2), (8, 8, 1, 2), (9, 8, 1, 2)):
        c.fill(rect, chick_sh)
    p = c.save(path)
    check_coverage(c.img, CHICKEN_BOXES_BABY, path)
    return p


# ---------------------------------------------------------------- palettes & main

# 牛: (base, base_lt, patch, muzzle, muzzle_dk, horn)
COW_TEMPERATE = ((216, 192, 152), (233, 216, 182), (122, 84, 50),
                 (186, 138, 106), (120, 84, 60), (203, 191, 168))
COW_WARM = ((203, 156, 102), (222, 182, 128), (133, 71, 38),
            (188, 128, 88), (122, 80, 52), (208, 196, 172))
COW_COLD = ((148, 132, 112), (172, 158, 134), (104, 86, 64),
            (170, 128, 98), (110, 80, 58), (196, 186, 166))
# 豚: (base, base_lt, base_dk, mud, snout, snout_dk)
PIG_TEMPERATE = ((190, 126, 110), (206, 148, 130), (168, 104, 90),
                 (122, 103, 83), (214, 156, 138), (140, 84, 70))
PIG_WARM = ((204, 146, 118), (218, 164, 138), (180, 118, 96),
            (126, 104, 82), (222, 168, 146), (146, 90, 74))
PIG_COLD = ((192, 160, 148), (206, 178, 166), (172, 140, 128),
            (128, 112, 96), (216, 182, 168), (148, 106, 94))
# 鶏: (feather, feather_sh, honey, wattle, leg)
CHICKEN_TEMPERATE = ((239, 231, 214), (222, 208, 180), (216, 154, 61),
                     (178, 70, 54), (198, 138, 52))
CHICKEN_WARM = ((172, 118, 74), (152, 102, 62), (216, 154, 61),
                (178, 70, 54), (198, 138, 52))


def main():
    made = []
    made.append(paint_cow(COW_TEMPERATE, COW_BOXES_V2, "entity/cow/cow_v2.png"))
    made.append(paint_cow(COW_WARM, COW_BOXES_WARM, "entity/cow/cow_warm.png", ears=True))
    made.append(paint_cow(COW_COLD, COW_BOXES_COLD, "entity/cow/cow_cold.png", cold=True))
    made.append(paint_baby_cow(COW_TEMPERATE, "entity/cow/cow_temperate_baby.png"))
    made.append(paint_baby_cow(COW_WARM, "entity/cow/cow_warm_baby.png"))
    made.append(paint_baby_cow(COW_COLD, "entity/cow/cow_cold_baby.png"))
    made.append(paint_pig(PIG_TEMPERATE, "entity/pig/pig_v3.png"))
    made.append(paint_pig(PIG_WARM, "entity/pig/pig_warm.png"))
    made.append(paint_pig(PIG_COLD, "entity/pig/pig_cold.png"))
    made.append(paint_pig(PIG_TEMPERATE, "entity/pig/pig_saddle.png", saddle=True))
    made.append(paint_baby_pig(PIG_TEMPERATE, "entity/pig/pig_temperate_baby.png"))
    made.append(paint_baby_pig(PIG_WARM, "entity/pig/pig_warm_baby.png"))
    made.append(paint_baby_pig(PIG_COLD, "entity/pig/pig_cold_baby.png"))
    made.append(paint_sheep("entity/sheep/sheep.png"))
    made.append(paint_baby_sheep("entity/sheep/sheep_baby.png"))
    made.append(paint_chicken(CHICKEN_TEMPERATE, "entity/chicken/chicken.png"))
    made.append(paint_chicken(CHICKEN_WARM, "entity/chicken/chicken_warm.png"))
    made.append(paint_baby_chicken("entity/chicken/chicken_temperate_baby.png"))
    made.append(paint_baby_chicken("entity/chicken/chicken_warm_baby.png"))
    made.append(paint_baby_chicken("entity/chicken/chicken_cold_baby.png"))
    print(f"generated {len(made)} textures")


if __name__ == "__main__":
    main()

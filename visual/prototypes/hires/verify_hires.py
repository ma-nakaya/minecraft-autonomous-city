#!/usr/bin/env python3
"""品質引き上げ第1弾 (RP 1.0.11) の検証。

- 住民8人: 128x128、PNG チャンク構成 (IHDR->sRGB->IDAT->IEND)、
  かぶり物レイヤ前面が全面透明 (顔が覆われないこと)、
  つばはアオイ以外透明、目の画素が緑系のまま
- 家畜20件: 元寸法の2倍
- ブロック58件: 元寸法の2倍 (通常 32x32 / ランタン 32x96 /
  水 still 32x1024 / flow 64x2048)、透明画素の割合が元と一致、
  草の実効色が夕影目標 #265834 の近傍、石レンガ/オーク板の平均色が
  夕影の正本値の近傍、面のばらつき (標準偏差) が元より増えていること
"""
import math
from pathlib import Path

from PIL import Image

from generate_hires import png_chunk_types, opaque_mean

ROOT = Path(__file__).resolve().parents[3]
RP = ROOT / "resource_pack" / "textures"
RES_SRC = ROOT / "visual" / "prototypes" / "residents" / "textures" / "entity" / "residents"
LIVE_SRC = ROOT / "visual" / "prototypes" / "livestock" / "textures" / "entity"
BLOCK_SRC = ROOT / "visual" / "prototypes" / "dusk" / "textures" / "blocks"
failures = []


def check(cond, msg):
    print(("OK  " if cond else "NG  ") + msg)
    if not cond:
        failures.append(msg)


def chunk_ok(path):
    t = png_chunk_types(path)
    return t[0] == "IHDR" and t[1] == "sRGB" and "IDAT" in t and t[-1] == "IEND"


def stddev(img):
    px = [c for c in img.convert("RGBA").getdata() if c[3] > 0]
    if not px:
        return 0.0
    vals = [0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] for c in px]
    m = sum(vals) / len(vals)
    return math.sqrt(sum((v - m) ** 2 for v in vals) / len(vals))


# 住民
for src in sorted(RES_SRC.glob("*.png")):
    out = RP / "entity" / "residents" / src.name
    im = Image.open(out).convert("RGBA")
    check(im.size == (128, 128), f"resident {src.name} 128x128")
    check(chunk_ok(out), f"resident {src.name} PNG構成")
    helmet = im.crop((80, 16, 96, 36))
    check(all(c[3] == 0 for c in helmet.getdata()),
          f"resident {src.name} かぶり物前面は透明")
    if src.stem != "aoi":
        brim = im.crop((60, 94, 128, 128))
        check(all(c[3] == 0 for c in brim.getdata()),
              f"resident {src.name} つばは透明")
    eyes = [im.getpixel((x, y)) for x in (21, 27) for y in (27, 28, 29)]
    check(all(g > r for r, g, b, a in eyes),
          f"resident {src.name} 目の緑系を維持")

# 家畜
for src in sorted(LIVE_SRC.rglob("*.png")):
    rel = src.relative_to(LIVE_SRC)
    out = RP / "entity" / rel
    im = Image.open(out)
    exp = (src.with_suffix("").name, (Image.open(src).size[0] * 2,
                                      Image.open(src).size[1] * 2))
    check(im.size == exp[1], f"livestock {rel} {exp[1]}")
    check(chunk_ok(out), f"livestock {rel} PNG構成")

# ブロック
special = {"lantern.png": (32, 96), "water_still_grey.png": (32, 1024),
           "water_flow_grey.png": (64, 2048)}
count = 0
for src in sorted(BLOCK_SRC.glob("*.png")):
    out = RP / "blocks" / src.name
    im = Image.open(out).convert("RGBA")
    count += 1
    check(im.size == special.get(src.name, (32, 32)),
          f"block {src.name} {im.size}")
    check(chunk_ok(out), f"block {src.name} PNG構成")
    base = Image.open(src).convert("RGBA")
    a0 = sum(1 for c in base.getdata() if c[3] == 0) / (base.size[0] * base.size[1])
    a1 = sum(1 for c in im.getdata() if c[3] == 0) / (im.size[0] * im.size[1])
    check(abs(a0 - a1) < 0.004, f"block {src.name} 透明率 {a1:.3f} (元 {a0:.3f})")
    m0, _ = opaque_mean(base)
    m1, _ = opaque_mean(im)
    check(max(abs(m0[i] - m1[i]) for i in range(3)) <= 2.0,
          f"block {src.name} 平均色差 {tuple(round(m1[i]-m0[i],1) for i in range(3))}")
for name in ("water_still_grey.png", "water_flow_grey.png"):
    out = RP / "blocks" / name
    check(Image.open(out).size == special[name], f"block {name} {special[name]}")
    check(chunk_ok(out), f"block {name} PNG構成")
    count += 1
check(count == 58, f"ブロック総数 {count} == 58")

# 夕影の数値担保
im = Image.open(RP / "blocks" / "grass_top.png").convert("RGBA")
avg, _ = opaque_mean(im)
tint = (0x91 / 255, 0xBD / 255, 0x59 / 255)
eff = tuple(avg[i] * tint[i] for i in range(3))
check(all(abs(eff[i] - t) <= 10 for i, t in enumerate((0x26, 0x58, 0x34))),
      f"草の実効色 {tuple(round(v) for v in eff)} (目標 (38, 88, 52))")
for name, target in (("stonebrick.png", (110, 108, 116)),
                     ("planks_oak.png", (139, 104, 58))):
    m, _ = opaque_mean(Image.open(RP / "blocks" / name))
    check(max(abs(m[i] - target[i]) for i in range(3)) <= 4,
          f"{name} 平均 {tuple(round(v) for v in m)} (正本 {target})")

# 面の情報が増えたこと (代表4件で標準偏差の増加を確認)
for name in ("grass_top.png", "stonebrick.png", "planks_oak.png",
             "leaves_oak.png"):
    s0 = stddev(Image.open(BLOCK_SRC / name))
    s1 = stddev(Image.open(RP / "blocks" / name))
    check(s1 > s0, f"{name} 輝度標準偏差 {s0:.2f} -> {s1:.2f}")

print("FAILURES:", len(failures))
raise SystemExit(1 if failures else 0)

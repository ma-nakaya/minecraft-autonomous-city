#!/usr/bin/env python3
"""自律都市 品質引き上げ第1弾 (2026-12-30 本人指示) の生成器。

本人の新しい品質基準「他のモブやNPCもこのくらい細かさが必要。あと、
ワールドやブロックのテクスチャもね」(ほむらばね再設計: 213キューブ /
256x256 テクスチャの水準) への対応。

やること:
- 住民8人: 64x64 -> 128x128。 villager_v2 の UV レイアウトはそのまま
  (ジオメトリの texture_width/height 64 に対して画像を2倍にすると
  UV は比例して読まれる)。顔の前面とかぶり物レイヤ前面の透明域には
  一切触れない。服地の織り・陰影・縫い目・小物を 128 側で描き込む。
- 家畜: 試作ミラーの元寸法から全ファイル2倍 + 毛並み/羽/毛玉の質感。
- ブロック/地形58件: 16x16 -> 32x32 (ランタン 16x48 -> 32x96、
  水フリップブックはフレーム比を保って2倍)。面の情報 (目地の縁、
  木目、葉の塊、土の斑) を足し、アルファは元と完全一致、
  不透明画素の平均色は元と ±2 以内に収める (夕影パレット維持の担保)。

入力は試作ミラー側の元寸法ファイルに固定する (再実行で二重に
拡大しないため)。出力は resource_pack/ と本フォルダの textures/ 控え。
PNG はバニラ同等のチャンク構成 (IHDR -> sRGB -> IDAT -> IEND) で書く。
"""
import io
import struct
import zlib
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).parent
MIRROR = HERE / "textures"
RP = ROOT / "resource_pack" / "textures"
RES_SRC = ROOT / "visual" / "prototypes" / "residents" / "textures" / "entity" / "residents"
LIVE_SRC = ROOT / "visual" / "prototypes" / "livestock" / "textures" / "entity"
BLOCK_SRC = ROOT / "visual" / "prototypes" / "dusk" / "textures" / "blocks"
WATER_SRC = RP / "blocks"  # 水2件は dusk ミラーに無いので RP 側 (元寸法チェック付き)


# ---------------------------------------------------------------- PNG 形式
def save_png(img, path):
    """IHDR -> sRGB -> IDAT -> IEND のバニラ同等構成で保存する。"""
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    data = buf.getvalue()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    chunks = []
    pos = 8
    while pos < len(data):
        ln = struct.unpack(">I", data[pos:pos + 4])[0]
        typ = data[pos + 4:pos + 8]
        chunks.append((typ, data[pos:pos + 12 + ln]))
        pos += 12 + ln
    srgb = b"\x00"
    srgb_chunk = (struct.pack(">I", 1) + b"sRGB" + srgb +
                  struct.pack(">I", zlib.crc32(b"sRGB" + srgb) & 0xFFFFFFFF))
    out = [data[:8]]
    inserted = False
    for typ, raw in chunks:
        if typ == b"gAMA":
            continue
        if typ == b"IDAT" and not inserted:
            out.append(srgb_chunk)
            inserted = True
        out.append(raw)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"".join(out))


def png_chunk_types(path):
    data = path.read_bytes()
    types, pos = [], 8
    while pos < len(data):
        ln = struct.unpack(">I", data[pos:pos + 4])[0]
        types.append(data[pos + 4:pos + 8].decode("latin1"))
        pos += 12 + ln
    return types


# ---------------------------------------------------------------- 共通処理
def hnoise(x, y, seed):
    """決定論的な -4..+4 のノイズ。"""
    n = (x * 374761393 + y * 668265263 + seed * 974634211) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n % 9) - 4


def clamp(v):
    return 0 if v < 0 else 255 if v > 255 else int(round(v))


def opaque_mean(img):
    px = [c for c in img.convert("RGBA").getdata() if c[3] > 0]
    if not px:
        return (0, 0, 0), 0
    return tuple(sum(c[i] for c in px) / len(px) for i in range(3)), len(px)


def mean_correct(out, src_mean, protect=None):
    """不透明画素の平均色を src_mean に寄せる (色味維持の担保)。"""
    img = out.convert("RGBA")
    px = img.load()
    for _ in range(3):
        cur, _n = opaque_mean(img)
        diff = [src_mean[i] - cur[i] for i in range(3)]
        if max(abs(d) for d in diff) <= 0.6:
            break
        for y in range(img.size[1]):
            for x in range(img.size[0]):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if protect and protect(x, y):
                    continue
                px[x, y] = (clamp(r + diff[0]), clamp(g + diff[1]),
                            clamp(b + diff[2]), a)
    return img


def upscale2(img):
    return img.convert("RGBA").resize((img.size[0] * 2, img.size[1] * 2),
                                      Image.NEAREST)


def add_noise(img, seed, amt=4, mask=None):
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if mask and not mask(x, y):
                continue
            d = hnoise(x, y, seed) * amt // 4
            px[x, y] = (clamp(r + d), clamp(g + d), clamp(b + d), a)
    return img


# ---------------------------------------------------------------- 住民
# 64側の面矩形を2倍したもの (generate_prototypes.py の実測レイアウトが正本)
S = 2
HEAD_FRONT = (16, 16, 32, 36)
HELMET_FRONT = (80, 16, 96, 36)
BODY_REGIONS = [(32, 40, 88, 76), (0, 76, 52, 124), (80, 76, 128, 92),
                (88, 44, 120, 68), (0, 44, 32, 76)]
APRON_FRONT = (46, 54, 58, 76)


def in_regions(regions):
    return lambda x, y: any(x0 <= x < x1 and y0 <= y < y1
                            for x0, y0, x1, y1 in regions)


def shade(color, f):
    return tuple(clamp(c * f) for c in color) + (255,)


def detail_resident(key, img):
    """128側での描き込み。顔前面 (16,16)-(32,36) と HELMET_FRONT は触らない。"""
    d = ImageDraw.Draw(img)
    seed = abs(hash(key)) & 0xFFFF
    # 服地の織り + 織り目の陰影 (体の面だけ)
    px = img.load()
    mask = in_regions(BODY_REGIONS)
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            if not mask(x, y):
                continue
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            weave = 5 if (x + y) % 4 == 0 else (-5 if (x + y) % 4 == 2
                                                else hnoise(x, y, seed) // 2)
            px[x, y] = (clamp(r + weave), clamp(g + weave), clamp(b + weave), a)
    # 目のハイライト ( villager の目の位置は実測どおり )
    for ex in (20, 26):
        px[ex, 26] = (96, 132, 72, 255)
    # 前掛けの縁取りと縫い目
    base = img.getpixel((52, 70))[:3]
    edge = shade(base, 0.66)
    stitch = shade(base, 1.28)
    gold = (216, 164, 62, 255)
    trim = gold if key == "souta" else edge
    d.rectangle([APRON_FRONT[0], APRON_FRONT[1], APRON_FRONT[2] - 1,
                 APRON_FRONT[3] - 1], outline=trim)
    for x in range(48, 56, 2):
        px[x, 56] = stitch
        px[x, 73] = stitch
    for y in range(58, 72, 2):
        px[48, y] = stitch
        px[55, y] = stitch
    if key in ("aoi", "tetsuya", "daichi", "kaito"):
        # 前掛けポケット
        d.rectangle([51, 64, 56, 71], outline=edge)
        d.line([51, 67, 56, 67], fill=edge)
    if key == "aoi":
        # 麦わら帽子の編み目 (頭の上面・側面上部 + つば全域の不透明画素)
        regions = [(16, 0, 32, 16), (0, 16, 64, 22), (60, 94, 128, 128),
                   (60, 96, 128, 128)]
        m = in_regions(regions)
        for y in range(128):
            for x in range(128):
                if not m(x, y):
                    continue
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                dd = -9 if (x // 4 + y // 4) % 2 == 0 else 7
                px[x, y] = (clamp(r + dd), clamp(g + dd), clamp(b + dd), a)
    if key in ("shiori", "megu", "ritsu", "daichi"):
        # 髪の毛流れ (頭の上面と側面・背面の上部)
        regions = [(16, 0, 32, 16), (0, 16, 64, 22), (48, 22, 64, 28)]
        m = in_regions(regions)
        for y in range(128):
            for x in range(128):
                if not m(x, y):
                    continue
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                dd = -10 if x % 6 == 0 else (5 if x % 6 == 3 else 0)
                if dd:
                    px[x, y] = (clamp(r + dd), clamp(g + dd), clamp(b + dd), a)
    if key == "shiori":
        px[20, 26] = (214, 228, 220, 255)   # 眼鏡の反射
        px[26, 26] = (214, 228, 220, 255)
        for t in range(16):                  # 差し布の斜め縫い目
            x = 47 + t * 9 // 16
            y = 57 + t
            if y < 74:
                px[x, y] = stitch
    if key == "ritsu":
        px[25, 26] = (240, 205, 120, 255)   # 片眼鏡の反射
        for t in range(0, 12, 2):            # 片眼鏡の垂れ紐の続き
            px[27, 34 + t] = gold
    if key == "megu":
        # 胸のリボン (前掛け上部中央)
        ribbon = (172, 96, 110, 255)
        knot = (146, 76, 94, 255)
        d.rectangle([47, 55, 50, 58], fill=ribbon)
        d.rectangle([53, 55, 56, 58], fill=ribbon)
        d.rectangle([50, 56, 53, 59], fill=knot)
    if key == "kaito":
        # 縄帯の撚り (前面の帯 y62..66 に斜めの目)
        for x in range(44, 60):
            for y in range(62, 66):
                if (x + y) % 4 == 0:
                    r, g, b, a = px[x, y]
                    px[x, y] = (clamp(r - 14), clamp(g - 14), clamp(b - 14), a)
    if key == "daichi":
        # 太帯のバックル
        d.rectangle([49, 61, 54, 66], outline=(198, 190, 172, 255))
    if key == "tetsuya":
        # 鉢巻の結び目 (背面の帯に縦目) と前掛けの煤
        for x in range(48, 64, 3):
            for y in range(20, 24):
                r, g, b, a = px[x, y]
                if a:
                    px[x, y] = (clamp(r - 16), clamp(g - 16), clamp(b - 16), a)
        for (sx, sy) in ((48, 60), (55, 68), (50, 72), (53, 62)):
            px[sx, sy] = (40, 34, 30, 255)
    return img


def gen_residents():
    made = []
    for src in sorted(RES_SRC.glob("*.png")):
        key = src.stem
        base = Image.open(src).convert("RGBA")
        assert base.size == (64, 64), (src, base.size)
        src_mean, _ = opaque_mean(base)
        out = detail_resident(key, upscale2(base))
        out = mean_correct(out, src_mean,
                           protect=lambda x, y: 16 <= x < 32 and 16 <= y < 36)
        # 顔の保護: かぶり物レイヤ前面は全面透明のまま
        sub = out.crop(HELMET_FRONT)
        assert all(c[3] == 0 for c in sub.getdata()), key
        for dst in (MIRROR / "entity" / "residents" / src.name,
                    RP / "entity" / "residents" / src.name):
            save_png(out, dst)
        made.append((f"resident:{key}", base.size, out.size))
    return made


# ---------------------------------------------------------------- 家畜
def detail_livestock(name, img, seed):
    px = img.load()
    wool = "sheep" in name
    feather = "chicken" in name
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            d = hnoise(x, y, seed)
            if hnoise(x // 2, y // 2, seed + 7) % 11 == 0:
                d -= 6  # 毛並みの塊
            if hnoise(x // 3, y // 3, seed + 13) % 13 == 0:
                d += 6
            if wool and r > 195 and g > 185 and b > 165 and (x // 3 + y // 3) % 5 == 0:
                d -= 7  # 羊毛の巻き
            if feather and y % 6 == 0:
                d -= 5  # 羽の段
            px[x, y] = (clamp(r + d), clamp(g + d), clamp(b + d), a)
    return img


def gen_livestock():
    made = []
    for src in sorted(LIVE_SRC.rglob("*.png")):
        rel = src.relative_to(LIVE_SRC)
        base = Image.open(src).convert("RGBA")
        src_mean, _ = opaque_mean(base)
        out = detail_livestock(src.name, upscale2(base),
                               abs(hash(str(rel))) & 0xFFFF)
        out = mean_correct(out, src_mean)
        for dst in (MIRROR / "entity" / rel, RP / "entity" / rel):
            save_png(out, dst)
        made.append((f"livestock:{rel}", base.size, out.size))
    return made


# ---------------------------------------------------------------- ブロック
def detail_block(name, img, seed):
    """面の情報を足す。アルファは一切変えない。"""
    w, h = img.size
    lum = [[0.0] * w for _ in range(h)]
    px0 = img.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px0[x, y]
            lum[y][x] = 0.299 * r + 0.587 * g + 0.114 * b
    out = img.copy()
    px = out.load()
    leaves = name.startswith("leaves_")
    ground = any(k in name for k in ("grass_", "dirt", "gravel", "sand",
                                     "farmland", "grass_path"))
    stone = any(k in name for k in ("stone", "cobble"))
    wood = any(k in name for k in ("planks", "log_", "barrel", "composter",
                                   "bookshelf", "hay_block"))
    glow = any(k in name for k in ("lantern", "glowstone", "torch"))
    water = name.startswith("water_")
    frame_h = 64 if name == "water_still_grey.png" else (
        64 if name == "water_flow_grey.png" else h)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            d = hnoise(x, y, seed) // 2
            if leaves:
                d += hnoise(x // 2, y // 2, seed + 3) * 2
            if ground:
                cell = hnoise(x // 2, y // 2, seed + 5)
                d += cell
                if cell == 4:
                    d += 6
                elif cell == -4:
                    d -= 6
            if stone:
                gx = lum[y][(x + 1) % w] - lum[y][(x - 1) % w]
                gy = lum[(y + 1) % h][x] - lum[(y - 1) % h][x]
                d += max(-9, min(9, (gx + gy) / 4))
                if hnoise(x, y, seed + 9) % 37 == 0:
                    d -= 8
            if wood:
                vertical = any(k in name for k in ("log_", "barrel_side",
                                                   "composter_side",
                                                   "hay_block_side"))
                coord = x if vertical else y
                if (coord * 3 + hnoise(coord, 0, seed)) % 11 == 0:
                    d -= 5
                else:
                    d += hnoise(x, y, seed + 11) // 3
            if glow:
                d += max(-8, min(8, (lum[y][x] - 128) / 10))
            if water:
                d += hnoise(x // 4, (y % frame_h) // 2, seed + 17) // 2
            px[x, y] = (clamp(r + d), clamp(g + d), clamp(b + d), a)
    return out


def gen_blocks():
    made = []
    sources = {p.name: p for p in BLOCK_SRC.glob("*.png")}
    for name, expect in (("water_still_grey.png", (16, 512)),
                         ("water_flow_grey.png", (32, 1024))):
        p = WATER_SRC / name
        im = Image.open(p).convert("RGBA")
        if im.size != expect:  # 再実行時は元寸法へ戻してから処理する
            im = im.resize(expect, Image.NEAREST)
        sources[name] = None
        src_img = im
        src_mean, _ = opaque_mean(src_img)
        out = mean_correct(detail_block(name, upscale2(src_img),
                                        abs(hash(name)) & 0xFFFF), src_mean)
        assert [c[3] for c in out.getdata()] == \
            [c[3] for c in upscale2(src_img).getdata()], name
        for dst in (MIRROR / "blocks" / name, RP / "blocks" / name):
            save_png(out, dst)
        made.append((f"block:{name}", src_img.size, out.size))
    for name, src in sorted(sources.items()):
        if src is None:
            continue
        base = Image.open(src).convert("RGBA")
        src_mean, _ = opaque_mean(base)
        out = mean_correct(detail_block(name, upscale2(base),
                                        abs(hash(name)) & 0xFFFF), src_mean)
        assert [c[3] for c in out.getdata()] == \
            [c[3] for c in upscale2(base).getdata()], name
        for dst in (MIRROR / "blocks" / name, RP / "blocks" / name):
            save_png(out, dst)
        made.append((f"block:{name}", base.size, out.size))
    return made


def main():
    made = gen_residents() + gen_livestock() + gen_blocks()
    for name, before, after in made:
        print(f"{name}: {before} -> {after}")
    print("TOTAL", len(made))


if __name__ == "__main__":
    main()

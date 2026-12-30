#!/usr/bin/env python3
"""住民の小物を「立体 (実ジオメトリ)」化する生成器 (2026-12-30 本人指示「立体でやって」)。

方針:
- 住民は内蔵 geometry.villager_v2 を参照している。これを公式 bedrock-samples の
  実物 (resource_pack/models/entity/villager_v2.geo.json, 2つの独立ミラーで一致を
  確認) から複製した独自ジオメトリ geometry.autocity_resident へ切り替える。
  土台の骨・キューブ・UV は実物と完全一致させ、描画構造 (skin_id 経路 /
  レンダーコントローラー / マテリアル villager_v2) は現行の確定済みのままにする。
- 小物は新しい骨 (acc_*) として土台へ追加する。ジオメトリは8人共通で、
  小物の UV 領域を各住民のテクスチャで「所有者だけが塗り、他は透明」に
  することで個体差を出す (バニラ村人のかぶり物レイヤと同じ考え方)。
- テクスチャは 128x256 に拡張する。ジオメトリの texture_width/height を
  64/128 とし、上半分 (UV y 0..64) は現行 128x128 の確定済みアートを
  そのまま、下半分 (UV y 64..128) を小物専用領域とする。土台の UV 座標は
  一切変えないので、顔を含む既存の描画対応は不変。
- アオイの麦わら帽子は実ジオメトリ (つば円盤+山+帯) で作るため、
  バニラ brim 領域への従来の描き込みは透明に戻す (二重帽子の回避)。

小物の対応:
  アオイ   acc_hat      麦わら帽子 (円盤つば / 山 / 帯)
  テツヤ   acc_headband 鉢巻の結び目 + 垂れ2本 (頭の背面)
  シオリ   acc_glasses  眼鏡 (枠を細い箱で組み、レンズ部は開口にする)
  カイト   acc_knot     縄帯の結び目 + 垂れ端2本 (腹前面)
  メグ     acc_ribbon   胸のリボン (輪2 + 結び目 + 垂れ2)
  ソウタ   acc_hood     フード (背面・天面・側面のパネルで厚みを持たせる)
  リツ     acc_monocle  片眼鏡 (金の枠を細い箱で組む) + 鎖
  ダイチ   acc_armband  腕帯 (右の上腕に巻く帯 + 真鍮バックルの描画)

検証 (このスクリプト内で機械確認し、1件でも失敗したら書き出さない):
- 土台の骨・キューブが公式実物の転記と完全一致すること
- 小物の UV 占有矩形が相互に重ならず、UV 帯 (0..64, 64..128) 内にあること
- 出力テクスチャの上半分が現行アートと一致すること (アオイの brim 領域のみ
  透明化を許可)、顔前面とかぶり物レイヤ前面が不変・透明であること
- 小物領域は所有者のみ不透明画素があり、非所有者は全面透明であること
- PNG がバニラ同等のチャンク構成 (IHDR -> sRGB -> IDAT -> IEND) であること
"""
import copy
import io
import json
import struct
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).parent
RP = ROOT / "resource_pack"
RES_DIR = RP / "textures" / "entity" / "residents"
MIRROR_TEX = HERE / "textures" / "entity" / "residents"
GEO_OUT = RP / "models" / "entity" / "autocity_resident.geo.json"
GEO_MIRROR = HERE / "autocity_resident.geo.json"

RESIDENTS = ["aoi", "tetsuya", "shiori", "kaito", "megu", "souta", "ritsu", "daichi"]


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
    srgb_chunk = (struct.pack(">I", 1) + b"sRGB" + b"\x00" +
                  struct.pack(">I", zlib.crc32(b"sRGB\x00") & 0xFFFFFFFF))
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


def hnoise(x, y, seed):
    n = (x * 374761393 + y * 668265263 + seed * 974634211) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n % 9) - 4


def clamp(v):
    return 0 if v < 0 else 255 if v > 255 else int(round(v))


# ---------------------------------------------------------------- ジオメトリ
# 公式 bedrock-samples の villager_v2.geo.json の転記 (土台)。
# 2つの独立ミラー (raw.githubusercontent / jsdelivr) で一致を確認した実物。
OFFICIAL_BONES = [
    {"name": "head", "parent": "body", "pivot": [0.0, 24.0, 0.0],
     "cubes": [{"origin": [-4.0, 24.0, -4.0], "size": [8, 10, 8], "uv": [0, 0]}]},
    {"name": "helmet", "parent": "head", "pivot": [0.0, 24.0, 0.0],
     "cubes": [{"origin": [-4.0, 24.0, -4.0], "size": [8, 10, 8], "uv": [32, 0],
                "inflate": 0.5}]},
    {"name": "brim", "parent": "head", "pivot": [0.0, 24.0, 0.0],
     "cubes": [{"origin": [-8.0, 16.0, -6.0], "size": [16.0, 16.0, 1.0],
                "uv": [30.0, 47.0], "inflate": 0.1}]},
    {"name": "nose", "parent": "head", "pivot": [0.0, 26.0, 0.0],
     "cubes": [{"origin": [-1.0, 23.0, -6.0], "size": [2, 4, 2], "uv": [24, 0]}]},
    {"name": "body", "locators": {"lead_hold": [0.0, 40.0, -5.0]},
     "cubes": [{"origin": [-4.0, 12.0, -3.0], "size": [8, 12, 6], "uv": [16, 20]},
               {"origin": [-4.0, 6.0, -3.0], "size": [8, 18, 6], "uv": [0, 38],
                "inflate": 0.5}]},
    {"name": "arms", "parent": "body", "pivot": [0.0, 22.0, 0.0],
     "cubes": [{"origin": [-4.0, 16.0, -2.0], "size": [8, 4, 4], "uv": [40, 38]},
               {"origin": [-8.0, 16.0, -2.0], "size": [4, 8, 4], "uv": [44, 22]},
               {"origin": [4.0, 16.0, -2.0], "size": [4, 8, 4], "uv": [44, 22],
                "mirror": True}]},
    {"name": "held_item", "parent": "arms", "pivot": [0.0, 0.0, 0.0]},
    {"name": "leg0", "parent": "body", "pivot": [-2.0, 12.0, 0.0],
     "cubes": [{"origin": [-4.0, 0.0, -2.0], "size": [4, 12, 4], "uv": [0, 22]}]},
    {"name": "leg1", "parent": "body", "pivot": [2.0, 12.0, 0.0],
     "cubes": [{"origin": [0.0, 0.0, -2.0], "size": [4, 12, 4], "uv": [0, 22],
                "mirror": True}]},
]


def face_uv(u, v, w, h):
    return {"uv": [u, v], "uv_size": [w, h]}


def per_face(**faces):
    return {k: face_uv(*v) for k, v in faces.items()}


def cube(origin, size, uv):
    return {"origin": origin, "size": size, "uv": uv}


ACCESSORY_BONES = [
    # アオイ: 麦わら帽子 (円盤つば + 山 + 帯)。頭は y24..34、前面は -Z。
    {"name": "acc_hat", "parent": "head", "pivot": [0, 24, 0], "cubes": [
        cube([-7, 33, -7], [14, 1, 14], per_face(
            up=(1, 65, 14, 14), down=(17, 65, 14, 14),
            north=(0, 80, 14, 1), south=(16, 80, 14, 1),
            east=(32, 80, 14, 1), west=(48, 80, 14, 1))),
        cube([-3, 34, -3], [6, 3, 6], [32, 64]),
        cube([-3.5, 34, -3.5], [7, 1, 7], per_face(
            up=(1, 65, 7, 7), down=(17, 65, 7, 7),
            north=(57, 64, 7, 1), south=(57, 66, 7, 1),
            east=(57, 68, 7, 1), west=(57, 70, 7, 1))),
    ]},
    # テツヤ: 鉢巻の結び目 (頭の背面 z+4 の外) + 垂れ2本。
    {"name": "acc_headband", "parent": "head", "pivot": [0, 24, 0], "cubes": [
        cube([-1.5, 29.5, 4], [3, 3, 2], [0, 82]),
        cube([-2.4, 25.5, 4.4], [2, 4, 1], [12, 82]),
        cube([0.4, 25.5, 4.4], [2, 4, 1], [12, 82]),
    ]},
    # シオリ: 眼鏡。枠は細い箱の組み立て (レンズ部は本物の開口)。
    # 全ての枠材は同じ暗色パッチ (20,82) を box UV で共有する。
    {"name": "acc_glasses", "parent": "head", "pivot": [0, 24, 0], "cubes": [
        cube([-3.1, 29.3, -4.7], [3.2, 0.55, 0.5], [20, 82]),
        cube([-3.1, 27.0, -4.7], [3.2, 0.55, 0.5], [20, 82]),
        cube([-3.1, 27.55, -4.7], [0.55, 1.75, 0.5], [20, 82]),
        cube([-0.75, 27.55, -4.7], [0.55, 1.75, 0.5], [20, 82]),
        cube([-0.1, 29.3, -4.7], [3.2, 0.55, 0.5], [20, 82]),
        cube([-0.1, 27.0, -4.7], [3.2, 0.55, 0.5], [20, 82]),
        cube([2.55, 27.55, -4.7], [0.55, 1.75, 0.5], [20, 82]),
        cube([0.2, 27.55, -4.7], [0.55, 1.75, 0.5], [20, 82]),
        cube([-0.45, 29.0, -4.7], [0.9, 0.5, 0.5], [20, 82]),
        cube([-4.6, 29.6, -4.2], [0.55, 0.9, 8.2], [0, 116]),
        cube([4.05, 29.6, -4.2], [0.55, 0.9, 8.2], [0, 116]),
    ]},
    # リツ: 片眼鏡 (金の細枠の組み立て) + 鎖。
    {"name": "acc_monocle", "parent": "head", "pivot": [0, 24, 0], "cubes": [
        cube([0.6, 29.3, -4.7], [1.85, 0.45, 0.45], [0, 102]),
        cube([0.6, 27.0, -4.7], [1.85, 0.45, 0.45], [0, 102]),
        cube([0.6, 27.45, -4.7], [0.45, 1.85, 0.45], [0, 102]),
        cube([2.0, 27.45, -4.7], [0.45, 1.85, 0.45], [0, 102]),
        cube([2.3, 23.6, -4.35], [0.5, 4.2, 0.4], [8, 102]),
    ]},
    # ソウタ: フードのパネル (背面・天面・左右)。前面は開けて顔を出す。
    {"name": "acc_hood", "parent": "head", "pivot": [0, 24, 0], "cubes": [
        cube([-4.5, 23.5, 4.5], [9, 11, 1], [0, 88]),
        cube([-4.5, 34, -4.5], [9, 1, 10], per_face(
            up=(22, 88, 9, 10), down=(46, 88, 9, 10),
            north=(24, 99, 9, 1), south=(36, 99, 9, 1),
            east=(48, 99, 10, 1), west=(36, 101, 10, 1))),
        cube([-5, 24, -4.5], [1, 10, 10], per_face(
            west=(34, 88, 10, 10), east=(46, 88, 10, 10),
            north=(34, 88, 1, 10), south=(34, 88, 1, 10),
            up=(34, 88, 1, 10), down=(34, 88, 1, 10))),
        cube([4, 24, -4.5], [1, 10, 10], per_face(
            east=(34, 88, 10, 10), west=(46, 88, 10, 10),
            north=(34, 88, 1, 10), south=(34, 88, 1, 10),
            up=(34, 88, 1, 10), down=(34, 88, 1, 10))),
    ]},
    # カイト: 縄帯の結び目 (組んだ腕の下、帯の位置) + 垂れ端2本。
    {"name": "acc_knot", "parent": "body", "pivot": [0, 0, 0], "cubes": [
        cube([-1.5, 14.2, -4.4], [3, 2.4, 1], [36, 82]),
        cube([-1.2, 11.8, -4.1], [1, 2.4, 0.7], [46, 82]),
        cube([0.3, 11.8, -4.1], [1, 2.4, 0.7], [46, 82]),
    ]},
    # メグ: 胸のリボン (輪2 + 結び目 + 垂れ2)。
    {"name": "acc_ribbon", "parent": "body", "pivot": [0, 0, 0], "cubes": [
        cube([-3.5, 21.3, -4.0], [2.5, 1.9, 0.7], [52, 82]),
        cube([1.0, 21.3, -4.0], [2.5, 1.9, 0.7], [52, 82]),
        cube([-1, 21.4, -4.1], [2, 1.7, 0.8], [36, 102]),
        cube([-1.6, 19.9, -3.9], [1.1, 1.6, 0.5], [52, 82]),
        cube([0.5, 19.9, -3.9], [1.1, 1.6, 0.5], [52, 82]),
    ]},
    # ダイチ: 右の上腕 (arms 骨の横腕 x4..8) に巻く腕帯。
    {"name": "acc_armband", "parent": "arms", "pivot": [0, 22, 0], "cubes": [
        cube([3.7, 20.5, -2.3], [4.6, 2, 4.6], [16, 102]),
    ]},
]

# 小物ごとの UV 占有矩形 (u0, v0, u1, v1)。所有者の判定と相互重なり検証に使う。
PAINT_RECTS = {
    "acc_hat": [(0, 64, 16, 80), (16, 64, 32, 80), (32, 64, 56, 73),
                (0, 80, 64, 81), (57, 64, 64, 65), (57, 66, 64, 67),
                (57, 68, 64, 69), (57, 70, 64, 71)],
    "acc_headband": [(0, 82, 10, 87), (12, 82, 18, 87)],
    "acc_glasses": [(20, 82, 28, 86), (0, 116, 17.5, 125.1)],
    "acc_monocle": [(0, 102, 6, 106), (8, 102, 9.8, 106.6)],
    "acc_hood": [(0, 88, 20, 100), (22, 88, 31, 98), (34, 88, 44, 98),
                 (46, 88, 56, 98), (58, 88, 64, 94), (24, 99, 33, 100),
                 (36, 99, 45, 100), (48, 99, 58, 100), (36, 101, 46, 102)],
    "acc_knot": [(36, 82, 44, 85.4), (46, 82, 49.4, 85.1)],
    "acc_ribbon": [(52, 82, 58.4, 84.6), (36, 102, 41.6, 104.5)],
    "acc_armband": [(16, 102, 34.4, 108.6)],
}
OWNER = {"acc_hat": "aoi", "acc_headband": "tetsuya", "acc_glasses": "shiori",
         "acc_knot": "kaito", "acc_ribbon": "megu", "acc_hood": "souta",
         "acc_monocle": "ritsu", "acc_armband": "daichi"}


def build_geometry():
    bones = copy.deepcopy(OFFICIAL_BONES) + copy.deepcopy(ACCESSORY_BONES)
    return {
        "format_version": "1.12.0",
        "minecraft:geometry": [{
            "description": {
                "identifier": "geometry.autocity_resident",
                "texture_width": 64,
                "texture_height": 128,
                "visible_bounds_width": 1.5,
                "visible_bounds_height": 2.5,
                "visible_bounds_offset": [0, 1.25, 0],
            },
            "bones": bones,
        }],
    }


def box_footprint(uv, size):
    """box UV の占有矩形 (u0, v0, u1, v1)。"""
    w, h, d = size
    return (round(uv[0], 4), round(uv[1], 4),
            round(uv[0] + 2 * d + 2 * w, 4), round(uv[1] + d + h, 4))


EPS = 0.01


def verify_geometry(geo):
    desc = geo["minecraft:geometry"][0]
    bones = desc["bones"]
    # 土台が公式転記と完全一致すること
    assert bones[:len(OFFICIAL_BONES)] == OFFICIAL_BONES, "土台が公式実物と不一致"
    # 小物の UV が帯 (0..64, 64..128) 内にあり、占有矩形が PAINT_RECTS に含まれること
    for bone in bones[len(OFFICIAL_BONES):]:
        acc = bone["name"]
        rects = PAINT_RECTS[acc]
        for c in bone["cubes"]:
            uv = c["uv"]
            if isinstance(uv, list):
                fp = box_footprint(uv, c["size"])
                assert any(r[0] <= fp[0] + EPS and r[1] <= fp[1] + EPS and
                           fp[2] <= r[2] + EPS and fp[3] <= r[3] + EPS
                           for r in rects), \
                    f"{acc}: box UV 占有 {fp} が PAINT_RECTS 外"
            else:
                for fname, f in uv.items():
                    u, v = f["uv"]
                    w, h = f["uv_size"]
                    assert 0 <= u and u + w <= 64 and 64 <= v and v + h <= 128, \
                        f"{acc}.{fname}: per-face UV が帯外 {(u, v, w, h)}"
                    assert any(r[0] <= u + EPS and r[1] <= v + EPS and
                               u + w <= r[2] + EPS and v + h <= r[3] + EPS
                               for r in rects), \
                        f"{acc}.{fname}: per-face UV {(u, v, w, h)} が PAINT_RECTS 外"
    # 小物同士の占有矩形が重ならないこと
    items = [(acc, r) for acc, rs in PAINT_RECTS.items() for r in rs]
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            a, ra = items[i]
            b, rb = items[j]
            if a == b:
                continue
            assert not (ra[0] < rb[2] and rb[0] < ra[2] and
                        ra[1] < rb[3] and rb[1] < ra[3]), \
                f"UV 占有が重なる: {a} {ra} x {b} {rb}"
    return True


# ---------------------------------------------------------------- テクスチャ
# 描画は画像座標 (= UV x 2) で行う。UV 矩形は (u0, v0, u1, v1)。
def fill_uv(img, rect, color, seed=0, amt=3):
    px = img.load()
    x0, y0 = int(round(rect[0] * 2)), int(round(rect[1] * 2))
    x1, y1 = int(round(rect[2] * 2)), int(round(rect[3] * 2))
    for y in range(y0, y1):
        for x in range(x0, x1):
            d = hnoise(x, y, seed) * amt // 4
            px[x, y] = (clamp(color[0] + d), clamp(color[1] + d),
                        clamp(color[2] + d), 255)


def paint_aoi(img):
    straw, straw_d = (216, 178, 92), (186, 150, 70)
    teal = (52, 94, 92)
    fill_uv(img, (0, 64, 16, 80), straw, 11, 10)       # 円盤の上面パッチ
    fill_uv(img, (16, 64, 32, 80), straw_d, 12, 10)    # 円盤の下面パッチ
    # 編み目 (チェッカー) を両パッチへ
    px = img.load()
    for rect in ((0, 64, 16, 80), (16, 64, 32, 80)):
        for y in range(int(rect[1] * 2), int(rect[3] * 2)):
            for x in range(int(rect[0] * 2), int(rect[2] * 2)):
                r, g, b, a = px[x, y]
                d = -12 if (x // 4 + y // 4) % 2 == 0 else 8
                px[x, y] = (clamp(r + d), clamp(g + d), clamp(b + d), a)
    fill_uv(img, (32, 64, 56, 73), straw, 13, 10)      # 山 (box UV)
    fill_uv(img, (32, 72, 56, 73), teal, 13, 3)        # 山の下端 = 帯の色
    fill_uv(img, (0, 80, 64, 81), (200, 164, 80), 14, 6)  # 円盤の側面
    for r in ((57, 64, 64, 65), (57, 66, 64, 67), (57, 68, 64, 69),
              (57, 70, 64, 71)):
        fill_uv(img, r, teal, 15, 3)                   # 帯の側面


def paint_tetsuya(img):
    red, red_d = (163, 51, 39), (140, 40, 30)
    fill_uv(img, (0, 82, 10, 87), red, 22, 4)
    fill_uv(img, (2, 84, 5, 87), (150, 44, 33), 22, 3)     # 結び目の前面
    fill_uv(img, (3.9, 84, 4.1, 87), (120, 32, 24), 22, 0)  # 結び目の縦目
    fill_uv(img, (12, 82, 18, 87), red, 23, 4)
    fill_uv(img, (12, 85.5, 18, 87), red_d, 23, 3)          # 垂れの下端は影


def paint_shiori(img):
    fill_uv(img, (20, 82, 28, 86), (30, 30, 30), 33, 2)
    fill_uv(img, (0, 116, 17.5, 125.1), (30, 30, 30), 33, 2)


def paint_kaito(img):
    rope, rope_d = (168, 132, 84), (140, 108, 62)
    fill_uv(img, (36, 82, 44, 85.4), rope, 44, 4)
    px = img.load()
    for y in range(164, 171):  # 結び目の前面に斜めの撚り目
        for x in range(74, 86):
            if (x + y) % 6 < 2:
                r, g, b, a = px[x, y]
                if a:
                    px[x, y] = (rope_d[0], rope_d[1], rope_d[2], a)
    fill_uv(img, (38.3, 83, 38.7, 85.4), rope_d, 44, 0)  # 結びの縦帯
    fill_uv(img, (46, 82, 49.4, 85.1), rope, 45, 4)
    for y in range(164, 171):  # 垂れ端の縦の撚り目
        for x in range(92, 99):
            if x % 4 < 1:
                r, g, b, a = px[x, y]
                if a:
                    px[x, y] = (rope_d[0], rope_d[1], rope_d[2], a)


def paint_megu(img):
    fill_uv(img, (52, 82, 58.4, 84.6), (196, 130, 140), 55, 4)
    fill_uv(img, (52.7, 82.7, 55.2, 84.6), (214, 152, 160), 55, 3)  # 輪の前面
    fill_uv(img, (36, 102, 41.6, 104.5), (172, 96, 110), 56, 4)
    fill_uv(img, (36.8, 102.8, 38.8, 104.5), (160, 86, 100), 56, 3)  # 結び目


def paint_souta(img):
    robe = (88, 56, 112)
    fill_uv(img, (0, 88, 20, 100), robe, 66, 4)
    fill_uv(img, (11, 89, 20, 100), (96, 64, 122), 66, 4)   # 背面パネルの外側
    fill_uv(img, (22, 88, 31, 98), (92, 60, 116), 67, 4)     # 天面
    fill_uv(img, (34, 88, 44, 98), (96, 64, 122), 68, 4)     # 側面の外側
    fill_uv(img, (46, 88, 56, 98), (66, 42, 86), 69, 4)      # 側面の内側
    fill_uv(img, (58, 88, 64, 94), robe, 66, 4)
    for r in ((24, 99, 33, 100), (36, 99, 45, 100), (48, 99, 58, 100),
              (36, 101, 46, 102)):
        fill_uv(img, r, robe, 66, 3)


def paint_ritsu(img):
    fill_uv(img, (0, 102, 6, 106), (216, 164, 62), 77, 3)
    fill_uv(img, (8, 102, 9.8, 106.6), (170, 128, 44), 78, 3)
    px = img.load()
    for y in range(205, 214, 2):  # 鎖の前面に金の玉を点々と
        px[17, y] = (230, 186, 84, 255)


def paint_daichi(img):
    fill_uv(img, (16, 102, 34.4, 108.6), (96, 72, 46), 88, 4)
    px = img.load()
    # 前面 (画像 41..50 x 213..217) の中央に真鍮バックルの枠
    for x in range(44, 49):
        px[x, 214] = (216, 164, 62, 255)
        px[x, 216] = (216, 164, 62, 255)
    for y in range(214, 217):
        px[44, y] = (216, 164, 62, 255)
        px[48, y] = (216, 164, 62, 255)


PAINTERS = {"aoi": paint_aoi, "tetsuya": paint_tetsuya, "shiori": paint_shiori,
            "kaito": paint_kaito, "megu": paint_megu, "souta": paint_souta,
            "ritsu": paint_ritsu, "daichi": paint_daichi}

# バニラ brim の面矩形 (64 側)。アオイは実ジオメトリの帽子に置き換えるため透明へ。
BRIM_FACES_64 = [(31, 47, 47, 48), (47, 47, 63, 48), (30, 48, 31, 64),
                 (31, 48, 47, 64), (47, 48, 48, 64), (48, 48, 64, 64)]
HEAD_FRONT_IMG = (16, 16, 32, 36)
HELMET_FRONT_IMG = (80, 16, 96, 36)


def build_texture(key, src):
    if src.size == (128, 256):  # 再実行時は上半分を入力に戻す
        src = src.crop((0, 0, 128, 128))
    assert src.size == (128, 128), (key, src.size)
    out = Image.new("RGBA", (128, 256), (0, 0, 0, 0))
    out.paste(src.convert("RGBA"), (0, 0))
    if key == "aoi":
        px = out.load()
        for (x0, y0, x1, y1) in BRIM_FACES_64:
            for y in range(y0 * 2, y1 * 2):
                for x in range(x0 * 2, x1 * 2):
                    px[x, y] = (0, 0, 0, 0)
    PAINTERS[key](out)
    return out


def verify_texture(key, src, out):
    assert out.size == (128, 256)
    spx = src.convert("RGBA").load()
    opx = out.load()
    brim = set()
    if key == "aoi":
        for (x0, y0, x1, y1) in BRIM_FACES_64:
            for y in range(y0 * 2, y1 * 2):
                for x in range(x0 * 2, x1 * 2):
                    brim.add((x, y))
    # 上半分は現行アートと一致 (アオイの brim 透明化のみ許可)
    for y in range(128):
        for x in range(128):
            if (x, y) in brim:
                assert opx[x, y][3] == 0, f"{key}: brim が透明でない {(x, y)}"
            else:
                assert opx[x, y] == spx[x, y], f"{key}: 上半分が変化 {(x, y)}"
    # かぶり物レイヤ前面は全面透明のまま
    for y in range(HELMET_FRONT_IMG[1], HELMET_FRONT_IMG[3]):
        for x in range(HELMET_FRONT_IMG[0], HELMET_FRONT_IMG[2]):
            assert opx[x, y][3] == 0, f"{key}: かぶり物前面が不透明 {(x, y)}"
    # 小物領域: 所有者のみ不透明、非所有者は全面透明
    for acc, rects in PAINT_RECTS.items():
        for (u0, v0, u1, v1) in rects:
            x0, y0 = int(round(u0 * 2)), int(round(v0 * 2))
            x1, y1 = int(round(u1 * 2)), int(round(v1 * 2))
            opaque = sum(1 for y in range(y0, y1) for x in range(x0, x1)
                         if opx[x, y][3] > 0)
            if OWNER[acc] == key:
                assert opaque > 0, f"{key}: 自分の小物 {acc} が塗られていない"
            else:
                assert opaque == 0, f"{key}: 他人の小物 {acc} 領域に色がある"
    return True


def main():
    geo = build_geometry()
    verify_geometry(geo)
    text = json.dumps(geo, indent=1, ensure_ascii=False)
    for dst in (GEO_OUT, GEO_MIRROR):
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(text, encoding="utf-8")
    n_cubes = sum(len(b.get("cubes", [])) for b in
                  geo["minecraft:geometry"][0]["bones"])
    print(f"geometry: bones={len(geo['minecraft:geometry'][0]['bones'])} "
          f"cubes={n_cubes} -> {GEO_OUT}")
    for key in RESIDENTS:
        src_path = RES_DIR / f"{key}.png"
        src = Image.open(src_path).convert("RGBA")
        out = build_texture(key, src)
        verify_texture(key, src.crop((0, 0, 128, 128)) if src.size[1] == 256
                       else src, out)
        for dst in (RES_DIR / f"{key}.png", MIRROR_TEX / f"{key}.png"):
            save_png(out, dst)
            types = png_chunk_types(dst)
            assert types[0] == "IHDR" and types[-1] == "IEND" and \
                "sRGB" in types and types.index("sRGB") < types.index("IDAT") \
                and "gAMA" not in types, (dst, types)
        print(f"texture: {key} 128x128 -> 128x256 OK")
    print("ALL OK")


if __name__ == "__main__":
    main()

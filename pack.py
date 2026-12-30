#!/usr/bin/env python3
"""自律都市: Bedrock Dedicated Server (BDS) 向け配置用フォルダ構成を dist/bds/ に組み立てる。

生成物:
  dist/bds/behavior_packs/autonomous_city_bp/   (BP 一式)
  dist/bds/resource_packs/autonomous_city_rp/   (RP 一式)
  dist/bds/worlds/world_behavior_packs.json     (ワールドに置く有効化リスト)
  dist/bds/worlds/world_resource_packs.json
  minecraft-autonomous-city.mcaddon             (任意: ローカルワールド取り込み用。必須ではない)
使い方: python3 pack.py
"""
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).parent
BP_UUID = "ccf5e5cb-9bc4-4c46-bfd5-e7c785daa0b3"
RP_UUID = "231f57a8-0ed8-4422-ac1b-29a6b0da4903"
BP_VERSION = [1, 0, 2]
RP_VERSION = [1, 0, 12]  # 2026-12-30: 住民の小物を実ジオメトリ化 (geometry.autocity_resident = 公式 villager_v2 の複製 + 小物骨、テクスチャ 128x256 化)。生成は visual/prototypes/resident3d/generate_resident3d.py。前版 1.0.11 は品質引き上げ第1弾 (住民128x128 / 家畜2倍 / ブロック32x32化)

# RP段階導入は終了 (2026-12-30 本人指示「保留してるものを全て適用して」)。
# 経緯: 本人の端末で自作RPのダウンロード/適用が失敗し接続が落ちる障害 (Boat) の切り分けのため、
# 2026-12-29 は dist の RP を「manifest.json + texts/ (表示名)」だけの最小構成 (1.0.5) に絞り、
# 最小構成での参加成功まで確認した。その後、本人の指示で段階導入を取りやめ、全面適用に切り替えた。
# RP_KEEP = None は「全ファイルを dist に出す」の意味。万一また接続で落ちる場合は、
# サーバー側の退避 (最小RP 1.0.5) へ切り戻し、RP_KEEP を {"manifest.json", "texts"} に戻して再切り分けする。
RP_KEEP = None


def main() -> None:
    dist = ROOT / "dist" / "bds"
    if dist.exists():
        shutil.rmtree(dist)
    bp_dst = dist / "behavior_packs" / "autonomous_city_bp"
    rp_dst = dist / "resource_packs" / "autonomous_city_rp"
    shutil.copytree(ROOT / "behavior_pack", bp_dst)
    shutil.copytree(ROOT / "resource_pack", rp_dst)
    # RP_KEEP が集合のときだけ、dist の RP をその構成に絞る (None = 全ファイル)
    if RP_KEEP is not None:
        for child in rp_dst.iterdir():
            if child.name not in RP_KEEP:
                if child.is_dir():
                    shutil.rmtree(child)
                else:
                    child.unlink()

    worlds = dist / "worlds"
    worlds.mkdir(parents=True, exist_ok=True)
    (worlds / "world_behavior_packs.json").write_text(
        json.dumps([{"pack_id": BP_UUID, "version": BP_VERSION}], indent=2), encoding="utf-8")
    (worlds / "world_resource_packs.json").write_text(
        json.dumps([{"pack_id": RP_UUID, "version": RP_VERSION}], indent=2), encoding="utf-8")

    # 任意: .mcaddon (BP/RP をそれぞれ .mcpack 化して束ねる)
    tmp = ROOT / "dist" / "_mcpack"
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True)
    mcaddon = ROOT / "minecraft-autonomous-city.mcaddon"
    with zipfile.ZipFile(mcaddon, "w", zipfile.ZIP_DEFLATED) as outer:
        for src, name in ((ROOT / "behavior_pack", "autonomous_city_bp.mcpack"),
                          (rp_dst, "autonomous_city_rp.mcpack")):
            pack_path = tmp / name
            with zipfile.ZipFile(pack_path, "w", zipfile.ZIP_DEFLATED) as z:
                for f in sorted(src.rglob("*")):
                    if f.is_file():
                        z.write(f, f.relative_to(src))
            outer.write(pack_path, name)
    shutil.rmtree(tmp)
    print(f"built: {dist}")
    print(f"built (optional): {mcaddon}")


if __name__ == "__main__":
    main()

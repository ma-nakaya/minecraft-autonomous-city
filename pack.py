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
BP_VERSION = [1, 0, 1]
RP_VERSION = [1, 0, 3]  # 2026-12-29: カスタム要素の表示名 (texts/ja_JP.lang, en_US.lang) を追加し、端末側の旧RPキャッシュを再ダウンロードさせる


def main() -> None:
    dist = ROOT / "dist" / "bds"
    if dist.exists():
        shutil.rmtree(dist)
    bp_dst = dist / "behavior_packs" / "autonomous_city_bp"
    rp_dst = dist / "resource_packs" / "autonomous_city_rp"
    shutil.copytree(ROOT / "behavior_pack", bp_dst)
    shutil.copytree(ROOT / "resource_pack", rp_dst)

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
                          (ROOT / "resource_pack", "autonomous_city_rp.mcpack")):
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

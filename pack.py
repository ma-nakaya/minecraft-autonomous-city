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
RP_VERSION = [1, 0, 6]  # 2026-12-29: 住民8人の個体テクスチャと地形ブロック14種のテクスチャ差し替えを統合。サーバー側では RP 適用障害 (Boat) の切り分け用に 1.0.5 最小構成が別途載っているため、それより新しい版として採番 (デプロイは切り分け完了後)

# 2026-12-29 RP段階導入: 本人の端末で自作RPのダウンロード/適用が失敗し接続が落ちる障害の切り分け中。
# dist の RP は当面「manifest.json + texts/ (表示名)」だけの最小構成にする。
# entity/・blocks.json・textures/・render_controllers/ はリポジトリに残し、適用できることを
# 実機で確認しながら段階に戻す。切り分けが終わったらこの集合を全ファイルに戻す。
RP_KEEP = {"manifest.json", "texts"}


def main() -> None:
    dist = ROOT / "dist" / "bds"
    if dist.exists():
        shutil.rmtree(dist)
    bp_dst = dist / "behavior_packs" / "autonomous_city_bp"
    rp_dst = dist / "resource_packs" / "autonomous_city_rp"
    shutil.copytree(ROOT / "behavior_pack", bp_dst)
    shutil.copytree(ROOT / "resource_pack", rp_dst)
    # RP段階導入: dist の RP を最小構成に絞る (RP_KEEP 以外を dist コピーから除く)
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

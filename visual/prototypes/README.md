# 試作アセット（ステージング）

生成：`python3 generate_prototypes.py`／検証：`python3 verify_prototypes.py`（58項目、全合格が前提）。

組み込み状況（2026-12-29）：住民8人の全面テクスチャとブロック14種は RP 1.0.6 でリポジトリのパック本体へ統合済み（配置先は `resource_pack/textures/entity/residents/` と `resource_pack/textures/blocks/` のバニラ実パス。grass_side はバニラ実物のアルファ構造を保持、水は grey 版フリップブック仕様で生成）。サーバーへの配信は RP 適用障害の切り分けに合わせ段階導入中（`pack.py` の `RP_KEEP` 参照）。よどみがりは未組み込み（BP 側エンティティ定義が別途必要）。

注意：バニラ素材は HOME-SERVER の BDS 内で `__brarchive` 格納のため素の PNG を取り出せなかった。土台テクスチャはバニラの UV レイアウト・寸法に厳密に従って再構成描画している（詳細は `../VISUAL_DESIGN.md` §0／§9）。

## residents/ — 住民8人の全面テクスチャ（64x64）

配置先の形：`textures/entity/residents/<key>.png`。変更点は1人ずつ次のとおり。

| ファイル | 変更点 |
|---|---|
| aoi.png | 麦わら帽子（上面と鍔の帯）、若草色の前掛け、頬の赤み、生成りのローブ |
| tetsuya.png | 赤い鉢巻、黒茶の革前掛け、顔の煤3点、焦げ茶のローブ |
| shiori.png | 黒縁眼鏡、青緑の差し布（前掛け帯）、白衣、濃茶の髪 |
| kaito.png | 青灰の漁師帽、海の青のローブ、濃紺の差し色、日焼け肌 |
| megu.png | 薔薇色の差し色、明るい髪、強めの頬の赤み、羊毛色のローブ |
| souta.png | 深紫の祭服、フード（顔の両側と頭頂をローブ色で囲む）、金の差し色 |
| ritsu.png | 金縁の片眼鏡と垂れ紐、黄土色のローブ、濃茶の斜め帯、灰茶の髪 |
| daichi.png | 石灰色のローブと前掛け、石粉の斑3点、太帯、短い髪 |

## yodomi_hound/ — 澱み憑き獣「よどみがり」

- `models/entity/yodomi_hound.geo.json`：オオカミの骨格・寸法感を土台に自作。変更点＝背に澱み結晶の棘3本、鬣（mane）を大型化、尾を上向き角度つきに、耳を独立キューブ化。テクスチャ宣言 64x32。
- `textures/entity/yodomi_hound.png`：紫灰の毛、背の澱みの筋、琥珀に光る目、結晶紫の棘。UV はジオメトリと完全対応（脚4本・棘3本は共有UV）。
- `entity/yodomi_hound.entity.json`：`autocity:yodomi_hound` のクライアント定義。アニメーションはオオカミのものを流用指定（骨名対応は組み込み時に実機確認）。

## livestock/ — 家畜4種の独自テクスチャ（2026-12-30、RP 1.0.8 で統合済み）

生成：`python3 livestock/generate_livestock.py`（生成時に公式ジオメトリ由来の全フェイス被覆を assert）。牛・豚・羊・鶏の20ファイル（成体・仔・気候バリアント・鞍つき豚）。配置先は `resource_pack/textures/entity/{cow,pig,sheep,chicken}/` のバニラ実パスで、エンティティ定義には触らない。設計意図は `../VISUAL_DESIGN.md` §8.5。鶏 cold のみ別ジオメトリのため対象外。

## blocks/ — 主要ブロックの差し替え試作（16x16 ×14）

- `textures/blocks/*.png`：grass_block_top / grass_block_side / dirt / dirt_path_top / sand / stone / stone_bricks / cobblestone / oak_log_side / oak_log_top / oak_planks / spruce_planks / spruce_log_side / water_still。
- 変え方の通則：彩度を落とし、ノイズは「塊」で描き、世界パレット（深緑・蜂蜜色の木・暖灰の石）に寄せた。UV・寸法はバニラと同一。
- `terrain_texture.json`：14件すべての対応表（`textures/blocks/<name>`）。
- `blocks_fragment.json`：組み込み時に RP の `blocks.json` へマージする断片。水は静止画1フレームのみで、組み込み時に flipbook 化が必要。

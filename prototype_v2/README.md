# メモリア：失われた世界 — 現行のゲームと開発

> v0.171.0 更新: 日本語135語の統一と、材料名・レシピ・採取表示の一致を改善。詳細 [READABLE_V1710.md](docs/READABLE_V1710.md)。
> v0.170.0 更新: 最初の地上草原に魚・ウサギ・食料の寄り道を追加。詳細 [MEADOW_LIFE_V1700.md](docs/MEADOW_LIFE_V1700.md)。
> v0.169.0 更新: 北の森のヨルガラから実素材とレア脚防具がドロップ。詳細 [CAMP_LOOT_V1690.md](docs/CAMP_LOOT_V1690.md)。
> v0.168.0 更新: バッグから潮のフードと道守りのコートを装備でき、やり・記念品も正しく分類。詳細 [BAG_GEAR_V1680.md](docs/BAG_GEAR_V1680.md)。
> v0.167.0 更新: 最終戦で残りHPを超える槍の攻撃も正しく判定。本編の実動作検証記録 [MAIN_STORY_END_TO_END_V1670.md](docs/MAIN_STORY_END_TO_END_V1670.md)。
> v0.166.0 更新: 最終戦の盾の切り替え演出と、攻撃後の攻略機会を改善。詳細 [FINAL_PHASE_SHIFT_V1660.md](docs/FINAL_PHASE_SHIFT_V1660.md)。
> v0.165.0 更新: 最終戦の入口で相棒を待ち、呼び直し可能にしてから戦闘を始める。詳細 [FINAL_COMPANION_ENTRY_V1650.md](docs/FINAL_COMPANION_ENTRY_V1650.md)。
> v0.164.0 更新: 終盤の工房で弓矢を作り、近くで光る石を採取できる。詳細 [OUTPOST_ARCHERY_V1640.md](docs/OUTPOST_ARCHERY_V1640.md)。
> v0.163.0 更新: 工房の簡単クラフトで複数材料を使う装備に対応し、道守りのコートを作れる。詳細 [OUTPOST_COAT_V1630.md](docs/OUTPOST_COAT_V1630.md)。
> v0.162.0 更新: 空洞遺跡で相棒に実際の感圧板を保持させ、弓矢との連携で扉を開ける。詳細 [HOLLOW_COMPANION_V1620.md](docs/HOLLOW_COMPANION_V1620.md)。
> v0.161.0 更新: カエリの里のアオの店舗で弓矢を借り、倉庫の的を実射撃で攻略できる。詳細 [KAYERI_ARCHERY_V1610.md](docs/KAYERI_ARCHERY_V1610.md)。
> v0.160.0 更新: 手帳の戻る操作、住民の待機表示、ミニマップの読み取り位置を修正。詳細 [MUSE_UI_REVIEW_V1600.md](docs/MUSE_UI_REVIEW_V1600.md)。
> v0.159.0 更新: 古い荷車工房の宝箱から道守りのやりを1回だけ入手できる。詳細 [PHYSICAL_TREASURE_V1590.md](docs/PHYSICAL_TREASURE_V1590.md)。
> v0.158.0 更新: 北の測量所の配線を隠したまま、解錠後の通路を通れるように修正。詳細 [NORTHWOOD_WALKOVER_V1580.md](docs/NORTHWOOD_WALKOVER_V1580.md)。
> v0.157.0 更新: 水車工房の外周から草原・北の森につながる旧作業道。詳細 [WATERWORKS_TRACK_V1570.md](docs/WATERWORKS_TRACK_V1570.md)。
> v0.156.0 開発: メニューと小さなUI修正（戻る統一・通貨表記・バッグ表示）。詳細 [MENU_UI_V1560.md](MENU_UI_V1560.md)。
> v0.155.0 更新: 地上港の見張り台への古い桟橋と冒険導線。詳細 [SIGNAL_JETTY_V1540.md](docs/SIGNAL_JETTY_V1540.md)。 [ミニマップ統合検証](docs/INTEGRATION_V1550.md)。
> v0.154.0 開発: ミニマップ刷新第1弾（25×25化・多数決サンプリング・記号色・円形フレーム）。詳細 [MINIMAP_REFRESH_V1540.md](MINIMAP_REFRESH_V1540.md)。
> v0.153.0 開発: NPC応答待ちの「…」吹き出し（吹き出し第1弾）。詳細 [SPEECH_WAITING_V1530.md](SPEECH_WAITING_V1530.md)。
> v0.152.0 更新: 北の浜の岩礁探索と相棒の下り階段追従。詳細 [REEF_ROUTE_V1520.md](docs/REEF_ROUTE_V1520.md)。
> v0.151.0 開発: 戦闘HUDのリッチ表示を常時表示化し、対象1体のゲージに変更。詳細 [RICH_HUD_ALWAYS_V1510.md](RICH_HUD_ALWAYS_V1510.md)。
> v0.150.0 更新: 野生生物の周期処理の重複アクセスを減らす。詳細 [ECOLOGY_PERF_V1500.md](docs/ECOLOGY_PERF_V1500.md)。
> v0.149.0 開発: 旧宿場・帰還の直接会話と相棒の長距離追従。詳細 [FIRST_VALLEY_STORY_V1490.md](FIRST_VALLEY_STORY_V1490.md)。
> v0.148.0 開発: 地下水路の実重さ板を相棒が保持、弓矢と共闘で突破。詳細 [TOWA_PARTNER_PUZZLE_V1480.md](TOWA_PARTNER_PUZZLE_V1480.md)。
> v0.147.0 開発: 作業台で素材を持って道具を選択する簡単クラフト。詳細 [QUICK_BENCH_V1470.md](QUICK_BENCH_V1470.md)。
> v0.146.0 開発: 番人と最終ボスの独自登場演出。詳細 [BOSS_ENTRANCE_V1460.md](BOSS_ENTRANCE_V1460.md)。
> v0.145.0 開発: 水中の仲間ナミネ、沈船の個別契約、海のヌシとの共闘。詳細 [TIDAL_COMPANION_V1450.md](TIDAL_COMPANION_V1450.md)。
> v0.144.0 開発: 研究所と最終施設の実配線・動的電源カバー。詳細 [ENGINE_WIRE_CAPS_V1440.md](ENGINE_WIRE_CAPS_V1440.md)。
> v0.143.0 開発: 北の森・街道・カエリの配線と動的電源カバー、相棒の曲がり角修正。詳細 [ROUTE_WIRE_CAPS_V1430.md](ROUTE_WIRE_CAPS_V1430.md)。
> v0.142.0 開発: 地上4装置の実配線・電源を隠す物理カバー。詳細 [GROUND_WIRE_CAPS_V1420.md](GROUND_WIRE_CAPS_V1420.md)。
> v0.141.0 開発: トワの広場・水路・天空装置の物理的配線カバー。詳細 [TOWA_WIRE_CAPS_V1410.md](TOWA_WIRE_CAPS_V1410.md)。
> v0.140.0 開発: 物語演出と戦闘HUD・ミニマップ表示の優先制御。詳細 [TITLE_PRIORITY_V1400.md](TITLE_PRIORITY_V1400.md)。
> v0.139.0 開発: バッグの専用アイコン、部位別装備候補、手元準備、任意の専用ヘッダー。詳細 [BAG_UI_V1390.md](BAG_UI_V1390.md)。
> v0.138.0 開発: 既存配線の実測・天空作業小屋と風止めの機器カバー。詳細 [SKY_WIRE_CASING_V1380.md](SKY_WIRE_CASING_V1380.md)。
> v0.137.0 開発: 風止め接触復帰・ハル運搬姿勢・任意のリッチ戦闘HUD。詳細 [WIND_HARU_HUD_V1370.md](WIND_HARU_HUD_V1370.md)。
> v0.136.0 開発: 最初の食料、相棒の地下追従、実戦と報酬。詳細 [FIRST_ADVENTURE_V1360.md](FIRST_ADVENTURE_V1360.md)。
> v0.135.0 開発: 初回導入、共有灯の状態に応じた案内、野生のメテとの出会い。詳細 [FIRST_ARRIVAL_V1350.md](FIRST_ARRIVAL_V1350.md)。
> v0.134.0 開発: 三つの石碑の段階ヒント・水路の案内看板・実物の健全性診断。詳細 [PUZZLE_HINTS_V1340.md](PUZZLE_HINTS_V1340.md)。
> v0.133.0 開発: 本編最終戦・記憶の装置・エンディング。詳細 [FINALE_V1330.md](FINALE_V1330.md)。
> v0.132.0 開発: 道守りの砦・反撃の準備。詳細 [ROADGUARD_V1320.md](ROADGUARD_V1320.md)。
> v0.131.0 開発: 巡り手の研究所・二つの灯・救出戦。詳細 [HOLLOW_V1310.md](HOLLOW_V1310.md)。
> v0.130.0 開発: カエリの里・セナの行方・弓矢の仕掛け・生態系。詳細 [KAYERI_V1300.md](KAYERI_V1300.md)。

2027-01-02に本人が正式名称を決定。旧題「灯のない地図」は過去のリリース・設計・Issueで使われる同一作品の旧称。内部ID・世界の保存形式・接続先は継続。

このディレクトリが唯一の現行版。旧井戸水ゲームとは異なる設計・パック識別子を持ち、旧作と混ぜて起動しない。バージョンの正本はBP/RPのmanifest.json。リリースと実機の確認結果はGitHub Issueに記録する。

## ゲームの設計軸
[メモリアの設計方針](docs/GAME_VISION.md)：挑戦と成長、地形と謎解き、旅と記憶、装備とペットを中心に、地域単位で遊びを見直す。井戸水ゲームの反省を踏まえ、独立した噂中心の設計には戻さない。

## 体験の現状
- 天空の宿場トワ、旧宿場、古代設備、下水路、祠、交易所と生活施設。地上の灯里、遠潮海、霞野、水路へ移動できる。
- 住民は実際に歩き、話し、就寝し、材料を運び、料理・加工・施工する。AIの返答を行動の証明にせず、場所、在庫、完了を実体で確認。認知・記憶・同行は段階的に拡張中。
- 召喚獣は野生の捕獲・街の契約・討伐の証で仲間にする。レベル・共闘・交換・回復待ちあり。プレイヤー自身のレベルは持たせない。笛の派生は種族制約、消費と効果を選ぶ。
- 街の設備・店員・貨幣・素材の採取とクラフト・錬金術・物理謎解き・戦闘を結びつける。特別な戦闘にタイトルと実HPを表示。
- 地上の大陸全体と地下の大規模探索は開発中。設計があるだけの地域やiOS実機未確認の画面を完成と扱わない。

## 遊び方
[古門の祠・北の海岸への道 v0.129.0](SHRINE_COAST_V1290.md)（実測・戦闘・装備・探索の記録）。

[天空の谷・旧宿場の改修 v0.128.0](VALLEY_V1280.md)（実測・実動作の記録）。

[トワ地域の統合改修 v0.127.0](TOWA_V1270.md)（検証記録）。旅のバッグから実際の持ち物・装備を参照し、ホットバーに移せる。地図は地形色と高さ、探索済み範囲を描く。スマートフォンの画面は実機で別途確認する。

旅の手帳は本編の目的・発見・レシピの参照。住民や調査対象を直接タップする。召喚の笛は手に持って振ると召喚/帰還、使用ボタンで仲間の選択。野生の仲間は条件を整えて直接タップ。取引は現地の交易所、クラフトは作業台、調合は薬草房で行う。基本笛だけ死亡時に保持され、派生笛と通常の持ち物は落とす。

## 世界の設計
[三層世界の全体計画](docs/THREE_LAYER_WORLD_V0490.md) と [1920×1600の概念図](docs/three_layer_world_v0490.png)。天空・地上・地下の同一地理を独自に設計し、既存世界に地域単位で追加する。図にある未施工エリアは今後の計画。

## 実装・検証
- [引き継ぎガイド](docs/DEVELOPER_HANDOFF.md)：ソースの地図、作業順序、テストと本番更新手順。
- [設計](DESIGN.md)、[認知アーキテクチャ](COGNITIVE_ARCHITECTURE.md)、[継承アイデア](docs/INHERITED_IDEAS.md)、[リリース履歴](docs/RELEASE_NOTES_HISTORY.md)。
- [Issue #21](https://github.com/ma-nakaya/minecraft-autonomous-city/issues/21) を最新ロードマップとして参照。

Python 3.9+、Node.js 22+（BDS側のMicrosoft Script APIはmanifest参照）。

    python -m pip install -r requirements.txt
    python build.py
    npm test
    python tests/assets_test.py
    python tests/brain_service_test.py

build.py が原本ジェネレータからpackを組み立てる。dist/bds/ はビルド成果物。テスト専用コード・GameTest依存は本番packに入れない。BDSの実データ・IP・認証情報・APIキーはリポジトリに保存しない。

[風穀の里（v0.51）](docs/GROUND_VILLAGE_V0510.md) / [巨大海獣の追跡（v0.50）](docs/ABYSS_TRACKING_V0500.md)

[風穀の里の生活（v0.52）](docs/VILLAGE_LIFE_V0520.md) / [地上探索率 v0.53](docs/EXPLORATION_V0530.md)（天空・地下の対応は今後）

[北の森・水鏡の湖 v0.54](docs/NORTHWOOD_V0540.md)（地上の新規地域）

[風穀の里の食料交換 v0.55](docs/VILLAGE_TRADE_V0550.md)

[北の森の素材採取 v0.56](docs/NORTHWOOD_PLANTS_V0560.md)

[北の森の測量所 v0.57](docs/NORTHWOOD_ARCHIVE_V0570.md) / [ギミック再設計](docs/GIMMICK_OVERHAUL.md) / [生態・配置設計](docs/ECOLOGY_PLACEMENT.md)

[天空の空白空間を探索ダンジョンへ（候補）](docs/SKY_BASIN_DUNGEON_DESIGN.md)

[天空の谷の旧集水場 v0.58](docs/SKY_BASIN_V0580.md)（坑道・生物は続編）

[北の旧坑道・固有生物 v0.59](docs/SKY_NORTH_MINE_V0590.md)

[北の森の生物配置 v0.60](docs/NORTHWOOD_LIFE_V0600.md)

[北の森の景観と旧街道の野営地 v0.61](docs/NORTHWOOD_CAMP_V0610.md)

[南のヨシの沼 v0.62](docs/REED_BASIN_V0620.md)

[ヨシの沼の生態 v0.63](docs/REED_LIFE_V0630.md)

[ヨシの沼：採取と再生 v0.64](docs/REED_HARVEST_V0640.md)

[ヨシの沼：水路の時間制謎解き v0.65](docs/REED_CISTERN_V0650.md)

[赤土の古街道 v0.66](docs/EASTWAY_V0660.md)

[東の街道・古い荷物工房 v0.81](docs/EAST_WORKSHOP_V0810.md)（既存地域の密度・物理謎解き）

[試練の個別証拠・復旧 v0.82](docs/TRIAL_RECOVERY_V0820.md)

[札を追う旅・工房の修繕台帳 v0.83](docs/FAMILY_INQUIRY_V0830.md)

[メテの落ち枝案内 v0.84](docs/METE_FORAGE_LEAD_V0840.md)

[東の街道のイワセトカゲと岩陰 v0.85](docs/EASTWAY_RIDGE_LIFE_V0850.md)

- [泉の森の水番イオ・渡り商会 v0.104.0](docs/SPRING_KEEPER_V1040.md)：実際の生活動作・書付と章進行。

- [巡り手の使いとの遭遇 v0.105.0](docs/SPRING_DISPATCH_V1050.md)：実際の攻防・退避と個人別の荷札。

- [泉の森の小動物の移動修正 v0.106.0](docs/SPRING_HARE_MOTION_V1060.md)：実測生息地内の行動、復帰と生態回帰試験。

- [風麦の里の共同収穫 v0.107.0](docs/VILLAGE_PARTNER_V1070.md)：メテの実物作業と住民の食料経済。

- [カゲヅメと召喚獣カタログ v0.108.0](docs/MINE_CONTRACT_V1080.md)

- [カゲヅメの岩くだき v0.109.0](docs/CLAW_VEIN_V1090.md)

- [ミニマップの試験機能 v0.110.0](docs/MINIMAP_V1100.md)

- [住民の会話吹き出し v0.111.0](docs/SPEECH_BUBBLES_V1110.md)

- [春の森の果樹園 v0.112.0](docs/ORCHARD_V1120.md)

[マキヅノと森の縄張り（v0.113）](docs/RIDGE_RAM_V1130.md)

[ヨルガラ戦闘の修正と測量所（v0.114）](docs/NORTHWOOD_COMBAT_GUIDE_V1140.md)

[水鏡の湖の水中探索（v0.115）](docs/MIRROR_LAKE_V1150.md)

[自然な地上世界と移動の設計方針](docs/WORLD_NATURAL_DESIGN.md)

- [ヨルガラの装備と戦闘役割（v0.117.0）](docs/CAMP_ROLES_V1170.md)

- [風切りの丘（v0.118.0）](docs/WINDRIDGE_V1180.md)

- [果樹園のハルが休憩所を建設 v0.119.0](docs/ORCHARD_CONSTRUCTION_V1190.md) / [世界ディレクター提案の契約](docs/WORLD_DIRECTOR_CONTRACT.md)：実資材の運搬・施工・検証。外部AI連携は次段階。

- [ヨルガラの視界・拠点外追跡と帰営 v0.120.0](docs/YORGALA_VISION_V1200.md) / [行動の参照と検証マトリクス](docs/YORGALA_BEHAVIOR_RESEARCH.md)。既定の接続ポート19132。

- [ヨルガラの隠密・足音と調査 v0.121.0](docs/YORGALA_SENSORY_DESIGN.md)：しゃがみと実移動、遮蔽の影響、音源の捜索。

- v0.122.0: [ヨルガラの夜間交代・見張り](docs/YORGALA_NIGHT_ROUTINE_DESIGN.md)。実際のテント下へ移動し、夜間に交代。警報で起床、危険が去ると持ち場へ。BDSで2人・再起動・既存戦闘回帰試験に合格、iOS表示未確認。

- v0.123.0: [ヨルガラの狩り・運搬・食事](docs/YORGALA_HUNT_DESIGN.md)。実際の野生生物を追い、肉を拾って焚き火に持ち帰る。実体・保存・再起動・消火・アイテム消失を検証。

- v0.124.0: [マップビルダーAIと住民の施工](docs/WORLD_DIRECTOR_MODEL.md)。現地の必要性・資材から計画の提案を受け、住民が実際に施工。固定応答・再起動・延期・サービス停止のBDS検証済み。本物のモデル判断は別途確認する。

- v0.125.0: [語り部AIの最初の実装](docs/NARRATOR_DIRECTOR.md)。泉の森のイオが実際の個別進捗を確認し、AIの判断をもとに声を掛ける。物語の進行と報酬には従来の実物操作が必要。

- v0.126.0: [草原の風よけ横穴](docs/MEADOW_CAVE_V1260.md)。既存地形の探索密度を改善する小さな横穴と二つの実歩行ルート、個別の宝箱。

### v0.132.0 道守りの砦

研究所の後の反撃準備章。砦5施設と3人の住民、有限採取、道守りのコート（実防具）、共同商店の支部、斥候の戦闘・個別の報告を追加。詳細と検証境界は [ROADGUARD_V1320.md](ROADGUARD_V1320.md)。


### v0.133.0 記憶の装置・最終戦

砦の先の最終地域、弓と感圧板の実回路、三段階の盾を突破するレグナ戦、装置の停止、個人別のエンディングと記念品を追加。既存の道を実測して接続。未踏の外界は続編の計画であり、未施工の大陸を既に探索できるとはしない。詳細と実動作の受入は [FINALE_V1330.md](FINALE_V1330.md)。

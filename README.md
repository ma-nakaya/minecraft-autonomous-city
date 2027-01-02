# メモリア：失われた世界 / Memoria

Minecraft 統合版（Bedrock）のマルチプレイ向けアクションRPG。土地と人々の記憶が消える異変を追い、相棒と戦い、物理的な謎を解き、装備を集めて天空・地上・地下を旅する。NPCの生活・交流・生産・交易は冒険を支える世界の土台。旧題「灯のない地図」は同一作品の旧称。

**現行の実装は [prototype_v2/](prototype_v2/) のみ。** 旧試作「七つの柱と乾く井戸」のコード・成果物・旧シナリオを現行ツリーから整理し、必要なゲーム設計だけ [継承アイデア](prototype_v2/docs/INHERITED_IDEAS.md) に取り込んだ。

最新の実装記録: [v0.152.0 北の浜の岩礁探索と相棒の階段追従](prototype_v2/docs/REEF_ROUTE_V1520.md)。
最新の実装記録: [v0.155.0 地上港の古い桟橋と霞野への冒険導線](prototype_v2/docs/SIGNAL_JETTY_V1540.md)。
最新の実装記録: [v0.171.0 読みやすい日本語](prototype_v2/docs/READABLE_V1710.md)。
最新の実装記録: [v0.170.0 草原の生態と食料](prototype_v2/docs/MEADOW_LIFE_V1700.md)。
最新の実装記録: [v0.169.0 ヨルガラの装備ドロップ](prototype_v2/docs/CAMP_LOOT_V1690.md)。
最新の実装記録: [v0.168.0 バッグ・装備候補](prototype_v2/docs/BAG_GEAR_V1680.md)。
最新の実装記録: [v0.167.0 本編のエンディングまでの実動作検証と致死判定修正](prototype_v2/docs/MAIN_STORY_END_TO_END_V1670.md)。
最新の実装記録: [v0.166.0 最終戦の盾の切り替え演出](prototype_v2/docs/FINAL_PHASE_SHIFT_V1660.md)。
最新の実装記録: [v0.165.0 最終戦の相棒の入場](prototype_v2/docs/FINAL_COMPANION_ENTRY_V1650.md)。
最新の実装記録: [v0.164.0 終盤の弓矢の準備](prototype_v2/docs/OUTPOST_ARCHERY_V1640.md)。
最新の実装記録: [v0.163.0 工房の装備づくり](prototype_v2/docs/OUTPOST_COAT_V1630.md)。
最新の実装記録: [v0.162.0 空洞遺跡・相棒と弓の連携](prototype_v2/docs/HOLLOW_COMPANION_V1620.md)。
最新の実装記録: [v0.161.0 カエリの里の弓矢の現地取得](prototype_v2/docs/KAYERI_ARCHERY_V1610.md)。
最新の実装記録: [v0.160.0 MuseのUI変更のレビューと修正](prototype_v2/docs/MUSE_UI_REVIEW_V1600.md)。
最新の実装記録: [v0.159.0 古い荷車工房の実アイテム報酬](prototype_v2/docs/PHYSICAL_TREASURE_V1590.md)。
最新の実装記録: [v0.158.0 北の測量所の配線カバーと通路修正](prototype_v2/docs/NORTHWOOD_WALKOVER_V1580.md)。
前回の実装記録: [v0.157.0 水車工房から草原への旧作業道](prototype_v2/docs/WATERWORKS_TRACK_V1570.md)。
最新の実装検証: [v0.156.0 メニューと小さなUI修正](prototype_v2/MENU_UI_V1560.md)。

## 開発の入口

- [ゲームの設計方針](prototype_v2/docs/GAME_VISION.md)
- [現行版の仕様・ビルド・操作](prototype_v2/README.md)
- [開発／引き継ぎガイド](prototype_v2/docs/DEVELOPER_HANDOFF.md)
- [設計・世界観](prototype_v2/DESIGN.md)、[認知アーキテクチャ](prototype_v2/COGNITIVE_ARCHITECTURE.md)
- [最新依頼・残課題](https://github.com/ma-nakaya/minecraft-autonomous-city/issues/21) — 全Issue管理ロードマップ。未実装・検証待ちを完了扱いにしない。
- [過去の実装・リリース履歴](prototype_v2/docs/RELEASE_NOTES_HISTORY.md)

## 最短の検証

Python 3.9+、Node.js 22+ を用意する。

    cd prototype_v2
    python -m pip install -r requirements.txt
    python build.py
    npm test
    python tests/assets_test.py
    python tests/brain_service_test.py

生成物は prototype_v2/dist/。既存ワールドへ setup_complete は実行しない。本番はワールドを保全し、コピーで移行を実測確認してから更新する。

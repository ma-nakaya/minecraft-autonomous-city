# 灯のない地図 / Lantern Map

Minecraft 統合版（Bedrock）の自律都市・探索RPG。旅の地図師として天空の宿場から地上へ、さらに地下と未踏世界へ旅を広げる。NPCは生活・交流・生産・交易・判断を自律的に行う。召喚獣と共闘し、謎解きや素材採取で世界の歴史を発見する。

**現行の実装は [prototype_v2/](prototype_v2/) のみ。** 旧試作「七つの柱と乾く井戸」のコード・成果物・旧シナリオを現行ツリーから整理し、必要なゲーム設計だけ [継承アイデア](prototype_v2/docs/INHERITED_IDEAS.md) に取り込んだ。

## 開発の入口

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

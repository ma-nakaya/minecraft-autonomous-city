# 開発・引き継ぎ（チャピ男 / Muse / Codex 共通）

## 最初に
1. master の先頭とBP/RP manifestを確認。現行は prototype_v2/ のみ。ルートにあった井戸水ゲームは旧作。
2. Issue #21 と対象Issue本文を読む。実装中のPR、検証環境、未反映コミットを確認し、重複作業を避ける。未完了のIssueは閉じない。
3. 対象の規則・ゲーム接続層・生成アセット・データ移行を調査し、変更を小さく分割。旧コミットや生成物を現行ソースの正本にしない。

## ソースの地図
| 領域 | 主な正本 |
|---|---|
| 起動、イベント購読、AI実行、保存/表示 | behavior_pack/scripts/main.js |
| NPCの認知・行動・移動・会話 | engine.js, profiles.js, navigation.js, resident_space.js, brain_client.js, conversation_sessions.js |
| AI判断サービス | tools/brain_service.py（別プロセス/loopback、外部AIに実行権限を持たせない） |
| シナリオ・目的・手帳 | story_chapter.js, journey.js, system_menu.js, investigation.js, display_ja.js |
| 契約、共闘、回復、交換 | summon_game.js, summon_ledger.js, summon_manifestation.js, whistle_rules.js, trial_rules.js, combat_targets.js |
| 生態・巨大海獣・外縁 | ecology.js, east_wildlife.js, scenic.js, abyss.js, ocean_rules.js, outer_guard.js |
| 施設・物理経済 | economy.js, economy_rules.js, development.js, merchant.js, facility_use.js, quick_bench.js, quick_bench_rules.js |
| 世界地形 | layout.js, 地域別の *_plan.js, tools/generate_*.py, MAP.md |
| 絵、モデル、音声、レシピ、翻訳 | resource_pack/, tools/generate_*.py, tools/readable_ja.json |
| テスト | tests/*.test.js, tests/*.test.cjs, Python tests, tests/bds_*_fixture.js は隔離BDSのみ |

build.py が生成を再現する。カスタムID、pack UUID、永続キーの変更は移行が必要。別の場所にある保存データを推測しない。

## 品質規律
- AIは既存の事実・記憶から意図を決める。世界の位置、在庫、所有、証拠、行動結果はプログラムが確定。読み戻し前に成功通知を出さない。
- 未読込・占有・破損・待機を区別する。一時IDに依存せず認証済みプレイヤーの安定識別で所有/記録を保存。重複実体を勝手に再生成しない。
- マルチの独立/共有、同時・再試行/切断・再接続・再起動を試す。UIの表示とScript APIの成功は別。iOSの操作・見た目は実機検証する。
- 領域拡張は生成済座標の保護、正確な旧ブロック・未読込・占有のチェック、チャンク境界、処理時間上限、保存された施工カーソル、読み戻しで完了。生成済地形を再生成しない。
- Microsoft Learnの現行版公式APIを確認。BDS版と実験フラグは実際の環境を基準にする。

## 検証手順
    cd prototype_v2
    python -m pip install -r requirements.txt
    python build.py
    npm test
    python tests/assets_test.py
    python tests/brain_service_test.py

生成後に差分を確認し、変更ジェネレータ・生成済みファイル・テスト・ドキュメントを同一PRに含める。Python/Nodeテストは実BDS接続の代替ではない。

隔離BDS：本番と別のディレクトリ、異なる未使用ポート、allow-list有効、別のテスト用Brain endpoint（外部課金の発生しない応答）。本番コピーはBDSを正規停止して取得。パックmanifestとworld選択JSONを同期。GameTest fixtureを隔離パックのコピーのmain.js末尾に追加し、GameTest moduleをテストmanifestだけ追加。fixtureのscripteventをサーバーコンソールから呼び、BDSログと実際の状態を比較。終了後テストpackを復元し、生成物にfixtureや追加moduleがないことをハッシュで確認する。

## 既存ワールドのリリース
新規空ワールドの setup_complete や setup は既存ワールドで絶対に実行しない。
1. 直前版をバックアップ。プレイヤー一覧・戦闘の有無を確認し必要なら接続者に予告。BDSコンソールの stop による正規保存を確認。無関係なプロセスを操作しない。
2. world directory、BP、RP、server.propertiesをコピーしハッシュ比較、Brain service互換性を維持。認証・API鍵やネットワーク設定を変更しない。
3. 停止した旧ワールドのコピーで状態を記録。新版packを隔離に適用、world pack selectionのversion一致。既存設備、建物、進捗、経済、契約、時刻、植物、生態、試練を予定変更以外保持。施工対象ならコンソール用install/statusで事前確認→施工→完了読み戻し。
4. 旧ワールド・旧packを残し、動作試験済みコピーのみ本番levelに選択。開始ログ、パックロード、既存API設定、エラーなし確認。失敗時は元のlevel/packへ復元・再起動。成功確定後のみ運用方針で許可された古い一時コピーを整理。
5. Issueに実測結果、変更PR、リリース、iOS未確認を記録。検証済PRをmerge、不要ならclose。公開リポジトリに認証情報・個人IP・保存ワールド・本番ログの秘密を上げない。

GitHub Issue #21を全体の正本にし、各Issueの完了条件を満たしたもののみclose。三層世界の全体設計、地域データ・境界契約を共有し、施工は同一世界を段階拡張する。


### v0.133.0 本編最終戦
- 地上最終地域は `tools/generate_ground_final_engine.py` / `ground_final_engine_plan.js` / `tests/ground_final_engine_measured.json`。既存の地形・実測した接続境界を変更しない。
- `final_encounter.js` は入口の実的・配線・ランプ・感圧板と世代つきの実戦、最終装置と扉の読み戻し、個人の物語段階を扱う。共有戦闘と個人の見届けを混同しない。
- BDSの before entityHurt ではHPが今回の仮ダメージ適用後に見える。段階境界は `preHurtHealth` で被弾前HPに戻して判定する。予測HP0を死亡済みと混同せず、世代/実体の本人性を検証する。ネイティブ矢は衝突後に一度だけHP処理し、重複するネイティブダメージを防ぐ。
- `final_reward.js` / `final_reward_rules.js` は個人別の所有者・世代つき報酬と書込・読戻し。実体生成と台帳保存を省略しない。
- 詳細 [FINALE_V1330.md](../FINALE_V1330.md)。GameTestの `tests/bds_finale_fixture.js` は隔離BDSだけで使用する。製品パックにテスト依存や過去章の前提付与を入れない。


### v0.134.0 謎解きのヒントと健全性
- `trial_hint_rules.js` は個人試練の保存記録に任意のhintLevelsを追加する。旧データは項目がなくても読み取りでき、解の実証条件は不変。ヒント閲覧は解決扱いにならない。
- `sluice_guide.js` は実測した空気セルの壁看板・文字・ろう引きだけを設置し、設置前後の台帳を読み戻す。旧水路工房の装置・看板・床を置換せず、異物があると停止。
- 管理者用 `scriptevent lanternmap:puzzle_health` は7設備の実物照合、未観測と異常・施工中を区別する読み取り専用診断。チャンクが未読込のものは正常と断定しない。
- 詳細 [PUZZLE_HINTS_V1340.md](../PUZZLE_HINTS_V1340.md)。実機の表示・人間の初見体感は別途。

### v0.135.0 初回導入と相棒
- intro.js / intro_rules.js は共有灯の実信号と個別の演出・操作ロックを分離する。別のプレイヤーが先に灯をつけても調査・報告は本人の証拠が必要。
- resident_tap.js の入力は実プレイヤーの近接・視線対象からのみ処理。ナギの最初の報告は直接タップ/実際の振りイベントから確定する。
- novice_companion.js は作業台・捕獲・召喚の事実に基づく案内。summon_catalog.js の重複制約はメテの直接捕獲だけで、既存所有・交換は破壊しない。
- 詳細 [FIRST_ARRIVAL_V1350.md](../FIRST_ARRIVAL_V1350.md)。作業台GUIやiOS実機の検証はSimPlayerと混同しない。

### v0.136.0 最初の冒険・地下共闘
- forage_rules.js／forage.js は最初の森ベリー3株を実ブロックと予約台帳で管理する。所有・収穫の重複防止と再生を保持。
- outpost_navigation.js／companion_stairs.js／summon_game.js はトワの実歩行セルを限定した順路として保持し、階段と壁の角を物理的に抜ける。
- tutorial.js／tutorial_rules.js は実戦の出現候補・入口からの短い可視攻撃の世代別証拠を扱う。tests/bds_first_food_fixture.js は隔離BDS専用。
- 詳細 [FIRST_ADVENTURE_V1360.md](../FIRST_ADVENTURE_V1360.md)。作業台のクラフトGUIとiOS表示は実機待ち。

### v0.137.0 風止め・ハル・戦闘HUD
- valley_wind.js／valley_wind_rules.js は閉鎖時の実接触、実床および占有に基づく復帰と予定閉鎖での突破不可を扱う。
- tools/generate_orchard_assets.py は青い荷物を支える果樹園専用の運搬骨格と運搬アニメーションを生成。共通住民モデルは従来通り。
- battle_display.js と battle_hud_rules.js は実HPの集約・表示マーカー、任意の個人設定と標準への切替。tools/generate_memoria_battle_hud.py は独自のテクスチャとJSON UIを再生成。BDSで表示APIとデータ結合を検証し、iOS実レンダリングは別確認。
- 詳細 [WIND_HARU_HUD_V1370.md](../WIND_HARU_HUD_V1370.md)。試験専用feedは既存の空feedとの競合を隔離すること。製品には試験用コードを入れない。

### v0.138.0 実配線の物理遮蔽
- sky_wire_casing.js／sky_wire_casing_plan.js と tools/generate_sky_wire_casing.py は測定済みの旧空気セル14件にだけ機械カバーを設置。独立の exactSite 記録・ガード・既存装置実信号・占有を検証する。サーバーコンソール sky_wire_casing_install / sky_wire_casing_status は隔離移行で使用。
- 既存の試練・物語・所有・装備・保存記録は変更しない。全回路遮蔽は一括置換せず、装置単位に本物の信号・歩行・報酬まで再試験。
- 詳細 [SKY_WIRE_CASING_V1380.md](../SKY_WIRE_CASING_V1380.md)。残りの配線は Issue #176。

### v0.139.0 バッグと装備UI
- field_bag.js／bag_ui_rules.js は所持品の部位別候補、実アイテム署名、既存のswap、選択枠の準備を扱う。ネイティブ使用による装備が正本。新たな装備の生成と強化効果の変更なし。
- tools/generate_memoria_bag_ui.py は独自カテゴリアイコンと任意の装飾ヘッダー。標準フォームの送信・ボタン・退出機構を維持し、本人の切替でのみ識別タイトルを使う。iOSレンダラーはBDS試験と混同しない。
- 詳細 [BAG_UI_V1390.md](../BAG_UI_V1390.md)。tests/bds_bag_ui_fixture.js は隔離専用。

### v0.140.0 物語タイトルの優先権
- title_priority_rules.js／story_title.js は明示的な物語表示期間と readableTitle の地図観測フックを使う。battle_display.js は物語表示中にタイトルの描画/消去を控える。世界記録は追加しない。
- 中盤と終章は実際のイベントから物語タイトルを要求する。既存の ScreenDisplay.setTitle('') が消去API。HP/タイトル/地図のBDS実動作はクライアント表示そのものとは別。
- 詳細 [TITLE_PRIORITY_V1400.md](../TITLE_PRIORITY_V1400.md)。tests/bds_finale_hud_fixture.js と tests/bds_hollow_hud_fixture.js は隔離専用。

### v0.141.0 物理カバーで配線遮蔽
- towa_wire_caps.js／towa_wire_caps_plan.js は既存の実配線4箇所の直上に別工事で設置。旧施工予定の空気だった3セルは verifiedOldAir として明示し、先に元設備が完成した条件でのみ変更する。
- tools/generate_wire_case.py は同じX/Zセルで上下に延びる独自不透明機器ケース。既存の真のレッドストーンの見た目だけを置き換えるのではなく、上の実ブロックとそのモデルを加える。tools/generate_towa_wire_caps.py は実測データから施工計画を再現する。
- 詳細 [TOWA_WIRE_CAPS_V1410.md](../TOWA_WIRE_CAPS_V1410.md)。実弓矢・重り・灯・物語実体・再起動の検証とiOS描画の確認を分ける。

### v0.142.0 地上の実配線カバー
- ground_wire_caps.js と ground_wire_caps_plan.js は地上4装置の測定された12配線の上と春のポンプ電源の側面に13実ブロックを二次施工する。西の荷車電源は既存の全周囲が塞がっているため再施工しない。旧施工の空気4セルを明示し、旧台帳・信号や流体・動作状態を保持。
- tools/generate_ground_wire_caps.py は実測データから再生成する。詳細 [GROUND_WIRE_CAPS_V1420.md](../GROUND_WIRE_CAPS_V1420.md)。tests/bds_ground_wire_caps_fixture.js は隔離用。

### v0.143.0 北の森と街道の機器カバー・相棒の移動
- route_wire_caps.js と生成プランは9配線と1動的電源の実空気セルを二次施工する。source_case は元のフルサイズの電源ブロックの表面を同じ独自金属で覆う。
- secondary_guard_rules.js は元の書庫の空気ガードを厳密に移行する。旧プラン・座標・元の型・完了した新台帳と実置換の一致が必要。
- companion_hold_rules.js は相棒が通路の角を早めに曲がって壁に詰まることを防ぐ。詳細 [ROUTE_WIRE_CAPS_V1430.md](../ROUTE_WIRE_CAPS_V1430.md)。

### v0.144.0 研究所・最終施設の実配線カバー
- engine_wire_caps.js と生成プランは8配線・7実電源の空気セルに独自カバーを設置。2つの埋設電源は周囲の既存実ブロックで包まれるが、その上の配線のカバーも施工する。旧台帳・実物をそのまま保存する。
- 詳細 [ENGINE_WIRE_CAPS_V1440.md](../ENGINE_WIRE_CAPS_V1440.md)。施工済みの候補個数、ネイティブ信号とiOS描画検証を区別する。

### v0.145.0 水中の相棒と海のヌシ
- summon_catalog.js の新規ID namine (水中専用、基本笛、個別の沈船契約)。旧6種ID・所有記録は変更なし。ocean.js の実碑タップと個人の船の調査・宝箱記録を確認し、tidal_companion_rules.js の固定証拠で1回のみ台帳登録。
- tidal_companion_rules.js は実水ブロックの身体範囲、経路の途中、水中召喚位置と移動の安全確認。summon_game.js で水中のみ同行、実攻撃、帰還。abyss.js は canonical combatants と実ストライク範囲でプレイヤー/召喚獣を攻撃。
- companion_death_identity.js は実死亡イベントの古いruntime identityを短時間保持し、同じ世代/所有/activeのみ処理する。実HP0を読んだ成功ヒットでも死亡処理を可能にする。未読込/消失だけでは死亡とみなさない。
- tools/generate_namine.py は独自水中モデル/テクスチャ/泳ぐアニメーション。詳細 [TIDAL_COMPANION_V1450.md](../TIDAL_COMPANION_V1450.md)。

### v0.146.0 ボスの登場演出
- boss_entrance_rules.js / boss_entrance.js：新規実体・世代に40/44tickの登場期間、実クライアント同期emergingプロパティ、パーティクル・音、既存戦闘欄の案内。復旧時に古いプロパティを消すが再生しない。
- hollow_encounter.js / final_encounter.js の既存reservedからactiveへの移行までの演出。プレイヤーのカメラ・操作を強制せず、reserved中の実ダメージを拒否。既存個人/戦闘記録を変更しない。
- tools/generate_boss_entrance.py は独自キーフレームと既存モーションの抑制を再生成。詳細 [BOSS_ENTRANCE_V1460.md](../BOSS_ENTRANCE_V1460.md)。

### v0.147.0 作業台の簡単クラフト
- [QUICK_BENCH_V1470.md](../QUICK_BENCH_V1470.md)。quick_bench_rules.js は純粋な材料差分、quick_bench.js は実作業台・表示・読み戻し・個人の作業中記録。
- tests/quick_bench_rules.test.js と tests/bds_first_quickcraft_fixture.js。隔離BDSに限りGameTest依存を追加して実行し、選択アダプターを実クライアントのフォーム操作と区別。実物の材料と実ブロックを検証する。iOSの視覚確認は未済。

### v0.148.0 地下水路の相棒と弓矢
- [TOWA_PARTNER_PUZZLE_V1480.md](../TOWA_PARTNER_PUZZLE_V1480.md)。towa_waterwork.js, summon_game.js, companion_hold_rules.js, navigation.js。実板・実矢・正規相棒の実位置・個別記録の判定を保つ。
- tests/bds_first_towa_fixture.js は隔離専用。実初回ルートから単独/役割分担の実ブロックと個人証明まで検証。貸出棚は入口側からの直接操作可能、矢・板・証拠は室内に限定。

### v0.149.0 旧宿場の物語操作と長距離追従
- [FIRST_VALLEY_STORY_V1490.md](../FIRST_VALLEY_STORY_V1490.md)。journey_rules.js, story_chapter.js, main.js の現在目的と実NPCタップの接続。companion_follow_rules.js, outpost_navigation.js, summon_game.js の物理履歴・同じ高さの実掃引・戦闘中の退避記録を保持。
- tests/bds_first_valley_fixture.js は実証済みQAワールドから同じ模擬プレイヤーの物語と召喚台帳を読み戻して、実移動とNPCタップを検証する。模擬プレイヤーの新しい所持品と通常実機の保存を混同しない。

## Museとの共同実装（2027-01-02 本人決定）
- 実装はチャピ男とMuseで分担。着手前・PR作成前・統合前に master、Open PR、Issueの担当と変更範囲を確認。重なる変更は同じファイルを独立に上書きせず、調整する。正当な進行中PRを勝手に閉じない。
- 本番のデプロイ担当はチャピ男。MuseのPRも含め、統合した実際のコミットからビルドし、Node/Python・アセット・隔離BDS・既存世界の検証を通す。配備前にmasterの最新SHAとパックの一致を再確認し、既存世界・個人進捗・直前バックアップを保持、事前通知と起動確認。
- 役割分担・進行中の実装は [Issue #21](https://github.com/ma-nakaya/minecraft-autonomous-city/issues/21#issuecomment-8308819704) と各Issue/PRで確認できるようにする。

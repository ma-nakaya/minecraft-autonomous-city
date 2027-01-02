# v0.150.0 戦闘HUDリッチ表示の常時表示化

## 決定と変更
- 本人決定（2027-01-02）：戦闘HUDのリッチ表示は切り替えでなく常時表示。個人設定（既定OFF、バッグの画面設定から切替）を廃止した。
- `battle_hud_rules.js` から `HUD_PREF`／`richBattleHud`／`setRichBattleHud` を撤去。`battle_display.js` の rich 判定は「物語タイトル表示中でないこと」と「開始から44 tick の導入遅延」のみで決まる。全プレイヤー共通で、戦闘フレームがある間だけ出す。
- バッグの「画面設定」から戦闘HUDの2項目を撤去し、「戦闘HUD：常時リッチ表示」の案内行に置き換えた。バッグ表示の切替は従来通り。
- 過去版の検証フィクスチャ（finale／hollow／wind）から pref の A/B 設定を撤去。wind の `classic` 操作は廃止をログに残す形にした。

## ゲージの占有設計
- ゲージは合算プールでなく対象1体（フレーム先頭の敵）の HP を追う。`advanceDisplay` の hud は `{hp, max, target, others}` を返し、見出しは対象の残量のみ。集団フレーム（追跡群・ヨルガラ）の体数は従来通り見出しの「N体」表記が担う。
- 警告文はゲージ行に入れず、従来通りアクションバー側に分離。数値フォールバックの標準行（frameLine、合算表示）は導入遅延中・物語タイトル中・ゲージ packet が作れない場合の経路として維持。

## 検証
- Node テスト 645 件全件 PASS（build.py → npm test、assets_test.py、brain_service_test.py も PASS）。battle_hud.test.js の pref 検証を「常時表示・対象1体 packet」検証に置換。battle_display.test.js に「hud は合算でなく対象1体を追い、標準行は合算を維持する」ケースを追加。
- 隔離BDS（本番バックアップ world のコピー＋試験パック、`bds_battle_display_fixture.js`）：試練の番人を実生成し、模擬プレイヤーAが参加。設定を一切していないのに rich フレームが 10 件発生し、セッションに hudTitle「古門の守り手 18/32」と hudMarker `MemoriaBattleHUD_v1_7`（HP 18/32 → 12 段階で 7）を確認。番人の実 HP を 18 に変更すると表示も 18/32 に追随。参加していない B は表示なし。表示エラー 0 件。
- iOS 実機の JSON UI レンダリングは未確認。

関連 #100 #164。

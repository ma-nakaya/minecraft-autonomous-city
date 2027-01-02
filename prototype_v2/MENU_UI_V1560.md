# v0.156.0 メニューと小さなUI修正（戻る統一・通貨表記・バッグ表示）

## 目的
UI監査の第一弾（#47／#58）：手帳の「二重の戻る」、通貨表記のゆれ、バッグの無言の失敗と空カテゴリの同格表示を直す。

## 変更
- `system_menu.js`：`basic()` が全ページ末尾に付ける戻る行を「← メインメニュー」一律から親ページへの戻るに変更した。親子関係は PARENTS 表に集約（summon→other、creatures/capture→summon、partners→trade、trade→summon、story_hint→story、story_coords→story_hint、field/region/treasure→explore、shop/music/facility/combat/help→other、その他は main）。capture／creatures／trade／partners が個別に持っていた戻る行は削除し、二重表示を解消した。文脈リマップ（手帳以外では main 行→「閉じる」、笛文脈では summon 行→「← 相棒操作」、交換文脈では summon 行→「閉じる」）は従来どおり機能し、交換文脈では「閉じる」が2つ並ぶ状態も解消された。
- メインメニューの全行にアイコンを付与（世界・仲間・記録＝adventure_journal、案内・同行＝northwood_chart、閉じる＝バッグと共通の close アイコン）。
- 通貨表記の統一：`economy.js` の商店フォーム「所持金：灯貨 X枚」を、手帳側の「所持金：X 灯貨」に合わせた。
- `field_bag.js`：0件カテゴリのボタンに「（なし）」を明記（表記は `bag_ui_rules.js` の純粋関数 `bagCategoryLabel` に切り出し）。バッグを開く際の失敗（最初の画面が出る前）で無言にならず、理由を1文表示する（「バッグを開けませんでした。ほかの画面を閉じて、もう一度使ってください。」）。持ち物の読み書きには触れていない。

## 検証
- Node テスト：657/657 PASS。`system_menu.test.js` に親子遷移・二重解消・交換文脈の単一「閉じる」・メイン全行アイコンの検証を追加（既存22件も全て通過）。`bag_ui.test.js` にカテゴリ表記の検証を追加。`assets_test.py` PASS、`brain_service_test.py` OK。
- フォームの実表示（アイコンの見え方・戻る行の並び）は実機確認が必要で、BDS の自動検証対象外（GameTest ではフォーム操作ができないため、遷移ロジックはモックフォームの単体テストで担保）。
- iOS は未検証。

関連 #47 #58（未完のため閉じない）。

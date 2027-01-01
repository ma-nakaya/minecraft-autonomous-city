# v0.110.0 ミニマップの試験機能（#97 #20 #41）

旅の地図のメニューに「ミニマップ（試験） OFF → ON」を追加。初期値OFFで、個人の設定を保存して読戻す。ONの時だけ右上に地形を表示する試作。地図本体の機能、既存の探索記録、目印は変更しない。未探索の場所は灰色、実際のブロックだけから水・草木・地面・道・屋根などを色分けする。天空4m・地上8m・地下2mを1マスとする9×9の北固定表示。中央に向きの矢印、発見済み地点・個人ピン・同じ層の近くの仲間を表示する。未探索の仲間位置や秘密の地点は表示しない。

全周囲を毎tickスキャンしない。既存の踏破セルでマスクした上で、読み込まれた柱だけを上限付きレイで取得、地下は足元と床を実測。プレイヤーごとの最大256セルのキャッシュ、10tickごと全体8サンプル以下、5msを超えたら残りは次の回。静止中はキャッシュを使い、向き・移動・差分優先。通常のアクションバーはそのまま、タイトル枠を専用マーカーで識別してJSON UIを右上へ配置する試験。導入・戦闘・フォーム・通常タイトル中は表示を控える。HUDが正しく表示されない場合は旅の地図からOFFへ戻す。iOS実機での表示・画面サイズは未確認であり、本体の操作と戦闘タイトルの見た目も実機確認が必要。

参考：ユーザー提示の [Minimap_v1](https://minecraft-mcworld.com/274300/) はスマホ対応の右上ミニマップ、配布規約と負荷コメントを確認。素材・コードは使用していない。[ScreenDisplay](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/screendisplay?view=minecraft-bedrock-stable)、[Dimension.getBlockFromRay](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/dimension?view=minecraft-bedrock-stable)、[JSON UI](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/jsonuireference/examples/jsonuicomponents/ui_element?view=minecraft-bedrock-stable)、[Mojang HUD sample](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/hud_screen.json) のタイトル/サブタイトルの実バインディングを参照。既存枠の最小差分の書式は [Bedrock-OSS JSON UI](https://github.com/Bedrock-OSS/bedrock-wiki/blob/wiki/docs/json-ui/json-ui-intro.md) を参考にした。

QA a は構文エラーで不合格。実接続層の構文テストを追加して修正。QA b：初期OFF、AのみONで天空実サンプル4、移動してAの既知8・Bの既知4、向き、通常タイトル中の停止/再開、フォーム中停止、A地下とB天空の独立。max batch 8ms、40ms超0、再起動時設定保持。QA c：実地上でAに実サンプル4と地上層、B天空層を同時表示。静止8秒でレイ16→16（追加0）、最大5ms、40ms超0、AだけOFF。これらは実BDSとSimulatedPlayerの実状態および送信データの検証。フォームの選択操作と実機クライアントでの描画は未検証。

QA d：最終の小さいJSON UI差分を同梱して再起動した実BDSで、通常タイトル送信とミニマップ停止/再開、Aオフ・Bオンの設定が維持されることを確認。

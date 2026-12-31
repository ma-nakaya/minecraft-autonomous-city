# 『灯のない地図』序章・トワ地形試作

## 空間構成（上が北、数字は概略の X 座標）
```
       古い荷車路（廃線：途切れている） -- 谷 -- 古い荷車路
     ┌───────── トワ ─────────┐             ┌─ 旧宿場 ──────┐
     │  宿屋          工房       │  展望所     │ 工房・居宅       灯塔 │
     │   └──中央通り──┴────旧橋 ══ 大きな断線 ══ 旧橋 ─街路─┤
     │   出発地点       荷運び拠点 │             │    荷物小屋  倉庫   │
     │                           └─ 南の岩尾根 ──┘                    │
     └───────────────────────┘             └─────────────────┘
          -22 ... 0 ... 28              38 ... 48              57 ... 96
```
- 崖の両側は何段もの岩盤・地表・苔の張り出しで構成する。崖底と上面に高低差があり、トワの展望所から旧宿場の高い発光塔を望める。
- 西側は宿、工房、運送拠点、物置・市場の屋根がそれぞれ独立。柱・屋根・ガラス・灯具・家具・植生を配置し、住民は実際に出入りできる開口と生活空間を持つ。
- 旧橋の中央は本当に断線しており、初期状態ではそのまま歩いて対岸へ渡れない。南側の岩の尾根は遠回りだが連続した床がある。旧荷車路は外観だけであり、貨車や動力輸送の機能はまだ存在しない。
- 対岸には住民の家と働く場所がある。塔の発光部は独自ランプを使い、次の目的地の存在を遠景で示す。光の実測は実機確認が必要。
- 宿や工房の入口は3ブロック幅。マップと同時に確定した歩行点は同一高さを通り、崖・壁・床の欠損を避ける。ゲーム側のNPC移動は実際の衝突・移動成功を確認すること。

## 実行前提
これは独立した**新品の空のフラット試験ワールド専用**。既存の生活ワールドに適用しない。マップの占有範囲は X=-28..102、Y=48..86、Z=-38..38。範囲内のブロックを明示的に変更するので、既存建築があれば実行禁止。呼び出しや再起動による無断の自動再生成も禁止。

アセット登録と対象BDS版でのパック読み込みを確認し、対象範囲の全チャンクを読み込んでから、統合版の管理者用コンソール／初期化専用コマンドを使って function setup を実行する。管理者が範囲と実験用ワールドであることを確認した場合だけ実行する。読み込まれないチャンク・未登録カスタムブロック・コマンド上限のエラーをBDS出力で確認し、一部だけ生成された状態でNPCをスポーンしない。初期化の繰り返しは同範囲を作り直す操作なので、原則として別の空ワールドを作る。

`behavior_pack/scripts/layout.js` の LAYOUT は地形と別々に推測しないための座標契約。arrival / creatureSpawn / residents（home、bedBlock、bedFootBlock、bed、bedYaw、work、meeting、spawn）/ waypoints / edges / sites を使う。bedBlock は独自ベッド頭側の整数座標、bedFootBlock は同じX/YでZ+1の足側の整数座標。bed は両者の中央（x+0.5、y+1、z+1）の横臥候補位置、bedYaw はその方向。頭・足を両方確認してから横臥させる。実際のベッド形状・姿勢・衝突位置はモデルと実機に合わせて検証する。

## 検証
```sh
cd prototype_v2
node --test tests/map.test.cjs
```

オフライン検証は、全コマンドの境界・fill の最大32,768ブロック・独自ブロック（airを除く）、歩行点と辺の床と足・頭の空間、住民の各行先、ベッドの位置、到達グラフの連結性、初期状態の橋の断線、尾根、灯塔を確認する。Bedrockのコマンド実行、パック登録、モデルの表示、光源、住民の実際の歩行や衝突、遠景からの視認性は実機未検証。
## Terrain v3 (fresh test world only)
Rounded terraced skirts extend to x=-46..120, z=-52..54. Original anchors, broken bridge gap and south ridge graph are unchanged. Two three-wide rescue stairs rise from y=48 to y=70: west head (7,-35), east head (78,36); each rise is one block. Cliff parapets protect the river sides except bridge/viewpoint access. Pitched roof additions, chimneys, orchard and garden vary the settlement silhouette.

### Existing-world migration is NOT automatic
Never replay setup: it clears the old construction area and overwrites blocks. This version only changes new-world generation. To migrate, stop and copy the world, compare every proposed coordinate with the original generated baseline, reject user-modified or unknown blocks, and apply only reviewed differences to the COPY. Test survival walking from valley floor, shore and all outer edges, verify bridge puzzle/anchors, then obtain approval before switching worlds. No live-world delta function is supplied because a safe baseline/current-world comparison is not available.

### Verification boundary
Node map tests simulate final block placements and verify anchor floors/headroom, graph continuity, bridge gap and both rescue stair runs. Actual Bedrock survival ascent, collision, scenery integration and chunk loading remain required. A generated height preview is a geometric illustration, not an in-game screenshot. Terrain commands are compressed to 1,581 and split into terrain_00 through terrain_03 (500 commands maximum per stage); setup calls the four stages after the original map. Total modeled commands are under 10,000. Load the entire expanded region before setup, e.g. in a dedicated scratch world use tickingarea add -48 48 -64 127 86 63 terrain_v3 true (88 chunks), verify tickingarea list and function completion, then remove terrain_v3. Never run setup in a live world. The beacon lamp remains at (92.5,81,-14.5); the accessible view is lightView=(95.5,71,-11.5). The cargo path, broken bridge approach and ridgeTrail have graph waypoints and verified walkable floor/headroom. The creature shelf is unchanged.

## v0.3 新規ワールド作成

- setup_complete は初期地形、4段階の地形追加、7棟の装飾を順番に実行する。対象範囲 X=-46..120、Y=48..86、Z=-52..54。BDSで3,679件完走。既存ワールドで再実行しない。
- 谷底から西 (7,-35)・東 (78,36) の3幅の復帰階段で上れる。裾野と胸壁、窓枠・石基礎・軒・棟・荷物・畑を追加。lightViewは発光ブロックではなく立って観察できる位置。
- y47未満への落下時は安全地点へ復帰を試みる。谷底内での通常の探索には干渉しない。

# FEASIBILITY_IMPL ― 実装手段の実現可能性点検（Script API / コマンド）

**点検日**：2026-12-29
**対象**：Minecraft 統合版（Bedrock）BDS 向けアドオン。パックの前提は現行 `behavior_pack/manifest.json` のとおり `@minecraft/server` **1.16.0（安定版）**、`min_engine_version` 1.21.0。
**設計の正本**：`STORY_BIBLE.md` §3.1（認め印・刻印・番人の学習）／§5（進行の仕組み）／§9（実現可能性の前提）／§13.3（ダンジョン謎21件）、および `CRITIQUE.md` §5.4（実機確認が残る項目 v2追加分）。
**位置づけ**：本書は CRITIQUE.md §5.4 の5項目を一次情報（Microsoft Learn の Script API リファレンス／公式アップデートノート／公式フィードバックサイトの変更履歴）で判定し直し、残り3項目（replaceitem／スポーン／封印ブロック）を加えた計8項目の点検表である。コードは書かない。実装は本書の「申し送り」に従うこと。
**判定の凡例**：可＝安定版 1.16.0 のまま実装できる／工夫すれば可（代替案）＝そのままでは不足・危険があり、併記した代替方式と組み合わせれば成立する／不可＝安定版では成立しない。

> **版に関する総則（全項目に効く）**：最新版（`@minecraft/server` 2.x 系）のドキュメントをそのまま写すと壊れる箇所が複数ある（項目2・4）。本プロジェクトは 1.16.0 系に固定されているので、参照すべきは 1.x 系のリファレンスと当時の変更履歴であり、2.x の新シグネチャ・新イベント（例：`EntityHurtBeforeEvent` の安定化は 2.6.0＝2026年1月の Preview 26.10.20 であり、1.16.0 には存在しない）を持ち込んではいけない。

---

## 1. 点検表（サマリ）

| # | 項目 | 判定 | 要点（1行） |
|---|---|---|---|
| 1 | 試練中のボスHPクランプ（`entityHurt` 累積＋30%で `setCurrentValue`） | **工夫すれば可** | 累積の取得は可。ただし afterEvents は「受けた後」なので致死打撃は救えない。試練中は無効化（damage_sensor 等）を主、クランプを従にする |
| 2 | メインハンド保持アイテムの定期取得で武器判定 | **可** | ただしプロパティ名は `selectedSlotIndex`（安定化は1.11.0）。`selectedSlot` という旧β名は 1.16.0 安定版には無い。武器カテゴリは自前定義が正解 |
| 3 | 看板への動的テキスト書き込み（`BlockSignComponent.setText`） | **可** | 版差の懸念は解消済み：Sign API は `@minecraft/server` **1.9.0 で安定化**しており 1.16.0 では安定版。長文は従来どおりチャット提示が正 |
| 4 | プレイヤーへのノックバック／固定ダメージ | **可（署名に注意）** | どちらも安定版（1.2.0で安定化）。ただし 1.16.0 の `applyKnockback` は **4引数版**。2.x の VectorXZ 版を写すと壊れる。「固定」ダメージの厳密化には工夫が要る |
| 5 | mcfunction の `replaceitem block` でチェストへ配置 | **可** | Bedrock に構文あり（`slot.container`、単チェスト 0–26）。ただし「数え直し」の読み取りは元々 Script API 側の仕事。配置も Script の `Container.setItem` で代替可（むしろ推奨） |
| 6 | sniffer／iron_golem の `spawnEntity` と個体管理 | **可（振る舞い・大型化は工夫）** | スポーン・名前付け・dynamic property は可。ただし素のバニラ個体は「その場に留まる番人」にはならない（徘徊・AI）。大型化もスクリプト単体では不可でエンティティJSON側の仕事 |
| 7 | 農地の水分・水ブロックの states 読み取り（`getState`） | **可** | 手段は存在する。農地は `moisturized_amount`（0–7）、水は `liquid_depth`（0–15）。Java版の state 名（`moisture`／`level`）を持ち込むと常に `undefined` になる |
| 8 | 封印ブロックに obsidian を使う前提 | **可** | コマンド配置上の問題なし（state不要の素のブロック、`setblock`／`fill` 可、ピストンで動かせない）。例外はウィザーの破壊のみで、本作の番人（ウィザースケルトン）は該当しない |

---

## 2. 項目別詳細

### 2.1 【項目1】試練中のボスHPクランプ方式 ― 工夫すれば可

**設計側の要求**（STORY_BIBLE §3.1／CRITIQUE §5.4-①）：認可試練中は実ダメージを通し、M-STRIKE の累積（攻撃者＝当該プレイヤー、被弾者＝番人、≥40）を数え、番人のHPが硬直点30%を割らないようクランプする。

**取れるもの（可の部分）**：

- `world.afterEvents.entityHurt`（`EntityHurtAfterEvent`）は安定版にあり、3点とも揃う：`damage: number`（与えたダメージ量）、`hurtEntity: Entity`（被弾者）、`damageSource: EntityDamageSource`。`EntityDamageSource` は `cause`（`EntityDamageCause`）、`damagingEntity?: Entity`（攻撃者。投射物時は `damagingProjectile` も併記される）を持つ。よって「攻撃者・被弾者・ダメージ量」の三点セットでの M-STRIKE 累積はそのまま実装できる。出典：Microsoft Learn の EntityHurtAfterEvent／EntityDamageSource リファレンス。
- 体力の読み書きも安定版にある：`EntityHealthComponent`（`entity.getComponent("minecraft:health")`）の `currentValue`（現在値）／`effectiveMax`（上限）と、`setCurrentValue(value): boolean`（値は属性範囲にクランプされる）。30%床＝`effectiveMax * 0.3` を下回ったら床まで戻す、という処理自体は書ける。

**そのままでは危険な点（工夫が要る理由）**：

1. **afterEvents は「受けた後」**。ダメージ適用と（HPが0になれば）死亡処理が先に進んだ後にコールバックが来る。床を大きく超える一撃――特に落下距離で威力が伸びるメイスのスマッシュ攻撃や高レベル力エンチャント等――では、クランプ処理が走る前に番人が死に、`entityDie` 側へ流れる。`setCurrentValue` は死んだ個体を蘇生しない。つまり「クランプだけで30%を絶対に割らない」保証は作れない。
2. **取り消し可能な事前イベントは 1.16.0 安定版に無い**。`EntityHurtBeforeEvent`（`cancel`／`damage` の書き換え可）は長らくβで、安定化は `@minecraft/server` 2.6.0（Minecraft Beta & Preview 26.10.20、2026-01）の話である。本プロジェクトの版では使えない（「使ってはいけない手段」参照）。
3. **afterEvents 内での書き込みは次tickへ逃がすのが安全**。`setCurrentValue` は read-only／restricted 実行モードでは呼べず例外を投げうる（リファレンスに明記）。ハンドラ内では「累積の記録」だけを行い、クランプ等の書き込みは `system.run(...)` で通常実行へ渡す形を標準にする。全箇所 try/catch 前提（「要 try/catch の手段」参照）。

**代替案（推奨構成）**：

- **主方式＝試練フェーズ中は無効化**。§9 が既に「HPが高いだけの勝てないボスは作らない。ダメージ無効化の維持＋退場トリガで作る」と固定している。これを試練にも適用する：試練中は番人エンティティJSONの `minecraft:damage_sensor`（`deals_damage: false` のコンポーネントグループ）をエンティティイベントで有効化し、実HPは減らさない。
- **M-STRIKE の数え方**は無効化と両立させる：`entityHurt` が発火しない構成になる場合は、`world.afterEvents.entityHitEntity`（攻撃者 `damagingEntity`／被弾者 `hitEntity` が取れる。ただしダメージ量は無い）でヒットを数え、保持武器の基礎ダメージ表（項目2の自前カテゴリ表と同居させる）で換算する。実ダメージを通す構成（通常対峙フェーズ）では従来どおり `entityHurt.damage` の累積を使う。どちらの数え方でも閾値40の意味が変わらないよう、表の値はバニラ武器の実ダメージに合わせる。
- **クランプは従方式として残す**：通常対峙で実ダメージを通す場面の「行き過ぎ防止」に、`entityHurt` → 次tickで `currentValue < 床` なら `setCurrentValue(床)` を併用する。ただし床割れの一撃で死ぬ事故は §5.7 の「ボスの事故死は予告段階で1回だけ取り消せる」手続きで吸収する設計とセットにし、クランプ単体に完全性を期待しない。
- Resistance エフェクトによる無効化は CRITIQUE §3-③ のとおり持続・上書きの癖が残るため、主方式はエフェクトではなく damage_sensor 側に寄せる。

### 2.2 【項目2】メインハンド保持アイテムの定期取得と武器判定 ― 可

**設計側の要求**（§3.1 M-UNARMED／§13.3 謎1-3、CRITIQUE §5.4-②）：プレイヤーが武器をメインハンドに構えているかを定期判定する（M-UNARMED の「空または武器カテゴリ外」、謎1-3 の「武器を構えていない」）。

**根拠**：

- プレイヤーのインベントリは `EntityInventoryComponent`（`player.getComponent("minecraft:inventory")`）→ `container` → `Container.getItem(slot)` で読める（安定版。空スロットは `undefined`、範囲外は例外）。
- 選択中スロットは `Player.selectedSlotIndex`。**版差の要点**：旧名 `selectedSlot` はβ時代の名前で、Preview 1.21.0.23 の変更履歴で「`selectedSlot` を `selectedSlotIndex` に改名し、βから **1.11.0 で安定化**」と明記されている。したがって 1.16.0 安定版で正しいのは `selectedSlotIndex` であり、`selectedSlot` と書くと `undefined` になり判定が黙って壊れる（「使ってはいけない手段」参照）。
- 代替経路もある：`EntityEquippableComponent.getEquipment(EquipmentSlot.Mainhand)` でスロット番号を介さずメインハンドを直接読める。どちらでもよいが、プロジェクト内では一方に統一すること。
- **武器カテゴリの汎用APIは無い**。CRITIQUE §5.4-② の想定どおり自前定義が正解：保持アイテムの `typeId` を自前の武器集合（剣／斧／槍／トライデント／メイス／弓／クロスボウ等）と照合する。補助として `ItemStack.hasTag()` とバニラアイテムタグ（`minecraft:is_sword`、`minecraft:is_axe`、`minecraft:is_trident` 等、Microsoft Learn の Vanilla Item Tags 一覧）も安定版で使えるが、タグの付与範囲はアイテム追加・改訂で変わりうるため、**正は typeId の自前表、タグは補助**とする。M-UNARMED は「武器でないこと」の判定なので、表に無い新アイテムは自動的に武器外＝成立側に倒れる（救済系統の設計意図と一致する）。

**運用注意**：定期取得は `system.runInterval` で試練中・対象エリア内のみに絞る（例：10 tick 間隔で十分。M-UNARMED の連続900 tick 判定はカウンタで足りる）。毎tick全プレイヤー走査はしない。

### 2.3 【項目3】看板への動的テキスト書き込み ― 可（版差の懸念は解消済み）

**設計側の要求**（§3.1 試練の碑の閾値表示、CRITIQUE §5.4-③）：試練の碑などに現在の開き系統・閾値を短文で動的に掲示する。書けない場合はチャット提示のみに落とす代替が用意済み。

**根拠**：

- Microsoft Learn の **1.20.70 Update Notes** に「Sign APIs ― BlockSignComponent」が `@minecraft/server` **1.9.0 でβから安定版へ移行**したと明記されている。本プロジェクトの 1.16.0 はそれより後なので、`BlockSignComponent.setText(message, side?)` は**安定版として使用可**。β時代のドキュメントや古いサンプルが「Beta」表記のまま残っているものがあるが、版の正はアップデートノート側である。
- 現行 `main.js` の `applySignTexts()`（`block.getComponent("minecraft:sign")` → `comp.setText(...)` を try/catch で包み、定期再試行する実装）は、この判定と整合する。コメントにある「Sign 非対応版では無言で置くだけ」という前提は 1.16.0 では不要だが、防御自体は残してよい（下記の実務上の失敗要因は版ではなく配置タイミング側にある）。

**残る制約（版差ではないもの）**：

- 文字数は上限があり、超過は例外（リファレンス上、512文字超で throw）。看板は元々4行×短文の媒体であり、§9 の「看板は短文のみ、長文はチャット分割提示」は版に関係なく維持する。§3.1 が定める「試練の碑に近づいたプレイヤーへ全系統の現行条件と変更履歴をチャットで出す」も、碑の表示とは別系統として実装する（碑＝要約、チャット＝全文、が正）。
- ワックス済み（`isWaxed`）の看板、吊り看板など看板種ごとの挙動差、未読込チャンクで `getBlock` が `undefined` を返すケースでは書けない／例外になる。→ try/catch ＋定期再試行（現行実装の方式）を継続する。
- `setblock` で看板を置いた同一tickに `setText` するとブロック実体が間に合わないことがある。配置と書き込みはtickを分ける（現行の定期再試行方式はこの対策にもなっている）。

**結論**：CRITIQUE §5.4-③ の「書けない場合はチャットのみ」は発動条件（版差）が消えたため、**本線は看板掲示＋チャット全文の併用**とし、チャットのみへの縮退は「その看板で例外が続く場合の個別フォールバック」として残す。

### 2.4 【項目4】ノックバック／固定ダメージ／テレポート押し戻し ― 可（署名に注意）

**設計側の要求**（§3 共通原則）：番人の大技は「固定値ダメージ＋ノックバック主体」。初遭遇の「殺されずに押し戻され」もここに含む。

**根拠**：

- `Entity.applyDamage(amount, options?)` と `Entity.applyKnockback(...)` は、Microsoft Learn の 1.20 Update Notes で `@minecraft/server` **1.2.0 の安定化API**として挙げられている（Entity damage application／Entity velocity APIs）。1.16.0 では当然使用可。`applyDamage` は戻り値 `boolean`（無敵・0以下等でダメージが入らなければ `false`）を持つので、成否は必ず戻り値で確認する。
- **署名の版差（最重要）**：1.x 系の `applyKnockback` は **`applyKnockback(directionX, directionZ, horizontalStrength, verticalStrength)` の4引数**。2.0.0-beta 以降は `applyKnockback(horizontalForce: VectorXZ, verticalStrength)` に変わった（Preview 1.21.70.20 の変更履歴に変換方法まで明記）。最新ドキュメントのサンプルをそのまま写すと 1.16.0 では動かない（「使ってはいけない手段」参照）。

**「固定」ダメージの留保**：

- `applyDamage` の量は、防具・Resistance 等の通常のダメージ計算を通る前提で扱うべきであり、「表示どおりの固定値がHPから引かれる」保証はない。設計が本当に固定値を要求する場面（大技の基礎ダメージ）では、代替として **体力コンポーネントの直接算術**（`currentValue - N` を `setCurrentValue` で書く。項目1の手段の流用）を使えば防具計算を介さず固定にできる。ただしこれはノックバックや被弾演出（赤フラッシュ、ヒット音、`entityHurt` の発火）を伴わないため、通常の大技は `applyDamage`＋`applyKnockback`、演出不要の調整ダメージだけ直接算術、と使い分ける。
- ノックバックはネザライト防具のノックバック耐性等で実効距離が縮む。距離そのものを保証したい押し戻し（初遭遇の退場トリガ、§9 の「場面転換」）はノックバックに依存しない。

**テレポートによる押し戻し（代替）**：**可**。`Entity.teleport(location, teleportOptions?)` は安定版にあり、`checkForBlocks`（埋まり検査）、`keepVelocity`、`facingLocation`／`rotation` を指定できる。既存実装でも守り手の配置に使用済み。ただし毎回の大技で使うと「吹っ飛ぶ」ではなく「瞬間移動」に見えるため、用途は退場・節目の押し戻しに限定し、通常の大技は `applyKnockback` を主とする。`checkForBlocks: true` で宛先が塞がっている場合は例外になりうるので try/catch 必須。

### 2.5 【項目5】`replaceitem block` によるチェスト配置／種蔵の数え直し ― 可

**設計側の要求**（§3 番人2トゥリ「数え直しの手伝い」）：種蔵チェストの内容を種類別に数えて判定する。あわせて、謎・試練の初期配置としてチェストへ決まったアイテムを置く手段が要る。

**根拠**：

- Bedrock の `/replaceitem` には block 形があり、構文は `replaceitem block <position> slot.container <slotId> [destroy|keep] <itemName> [amount] [data] [components]`。対象はチェスト等のコンテナブロックで、単チェストの `slotId` は 0–26（ラージチェストは 0–53）。mcfunction からも実行できる（Minecraft Wiki の Commands/replaceitem）。
- 失敗条件は明確：対象がコンテナでない／スロットが無い／チャンク未読込、では失敗する。mcfunction は戻りで成否を拾いにくいので、「置けたはず」で判定を進めないこと。

**役割分担の整理（重要）**：

- **数え直し（読み取り）は `replaceitem` の仕事ではない**。読み取りは Script API：チェストの `BlockInventoryComponent`（`block.getComponent("minecraft:inventory")`）→ `container.getItem(slot)` を全スロット走査して `typeId` と `amount` を集計する。現行 `main.js` の約束の箱チェックが既にこの方式であり、種蔵も同型でよい。
- **配置（書き込み）の代替＝ Script API の `Container.setItem(slot, itemStack?)`** も安定版で可。こちらはコマンド文字列の組み立てが不要で、例外を try/catch で拾え、成否をその場で確認できる。**新規実装は setItem を主、mcfunction の replaceitem は setup 系の初期配置専用**とするのが安全である。
- どちらの方式でも、対象チャンクが読込済みであることが前提。プレイヤー不在の遠方チェストへの配置は §9 の遅延反映（近接時に反映）の原則に従う。

### 2.6 【項目6】sniffer／iron_golem のスポーンと個体管理 ― 可（振る舞い・大型化は工夫）

**設計側の要求**（§3）：トゥリ＝sniffer（大型化、非敵対）、水門の守り手＝iron_golem 系。番人の同一性は名札だけに頼らず個体ごとの dynamic property の固有IDで管理する（§3 冒頭、§9）。

**根拠（可の部分）**：

- `Dimension.spawnEntity(identifier, location)` は安定版の基本APIで、バニラの `minecraft:sniffer`／`minecraft:iron_golem` はどちらも通常のエンティティ識別子としてスポーンできる（Microsoft Learn の World and Dimension APIs は「`spawnEntity()` は読込済みチャンクでのみ使うこと」と注意している）。現行 `main.js` も `dim.spawnEntity(BOSS_TYPE, BOSS_SPAWN)` で wither_skeleton を出しており同型である。
- 名前付けは `entity.nameTag = "..."`（読み書き可、安定版）。個体管理は `entity.setDynamicProperty(id, value)`／`getDynamicProperty(id)` が使え、値はワールド保存に残る。文字列は **32,767 バイト上限**（1.20.40 の変更履歴で明記。総量・件数の上限は同版で撤廃）。固有IDは短い文字列（例：柱ID＋連番）で十分であり、上限は実務上の障害にならない。
- **セッションを跨ぐ同一性に `entity.id` を使ってはいけない**。`id` は実行時の識別子であり再読込で変わりうる。§9 のとおり「dynamic property の固有ID＋（補助として）nameTag」の二重管理が正で、`world.getEntity(id)` で引き直す設計にはしない。タグ（`addTag`）も軽い補助として併用可。

**工夫が要る部分**：

- **振る舞い**：素の sniffer は非敵対だが徘徊し、種を探して掘る。素の iron_golem は村のゴーレムAIで動き、敵対モブを攻撃し、プレイヤーに殴られれば反撃する。「決まった持ち場に留まる番人／守り手」にはならない。→ 対処は (a) エンティティJSONで挙動を絞ったカスタム個体にする（推奨。プロジェクトには既に `behavior_pack/entities/autocity_resident.json` の前例がある）、または (b) 素の個体＋定期テレポートで持ち場へ戻すアンカー方式（簡易だが挙動の暴れは残る）。交渉成立後に守り手へ差し替える §3／CRITIQUE M-8 の方式（敵対しない設定の別個体を配置）とも (a) が整合する。
- **大型化**：スクリプト（1.16.0）から既存個体のスケールを直接変える手段はない。大型化はエンティティJSON側（`minecraft:scale` コンポーネントを持つカスタム定義）で実現する。見た目だけの要件なので、本線の判定（近接・滞在・距離）は通常サイズ前提で書き、サイズに依存させない。
- スポーン失敗（未読込チャンク・不正な識別子）は例外になる。try/catch し、失敗時に「スポーン済み」フラグを立てないこと（二重スポーン防止は CRITIQUE §3-② の既知課題であり、スポーン前に固有ID持ち個体の検索を先に行う）。

### 2.7 【項目7】農地の水分・水の states 読み取り ― 可（state名はBedrock式）

**設計側の要求**（§13.3 謎1-2「苗床の列ごとに湿った農地／乾いた土を判定」、CRITIQUE §5.4-④）：農地の水分状態と水ブロックの水位を読めるか。設計は「流向は条件に使わない。水の有無と水位で足りる」と既に落としてある（§13.1-5）。

**根拠**：

- 読み取り手段は安定版にある：`block.permutation.getState(stateName)`（無ければ `undefined`）と `getAllStates()`（全stateの一括取得）。
- **農地**：Microsoft Learn のバニラブロック一覧で `minecraft:farmland` の state は **`moisturized_amount`（整数 0–7）**。「湿った農地」＝ `typeId === "minecraft:farmland"` かつ `moisturized_amount > 0` で判定できる。注意点は2つ：(1) Java版の state 名 `moisture` を使うと常時 `undefined` になる。(2) 見た目が湿って見えるのは 7 のときだけだが、判定は見た目ではなく値で行うので閾値は 1 以上でよい（7 必須にすると水源隣接直後しか成立せず謎が詰む）。
- **水**：`minecraft:water`／`minecraft:flowing_water` の state は **`liquid_depth`（整数 0–15）** で、0 が最も深い（水源相当）。「水があるか」は `typeId` の一致で足り、「水位」は `liquid_depth` で読める。§13.3 序-2 のような「受けマスに水が存在する／しない」判定は typeId だけで成立する。
- **流向はやはり読めない**：液体の流れる向きを表す state は存在しない。§13.1-5 の「流向は条件に使わない」は正しく、変更不要。
- 未読込チャンクでは `getBlock` 自体が `undefined` を返しうるので、`block?.permutation.getState(...)` の形で書き、`undefined` は「未判定（失敗ではない）」として扱う。

**結論**：CRITIQUE §5.4-④ の想定（水の有無と水位で足りることの確認）より一段良い結果で、**農地の水分も直接読める**。代替案として用意されていた「隣接ブロック種別での状態判定」は不要になったが、水源の有無のクロスチェックとして残しても害はない。

### 2.8 【項目8】封印ブロックに obsidian を使う前提 ― 可

**設計側の要求**（§3 番人1の修理ルート「塔入口の封印ブロック再設置」、§5／§9.5.5 の保護対象）：封印ブロックとして `minecraft:obsidian` をコマンドで配置する前提に、配置上の問題がないか（プレイヤーが入手・再設置できるかというゲーム性は本項目の対象外）。

**根拠**：

- obsidian は state を持たない素のバニラブロックで、`setblock`／`fill`／`structure` のいずれでもそのまま配置できる。向き・亜種の指定は不要で、配置コマンドが版で変わる要素もない。現行 `setup.mcfunction` の `setblock` 群と同型である。
- 配置後の安定性も高い：爆破耐性 1,200（通常の爆発では壊れない）、**ピストンで押す・引くことができない**ため、装置による封印のズレが起きない（Minecraft Wiki の Obsidian）。
- 例外は2つだけ：(1) **ウィザー**は黒曜石を破壊できる（青い頭蓋・体当たり）。本作の水の番人は wither_skeleton でありウィザーではないため通常運用では該当しないが、将来ウィザーを出す場面では封印材を分けること。(2) エンダードラゴンの通過破壊の例外リストに obsidian は含まれる側（壊されない）ので問題なし。
- コマンド配置一般の注意は obsidian 固有ではない：対象チャンク未読込では `setblock` は失敗しうること、`fill`／`setblock` は既存ブロックを無条件に置換するため「封印が既に解かれている／壊されている」状態の検出は配置前に `getBlock` で現物確認すること（§9.5.5 の保護はスクリプト側の判定で担保するもので、ブロック自体の性質ではない）。
- 混同注意：`minecraft:crying_obsidian`（泣く黒曜石）は別ブロックで性質も違う。封印材は `minecraft:obsidian` で統一し、判定側の typeId 照合もそれに合わせる。

---

## 3. 実装側への申し送り

### 3.1 使ってはいけない手段（安定版 1.16.0 前提）

| 手段 | 理由 |
|---|---|
| `world.beforeEvents.entityHurt`（`EntityHurtBeforeEvent` の cancel／damage 書き換え） | 1.16.0 安定版に存在しない。安定化は `@minecraft/server` 2.6.0（2026-01 Preview）。β版モジュールへの切替で解決しようとしないこと（BDS運用・将来の移行コストと衝突する） |
| `player.selectedSlot` | β時代の旧名。1.11.0 で `selectedSlotIndex` に改名・安定化済み。旧名は `undefined` を返し、武器判定が無言で常時「武器なし」に倒れる |
| `applyKnockback({x, z}, vertical)` 形式（VectorXZ 版） | 2.0.0-beta 以降の新署名。1.16.0 の正は4引数版 `applyKnockback(directionX, directionZ, horizontalStrength, verticalStrength)` |
| Java版の block state 名（`moisture`／水の `level`） | Bedrock では農地＝`moisturized_amount`、水＝`liquid_depth`。Java名は常時 `undefined` で、判定が無言で不成立になる |
| `entity.id` を永続的な個体IDとして保存・引き直しに使うこと | 実行時IDは再読込で変わりうる。個体管理は dynamic property の固有ID（＋nameTag補助）が正（§9） |
| クランプ（`entityHurt`＋`setCurrentValue`）単体で「番人は絶対に死なない」保証を作ること | afterEvents は適用後。致死の一撃は救えない。試練中の不死性は damage_sensor 等の無効化で作る（項目1） |
| 看板への長文書き込み（碑文・条件全文） | 上限超過で例外。§9 どおり看板は短文、全文はチャット分割提示 |
| 未読込チャンクへの `spawnEntity`／`setblock`／`replaceitem` を「成功したはず」で進めること | いずれも失敗・例外になりうる。成否確認できない手段で進行フラグを立てない |

### 3.2 要 try/catch の手段（例外がありうる／失敗が通常起こりうる）

| 手段 | 例外・失敗の主因 | 守り方 |
|---|---|---|
| `EntityHealthComponent.currentValue` の読み取り、`setCurrentValue()` | read-only／restricted 実行モードでは呼べない。無効化された個体（死亡・除去後）へのアクセス | afterEvents 内では記録のみにし、書き込みは `system.run` へ。呼び出し前に `entity.isValid` を確認 |
| `BlockSignComponent.setText()` | 未読込チャンク（block が `undefined`）、512文字超、配置直後のタイミング | 定期再試行方式（現行 `applySignTexts`）を維持。失敗しても進行は止めない |
| `Entity.applyDamage()`／`applyKnockback()`／`teleport()` | 無効な個体、`teleport` の `checkForBlocks` 抵触、無敵時の `false` 戻り | 戻り値 `false` を「不発」として扱い再試行・代替へ。teleport は宛先の空きを先に確認 |
| `Dimension.spawnEntity()` | 未読込チャンク、不正な識別子 | try/catch し、成功時のみ個体登録（固有ID付与）を行う。スポーン前の既存個体検索とセット |
| `Container.getItem()`／`setItem()`、`replaceitem block` | スロット範囲外、対象がコンテナでない、チャンク未読込 | 範囲はチェスト種別から決め打ちせず `container.size` で回す。mcfunction 側は成否をスクリプト側の読み直しで検証 |
| `block.permutation.getState()` | state が無いブロックでは `undefined`（例外ではない） | 例外処理ではなく `undefined`＝未判定としての分岐で扱う |
| `entity.setDynamicProperty()`（文字列） | 32,767 バイト超の文字列 | 固有ID・状態は短い値に限定し、大きな状態（beliefs 等）は world 側にキーを分割して持つ（§9 の既定どおり） |

### 3.3 判定の要約（CRITIQUE §5.4 との対応）

| CRITIQUE §5.4 の残項目 | 本書の判定 |
|---|---|
| ① 試練中のダメージ無効化（EntityHurt 累積＋HP30%クランプ） | 項目1：累積は可、クランプ単体は不可保証 → 無効化を主とする構成で **工夫すれば可** |
| ② メインハンド保持アイテムの定期取得 | 項目2：**可**（`selectedSlotIndex`。武器カテゴリは自前表が正） |
| ③ 看板への短文の動的掲示 | 項目3：**可**（1.9.0 で安定化済み。チャット併用は全文提示のため維持） |
| ④ 水ブロックの水位 states の読み取り範囲 | 項目7：**可**（`liquid_depth`。加えて農地 `moisturized_amount` も読める） |
| ⑤ 複数プレイヤー同時接続時の処理負荷 | 本書の対象外（実機計測が必要な性能項目であり、API可否では判定できない。§9.5.0 の上限12人を前提に実測で潰すこと） |

---

## 4. 根拠（一次情報）

- EntityHurtAfterEvent（damage／damageSource／hurtEntity）― Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityhurtafterevent?view=minecraft-bedrock-stable
- EntityDamageSource（cause／damagingEntity／damagingProjectile）― Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitydamagesource?view=minecraft-bedrock-stable
- EntityHurtBeforeEvent の安定化（`@minecraft/server` 2.6.0）― Minecraft Beta & Preview 26.10.20: https://feedback.minecraft.net/hc/en-us/articles/43005760577293-Minecraft-Beta-Preview-26-10-20
- Sign API の安定化（`@minecraft/server` 1.9.0、BlockSignComponent）― 1.20.70 Update Notes, Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.20.70?view=minecraft-bedrock-stable
- BlockSignComponent.setText ― Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/blocksigncomponent?view=minecraft-bedrock-stable
- applyDamage／applyKnockback の安定化（`@minecraft/server` 1.2.0）― 1.20 Update Notes, Microsoft Learn: https://learn.microsoft.com/pt-pt/minecraft/creator/documents/update1.20?view=minecraft-bedrock-stable
- applyKnockback の VectorXZ 化（2.0.0-beta、変換方法）― Minecraft Preview 1.21.70.20: https://www.minecraft.net/en-us/article/minecraft-preview-1-21-70-20
- selectedSlot → selectedSlotIndex 改名と 1.11.0 安定化 ― Minecraft Beta & Preview 1.21.0.23: https://feedback.minecraft.net/hc/en-us/articles/26100457790093-Minecraft-Beta-Preview-1-21-0-23
- バニラアイテムタグ（is_sword 等）― Vanilla Item Tags, Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/reference/content/itemreference/examples/vanilla-item-tags?view=minecraft-bedrock-stable
- ブロック state 一覧（liquid_depth 0–15／moisturized_amount 0–7）― Default Block States and Traits, Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockstateandtraitlistings?view=minecraft-bedrock-stable
- farmland の state が moisturized_amount であること ― Default Minecraft Block Listings, Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/reference/content/vanillalistingsreference/blocks?view=minecraft-bedrock-stable
- spawnEntity は読込済みチャンクでのみ ― World and Dimension APIs, Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/world-apis?view=minecraft-bedrock-stable
- Entity.teleport／TeleportOptions ― Microsoft Learn: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entity?view=minecraft-bedrock-stable
- /replaceitem の Bedrock 構文（block／slot.container／destroy・keep）― Minecraft Wiki, Commands/replaceitem: https://minecraft.fandom.com/wiki/Commands/replaceitem
- Obsidian（爆破耐性1,200、ピストンで動かせない、ウィザーのみ破壊可）― Minecraft Wiki: https://minecraft.wiki/w/Obsidian
- dynamic property の文字列上限 32,767 バイト（総量上限の撤廃と同時）― Bedrock 1.20.40 変更履歴の要約: https://mcbe.news/changelogs/bedrock_edition_1.20.40

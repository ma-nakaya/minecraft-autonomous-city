# 自律都市 v3（Minecraft 統合版 / Bedrock）— 序章＋第1章

自宅の **HOME-SERVER（Windows、常時稼働）上の公式 Bedrock Dedicated Server（BDS）** に置く前提のアドオンです。スマホのローカルワールド向けではありません（`.mcaddon` は任意のおまけとして同梱しますが、正の配置は BDS です）。

設計の正本は `story/STORY_BIBLE.md`（v2＋追補）と `story/CHAPTER1_DETAIL.md`、点検記録は `story/CRITIQUE.md` と `story/FEASIBILITY_IMPL.md` です。v3 は旧小規模シナリオ版を設計 v2 に沿って実装し直したもので、**遊べる範囲は序章＋第1章まで**です。第2章以降は設計のみで、未実装です。

## 遊べる内容

### 序章「乾く井戸」
- 発端は Claim「井戸の水位が下がっている」（出典カイト）。住民8人の信念・利害・意図で噂が広がります
- 伏線は4件（図書室の古記録／井戸の壁の亀裂／家畜が塔を避ける／井戸の底の異音）。各件「住民の Claim」と「物理的な手がかり（看板・実物）」の対で置かれ、信者3人以上か手がかり確認で回収
- **結論 Claim「原因は塔の地下にある」は最初から配られません。** 伏線2件が回収された時点で、最も関わった住民を出典として新規に生まれます
- 封印解放は「伏線2件回収 ∧ 結論 Claim を信じる住民が過半数」の夕方集計でのみ決まります
- 条件次第で誤伝「主は下流を枯らすつもりだ」が発生し、第3室の証拠による訂正 Claim で失効させることができます（誤伝の履歴と出典の失墜は残ります）

### 第1章「水の主との対峙」
- 塔の地下3室（乾燥した地下水路／貯水室／主の間）と、状態判定型の謎3件（序-1 溝の継ぎ目／序-2 仕分け樽の向き／序-3 音を立てずに第3室へ）
- 初遭遇は**認可試練（勝てない戦い）**：主の体力は残り30%で硬直し、それ以上減りません。プレイヤーは死亡せず、第2室へ押し戻されます
- 対峙を終えると全員に**認め印**（本線の到達証）。試練中に5系統（耐久／打撃／静対／回避／読み取り）のどれか1つを満たすと**刻印**が付きます（任意報酬。なくても本線は進みます。再挑戦は無制限）
- 番人は学習します：成立した手口は翌朝から条件が上がり（上限+50%、2回成立した系統は閉じ、静対は閉じない）、現在の条件は塔入口の**試練の碑**と近接チャットで確認できます
- 決着は3ルート（A 戦闘／B 交渉＝約束の箱＋関係住民の同意／C 修理＝亀裂3箇所＋封印の再設置）。**条件達成→夕方集計で予告→翌朝に確定**の2段階で、予告中は `!cancel_resolution` で1回だけ取り消せます。どのルートでも街と水位（井戸・池は連動）に恒久変化が残ります

### 第1章「芽の止まる種蔵」
- 川と陸路でつながる川下の村ミナセ（エルフの農民の家3軒・田・温室跡・種蔵）
- 番人**芽を数える者トゥリ**（sniffer）は戦う相手ではなく、「数え直し」の手伝いが正路です。種蔵の箱の中身を数えて `!count 小麦 7` のように報告し、3種そろえば共存の決着へ。トゥリを倒すと古種が一斉発芽して尽きる戦闘解決になります（これも2段階確定）
- 謎3件（1-1 温室の天窓／1-2 苗床の水／1-3 数える者を驚かせない）。決着後は「種と水の分け合い」が夕方集計にかかり、過半数で両街に交易の配置が出ます。伏線 F16「ミナセの田の黒い筋」も置かれます（回収は第3章）

## 核の仕組み（住民の頭脳）

- **Belief と Assertion の分離**：信じていることと口に出すことは別。証拠未確認の噂は「様子見」で口に出にくくなります
- **Claim の伝播と出典連鎖**：出典は「永続する起点（origin）」と「直近の伝播経路（sourceChain）」を分けて保持し、起点が切り捨てで消えることはありません
- **Belief は下がります**：反証（対立 Claim が伸びると下がる）、出典の信用失墜（誤伝が確定した出典は他の噂でも信頼が下がる）、様子見の3経路
- **プレイヤーの能動手段**：手がかりの現場に住民を連れて行く「証拠提示」と、`!tell` の既存 Claim キーワード対応（一致すれば新規噂ではなく既存 Claim への言及になる）
- **Muse がメタAIとして介入できる**：コンソールから `/scriptevent` で噂の投入・状態ダンプ・翌日イベントの差し替え・番人の学習調整ができ、介入はすべてログに残り、出典連鎖に「Muse（メタAI）」と記録されます

## 導入手順（BDS）

前提：HOME-SERVER に公式 BDS と MCSManager が入っていること（BDS 本体の構築は別担当。本パックのデプロイは合流後に行う）。

1. パックを組み立てる（このフォルダで）: `python3 pack.py` → `dist/bds/` に配置用フォルダ構成ができます
2. 配置する:
   - `dist/bds/behavior_packs/autonomous_city_bp/` → `<BDSフォルダ>/behavior_packs/autonomous_city_bp/`
   - `dist/bds/resource_packs/autonomous_city_rp/` → `<BDSフォルダ>/resource_packs/autonomous_city_rp/`
   - `dist/bds/worlds/world_behavior_packs.json` と `world_resource_packs.json` → `<BDSフォルダ>/worlds/<level-name>/`（既存ファイルがある場合は中身をマージ）
3. `server.properties` の確認:
   - `server-port=19132`、`level-name` は手順2のワールド名と一致
   - `allow-list=true`（プレイヤーは `allowlist add <ゲーマータグ>` で登録）
   - `allow-cheats=true`（プレイヤーが `/scriptevent` を使うために必要）
   - `online-mode=true`、`content-log-file-enabled=true`
   - `max-players=12`（設計保証の同時接続上限。§9.5）
   - Script API は安定版モジュール `@minecraft/server` 1.16.0 と `@minecraft/server-ui` 1.3.0 を使うため、実験機能トグルは不要（BDS 1.26.71.1 で読み込み確認済み）
4. MCSManager から BDS を起動し、コンソールにエラーが出ていないか確認する
5. 初期配置は**自動で実行されます**：ワールド読み込み後、スクリプトが最初のインターバル実行で初期化し、世界プロパティ `autocity:city_built` が未設定なら、スポーン周辺（ハルノとミナセ）を tickingarea で常時読み込みにしてから `setup → setup_city2 → setup_dungeon → setup_chapter1` の順に実行し、成功したらフラグを立てます。失敗した関数はログに残り、フラグは立たないため次回起動時に再試行されます。手動で再実行する場合は `/scriptevent autocity:setup`（コンソールからも可）。個別に流したい場合は従来どおり:
   ```
   /function setup
   /function setup_city2
   /function setup_dungeon
   /function setup_chapter1
   ```
   原点付近と塔・ミナセ一帯を `fill` で上書きします。**既にあるワールドでは実行しないでください（新規ワールド前提）。**
   **【fill の体積上限】統合版の fill は 1 回で 32,768 ブロックまで。上限を超えた fill はエラーも出さずに無言で失敗します**（2026-12-29 に整地の空抜きがこの上限で失敗し、街がメサの山中に埋まった事故の根本原因）。`functions/*.mcfunction` に大きな fill を書くときは、必ず体積（x幅 × y高さ × z奥行）を計算し、上限以下に分割すること。整地は地形に依らず効くよう、空抜きを y=110 まで取り、敷地は塔・水門・陸路まで含めてあります。
6. スマホから入る：統合版アプリ → サーバー追加 → アドレスは HOME-SERVER の LAN IP（自宅内）または Tailscale IP、ポート 19132。**公開範囲は LAN / Tailscale 内のみ。19132 や MCSManager のポートをインターネットへ直接開放しないこと。**

## 実プレイでの話しかけ方

実プレイではコマンドを打ちません。話しかけ方は次のとおりです。

1. **住民をタップする**（スマホでは住民に近づいて長押し／使うボタン、PC では右クリック相当）と、その住民との**会話メニュー**が開きます
2. メニューの選択肢:
   - **噂を伝える** → その時点で存在する主要な話題（井戸の水、塔のこと、等）の一覧から選ぶと、その住民に噂として伝わります。処理は従来の伝言と同じ経路（既存 Claim への「言及」）です
   - **様子を聞く** → その住民の今の意図と理由、強く信じている噂が、住民の名前つきでチャットに返ります
   - **閉じる**
3. 住民に近づくだけでも、その住民の意図・理由・信念（強度／起点／経路／口に出すか）は従来どおり表示されます

仕組み: インタラクトは安定版 API の `playerInteractWithEntity` で検知し、メニューは `@minecraft/server-ui` の `ActionFormData` で表示します。NPCダイアログ（dialogue）を採用しなかった理由と、近くのチャット拾い（Beta APIs）の実機テスト結果は `story/FEASIBILITY_TALK.md` に記録しています。チャット拾いは技術的には有効化可能でしたが、本パック全体をベータ版モジュール依存にするリスクを避け、本番では無効のままです（コードは dormant で入れてあります）。

## 管理・デバッグ用コマンド（実プレイでは使わない）

| 入力 | 効果 |
|---|---|
| `/scriptevent autocity:tell 住民名 内容` | 噂を伝える（管理用。要 `allow-cheats=true`）。既存 Claim のキーワードに一致すれば、その Claim への言及として扱われる |
| `!tell 住民名 内容` | 上記のチャット版。ただし `chatSend` は安定版 API に存在しないベータ API のため、通常は使えない。ベータ API が有効な環境でのみ従来どおり効く |
| `!count 種類 数` | 第1章の数え直しの報告（種類は 小麦／ニンジン／ジャガイモ）。チャット入力のため `!tell` と同じ制約を受ける |
| `!cancel_resolution` | 予告中の決着を1回だけ取り消す（チャット入力のため同じ制約を受ける） |

## Muse（メタAI）の介入方法（管理用）

MCSManager のコンソール（＝Muse の介入経路）または BDS コンソールから打ちます。

```
/scriptevent autocity:inject_claim {"claimId":"market_fire","text":"市場で火事があったらしい","topic":"safety","target":"シオリ","strength":0.7}
/scriptevent autocity:dump_state
/scriptevent autocity:set_event {"mode":"repair","note":"明日は井戸修理の日とする"}
/scriptevent autocity:adjust_learning {"method":"survive","action":"step_up","reason":"成立が続いたため"}
/scriptevent autocity:tell カイト 井戸の水が減っている
/scriptevent autocity:setup
```

- `inject_claim`：新しい噂を投入。出典連鎖の起点は必ず「Muse（メタAI）」。強度は §10 の上限で丸められます（対象指定なし ≤0.45）
- `dump_state`：全住民の brain・街・シナリオ・試練と学習・プレイヤー個人状態を1行 JSON で出力
- `set_event`：翌日の街イベントを差し替え（`repair` / `normal`）
- `adjust_learning`：番人の学習パラメータを段階表の範囲内で変更（`step_up` / `close`）。試練中は変更不可、静対は閉じられない、上限+50%。変更は履歴と介入ログに残ります。**刻印の直接付与・剥奪はできません**
- `tell 住民名 内容`：住民へ噂を伝える受け口（管理用。実プレイでの話しかけは会話メニュー）
- `setup`：初期配置（setup 系4関数）の手動再実行。全関数の成功で `autocity:city_built` フラグが立つ

介入履歴は world の dynamic property `autocity:interventions`（最新50件）とコンソールログに残ります。

## 実装上の代替と申し送り（正直なところ）

- **実機 Minecraft / 実 BDS での動作確認は未実施です。** 検証は JSON 構文（4ファイル）と JavaScript 構文（node --check）、`pack.py` による dist 再生成までです。初回起動時はコンソールエラーを見て、エンティティ定義・Script API の版差異を疑ってください
- 試練中の HP クランプは `entityHurt`（使える版では攻撃者つきで即時クランプ＋打撃累積）と HP ポーリング（毎秒、30%クランプ＋差分で打撃近似）の併用です。ただし afterEvents は適用後のため、**致死の一撃そのものはクランプで救えません**（底上げとして health_boost を併用）。`EntityHurtBeforeEvent` は 1.16.0 系に無いため使っていません（FEASIBILITY_IMPL.md 項目1）
- メインハンド判定は inventory コンポーネント＋`selectedSlotIndex` 経由です。取れない版では静対系統は「判定不能＝成立させない」安全側に倒します
- 封印ブロックは bedrock ではなく **obsidian** です（生存で入手・再設置できることが C ルートの条件に必要なため）
- 謎1-1（天窓）は明るさの直接読みの版差を避け、「指定5マスのうち4マス以上が覆われている」状態で代替判定しています（農地の水分 `moisturized_amount` 等の state 読みは可能なことが点検で分かったため、1-2 は将来 state 判定へ寄せられます）
- トゥリ（sniffer）の「大型化」はスクリプトでは行わず通常サイズです（scale はエンティティ JSON 側の領分。今回は土台モブ流用の範囲に留めた）
- 同行（段階合流）は未実装です。第1章のアオイ同行は「手紙の代替」分岐として記録され、交渉の知識は T4（シオリの共通認識）が代替経路になります
- §14「創造の依頼」（スキル創造・構築依頼の窓口と台帳）は今回の実装範囲（序章＋第1章）には含めていません。CRITIQUE §9.5 の申し送り（scriptevent への新規種別追加ほか）は未対応として残ります
- 住民の移動はバニラ村人 AI 任せです。「井戸を見に行く」意図を持っても実際に歩くとは限りません（意図と理由の表示までが核）
- 9人目以降の `autocity:resident` にはプロフィールを割り当てません

## ファイル構成

```
behavior_pack/
  manifest.json                    BP (data + script モジュール, RP と @minecraft/server に依存)
  entities/autocity_resident.json  住民エンティティ (dweller / scheduler で work・mingle・sleep 切替)
  functions/setup.mcfunction         街 (広場・家8軒・住民8人)
  functions/setup_city2.mcfunction   池・約束の箱・水門土台・家畜小屋・試練の碑・井戸の亀裂
  functions/setup_dungeon.mcfunction 塔と地下3室・階段・封印・守衛
  functions/setup_chapter1.mcfunction 川と陸路・ミナセ・種蔵・温室跡
  scripts/main.js                  頭脳 + 序章・第1章のシナリオエンジン + 試練 + Muse 介入
resource_pack/
  manifest.json                    RP (BP と相互依存)
  entity/autocity_resident.entity.json  バニラ村人流用の見た目
pack.py                            dist/bds/ への組み立て + 任意で .mcaddon 生成
dist/bds/                          BDS 配置用フォルダ構成 (pack.py の生成物)
story/                             設計の正本と点検記録
```

# 召喚獣台帳 v1（試作）

このファイルは所有・育成・交換の決定論的なコアの仕様である。生態系・操作画面・実物エンティティの制御・街のミッション判定は別アダプタの責務。台帳はAIを使わず、チャットから生成された自由文を証拠として採用しない。

## 個体と入手・育成

| 種 | ID | 入手条件 | 活躍の例 |
| -- | -- | -- | -- |
| 芽蹄 | mete | クラフト | 採食・探索 |
| 刻脚 | kokuashi | 町のミッション | 振動を感じる探索支援 |
| 裂穹 | rekkyu | 大型討伐 | 大型異形・防衛 |

- 1プレイヤーは複数の種・同種別個体を所有できる。各個体の識別子は世界内で一意・単調増加し、入手後も交換後も変わらない。
- 各個体の経験値は0から始まり、レベル1～20。探査完了6XP、作業完了10XP、戦闘完了20XP。次レベル到達に必要な累積XPは `10*レベル*(レベル-1)`。レベル20は3800XP。数字は試作用の調整値。
- XPは持ち主が選択中の召喚獣で、サーバーが検証した実際の活動に対してのみ加算される。活動時間やユーザーの自己申告だけでは増えない。レベルやXP、個体IDは交換で消えない。
- 捕獲は種ごとの正しい入手経路のみ受理する。同じ野生個体（または一度限りのミッション報酬権利）・同じ証拠IDは世界全体で再使用できない。

## マルチプレイ交換

1. 送信者が、渡す自分の個体IDと、相手から受け取りたい個体IDを明示選択する。実際に接続済みの相手プレイヤーをアダプタで特定する（表示名は認証に使わない）。
2. 台帳は双方の所有権、両個体の非召喚状態、未予約を検証する。双方と対象二個体を60秒間予約し、提案IDを発行。送信者による提案がその組み合わせへの明示同意となる。
3. 受信者は内容と対象を確認し、同じ提案IDを明示受諾するか拒否する。受諾時に期限・受信者・対象二個体・現在所有・非召喚を再検証し、2体の所有者を単一の世界台帳書き込みで交換する。送信者・第三者による受諾、別個体への実行時変更は不可。
4. 双方からキャンセルできる。期限切れは再承認が必要で、同じ提案IDは再発行しない。絶対時刻を用いるため、BDSの再起動で期限がリセットされない。

相手の個体一覧を無断で読み出さない。交換に提示された個体の種・ID・レベルのみを当事者へ表示し、公開チャット・ログに認証用識別子を出さない。

## adapterが使うAPI

モジュール: `behavior_pack/scripts/summon_ledger.js`。すべて同期。参照結果は個人名を含めない。

| API | 正常結果 |
| -- | -- |
| `readSummonLedger(world, player, nowMs?)` | `{ok:true, revision, creatures, active: id|null, offers}` |
| `isCapturedWild(world, wildId)` | true / false / null（台帳不正・読み取り不可能） |
| `getActiveSummon(world, player, nowMs?)` | `{ok:true, creature: publicCreature|null}` |
| `captureSummon(world, player, {kind, species, wildId, evidenceId}, nowMs?)` | `{ok:true, creature}` |
| `setActiveSummon(world, player, id|null, nowMs?)` | `{ok:true, active}` |
| `recordSummonActivity(world, player, {kind, creatureId, evidenceId}, nowMs?)` | `{ok:true, creature, awarded, levelUp}` |
| `offerSummon(world, fromPlayer, toPlayer, giveId, wantId, nowMs?)` | `{ok:true, offer}` |
| `acceptSummonOffer(world, recipient, offerId, nowMs?)` | `{ok:true, received, given, offerId}` |
| `cancelSummonOffer(world, player, offerId, nowMs?)` | `{ok:true, offerId}` |

`publicCreature` は id, species, name, role, captureKind, level, xp, xpToNext。提案は id, direction (sent/received), giveId, wantId, give, want, expiresAt。失敗は `{ok:false,reason}`。理由コードは not_owned, invalid_capture_proof, evidence_used, wild_captured, not_active, active_trade, trade_pending, not_recipient, offer_closed, trade_locked, invalid_ledger, ledger_full, storage_uncertain など。UIで必要な説明に翻訳する。

### アダプタの安全責務（未統合の検証境界）

- `world, player` は実際のBDS worldと認証済みPlayerを渡す。チャット文字列で入力できるプレイヤー名を仮Playerオブジェクトにしてはいけない。
- `wildId` は野生実体や報酬の永続ID（例 `eco:slot:gen`）。`evidenceId` は完了したクラフト・報酬・活動の一意かつ再起動しても変わらない識別子。どちらもASCII英数字と `_.:-` の1～100文字で生成する。
- クラフト材料、ミッション達成条件、ボス討伐者や活動の物理状態はアダプタで確認し、台帳へ事実として渡す。チャット要求だけでcaptureSummonを成功させない。インベントリ消費と捕獲の複合操作は回復可能な状態遷移で追加検証する。
- 台帳書き込み後に野生実体を除去し、同じwildIdが読み込まれた場合はisCapturedWildで照合する。`null` の場合は変更・再生成・返金を行わない。召喚実体は所有者のactive選択を照合し、交換前には解除済みの実体を確保する。
- 未読込チャンクや失敗を成功とみなさない。書き込みまたは読戻しが例外となった場合はstorage_uncertain。再読取結果でコミット有無を確認し、証拠を再発行したり無条件に材料を返却したりしない。

## 永続化と限界

- 新規の単一世界Dynamic Property `lanternmap:summon.v1.ledger`。既存ワールドや他のDynamic Propertyを変更しない。存在しない場合だけ空台帳として扱う。不正なJSON・不整合・異なるバージョンはfail closedで保持する。
- BDSの認証されたPlayer.nameをNFC正規化し小文字化して内部の所有者識別を安定化。ログやチャットの表示名（nameTag）・セッション毎のエンティティIDを使わない。本人のGamertag変更は別の識別子として扱う。
- 同期的に単一プロパティを書き込み、直ちに読戻し一致を検証してから成功を返す。2プレイヤーの状態を別々の書き込みにしない。
- 試作はUTF-8 30,000バイトを上限とする。容量を超える場合は全操作を拒否して既存データを保つ。XP証拠・捕獲済みIDを無断で消去せず、容量が近づいた段階でスキーマ移行と保存方式の再設計を行う。長期・多数プレイヤーの負荷テストは別途必要。

## 確認

`node --test tests/summon_ledger.test.js`。12テストで新規ワールド・旧データ併存、各捕獲方法、同種個体、個人分離、再接続、証拠再利用、所有権の移転、両者の同意・有効期限・取消、レベル上限、故障前後の曖昧な書き込み、壊れた台帳、保存容量上限、入力境界を確認した。これは台帳単体のテストであり、実際のMinecraft BDS・クライアントでの召喚・移動・戦闘・操作・再起動は統合後に確認する。

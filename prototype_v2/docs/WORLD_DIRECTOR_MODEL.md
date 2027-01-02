# Director model proposal boundary (next version; draft)
Reuse the existing loopback Brain /requests and existing background API budget. No new keys, pricing, provider or model. The model cannot call tools, write blocks or change story state. A separate, strict snapshot format has exact keys only and no chat/user names/coordinates:
- director: v=1, mode=builder, candidate=orchard-rest-stand, region=springwood, worker=haru, factId, observedTick, stock, harvested, visitor, day, clear, supplies.
- world: {} solely to keep the existing low-priority budget route; reject extra keys or fields. Validate numeric bounds, required booleans, exact known candidate names, max fact ID length; reject invalid request BEFORE queue/budget allocation.
Model output is exact {choice: 'build' | 'defer'} only. Service response cannot be arbitrary instructions. Build accepted only if original and fresh world evidence remain true, with exact project/digest and existing physical supervisor; defer gets durable 10-minute cooldown. Never reinterpret defer as approval.
BDS persists bounded request intent before network submission; idempotent ID, deadline <=26s, no repeated model spend every tick, no direct blocking game loop. On timeout, restart with unresolved attempt, invalid output or budget unavailable, use deterministic fallback only IF current facts still permit. Existing physical construction remains independent; no new model request after work saved. Observe source (model / deterministic fallback) without player details.
Tests: shape, candidate/unknown fields/overlong malformed, malicious choice rejection, duplicate request IDs, existing NPC requests unchanged, shared budget nonpriority, delay/reload and stale facts, true local work and material ledger, no player-built block changes. Fixture mode is not proof of model inference. After isolated tests, one real model decision may be observed through already-authorized production budget if actual visitor+site conditions occur; do not fabricate a visitor on live world.
Follow-up narrator: separate explicit mode with only authored beat IDs and true world progress, no free plot mutation. Trigger a concrete local NPC request, not automatic quest clear. Later multiple surveyed builder candidates / ecology jobs, same approval mechanism.

## 2027-01-02 検証
- 隔離BDSと固定応答のBrainで、実際の訪問者2人、ハルの収穫4個・在庫4を起点に、施工候補を1回だけ依頼。固定応答のbuildを保存して実資材を回収。施工先はプレイヤーが立っており、回収済みの材料を持ったまま対象ブロックは空気の状態を保った。診断カウンタは増えなかったため最初の厳格試験は中断し、現物の確認を記録した。
- その世界を正常停止し再起動。元の要求IDとfixture判定は保持、新規要求0。ハルが残り12回の回収と13回の設置で完成。同一NPC、現物13単位の保存、イスでHP10→15、2人別々の木の実受領、在庫保存を確認。
- 別試験でdefer応答の確定後は施工しない。再起動・訪問者の復帰でも新規要求0で、材料と対象ブロックは変更なし。サービス実行1回。
- Brainが存在しない別試験で26秒の限界後、要求1回・fallback1回、実際に材料を回収。失敗や無応答がゲーム全体の停止にならない。
- JS 522試験、PythonのBrain関連11試験、資産検証・ビルド合格。固定応答とフォールバックは本物のモデル判断とは区別し、現地の判断履歴に出所を保存する。本物のモデルを使用した試験は別途実施。

# ギミック再設計（継続 Issue #19 / #21 / #54）

## 方針
- 既存の謎解きを一つずつ監査する。碑をタップするだけではなく、観察・走る・跳ぶ・運ぶ・仲間に指示・タイミングといった操作に意味を持たせる。
- 物理の結果が目で分かる仕組みを共通化する。重さ→レッドストーン→ランプ/扉、光→反射、風→移動、水位→足場。ネイティブの回路・ピストン・ランプを活用し、スクリプトは安全検証・永続化・固有能力だけを担当する。
- 異なる解き方（例：別プレイヤー・召喚獣・重り）、手がかり、再挑戦。既存達成記録は維持。
- 共有の物理状態と個々の報酬・記録を分離。未読込・破損・占有・再起動を試験。回路をクロック化して常時稼働させない。

| 現行の場所 | 改修候補 |
|---|---|
| tutorial.js / 初回の街・地下 | 安全な段差・押し板・敵の予兆と回避で操作を習得 |
| trial.js / trial_trail.js / 三つの碑 | 離れた祠へ誘導、風・根・灯りの作用を体験 |
| highland_relay.js / 高地 | 中継灯と足場、タイミング |
| sluice.js / 水路 | 重りと水門を実回路で接続、流れ・水位で足場が変化 |
| drain.js / 地下排水 | バルブと分岐、敵を避ける操作 |
| east.js / 東の設備 | 多ルート、光・運搬 |
| northwood_archive.js / 北の森 | 重さ板→レッドストーン線→受信装置、香灯、別人または仲間 |
| treasure.js / 施錠と宝箱 | 観察可能な鍵・隠し経路・物理的な結果 |

参考（原理のみ、固有の地形・名称・謎・素材を流用しない）:
- [任天堂 TOTK 開発者インタビュー4](https://www.nintendo.com/jp/interview/totk/04.html)
- [任天堂 TOTK 開発者インタビュー5](https://www.nintendo.com/jp/interview/totk/05.html)
- [任天堂 知恵のかりもの 開発者インタビュー](https://www.nintendo.com/jp/interview/bdgea/02.html)
- [Bedrock redstone producer](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_redstone_producer?view=minecraft-bedrock-stable)
- [Bedrock redstone consumer](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_redstone_consumer?view=minecraft-bedrock-stable)

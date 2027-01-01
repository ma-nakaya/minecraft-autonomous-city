# v0.29.0 継承の碑：三つの地域と物理ギミック

## 遊び方
- 南の継承の石碑（荷運び場の南）を調べて手掛かりを読む。
- 根：南西の芽蹄の草地手前。相棒を召喚し、根の碑または重し台をタップして実際に相棒を歩かせる。台に乗った後で碑を調べる。位置 (-13,71,24)、台 (-15,70,24)。
- 灯：北西の宿屋裏。調査灯を手に持ち灯火台を照らす。明かりがついたことを確認し隣の碑を調べる。調査灯は旅人の作業台で落ち枝・樹脂・結晶を使用。位置 (-14,71,-18)、灯火台 (-12,71,-18)。
- 風：東の見晴台。風見を北・南・東へ回し、橋の方角である東に向けるとネイティブのレッドストーンを隣の碑に送る。実信号を確認して碑を調べる。位置 (26,71,-8)、風見 (25,71,-8)。
- 三つを解いたら従来の試練の門へ。相棒が遠くにいる場合、結び笛で帰還・再召喚できる。
- 誤った碑に先に着いても、既に解いたものを巻き戻さない。灯火台/風見は共有の物理状態だが、それだけでは他プレイヤーの個人証明を付与しない。各人が操作して記録する。

## 移行
v1の従来5碑の設置記録と既存戦闘・勝利記録を変更しない。v2に独立した9箇所の移行記録。既存の board/gate と三つの旧座標、新座標および足場の正確な照合、未読込・競合・占有・進行中戦闘では停止。先に新配置、後から旧3碑を撤去し、各操作を予約してからブロック変更・読み戻し・カーソル更新。途中再起動で確定済みの操作は重複しない。個人の v1 プロパティは安定したプレイヤー名キーの世界台帳へ読み戻し付きで昇格し、既存の正しい clue/steps をそのまま移行する。壊れた記録を勝手に初期化しない。

## レッドストーン
BDS 1.26.71.1でネイティブの custom block producer → consumer (onRedstoneUpdate) を利用する。風見の東だけ15の出力、隣接の風の碑へ伝える。エンジンイベントの発火回数、立上り/立下り、callback最大時間を記録。毎tickの信号ポーリングやクロック回路は作らない。碑を調べた時の実信号を検証してから個人証明を付与。
公式: https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_redstone_consumer?view=minecraft-bedrock-stable
公式: https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_redstone_producer?view=minecraft-bedrock-stable

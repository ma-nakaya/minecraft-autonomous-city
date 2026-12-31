# v0.7.1: 住民へのタップを会話にする

モバイルの通常タップは住民に対しても近接攻撃として扱われる場合がある。旧版の専用「話す」操作のみでは直感的ではない。プレイヤーが既存独自住民を直接殴るイベントを、会話メニューの入り口にする。

- WorldBeforeEvents.entityHurt で実際の住民・プレイヤー由来の被ダメージだけを取り消す。entityAttack のみ会話、飛び道具由来のダメージは防ぐが会話は開かない。環境ダメージ、敵や他プレイヤー等の攻撃・召喚獣の処理は変更しない。
- WorldAfterEvents.entityHitEntity と従来の playerInteractWithEntity を同じ入口にする。住民は手帳を持っていても会話優先。10 tick のプレイヤー単位のデバウンス、既存フォームロック、再検証、既存距離/視線/就寝/案内中の制約を維持。
- Microsoft公式仕様: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/worldbeforeevents , https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityhurtbeforeevent , https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityhitentityafterevent .
- 隔離BDSで before hurt / after hit の購読登録に成功。模擬プレイヤーの attack()/attackEntity() はfalseで実際の命中を発生させられなかったためネイティブタップ成功扱いにしない。実際のBDSの applyDamage(4, entityAttack, damagingEntity=模擬Player) による被ダメージイベントで cancel=true、ミツHP28→28、afterHurt=0、実際の会話フォームの送信とフォームロックを確認。続いて敵HP42→39。模擬プレイヤーの切断によるFormRejectErrorは予定どおりのテスト終了。
- Node167件、iPhone実端末のタップ/描画/フォーム選択は未確認。クライアント側の攻撃モーションが一瞬出る可能性があり、サーバー側のダメージと会話を切り分ける。従来の会話経路を残す。

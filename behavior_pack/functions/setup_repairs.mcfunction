# 自律都市 v3: 既設の街への小さな補修 (冪等。setblock のみ)
# 鐘の土台: 初期配置では柵の上に鐘を置いたため、統合版の仕様で鐘が外れて消えた。
# 土台を石レンガに替えて鐘を置き直す。script が autocity:repairs_v1 フラグで一度だけ実行する。
setblock 8 64 15 stone_bricks
setblock 8 65 15 bell

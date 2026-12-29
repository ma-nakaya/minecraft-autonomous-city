# 自律都市 v3: 到着地点と広場まわりの照明補充 (冪等。setblock のみ、召喚なし)
# script が autocity:lights_v1 フラグで一度だけ実行する。手動再実行しても安全。

# --- 広場の四隅 (柵+ランタン) ---
setblock 2 64 2 oak_fence
setblock 2 65 2 lantern
setblock 14 64 2 oak_fence
setblock 14 65 2 lantern
setblock 2 64 14 oak_fence
setblock 2 65 14 lantern
setblock 14 64 14 oak_fence
setblock 14 65 14 lantern

# --- 井戸の屋根下 (屋根の板から吊るす) ---
setblock 8 65 8 lantern

# --- 到着地点 (8,17) の両脇 ---
setblock 5 64 18 oak_fence
setblock 5 65 18 lantern
setblock 11 64 18 oak_fence
setblock 11 65 18 lantern

# --- 北の家並みへの道しるべ ---
setblock 8 64 -6 oak_fence
setblock 8 65 -6 lantern

# --- 釣り池の角 ---
setblock 24 64 24 oak_fence
setblock 24 65 24 lantern

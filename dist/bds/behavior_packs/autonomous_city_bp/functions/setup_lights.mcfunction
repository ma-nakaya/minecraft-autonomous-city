# 自律都市 v3: 到着地点と広場まわりの照明補充 (冪等。setblock のみ、召喚なし)
# script が autocity:lights_v2 フラグで一度だけ実行する。手動再実行しても安全。
# v2 で建築レビュー F5 (各家の扉前・東への道) を追加した。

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

# --- F5: 北側4軒の扉前 (z=-7)。柱は扉の正面の動線を塞がないよう横へずらす ---
setblock -9 64 -7 oak_fence
setblock -9 65 -7 lantern
setblock 1 64 -7 oak_fence
setblock 1 65 -7 lantern
setblock 11 64 -7 oak_fence
setblock 11 65 -7 lantern
setblock 21 64 -7 oak_fence
setblock 21 65 -7 lantern

# --- F5: 南側の扉前 (z=18)。家5分は家畜小屋の柵の上のランタンのみ (柵自体が動線外)。
# 家6・家8分は扉の正面を避けて横へずらす。到着点の既存2本と重ならない位置 ---
# 家5のランタンは住民の持ち場 (-11,65,18) と同じマスだったため 1 マス東へずらす
setblock -10 65 18 lantern
setblock 1 64 18 oak_fence
setblock 1 65 18 lantern
setblock 21 64 18 oak_fence
setblock 21 65 18 lantern

# --- F5: 東への道 (池の北側を通る塔への動線) ---
setblock 20 64 8 oak_fence
setblock 20 65 8 lantern
setblock 28 64 8 oak_fence
setblock 28 65 8 lantern

# 自律都市 v3: 街の拡張配置 (池・約束の箱・水門土台・家畜小屋・試練の碑・井戸の亀裂)
# 前提: /function setup の後に実行する。座標は scripts/main.js の定数と一致させること

# --- 釣り池 (中心 28,24 / 水面 y=63) ---
fill 24 62 20 32 62 28 sand
fill 25 63 21 31 63 27 water
fill 24 64 20 32 64 20 oak_fence
fill 24 64 28 32 64 28 oak_fence

# --- 約束の箱 (6,64,15): 掲示板の横。交渉ルートBの納品先 ---
setblock 6 63 15 stone_bricks
setblock 6 64 15 chest
setblock 7 64 15 standing_sign

# --- 水門の土台 (中心 40,8)。構造物本体と守り手は結末Bで script が足す ---
fill 38 63 6 42 63 10 stone_bricks
fill 38 64 6 38 65 10 stone_bricks
fill 42 64 6 42 65 10 stone_bricks
# 両岸の壁の上に笠石を回す (2026-12-30。結末Bの柱・梁 (x39/41, y66) とは重ならない)
fill 38 66 6 38 66 10 stone_bricks
fill 42 66 6 42 66 10 stone_bricks

# --- 家畜小屋 (塔と反対側に寄せた柵。T5 の可視化) ---
# 囲いは z14..18 の範囲に収める。南側の家 (z20..25) の床・扉前と重ねないこと
# (以前は南の柵が z22 で家5 の床を横切り、床が柵に化けていた。全域検証で検出)。
# 扉前 (z19) は住民の歩行帯として空けてある。
fill -16 64 14 -6 64 14 oak_fence
fill -16 64 18 -6 64 18 oak_fence
fill -16 64 14 -16 64 18 oak_fence
fill -6 64 14 -6 64 18 oak_fence
setblock -11 64 17 standing_sign
summon sheep -13 65 16
summon sheep -9 65 17
summon cow -12 65 15

# --- 試練の碑 (43,65,11): 塔入口の西。入口の正面 (43,8) は動線のため空け、
# 南へずらして置く。文言は script が現在の学習状態で書き込む ---
setblock 43 64 11 oak_fence
setblock 43 65 11 standing_sign

# --- 井戸の亀裂 (修理ルートCの対象。初期状態 = ひび + 穴) ---
setblock 7 64 6 cracked_stone_bricks
setblock 8 64 6 air

tellraw @a {"rawtext":[{"text":"[自律都市 v3] 街の拡張配置が終わりました。池・約束の箱・水門土台・家畜小屋・試練の碑・井戸の亀裂を置きました。"}]}

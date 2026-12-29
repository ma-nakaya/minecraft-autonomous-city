# 自律都市: 自由度 第1段階の配置 (建築区画・農地区画・採掘ポイント・工作キットの箱)
# 前提: /function setup の後に実行する。座標は scripts/main.js の自由度セクションの定数と一致させること
# 露頭の岩 (autocity:ore_rock) の配置と看板の文言、工作キットの補充は script 側が行う。
# この関数は冪等 (setblock/fill のみ)。手動の再実行は /scriptevent autocity:setup_freedom

# --- 工作キットの箱 (12,64,15): 広場の掲示板の並び。中身は script が補充する ---
setblock 12 63 15 stone_bricks
setblock 12 64 15 chest
setblock 11 64 15 standing_sign
setblock 13 64 15 standing_sign

# --- 建築区画A (x 25..32, z -14..-7): ハルノ北東。四隅の柵+ランタンが境界 ---
setblock 25 64 -14 oak_fence
setblock 32 64 -14 oak_fence
setblock 25 64 -7 oak_fence
setblock 32 64 -7 oak_fence
setblock 25 65 -14 lantern
setblock 32 65 -7 lantern
setblock 28 64 -6 standing_sign

# --- 建築区画B (x 25..32, z -4..3): 区画Aの南 ---
setblock 25 64 -4 oak_fence
setblock 32 64 -4 oak_fence
setblock 25 64 3 oak_fence
setblock 32 64 3 oak_fence
setblock 25 65 -4 lantern
setblock 32 65 3 lantern
setblock 28 64 4 standing_sign

# --- 農地区画 (x -16..-9, z -4..3): アオイの家の南。畑は y63 の土、水路は x=-13 ---
fill -15 63 -3 -10 63 2 dirt
fill -13 62 -3 -13 62 2 dirt
fill -13 63 -3 -13 63 2 water
fill -16 64 -4 -16 64 3 oak_fence
fill -9 64 -4 -9 64 3 oak_fence
fill -16 64 -4 -9 64 -4 oak_fence
setblock -16 65 -4 lantern
setblock -12 64 4 standing_sign

# --- 採掘ポイント (x 45..50, z -14..-9): ハルノ北東、塔の手前の岩の露頭。土台は石、岩本体は script が置く ---
# 注意: 南東 (z 23..31) は第1章の道と川が通るため使えない。塔の敷地は x44..52, z4..12
fill 45 64 -14 50 64 -9 stone
setblock 50 65 -14 stone
setblock 45 65 -9 stone
setblock 43 64 -11 standing_sign
# 段: 地面 (上面 y63) から土台 (上面 y64) へはハーフブロックで上がる (西と南の縁)
setblock 44 64 -11 oak_slab
fill 45 64 -8 50 64 -8 oak_slab

tellraw @a {"rawtext":[{"text":"[自律都市] 自由の場所を置きました。建築区画A/B、農地区画、採掘ポイント、工作キットの箱です。"}]}

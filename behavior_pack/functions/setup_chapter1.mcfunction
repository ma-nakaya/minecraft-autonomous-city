# 自律都市 v3: 第1章「芽の止まる種蔵」— 川下の村ミナセ (中心 140,80) と種蔵・温室跡
# 前提: /function setup_dungeon の後に実行する。座標は scripts/main.js の定数と一致させること
# 種蔵の箱の中身 (数え直しの答え) は script が SEED_TALLY どおりにそろえる

# --- ハルノ -> ミナセ: 陸路 (砂利道) と川 ---
# F3: 道と川にも地形との取り合いを持たせる。下を埋めて (浮き止め) 上を抜いて
# (埋没止め) から、本体の層を敷く。fill の体積上限 32,768 に注意
# (setup.mcfunction の注記参照。各 fill の体積はすべて上限以下)。
fill 36 60 23 108 62 25 stone
fill 36 65 23 108 110 25 air
fill 36 60 29 108 61 31 sand
fill 36 64 29 108 110 31 air
fill 36 63 23 108 63 25 stone
fill 36 64 23 108 64 25 gravel
fill 36 62 29 108 62 31 sand
fill 36 63 29 108 63 31 water

# --- ミナセの整地 ---
# 空抜き (y64..110) は x 方向に分割する (幅13の帯は各 31,167 <= 32,768、末尾の帯は 21,573)。
# 配置物 (家・田・温室跡・種蔵) はすべてこの整地の内側 (x110..170, z55..105) にある。
fill 110 64 55 122 110 105 air
fill 123 64 55 135 110 105 air
fill 136 64 55 148 110 105 air
fill 149 64 55 161 110 105 air
fill 162 64 55 170 110 105 air
fill 110 60 55 170 63 105 grass_block

# --- 家3軒 (エルフの農民の暮らし。ベッド+職場POI) ---
# 家1 (角 116,62)
fill 116 64 62 122 64 67 oak_planks
fill 116 65 62 122 67 62 oak_planks
fill 116 65 67 122 67 67 oak_planks
fill 116 65 62 116 67 67 oak_planks
fill 122 65 62 122 67 67 oak_planks
fill 116 68 62 122 68 67 oak_slab
setblock 119 65 67 air
setblock 119 66 67 air
setblock 119 65 67 wooden_door
setblock 117 65 64 bed
setblock 119 65 63 composter
setblock 121 65 66 lantern
# 家2 (角 130,62)
fill 130 64 62 136 64 67 oak_planks
fill 130 65 62 136 67 62 oak_planks
fill 130 65 67 136 67 67 oak_planks
fill 130 65 62 130 67 67 oak_planks
fill 136 65 62 136 67 67 oak_planks
fill 130 68 62 136 68 67 oak_slab
setblock 133 65 67 air
setblock 133 66 67 air
setblock 133 65 67 wooden_door
setblock 131 65 64 bed
setblock 133 65 63 composter
setblock 135 65 66 lantern
# 家3 (角 116,92)
fill 116 64 92 122 64 97 oak_planks
fill 116 65 92 122 67 92 oak_planks
fill 116 65 97 122 67 97 oak_planks
fill 116 65 92 116 67 97 oak_planks
fill 122 65 92 122 67 97 oak_planks
fill 116 68 92 122 68 97 oak_slab
setblock 119 65 92 air
setblock 119 66 92 air
setblock 119 65 92 wooden_door
setblock 117 65 94 bed
setblock 119 65 96 barrel
setblock 121 65 93 lantern

# --- 田 (F7: 一部だけ芽が止まる) と黒い筋 (F16) ---
fill 122 63 68 128 63 73 farmland
setblock 124 64 70 wheat
setblock 125 64 70 wheat
setblock 126 64 70 wheat
setblock 124 64 71 wheat
setblock 125 64 71 wheat
setblock 126 64 71 wheat
fill 134 64 74 138 64 74 black_concrete
setblock 136 64 76 oak_fence
setblock 136 65 76 standing_sign

# --- 温室跡 (1-1 天窓 / 1-2 苗床): 柱と屋根の縁だけ残し、天窓5マスは空けてある ---
fill 131 63 71 137 63 77 dirt
fill 133 63 72 136 63 72 farmland
fill 133 63 74 136 63 74 farmland
fill 133 63 76 136 63 76 farmland
setblock 132 63 72 stone_bricks
setblock 132 63 74 stone_bricks
setblock 132 63 76 stone_bricks
setblock 131 65 71 oak_log
setblock 137 65 71 oak_log
setblock 131 65 77 oak_log
setblock 137 65 77 oak_log
setblock 131 66 71 oak_log
setblock 137 66 71 oak_log
setblock 131 66 77 oak_log
setblock 137 66 77 oak_log
setblock 131 67 71 oak_log
setblock 137 67 71 oak_log
setblock 131 67 77 oak_log
setblock 137 67 77 oak_log
setblock 131 68 71 oak_log
setblock 137 68 71 oak_log
setblock 131 68 77 oak_log
setblock 137 68 77 oak_log
setblock 131 69 71 oak_log
setblock 137 69 71 oak_log
setblock 131 69 77 oak_log
setblock 137 69 77 oak_log
fill 131 70 71 137 70 71 oak_planks
fill 131 70 77 137 70 77 oak_planks
fill 131 70 72 131 70 76 oak_planks
fill 137 70 72 137 70 76 oak_planks
fill 132 70 72 132 70 76 oak_planks
fill 136 70 72 136 70 76 oak_planks
setblock 133 70 73 oak_planks
setblock 135 70 73 oak_planks
setblock 133 70 75 oak_planks
setblock 135 70 75 oak_planks
# 天窓の指定5マス (133,70,74 / 134,70,74 / 135,70,74 / 134,70,73 / 134,70,75) は
# (134,70,73) と (134,70,75) を含め空けてある。覆うのはプレイヤーの仕事 (謎1-1)

# --- 種蔵 (144..152, 84..92): トゥリの間 ---
fill 144 64 84 152 64 92 stone_bricks
fill 144 65 84 152 68 84 stone_bricks
fill 144 65 92 152 68 92 stone_bricks
fill 144 65 84 144 68 92 stone_bricks
fill 152 65 84 152 68 92 stone_bricks
fill 144 69 84 152 69 92 stone_bricks
fill 145 65 85 151 68 91 air
setblock 148 65 92 air
setblock 148 66 92 air
setblock 148 65 92 wooden_door
setblock 146 65 90 chest
setblock 148 65 90 chest
setblock 150 65 90 chest
setblock 148 65 86 chest
setblock 146 65 85 lantern
setblock 150 65 85 lantern
summon sniffer "芽を数える者トゥリ" 148 65 88
summon zombie "種蔵の守衛" 145 65 86
summon zombie "種蔵の守衛" 151 65 86

# --- 入口の段 (外の地面 y63 → 床 y64 の 1 段をハーフブロックでつなぐ) ---
setblock 119 64 68 oak_slab
setblock 133 64 68 oak_slab
setblock 119 64 91 oak_slab
setblock 148 64 93 oak_slab

# --- 交易の土台 (和解後に script が品を並べる) ---
setblock 128 63 78 stone_bricks
setblock 129 63 78 stone_bricks

tellraw @a {"rawtext":[{"text":"[自律都市 v3] 第1章の舞台ミナセの配置が終わりました。川と陸路でハルノとつながっています。"}]}

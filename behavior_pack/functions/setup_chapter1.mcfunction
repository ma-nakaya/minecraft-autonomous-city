# 自律都市 v3: 第1章「芽の止まる種蔵」— 川下の村ミナセ (中心 140,80) と種蔵・温室跡
# 前提: /function setup_dungeon の後に実行する。座標は scripts/main.js の定数と一致させること
# 種蔵の箱の中身 (数え直しの答え) は script が SEED_TALLY どおりにそろえる
#
# 【ミナセの家の設計 (2026-12-30 作り替え)】ハルノと同じ設計文法 (石の基礎・柱・
# 切妻屋根・窓) で、屋根はトウヒに統一し、葉の茂みと集いの広場で集落の個性を出す。
# 住宅セクションは tools/gen_houses.py で生成した。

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

# --- 家3軒 (エルフの農民の暮らし。ベッド+職場POI。生成は tools/gen_houses.py) ---
# ミナセ家1: エルフの農家 (角 116,62)
fill 116 64 62 122 64 67 oak_planks
fill 116 64 62 122 64 62 stone_bricks
fill 116 64 67 122 64 67 stone_bricks
fill 116 64 62 116 64 67 stone_bricks
fill 122 64 62 122 64 67 stone_bricks
fill 116 65 62 122 67 62 oak_planks
fill 116 65 67 122 67 67 oak_planks
fill 116 65 62 116 67 67 oak_planks
fill 122 65 62 122 67 67 oak_planks
fill 116 65 62 116 67 62 oak_log
fill 116 65 67 116 67 67 oak_log
fill 122 65 62 122 67 62 oak_log
fill 122 65 67 122 67 67 oak_log
setblock 116 66 64 glass_pane
setblock 116 66 65 glass_pane
setblock 122 66 64 glass_pane
setblock 122 66 65 glass_pane
setblock 117 66 67 glass_pane
setblock 121 66 67 glass_pane
setblock 118 66 62 glass_pane
setblock 120 66 62 glass_pane
fill 115 68 62 123 68 62 spruce_planks
fill 115 68 67 123 68 67 spruce_planks
fill 115 69 63 123 69 63 spruce_planks
fill 115 69 66 123 69 66 spruce_planks
fill 115 70 64 123 70 64 spruce_planks
fill 115 70 65 123 70 65 spruce_planks
fill 115 68 61 123 68 61 spruce_slab
fill 115 68 68 123 68 68 spruce_slab
fill 116 68 63 116 68 66 oak_planks
fill 116 69 64 116 69 65 oak_planks
fill 122 68 63 122 68 66 oak_planks
fill 122 69 64 122 69 65 oak_planks
setblock 115 71 64 oak_log
setblock 123 71 64 oak_log
setblock 119 65 67 air
setblock 119 66 67 air
setblock 119 65 67 wooden_door
setblock 117 65 64 bed
setblock 119 65 63 composter
setblock 121 65 66 lantern
# 正面の両角に葉の茂み
setblock 115 64 68 oak_leaves
setblock 123 64 68 oak_leaves

# ミナセ家2: エルフの農家 (角 130,62)
fill 130 64 62 136 64 67 oak_planks
fill 130 64 62 136 64 62 stone_bricks
fill 130 64 67 136 64 67 stone_bricks
fill 130 64 62 130 64 67 stone_bricks
fill 136 64 62 136 64 67 stone_bricks
fill 130 65 62 136 67 62 oak_planks
fill 130 65 67 136 67 67 oak_planks
fill 130 65 62 130 67 67 oak_planks
fill 136 65 62 136 67 67 oak_planks
fill 130 65 62 130 67 62 oak_log
fill 130 65 67 130 67 67 oak_log
fill 136 65 62 136 67 62 oak_log
fill 136 65 67 136 67 67 oak_log
setblock 130 66 64 glass_pane
setblock 130 66 65 glass_pane
setblock 136 66 64 glass_pane
setblock 136 66 65 glass_pane
setblock 131 66 67 glass_pane
setblock 135 66 67 glass_pane
setblock 132 66 62 glass_pane
setblock 134 66 62 glass_pane
fill 129 68 62 137 68 62 spruce_planks
fill 129 68 67 137 68 67 spruce_planks
fill 129 69 63 137 69 63 spruce_planks
fill 129 69 66 137 69 66 spruce_planks
fill 129 70 64 137 70 64 spruce_planks
fill 129 70 65 137 70 65 spruce_planks
fill 129 68 61 137 68 61 spruce_slab
fill 129 68 68 137 68 68 spruce_slab
fill 130 68 63 130 68 66 oak_planks
fill 130 69 64 130 69 65 oak_planks
fill 136 68 63 136 68 66 oak_planks
fill 136 69 64 136 69 65 oak_planks
setblock 129 71 64 oak_log
setblock 137 71 64 oak_log
setblock 133 65 67 air
setblock 133 66 67 air
setblock 133 65 67 wooden_door
setblock 131 65 64 bed
setblock 133 65 63 composter
setblock 135 65 66 lantern
# 玄関の庇 (柱2本 + ハーフブロックの小屋根)
fill 131 64 68 131 66 68 oak_fence
fill 135 64 68 135 66 68 oak_fence
fill 131 67 68 135 67 68 spruce_slab

# ミナセ家3: エルフの農家 (角 116,92)
fill 116 64 92 122 64 97 oak_planks
fill 116 64 92 122 64 92 stone_bricks
fill 116 64 97 122 64 97 stone_bricks
fill 116 64 92 116 64 97 stone_bricks
fill 122 64 92 122 64 97 stone_bricks
fill 116 65 92 122 67 92 oak_planks
fill 116 65 97 122 67 97 oak_planks
fill 116 65 92 116 67 97 oak_planks
fill 122 65 92 122 67 97 oak_planks
fill 116 65 92 116 67 92 oak_log
fill 116 65 97 116 67 97 oak_log
fill 122 65 92 122 67 92 oak_log
fill 122 65 97 122 67 97 oak_log
setblock 116 66 94 glass_pane
setblock 116 66 95 glass_pane
setblock 122 66 94 glass_pane
setblock 122 66 95 glass_pane
setblock 117 66 92 glass_pane
setblock 121 66 92 glass_pane
setblock 118 66 97 glass_pane
setblock 120 66 97 glass_pane
fill 115 68 92 123 68 92 spruce_planks
fill 115 68 97 123 68 97 spruce_planks
fill 115 69 93 123 69 93 spruce_planks
fill 115 69 96 123 69 96 spruce_planks
fill 115 70 94 123 70 94 spruce_planks
fill 115 70 95 123 70 95 spruce_planks
fill 115 68 91 123 68 91 spruce_slab
fill 115 68 98 123 68 98 spruce_slab
fill 116 68 93 116 68 96 oak_planks
fill 116 69 94 116 69 95 oak_planks
fill 122 68 93 122 68 96 oak_planks
fill 122 69 94 122 69 95 oak_planks
setblock 115 71 94 oak_log
setblock 123 71 94 oak_log
setblock 119 65 92 air
setblock 119 66 92 air
setblock 119 65 92 wooden_door
setblock 117 65 94 bed
setblock 119 65 96 barrel
setblock 121 65 93 lantern
# 背面の両角に葉の茂みと、東の壁際の樽
setblock 115 64 98 oak_leaves
setblock 123 64 98 oak_leaves
setblock 123 64 93 barrel

# --- 集いの広場 (F13: 集落の求心点。種蔵の南西、田と交易台の間) ---
fill 136 63 79 143 63 87 stone_bricks
setblock 136 64 79 oak_fence
setblock 136 65 79 lantern
setblock 143 64 79 oak_fence
setblock 143 65 79 lantern
setblock 136 64 87 oak_fence
setblock 136 65 87 lantern
setblock 143 64 87 oak_fence
setblock 143 65 87 lantern

# --- 田 (F7: 一部だけ芽が止まる) と黒い筋 (F16) ---
fill 122 63 68 128 63 73 farmland
setblock 124 64 70 wheat
setblock 125 64 70 wheat
setblock 126 64 70 wheat
setblock 124 64 71 wheat
setblock 125 64 71 wheat
setblock 126 64 71 wheat
# F15: 田の東端に常設の水源 (地表面と同じ高さに埋め込む)
setblock 129 63 70 water
# F23: 黒い筋は地表面 (y63) と同じ高さに敷く (y64 だと歩く段差になる)
fill 134 63 74 138 63 74 black_concrete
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
# F2: 柱脚を地面 (y63 の上面) まで通す。柱は y64 から立てる
setblock 131 64 71 oak_log
setblock 137 64 71 oak_log
setblock 131 64 77 oak_log
setblock 137 64 77 oak_log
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
# 蔵の体裁: 内側に梁を 1 本通し (F21)、高窓は鉄格子、屋根の縁に胸壁を回す
fill 144 68 88 152 68 88 oak_log
setblock 144 67 88 iron_bars
setblock 152 67 88 iron_bars
fill 144 70 84 152 70 84 stone_bricks
fill 144 70 92 152 70 92 stone_bricks
fill 144 70 84 144 70 92 stone_bricks
fill 152 70 84 152 70 92 stone_bricks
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

# 自律都市プロトタイプ v1 初期配置
# 前提: 原点付近で実行する。地形が何であれ、敷地全体 (塔・水門を含む x=-18..59) を
# 整地して地表を y=63 にそろえ、建物は y=64 から建てる。
# 実行: /function setup (チート有効化が必要)
#
# 【fill の体積上限】統合版の fill は 1 回で 32,768 ブロックまで。
# 上限を超えた fill はエラーも出さずに無言で失敗し、構造物だけが地形の中に
# 残る (2026-12-29 の「街がメサの山に埋まった」事故の根本原因)。
# 大きな fill は必ず体積 (= x幅 × y高さ × z奥行) を計算し、上限以下に分割して書くこと。

# --- 整地: 空を抜き、地面を草ブロックにそろえる ---
# 空抜き (y64..110) は x 方向に分割する (幅12の帯は各 31,020 <= 32,768、末尾の帯は 15,510)。
# 上限 y110 は一帯の自然地形 (メサ) の上面 (実測 y97 以下) より高く取る。
fill -18 64 -18 -7 110 36 air
fill -6 64 -18 5 110 36 air
fill 6 64 -18 17 110 36 air
fill 18 64 -18 29 110 36 air
fill 30 64 -18 41 110 36 air
fill 42 64 -18 53 110 36 air
fill 54 64 -18 59 110 36 air
fill -18 60 -18 59 63 36 grass_block
fill -18 59 -18 59 59 36 dirt

# --- 広場 (鐘・井戸・掲示板) ---
fill 2 63 2 14 63 14 stone_bricks
# 井戸: 石の輪 + 水 + 柱と屋根 (中心 8,8 / 水面 y=63, 飲み口 y=64)
fill 6 64 6 10 64 10 cobblestone
fill 7 64 7 9 64 9 air
setblock 8 63 8 water
setblock 6 65 6 oak_fence
setblock 10 65 6 oak_fence
setblock 6 65 10 oak_fence
setblock 10 65 10 oak_fence
fill 6 66 6 10 66 10 oak_planks
# 鐘: 広場南の台の上 (街の中心の合図)。土台は石レンガ (柵の上だと統合版では鐘が外れて落ちる)
setblock 8 64 15 stone_bricks
setblock 8 65 15 bell
# 掲示板: 柵2本 + 看板
setblock 3 64 15 oak_fence
setblock 5 64 15 oak_fence
setblock 4 65 15 standing_sign

# --- 家8軒 (7x6, 壁=オーク, ベッド+職場POI) ---
# 家1: 農民アオイ (角 -14,-14)
fill -14 64 -14 -8 64 -9 oak_planks
fill -14 65 -14 -8 67 -14 oak_planks
fill -14 65 -9 -8 67 -9 oak_planks
fill -14 65 -14 -14 67 -9 oak_planks
fill -8 65 -14 -8 67 -9 oak_planks
fill -14 68 -14 -8 68 -9 oak_slab
setblock -11 65 -9 air
setblock -11 66 -9 air
setblock -11 65 -9 wooden_door
setblock -13 65 -12 bed
setblock -11 65 -13 composter
setblock -9 65 -10 lantern

# 家2: 鍛冶屋テツヤ (角 -4,-14)
fill -4 64 -14 2 64 -9 oak_planks
fill -4 65 -14 2 67 -14 oak_planks
fill -4 65 -9 2 67 -9 oak_planks
fill -4 65 -14 -4 67 -9 oak_planks
fill 2 65 -14 2 67 -9 oak_planks
fill -4 68 -14 2 68 -9 oak_slab
setblock -1 65 -9 air
setblock -1 66 -9 air
setblock -1 65 -9 wooden_door
setblock -3 65 -12 bed
setblock -1 65 -13 blast_furnace
setblock 1 65 -10 lantern

# 家3: 司書シオリ (角 6,-14)
fill 6 64 -14 12 64 -9 oak_planks
fill 6 65 -14 12 67 -14 oak_planks
fill 6 65 -9 12 67 -9 oak_planks
fill 6 65 -14 6 67 -9 oak_planks
fill 12 65 -14 12 67 -9 oak_planks
fill 6 68 -14 12 68 -9 oak_slab
setblock 9 65 -9 air
setblock 9 66 -9 air
setblock 9 65 -9 wooden_door
setblock 7 65 -12 bed
setblock 9 65 -13 lectern
setblock 11 65 -10 lantern

# 家4: 漁師カイト (角 16,-14)
fill 16 64 -14 22 64 -9 oak_planks
fill 16 65 -14 22 67 -14 oak_planks
fill 16 65 -9 22 67 -9 oak_planks
fill 16 65 -14 16 67 -9 oak_planks
fill 22 65 -14 22 67 -9 oak_planks
fill 16 68 -14 22 68 -9 oak_slab
setblock 19 65 -9 air
setblock 19 66 -9 air
setblock 19 65 -9 wooden_door
setblock 17 65 -12 bed
setblock 19 65 -13 barrel
setblock 21 65 -10 lantern

# 家5: 羊飼いメグ (角 -14,20)
fill -14 64 20 -8 64 25 oak_planks
fill -14 65 20 -8 67 20 oak_planks
fill -14 65 25 -8 67 25 oak_planks
fill -14 65 20 -14 67 25 oak_planks
fill -8 65 20 -8 67 25 oak_planks
fill -14 68 20 -8 68 25 oak_slab
setblock -11 65 20 air
setblock -11 66 20 air
setblock -11 65 20 wooden_door
setblock -13 65 22 bed
# 職場ブロックは扉の真内側 (z21) だと動線を塞ぐため、奥の壁際 (z24) に置く (家5〜8 共通)
setblock -11 65 24 loom
setblock -9 65 24 lantern

# 家6: 聖職者ソウタ (角 -4,20)
fill -4 64 20 2 64 25 oak_planks
fill -4 65 20 2 67 20 oak_planks
fill -4 65 25 2 67 25 oak_planks
fill -4 65 20 -4 67 25 oak_planks
fill 2 65 20 2 67 25 oak_planks
fill -4 68 20 2 68 25 oak_slab
setblock -1 65 20 air
setblock -1 66 20 air
setblock -1 65 20 wooden_door
setblock -3 65 22 bed
setblock -1 65 24 brewing_stand
setblock 1 65 24 lantern

# 家7: 製図家リツ (角 6,20)
fill 6 64 20 12 64 25 oak_planks
fill 6 65 20 12 67 20 oak_planks
fill 6 65 25 12 67 25 oak_planks
fill 6 65 20 6 67 25 oak_planks
fill 12 65 20 12 67 25 oak_planks
fill 6 68 20 12 68 25 oak_slab
setblock 9 65 20 air
setblock 9 66 20 air
setblock 9 65 20 wooden_door
setblock 7 65 22 bed
setblock 9 65 24 cartography_table
setblock 11 65 24 lantern

# 家8: 石工ダイチ (角 16,20)
fill 16 64 20 22 64 25 oak_planks
fill 16 65 20 22 67 20 oak_planks
fill 16 65 25 22 67 25 oak_planks
fill 16 65 20 16 67 25 oak_planks
fill 22 65 20 22 67 25 oak_planks
fill 16 68 20 22 68 25 oak_slab
setblock 19 65 20 air
setblock 19 66 20 air
setblock 19 65 20 wooden_door
setblock 17 65 22 bed
setblock 19 65 24 stonecutter_block
setblock 21 65 24 lantern

# --- 入口の段 (外の地面 y63 → 床 y64 の 1 段をハーフブロックでつなぐ) ---
setblock -11 64 -8 oak_slab
setblock -1 64 -8 oak_slab
setblock 9 64 -8 oak_slab
setblock 19 64 -8 oak_slab
setblock -11 64 19 oak_slab
setblock -1 64 19 oak_slab
setblock 9 64 19 oak_slab
setblock 19 64 19 oak_slab

# --- 住民8人を召喚 (名前と頭脳は scripts/main.js が召喚順に割り当てる) ---
summon autocity:resident -11 65 -8
summon autocity:resident -1 65 -8
summon autocity:resident 9 65 -8
summon autocity:resident 19 65 -8
summon autocity:resident -11 65 18
summon autocity:resident -1 65 18
summon autocity:resident 9 65 18
summon autocity:resident 19 65 18

tellraw @a {"rawtext":[{"text":"[自律都市 v3] 街の初期配置が終わりました。続けて setup_city2 / setup_dungeon / setup_chapter1 を実行してください。住民に近づくと、今の意図と理由が見えます。"}]}

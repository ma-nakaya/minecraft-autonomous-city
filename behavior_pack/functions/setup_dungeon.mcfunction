# 自律都市 v3: 塔と地下3室 (乾燥した地下水路 / 貯水室 / 主の間)
# 前提: /function setup_city2 の後に実行する。座標は scripts/main.js の定数と一致させること
# 封印ブロックは obsidian (生存で再設置できるため。script の SEAL_BLOCK と一致)

# --- 地下の岩盤シェルと3室 ---
fill 43 40 1 81 49 15 stone
fill 44 42 2 56 42 14 stone_bricks
fill 58 42 2 68 42 14 stone_bricks
fill 70 42 2 80 42 14 stone_bricks
fill 57 42 7 57 42 9 stone_bricks
fill 69 42 7 69 42 9 stone_bricks
fill 44 43 2 56 47 14 air
fill 58 43 2 68 47 14 air
fill 70 43 2 80 47 14 air
fill 57 43 7 57 47 9 air
fill 69 43 7 69 47 9 air

# --- 序-1 の溝 (第1室 z=5): 両端は水路床、中央3マスが途切れている ---
setblock 50 42 5 air
setblock 51 42 5 air
setblock 52 42 5 air

# --- 第2室の貯水 (仕分けされた水) と序-2 の受けマス ---
fill 60 42 10 63 42 13 water
setblock 66 42 12 stone_bricks
setblock 66 42 4 stone_bricks

# --- 看板と予備素材箱 (文言は script が書き込む) ---
setblock 45 43 5 standing_sign
setblock 59 43 3 standing_sign
setblock 72 43 3 standing_sign
setblock 45 43 10 chest

# --- 第2室->第3室の通路の守衛2体 (序-3 の対象) ---
summon husk "通路の守衛" 66 43 6
summon husk "通路の守衛" 66 43 11

# --- 塔 (地上部): 土台・壁・屋根・内部 ---
fill 43 60 3 53 63 13 stone
fill 45 63 5 51 63 11 stone_bricks
fill 44 64 4 52 76 4 stone_bricks
fill 44 64 12 52 76 12 stone_bricks
fill 44 64 4 44 76 12 stone_bricks
fill 52 64 4 52 76 12 stone_bricks
fill 45 64 5 51 76 11 air
fill 44 77 4 52 77 12 stone_bricks
# 塔の体裁 (2026-12-30): 屋根の縁に胸壁を回し、入口 (西面) の前に柱と小屋根のポーチを付ける。
# 柱は西面の両端 (z=4 / z=12) に立てる。入口の動線 (43,8)、試練の碑 (43,11)、
# 結末Aの配置 (43,64,6 / 43,64,10) のどれとも重ならないこと
fill 44 78 4 52 78 4 stone_bricks
fill 44 78 12 52 78 12 stone_bricks
fill 44 78 4 44 78 12 stone_bricks
fill 52 78 4 52 78 12 stone_bricks
fill 43 64 4 43 66 4 stone_bricks
fill 43 64 12 43 66 12 stone_bricks
fill 43 67 4 43 67 12 spruce_slab
setblock 43 66 4 lantern

# --- 階段 (入口 -> 地下): 南壁沿いの折り返し。段の上3マスは空ける ---
# (上2マスだけでは足りない。理由は末尾の「段の遷移頭上」の注記を参照)
setblock 45 63 5 stone_bricks
setblock 45 64 5 air
setblock 45 65 5 air
setblock 46 62 5 stone_bricks
setblock 46 63 5 air
setblock 46 64 5 air
setblock 47 61 5 stone_bricks
setblock 47 62 5 air
setblock 47 63 5 air
setblock 48 60 5 stone_bricks
setblock 48 61 5 air
setblock 48 62 5 air
setblock 49 59 5 stone_bricks
setblock 49 60 5 air
setblock 49 61 5 air
setblock 50 58 5 stone_bricks
setblock 50 59 5 air
setblock 50 60 5 air
setblock 50 57 6 stone_bricks
setblock 50 58 6 air
setblock 50 59 6 air
setblock 50 56 7 stone_bricks
setblock 50 57 7 air
setblock 50 58 7 air
setblock 50 55 8 stone_bricks
setblock 50 56 8 air
setblock 50 57 8 air
setblock 50 54 9 stone_bricks
setblock 50 55 9 air
setblock 50 56 9 air
setblock 50 53 10 stone_bricks
setblock 50 54 10 air
setblock 50 55 10 air
setblock 50 52 11 stone_bricks
setblock 50 53 11 air
setblock 50 54 11 air
setblock 49 51 11 stone_bricks
setblock 49 52 11 air
setblock 49 53 11 air
setblock 48 50 11 stone_bricks
setblock 48 51 11 air
setblock 48 52 11 air
setblock 47 49 11 stone_bricks
setblock 47 50 11 air
setblock 47 51 11 air
setblock 46 48 11 stone_bricks
setblock 46 49 11 air
setblock 46 50 11 air
setblock 46 47 11 stone_bricks
setblock 46 48 11 air
setblock 46 49 11 air
# 階段の落ち口 (第1室の床): 落下を水で受ける
setblock 46 42 11 water

# --- 帰り道 (建築レビュー F1 の是正): 最終段の下の柱を床まで伸ばし、
# その西面に梯子を付けて、第1室から塔へ上って戻れるようにする。
# 柱 (46,43..46,11) の西面 (x=45) に梯子を y43..48 の6段。
# 梯子の足元 (45,42,11) も水にして、最終段から西へ落ちても受けられるようにする。
# あわせて2点を是正する:
#  (1) 階段の生成順の都合で、最終段の1つ上 (46,48,11) が次の段の頭抜きで
#      air に上書きされ、段が1つ欠けて上りが2段差になっていた。段を戻す。
#  (2) 梯子の最上段 (45,48,11) の頭上 (45,49,11) は岩盤シェルの石が
#      残っているため、頭が抜けるよう air にする ---
# 【2026-12-30 実測是正】梯子の facing_direction と頭抜き:
#  facing_direction=5 は支持体として西 (44,y,11) を要求する。設計の柱は
#  東 (46,y,11) で西は第1室の空気のため、5 で置いた梯子は無支持になり、
#  チャンクが tick し始めた時点で y43..47 が剥がれ落ちた (生成直後の監査は
#  tick 前の保存データを読んで合格になっていた)。支持体=東の柱には
#  facing_direction=4 を使うこと (検証用BDSで持続を実測済み)。
#  頭抜きは足元 (45,49,11) だけでなく頭 (45,50,11) も空けること。y50 が
#  天然石のままだと、最終段からシャフトへ入る動きが頭で塞がれる。
setblock 46 48 11 stone_bricks
setblock 45 49 11 air
setblock 45 50 11 air
fill 46 43 11 46 46 11 stone_bricks
setblock 45 42 11 water
setblock 45 43 11 ladder ["facing_direction"=4]
setblock 45 44 11 ladder ["facing_direction"=4]
setblock 45 45 11 ladder ["facing_direction"=4]
setblock 45 46 11 ladder ["facing_direction"=4]
setblock 45 47 11 ladder ["facing_direction"=4]
setblock 45 48 11 ladder ["facing_direction"=4]

# --- 段の遷移頭上 (2026-12-30 実測是正3): 全ての段の y+3 も空ける。
# プレイヤーは身長1.8。1段下りる遷移の間、体は上の段の高さのまま隣の
# 列へ入るため、頭は入る列の y+3 のセルを掃く。段の上2マスしか空けて
# いないと (48,63,5) の石が頭に当たって物理的に降りられない (本番の
# 実ブロック全量ダンプで確定。本人報告3回目)。上りのジャンプでも
# 各段の y+3 が頭上の必要量になる。自己修復 repairTowerShaft と監査
# auditTowerStairs も同じ標準 (全段 y+1/y+2/y+3) で揃えてある ---
setblock 45 66 5 air
setblock 46 65 5 air
setblock 47 64 5 air
setblock 48 63 5 air
setblock 49 62 5 air
setblock 50 61 5 air
setblock 50 60 6 air
setblock 50 59 7 air
setblock 50 58 8 air
setblock 50 57 9 air
setblock 50 56 10 air
setblock 50 55 11 air
setblock 49 54 11 air
setblock 48 53 11 air
setblock 47 52 11 air
setblock 46 51 11 air

# --- 封印 (入口西面 x=44, z=8) ---
setblock 44 64 8 obsidian
setblock 44 65 8 obsidian

tellraw @a {"rawtext":[{"text":"[自律都市 v3] 塔と地下3室の配置が終わりました。封印は黒曜石で閉じられています。"}]}

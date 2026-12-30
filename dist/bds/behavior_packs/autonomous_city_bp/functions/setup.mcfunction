# 自律都市プロトタイプ v1 初期配置
# 前提: 原点付近で実行する。地形が何であれ、敷地全体 (塔・水門を含む x=-18..59) を
# 整地して地表を y=63 にそろえ、建物は y=64 から建てる。
# 実行: /function setup (チート有効化が必要)
#
# 【fill の体積上限】統合版の fill は 1 回で 32,768 ブロックまで。
# 上限を超えた fill はエラーも出さずに無言で失敗し、構造物だけが地形の中に
# 残る (2026-12-29 の「街がメサの山に埋まった」事故の根本原因)。
# 大きな fill は必ず体積 (= x幅 × y高さ × z奥行) を計算し、上限以下に分割して書くこと。
#
# 【住宅の設計 (2026-12-30 作り替え)】寸法と参照座標 (扉・ベッド・職場ブロック・
# 住民の持ち場) は従来どおりに保ち、形だけを作り替えた。共通文法: 床の周囲 1 列は
# 石材の基礎、壁の四隅は柱、屋根は切妻 (勾配は full block の段、軒はハーフブロック
# で 1 マス出し、棟の両端に柱材の梁端)、窓はガラス板。素材と付属物は住民の仕事が
# 外観に出るよう家ごとに変える。住宅セクションは tools/gen_houses.py で生成した
# (仕様を変えるときは生成器側を直して再生成すること)。

# --- 再実行時の住民退避 (2026-12-31 事故対策。最初の fill より前に置く) ---
# 稼働中ワールドでこの関数を直接再実行しても、壁・扉の再配置が住民の頭位置へ
# 及んで窒息させないよう、全住民を広場へ先に寄せる。
# script 経由 (/scriptevent autocity:setup) では script 側が先に就寝を解いて
# 広場の持ち場へ分散退避させる (下の名前別の tp は同じ持ち場へ寄せ直す)。
# 【分散させる理由】1セルに全員を重ねると、再開後の押し合いで掲示板の柵
# (上に笠のハーフブロックがある) へ押し上げられた住民が窒息した
# (2026-12-31 navtest 検証で実測)。まず全員を到着点へ集め (名前のない
# 住民の取りこぼし防止)、続けて名前別に広場の持ち場 (scripts/main.js の
# PLAZA_SPOTS と同じ並び) へ分散させる。
# 新規ワールドでは住民がまだいないため無動作になる。
tp @e[type=autocity:resident] 8 64 17
tp @e[type=autocity:resident,name="アオイ"] 5 64 5
tp @e[type=autocity:resident,name="テツヤ"] 11 64 5
tp @e[type=autocity:resident,name="シオリ"] 5 64 11
tp @e[type=autocity:resident,name="カイト"] 11 64 11
tp @e[type=autocity:resident,name="メグ"] 8 64 3
tp @e[type=autocity:resident,name="ソウタ"] 8 64 13
tp @e[type=autocity:resident,name="リツ"] 3 64 8
tp @e[type=autocity:resident,name="ダイチ"] 13 64 8

# --- 整地: 空を抜き、地面を草ブロックにそろえる ---
# 空抜き (y64..110) は x 方向に分割する (幅12の帯は各 31,020 <= 32,768、末尾の帯は 15,510)。
# 上限 y110 は一帯の自然地形 (メサ) の上面 (実測 y97 以下) より高く取る。
fill -18 64 -18 -7 110 36 air
# 創造の依頼の保管樽 (3,64,16) だけは再セットアップで消さないよう、
# この帯だけ z と y で切り分けて空抜きし、当該セルを外す (§14)
fill -6 64 -18 5 110 15 air
fill -6 64 16 2 110 16 air
fill 4 64 16 5 110 16 air
fill 3 65 16 3 110 16 air
fill -6 64 17 5 110 36 air
fill 6 64 -18 17 110 36 air
fill 18 64 -18 29 110 36 air
fill 30 64 -18 41 110 36 air
fill 42 64 -18 53 110 36 air
fill 54 64 -18 59 110 36 air
fill -18 60 -18 59 63 36 grass_block
fill -18 59 -18 59 59 36 dirt

# --- 広場 (鐘・井戸・掲示板) ---
fill 2 63 2 14 63 14 stone_bricks
# F14: 鐘・掲示板・到着点のある南側 (z15..19) まで舗装を伸ばし、広場を 1 面にする
fill 2 63 15 14 63 19 stone_bricks
# 井戸: 石の輪 + 水 + 柱と屋根 (中心 8,8 / 水面 y=63, 飲み口 y=64)
# 屋根はトウヒ板に替え、柱から 1 マス張り出させる
fill 6 64 6 10 64 10 cobblestone
fill 7 64 7 9 64 9 air
setblock 8 63 8 water
setblock 6 65 6 oak_fence
setblock 10 65 6 oak_fence
setblock 6 65 10 oak_fence
setblock 10 65 10 oak_fence
fill 5 66 5 11 66 11 spruce_planks
# 鐘: 広場南の台の上 (街の中心の合図)。土台は石レンガ (柵の上だと統合版では鐘が外れて落ちる)
setblock 8 64 15 stone_bricks
setblock 8 65 15 bell
# 掲示板: 脚 3 本 (中央にも脚を入れ、看板が下のブロックに載る形にする。F6) + 板の笠
setblock 3 64 15 oak_fence
setblock 4 64 15 oak_fence
setblock 5 64 15 oak_fence
setblock 3 65 15 oak_fence
setblock 5 65 15 oak_fence
setblock 4 65 15 standing_sign
fill 3 66 15 5 66 15 spruce_slab
# 創造の依頼: 台帳看板・納入箱・保管樽 (空きブロックのみ配置。§14)
function setup_creation
# 交易台の敷石 (F22: 樽と箱は script が y64 に並べる。その下を石レンガにする)
setblock 18 63 15 stone_bricks
setblock 19 63 15 stone_bricks

# --- 家8軒 (7x6。設計文法は冒頭の注記、生成は tools/gen_houses.py) ---
# 家1: 農民アオイ (角 -14,-14)
fill -14 64 -14 -8 64 -9 oak_planks
fill -14 64 -14 -8 64 -14 stone_bricks
fill -14 64 -9 -8 64 -9 stone_bricks
fill -14 64 -14 -14 64 -9 stone_bricks
fill -8 64 -14 -8 64 -9 stone_bricks
fill -14 65 -14 -8 67 -14 oak_planks
fill -14 65 -9 -8 67 -9 oak_planks
fill -14 65 -14 -14 67 -9 oak_planks
fill -8 65 -14 -8 67 -9 oak_planks
fill -14 65 -14 -14 67 -14 oak_log
fill -14 65 -9 -14 67 -9 oak_log
fill -8 65 -14 -8 67 -14 oak_log
fill -8 65 -9 -8 67 -9 oak_log
setblock -14 66 -12 glass_pane
setblock -14 66 -11 glass_pane
setblock -8 66 -12 glass_pane
setblock -8 66 -11 glass_pane
setblock -13 66 -9 glass_pane
setblock -9 66 -9 glass_pane
setblock -12 66 -14 glass_pane
setblock -10 66 -14 glass_pane
fill -15 68 -14 -7 68 -14 spruce_planks
fill -15 68 -9 -7 68 -9 spruce_planks
fill -15 69 -13 -7 69 -13 spruce_planks
fill -15 69 -10 -7 69 -10 spruce_planks
fill -15 70 -12 -7 70 -12 spruce_planks
fill -15 70 -11 -7 70 -11 spruce_planks
fill -15 68 -15 -7 68 -15 spruce_slab
fill -15 68 -8 -7 68 -8 spruce_slab
fill -14 68 -13 -14 68 -10 oak_planks
fill -14 69 -12 -14 69 -11 oak_planks
fill -8 68 -13 -8 68 -10 oak_planks
fill -8 69 -12 -8 69 -11 oak_planks
setblock -15 71 -12 oak_log
setblock -7 71 -12 oak_log
setblock -11 65 -9 air
setblock -11 66 -9 air
setblock -11 65 -9 wooden_door
setblock -13 65 -12 bed
setblock -11 65 -13 composter
setblock -9 65 -10 lantern
# 玄関の庇 (柱2本 + ハーフブロックの小屋根) と、外の堆肥箱
fill -13 64 -8 -13 66 -8 oak_fence
fill -9 64 -8 -9 66 -8 oak_fence
fill -13 67 -8 -9 67 -8 spruce_slab
setblock -15 64 -11 composter

# 家2: 鍛冶屋テツヤ (角 -4,-14)
fill -4 64 -14 2 64 -9 oak_planks
fill -4 64 -14 2 64 -14 stone_bricks
fill -4 64 -9 2 64 -9 stone_bricks
fill -4 64 -14 -4 64 -9 stone_bricks
fill 2 64 -14 2 64 -9 stone_bricks
fill -4 65 -14 2 67 -14 stone_bricks
fill -4 65 -9 2 67 -9 stone_bricks
fill -4 65 -14 -4 67 -9 stone_bricks
fill 2 65 -14 2 67 -9 stone_bricks
# 火元まわりは石の土間にする (建築レビュー F9)。溶鉱炉の下と周囲 4 マス
setblock -2 64 -13 stone_bricks
setblock -1 64 -13 stone_bricks
setblock 0 64 -13 stone_bricks
setblock -1 64 -12 stone_bricks
fill -4 65 -14 -4 67 -14 cobblestone
fill -4 65 -9 -4 67 -9 cobblestone
fill 2 65 -14 2 67 -14 cobblestone
fill 2 65 -9 2 67 -9 cobblestone
setblock -4 66 -12 glass_pane
setblock 2 66 -12 glass_pane
setblock -3 66 -9 glass_pane
setblock 1 66 -9 glass_pane
fill -5 68 -14 3 68 -14 stone_bricks
fill -5 68 -9 3 68 -9 stone_bricks
fill -5 69 -13 3 69 -13 stone_bricks
fill -5 69 -10 3 69 -10 stone_bricks
fill -5 70 -12 3 70 -12 stone_bricks
fill -5 70 -11 3 70 -11 stone_bricks
fill -5 68 -15 3 68 -15 stone_brick_slab
fill -5 68 -8 3 68 -8 stone_brick_slab
fill -4 68 -13 -4 68 -10 stone_bricks
fill -4 69 -12 -4 69 -11 stone_bricks
fill 2 68 -13 2 68 -10 stone_bricks
fill 2 69 -12 2 69 -11 stone_bricks
setblock -5 71 -12 cobblestone
setblock 3 71 -12 cobblestone
setblock -1 65 -9 air
setblock -1 66 -9 air
setblock -1 65 -9 wooden_door
setblock -3 65 -12 bed
setblock -1 65 -13 blast_furnace
setblock 1 65 -10 lantern
# 煙突 (屋根を貫いて立ち上げ、焚き火で煙を出す) と、外の金床
fill -1 68 -13 -1 72 -13 stone_bricks
setblock -1 73 -13 campfire
setblock 0 64 -8 anvil

# 家3: 司書シオリ (角 6,-14)
fill 6 64 -14 12 64 -9 oak_planks
fill 6 64 -14 12 64 -14 stone_bricks
fill 6 64 -9 12 64 -9 stone_bricks
fill 6 64 -14 6 64 -9 stone_bricks
fill 12 64 -14 12 64 -9 stone_bricks
fill 6 65 -14 12 67 -14 oak_planks
fill 6 65 -9 12 67 -9 oak_planks
fill 6 65 -14 6 67 -9 oak_planks
fill 12 65 -14 12 67 -9 oak_planks
fill 6 65 -14 6 67 -14 spruce_log
fill 6 65 -9 6 67 -9 spruce_log
fill 12 65 -14 12 67 -14 spruce_log
fill 12 65 -9 12 67 -9 spruce_log
setblock 6 65 -12 glass_pane
setblock 6 66 -12 glass_pane
setblock 6 65 -11 glass_pane
setblock 6 66 -11 glass_pane
setblock 12 65 -12 glass_pane
setblock 12 66 -12 glass_pane
setblock 12 65 -11 glass_pane
setblock 12 66 -11 glass_pane
setblock 7 65 -9 glass_pane
setblock 7 66 -9 glass_pane
setblock 11 65 -9 glass_pane
setblock 11 66 -9 glass_pane
setblock 8 66 -14 glass_pane
setblock 10 66 -14 glass_pane
fill 5 68 -14 13 68 -14 spruce_planks
fill 5 68 -9 13 68 -9 spruce_planks
fill 5 69 -13 13 69 -13 spruce_planks
fill 5 69 -10 13 69 -10 spruce_planks
fill 5 70 -12 13 70 -12 spruce_planks
fill 5 70 -11 13 70 -11 spruce_planks
fill 5 68 -15 13 68 -15 spruce_slab
fill 5 68 -8 13 68 -8 spruce_slab
fill 6 68 -13 6 68 -10 oak_planks
fill 6 69 -12 6 69 -11 oak_planks
fill 12 68 -13 12 68 -10 oak_planks
fill 12 69 -12 12 69 -11 oak_planks
setblock 5 71 -12 spruce_log
setblock 13 71 -12 spruce_log
setblock 9 65 -9 air
setblock 9 66 -9 air
setblock 9 65 -9 wooden_door
setblock 7 65 -12 bed
setblock 9 65 -13 lectern
setblock 11 65 -10 lantern
# 図書室: 背面の壁際に本棚を並べ、古記録の看板 (script が文面を書く) を置く
# 注意: (7,65,-13) はベッドの足側セルのため本棚を置かない (足側が上書きされ片割れになる。2026-12-31 実測)
setblock 8 65 -13 bookshelf
setblock 11 65 -13 bookshelf
setblock 7 66 -13 bookshelf
setblock 8 66 -13 bookshelf
setblock 11 66 -13 bookshelf
setblock 10 65 -13 standing_sign

# 家4: 漁師カイト (角 16,-14)
fill 16 64 -14 22 64 -9 oak_planks
fill 16 64 -14 22 64 -14 stone_bricks
fill 16 64 -9 22 64 -9 stone_bricks
fill 16 64 -14 16 64 -9 stone_bricks
fill 22 64 -14 22 64 -9 stone_bricks
fill 16 65 -14 22 67 -14 oak_planks
fill 16 65 -9 22 67 -9 oak_planks
fill 16 65 -14 16 67 -9 oak_planks
fill 22 65 -14 22 67 -9 oak_planks
# 正面と背面の壁の最上段だけトウヒ板の帯にする
fill 16 67 -14 22 67 -14 spruce_planks
fill 16 67 -9 22 67 -9 spruce_planks
fill 16 65 -14 16 67 -14 oak_log
fill 16 65 -9 16 67 -9 oak_log
fill 22 65 -14 22 67 -14 oak_log
fill 22 65 -9 22 67 -9 oak_log
setblock 16 66 -12 glass_pane
setblock 16 66 -11 glass_pane
setblock 22 66 -12 glass_pane
setblock 22 66 -11 glass_pane
setblock 17 66 -9 glass_pane
setblock 21 66 -9 glass_pane
setblock 18 66 -14 glass_pane
setblock 20 66 -14 glass_pane
fill 15 68 -14 23 68 -14 oak_planks
fill 15 68 -9 23 68 -9 oak_planks
fill 15 69 -13 23 69 -13 oak_planks
fill 15 69 -10 23 69 -10 oak_planks
fill 15 70 -12 23 70 -12 oak_planks
fill 15 70 -11 23 70 -11 oak_planks
fill 15 68 -15 23 68 -15 oak_slab
fill 15 68 -8 23 68 -8 oak_slab
fill 16 68 -13 16 68 -10 oak_planks
fill 16 69 -12 16 69 -11 oak_planks
fill 22 68 -13 22 68 -10 oak_planks
fill 22 69 -12 22 69 -11 oak_planks
setblock 15 71 -12 oak_log
setblock 23 71 -12 oak_log
setblock 19 65 -9 air
setblock 19 66 -9 air
setblock 19 65 -9 wooden_door
setblock 17 65 -12 bed
setblock 19 65 -13 barrel
setblock 21 65 -10 lantern
# 玄関前のデッキ (段と同じ高さのハーフブロック) と水の大釜
setblock 18 64 -8 oak_slab
setblock 20 64 -8 oak_slab
setblock 17 64 -8 cauldron

# 家5: 羊飼いメグ (角 -14,20)
fill -14 64 20 -8 64 25 oak_planks
fill -14 64 20 -8 64 20 stone_bricks
fill -14 64 25 -8 64 25 stone_bricks
fill -14 64 20 -14 64 25 stone_bricks
fill -8 64 20 -8 64 25 stone_bricks
fill -14 65 20 -8 67 20 oak_planks
fill -14 65 25 -8 67 25 oak_planks
fill -14 65 20 -14 67 25 oak_planks
fill -8 65 20 -8 67 25 oak_planks
# 壁の最上段は 4 面ともトウヒ板の帯にする
fill -14 67 20 -8 67 20 spruce_planks
fill -14 67 25 -8 67 25 spruce_planks
fill -14 67 20 -14 67 25 spruce_planks
fill -8 67 20 -8 67 25 spruce_planks
fill -14 65 20 -14 67 20 oak_log
fill -14 65 25 -14 67 25 oak_log
fill -8 65 20 -8 67 20 oak_log
fill -8 65 25 -8 67 25 oak_log
setblock -14 66 22 glass_pane
setblock -14 66 23 glass_pane
setblock -8 66 22 glass_pane
setblock -8 66 23 glass_pane
setblock -13 66 20 glass_pane
setblock -9 66 20 glass_pane
setblock -12 66 25 glass_pane
setblock -10 66 25 glass_pane
fill -15 68 20 -7 68 20 oak_planks
fill -15 68 25 -7 68 25 oak_planks
fill -15 69 21 -7 69 21 oak_planks
fill -15 69 24 -7 69 24 oak_planks
fill -15 70 22 -7 70 22 oak_planks
fill -15 70 23 -7 70 23 oak_planks
fill -15 68 19 -7 68 19 oak_slab
fill -15 68 26 -7 68 26 oak_slab
fill -14 68 21 -14 68 24 oak_planks
fill -14 69 22 -14 69 23 oak_planks
fill -8 68 21 -8 68 24 oak_planks
fill -8 69 22 -8 69 23 oak_planks
setblock -15 71 22 oak_log
setblock -7 71 22 oak_log
setblock -11 65 20 air
setblock -11 66 20 air
setblock -11 65 20 wooden_door
setblock -13 65 22 bed
setblock -11 65 24 loom
setblock -9 65 21 lantern
# 家畜小屋に面した玄関の庇と、壁際の干し草
fill -13 64 19 -13 66 19 oak_fence
fill -9 64 19 -9 66 19 oak_fence
fill -13 67 19 -9 67 19 spruce_slab
setblock -15 64 21 hay_block
setblock -15 64 23 hay_block

# 家6: 聖職者ソウタ (角 -4,20)
fill -4 64 20 2 64 25 oak_planks
fill -4 64 20 2 64 20 stone_bricks
fill -4 64 25 2 64 25 stone_bricks
fill -4 64 20 -4 64 25 stone_bricks
fill 2 64 20 2 64 25 stone_bricks
fill -4 65 20 2 68 20 birch_planks
fill -4 65 25 2 68 25 birch_planks
fill -4 65 20 -4 68 25 birch_planks
fill 2 65 20 2 68 25 birch_planks
fill -4 65 20 -4 68 20 oak_log
fill -4 65 25 -4 68 25 oak_log
fill 2 65 20 2 68 20 oak_log
fill 2 65 25 2 68 25 oak_log
setblock -3 66 20 glass_pane
setblock -3 67 20 glass_pane
setblock 1 66 20 glass_pane
setblock 1 67 20 glass_pane
setblock -4 66 22 glass_pane
setblock -4 67 22 glass_pane
setblock 2 66 22 glass_pane
setblock 2 67 22 glass_pane
setblock -2 67 25 glass_pane
setblock 0 67 25 glass_pane
fill -5 69 20 3 69 20 spruce_planks
fill -5 69 25 3 69 25 spruce_planks
fill -5 70 21 3 70 21 spruce_planks
fill -5 70 24 3 70 24 spruce_planks
fill -5 71 22 3 71 22 spruce_planks
fill -5 71 23 3 71 23 spruce_planks
fill -5 69 19 3 69 19 spruce_slab
fill -5 69 26 3 69 26 spruce_slab
fill -4 69 21 -4 69 24 birch_planks
fill -4 70 22 -4 70 23 birch_planks
fill 2 69 21 2 69 24 birch_planks
fill 2 70 22 2 70 23 birch_planks
setblock -5 72 22 oak_log
setblock 3 72 22 oak_log
setblock -1 65 20 air
setblock -1 66 20 air
setblock -1 65 20 wooden_door
setblock -3 65 22 bed
setblock -1 65 24 brewing_stand
setblock 1 65 21 lantern
# 扉の上にグロウストーンの灯り (礼拝堂の印)
setblock -1 68 20 glowstone

# 家7: 製図家リツ (角 6,20)
fill 6 64 20 12 64 25 oak_planks
fill 6 64 20 12 64 20 stone_bricks
fill 6 64 25 12 64 25 stone_bricks
fill 6 64 20 6 64 25 stone_bricks
fill 12 64 20 12 64 25 stone_bricks
fill 6 65 20 12 67 20 oak_planks
fill 6 65 25 12 67 25 oak_planks
fill 6 65 20 6 67 25 oak_planks
fill 12 65 20 12 67 25 oak_planks
fill 6 65 20 6 67 20 spruce_log
fill 6 65 25 6 67 25 spruce_log
fill 12 65 20 12 67 20 spruce_log
fill 12 65 25 12 67 25 spruce_log
setblock 6 66 22 glass_pane
setblock 6 66 23 glass_pane
setblock 12 66 22 glass_pane
setblock 12 66 23 glass_pane
setblock 7 66 20 glass_pane
setblock 11 66 20 glass_pane
setblock 8 66 25 glass_pane
setblock 10 66 25 glass_pane
fill 5 68 20 13 68 20 spruce_planks
fill 5 68 25 13 68 25 spruce_planks
fill 5 69 21 13 69 21 spruce_planks
fill 5 69 24 13 69 24 spruce_planks
fill 5 70 22 13 70 22 spruce_planks
fill 5 70 23 13 70 23 spruce_planks
fill 5 68 19 13 68 19 spruce_slab
fill 5 68 26 13 68 26 spruce_slab
fill 6 68 21 6 68 24 oak_planks
fill 6 69 22 6 69 23 oak_planks
fill 12 68 21 12 68 24 oak_planks
fill 12 69 22 12 69 23 oak_planks
setblock 5 71 22 spruce_log
setblock 13 71 22 spruce_log
setblock 9 65 20 air
setblock 9 66 20 air
setblock 9 65 20 wooden_door
setblock 7 65 22 bed
setblock 9 65 24 cartography_table
setblock 11 65 21 lantern
# 屋根の正面側の勾配に天窓 (ガラス) を 2 枚入れる
setblock 8 69 21 glass
setblock 10 69 21 glass
# 正面の縁側: 両端の柱とハーフブロックの屋根
fill 6 64 19 6 66 19 oak_fence
fill 12 64 19 12 66 19 oak_fence
fill 6 67 19 12 67 19 spruce_slab

# 家8: 石工ダイチ (角 16,20)
fill 16 64 20 22 64 25 oak_planks
fill 16 64 20 22 64 20 cobblestone
fill 16 64 25 22 64 25 cobblestone
fill 16 64 20 16 64 25 cobblestone
fill 22 64 20 22 64 25 cobblestone
fill 16 65 20 22 67 20 oak_planks
fill 16 65 25 22 67 25 oak_planks
fill 16 65 20 16 67 25 oak_planks
fill 22 65 20 22 67 25 oak_planks
# 壁の最下段は 4 面とも丸石の帯にする (石工の家の構え)
fill 16 65 20 22 65 20 cobblestone
fill 16 65 25 22 65 25 cobblestone
fill 16 65 20 16 65 25 cobblestone
fill 22 65 20 22 65 25 cobblestone
fill 16 65 20 16 67 20 stone_bricks
fill 16 65 25 16 67 25 stone_bricks
fill 22 65 20 22 67 20 stone_bricks
fill 22 65 25 22 67 25 stone_bricks
setblock 16 66 22 glass_pane
setblock 16 66 23 glass_pane
setblock 22 66 22 glass_pane
setblock 22 66 23 glass_pane
setblock 17 66 20 glass_pane
setblock 21 66 20 glass_pane
setblock 18 66 25 glass_pane
setblock 20 66 25 glass_pane
fill 15 68 20 23 68 20 spruce_planks
fill 15 68 25 23 68 25 spruce_planks
fill 15 69 21 23 69 21 spruce_planks
fill 15 69 24 23 69 24 spruce_planks
fill 15 70 22 23 70 22 spruce_planks
fill 15 70 23 23 70 23 spruce_planks
fill 15 68 19 23 68 19 spruce_slab
fill 15 68 26 23 68 26 spruce_slab
fill 16 68 21 16 68 24 oak_planks
fill 16 69 22 16 69 23 oak_planks
fill 22 68 21 22 68 24 oak_planks
fill 22 69 22 22 69 23 oak_planks
setblock 15 71 22 stone_bricks
setblock 23 71 22 stone_bricks
setblock 19 65 20 air
setblock 19 66 20 air
setblock 19 65 20 wooden_door
setblock 17 65 22 bed
setblock 19 65 24 stonecutter_block
setblock 21 65 21 lantern
# 東の壁際に石材の置き場
setblock 23 64 21 stone
setblock 23 64 22 cobblestone
setblock 23 65 21 stone_bricks

# --- 入口の段 (外の地面 y63 → 床 y64 の 1 段をハーフブロックでつなぐ) ---
setblock -11 64 -8 oak_slab
setblock -1 64 -8 oak_slab
setblock 9 64 -8 oak_slab
setblock 19 64 -8 oak_slab
setblock -11 64 19 oak_slab
setblock -1 64 19 oak_slab
setblock 9 64 19 oak_slab
setblock 19 64 19 oak_slab

# --- 住民の召喚 (不足分だけ。名前と頭脳は scripts/main.js が割り当てる) ---
# 【2026-12-31 事故対策】無条件 summon は、稼働中ワールドでの再実行で住民を
# 二重化させた (頭脳はエンティティ側の記録のため、二重化した体は頭脳なしで
# 残り、センサスの復旧判定も狂わせる)。先に読み込まれている住民の数を
# scoreboard で数え直し、8人に不足する分だけを扉前の並び順に召喚する。
# 数え直しは街のチャンクが読み込まれている前提 (script 経由では tickingarea
# が先に張られる。直接実行する場合も実行者が街にいること)。
scoreboard objectives add autocity_setup dummy
scoreboard players set setup_residents autocity_setup 0
execute as @e[type=autocity:resident] run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident -11 65 -8
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident -1 65 -8
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident 9 65 -8
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident 19 65 -8
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident -11 65 18
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident -1 65 18
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident 9 65 18
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1
execute if score setup_residents autocity_setup matches ..7 run summon autocity:resident 19 65 18
execute if score setup_residents autocity_setup matches ..7 run scoreboard players add setup_residents autocity_setup 1

tellraw @a {"rawtext":[{"text":"[自律都市 v3] 街の初期配置が終わりました。続けて setup_city2 / setup_dungeon / setup_chapter1 を実行してください。住民に近づくと、今の意図と理由が見えます。"}]}

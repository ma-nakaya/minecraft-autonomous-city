// ============================================================
// 自律都市 v3 — 住民の「頭脳」+ 序章「乾く井戸」+ 第1章「芽の止まる種蔵」
// ------------------------------------------------------------
// 設計の正本は story/STORY_BIBLE.md (v2 + 追補) と story/CHAPTER1_DETAIL.md。
// v3 で旧小規模シナリオ版から設計 v2 へ実装し直した差分 (CRITIQUE.md 対応):
//  - H-1: 封印解放ゲートを「伏線2件回収 ∧ 結論Claimが決議級」の複合条件に一元化
//  - H-2: 結論Claim cause_below_tower は初期配布しない。伏線2件の回収時点で
//         「回収に最も関わった住民」を出典として新規生成する
//  - H-4: Belief の低下経路 (反証 / 出典の信用失墜 / 証拠未確認の様子見) を実装
//  - H-5: 出典は「永続する起点 origin」と「直近の伝播経路 sourceChain」を分離保持
//  - M-4: プレイヤーの能動手段 (証拠提示=現場同行 / !tell の既存Claimキーワード対応)
//  - M-5: 解決の確定は2段階 (条件達成 -> 夕方集計で予告 -> 翌朝に確定。取り消し1回)
//  - M-8: 交渉成立時はボス個体を除き、非敵対の守り手 (別個体) を水門に配置する
//  - §3.1: 初遭遇は認可試練 (勝てない戦い)。認め印は全員、刻印は5系統の任意報酬。
//         番人は学習し、閾値変更は翌朝から有効 + 試練の碑に掲示する
// 実機未検証の前提 (CRITIQUE §5.4) と代替:
//  - 試練中のダメージ無効化は entityHurt 依存にせず、HP の毎秒ポーリングで
//    30% クランプする方式にした (実ダメージが通るので打撃系統の累積も数えられる)
//  - メインハンド判定は inventory コンポーネント経由。取れない版では「空手扱い」に
//    倒さず、静対系統は成立させない側 (安全側) に倒す
//  - 看板への動的書込 (試練の碑) は Sign コンポーネント経由。効かない版では
//    近接時のチャット提示が代替として常時併走する
//  - 封印ブロックは bedrock ではなく obsidian (生存で入手・再設置できるため)
// ============================================================
import { world, system, ItemStack, GameMode } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { http, HttpRequest, HttpRequestMethod } from "@minecraft/server-net";

// ---------- 定数: 住民8人の初期データ ----------
// H-2: cause_below_tower は初期 belief に入れない (伏線回収で生成される)
// pace: 歩行速度の個人差 (BP の autocity:set_pace_* イベントで movement を切り替える)
// needsRate: needs (空腹・疲労・社交) の増え方の個人差 (倍率)
// desire: §4.3 の「お金のかかる欲求」。prep は準備の行動 (意図の文)、dest は行き先。
//   欲求の実行 (旅行等の不在) は未実装 (NPC_AI_DESIGN §6)。ここでは準備の進行まで
const RESIDENTS = [
  { name: "アオイ", job: "農民",   interests: { water: 0.9, food: 0.8, trade: 0.3, safety: 0.5 }, initialBeliefs: { well_water_low: 0.75 },
    pace: "normal", needsRate: { hunger: 1.1, fatigue: 1.0, social: 1.1 },
    desire: { text: "子供たちを連れて、川下ミナセの親戚の家へ家族旅行に行く", prep: "家族旅行のために、旅の食料を少しずつ蓄える", dest: "home" } },
  { name: "テツヤ", job: "鍛冶屋", interests: { water: 0.4, food: 0.4, trade: 0.8, safety: 0.6 }, initialBeliefs: { well_water_low: 0.30, well_wall_crack: 0.40 },
    pace: "brisk", needsRate: { hunger: 1.2, fatigue: 1.1, social: 0.8 },
    desire: { text: "街の外に住む親の家の屋根を、自分の手で直しに行く", prep: "親の家の屋根材の費用を、仕送りを続けながら貯める", dest: "work" } },
  { name: "シオリ", job: "司書",   interests: { water: 0.3, food: 0.3, trade: 0.4, safety: 0.4 }, initialBeliefs: { well_water_low: 0.20, tower_seals_water: 0.80 },
    pace: "slow", needsRate: { hunger: 0.9, fatigue: 0.9, social: 0.7 },
    desire: { text: "遠くの都の大きな図書館へ、本を見て買う旅行に行く", prep: "図書館への旅のために、本代と旅費を貯める", dest: "home" } },
  { name: "カイト", job: "漁師",   interests: { water: 1.0, food: 0.6, trade: 0.4, safety: 0.5 }, initialBeliefs: { well_water_low: 0.85, sound_below_well: 0.85 },
    pace: "brisk", needsRate: { hunger: 1.2, fatigue: 1.0, social: 1.0 },
    desire: { text: "子供が育つ前に、古くなった舟を安全な新しい舟に買い替える", prep: "新しい舟の代金を、漁の稼ぎから少しずつ貯める", dest: "work" } },
  { name: "メグ",   job: "羊飼い", interests: { water: 0.6, food: 0.7, trade: 0.5, safety: 0.5 }, initialBeliefs: { well_water_low: 0.45, animals_avoid_tower: 0.80 },
    pace: "slow", needsRate: { hunger: 1.0, fatigue: 1.1, social: 1.2 },
    desire: { text: "祖母を、温泉のある隣町へ連れて行ってやる", prep: "祖母との温泉旅行のために、旅費と留守中の家畜の世話代を貯める", dest: "home" } },
  { name: "ソウタ", job: "聖職者", interests: { water: 0.5, food: 0.4, trade: 0.2, safety: 0.9 }, initialBeliefs: { well_water_low: 0.50, tower_seals_water: 0.40 },
    pace: "normal", needsRate: { hunger: 0.9, fatigue: 0.9, social: 1.1 },
    desire: { text: "旅に出た子供に会いに行く", prep: "子供に会いに行くために、行き先を探す費用と旅費を貯める", dest: "home" } },
  { name: "リツ",   job: "製図家", interests: { water: 0.3, food: 0.3, trade: 0.6, safety: 0.4 }, initialBeliefs: { well_water_low: 0.10 },
    pace: "normal", needsRate: { hunger: 1.0, fatigue: 1.0, social: 0.9 },
    desire: { text: "まだ描けていない土地を歩く遠征旅行に出る", prep: "遠征のために、道具一式と旅費を揃える", dest: "work" } },
  { name: "ダイチ", job: "石工",   interests: { water: 0.5, food: 0.4, trade: 0.6, safety: 0.7 }, initialBeliefs: { well_water_low: 0.35, well_wall_crack: 0.85 },
    pace: "slow", needsRate: { hunger: 1.3, fatigue: 1.2, social: 1.0 },
    desire: { text: "子供が増えて狭くなった家を、石造りに増築する", prep: "家の増築のために、石材を家の脇へ少しずつ積む", dest: "work" } },
];

// ---------- 定数: Claim レジストリ ----------
// keywords: !tell の本文が一致したら「既存Claimへの言及」として扱う (M-4)
// opposes: 反証関係。片方が伸びると他方が下がる (H-4 経路1)
const INITIAL_CLAIMS = {
  well_water_low: {
    text: "井戸の水位が下がっている", topic: "water", origin: "カイト",
    keywords: ["水位", "井戸の水", "水が減"],
  },
  tower_seals_water: {
    text: "塔は昔、水を封じるために建てられた", topic: "water", origin: "シオリ",
    keywords: ["封じる", "封印", "塔は昔"],
  },
  well_wall_crack: {
    text: "井戸の壁に新しい亀裂があり、下から掘られた跡がある", topic: "water", origin: "ダイチ",
    keywords: ["亀裂", "ひび", "掘られた"],
  },
  animals_avoid_tower: {
    text: "家畜たちが塔の方角を避けている", topic: "safety", origin: "メグ",
    keywords: ["家畜", "動物が避", "塔を避"],
  },
  sound_below_well: {
    text: "井戸の底で、水音とは違う音がする", topic: "water", origin: "カイト",
    keywords: ["違う音", "井戸の底", "音がする"],
  },
  // 結論 Claim: dormant (未生成)。伏線2件の回収で origin が決まり生成される (H-2)
  cause_below_tower: {
    text: "井戸が乾く原因は塔の地下にある", topic: "water", origin: null, dormant: true,
    keywords: ["原因は", "地下にある", "塔の地下"],
  },
  // T4 で生成: シオリが口に出すことで交渉の存在が共通認識になる
  seal_was_sluice: {
    text: "古記録によれば、封印はもともと水門だった", topic: "water", origin: "シオリ", dormant: true,
    keywords: ["水門だった", "封印は水門"],
  },
  // 初遭遇の合流で生成 (出典は対峙したプレイヤー)
  lord_not_hostile: {
    text: "主は殺す気がないらしい", topic: "safety", origin: null, dormant: true,
    keywords: ["殺す気がない", "主は殺さない"],
  },
  // 誤伝 (§5.4): 条件がそろったときだけ生成される
  lord_starves_downstream: {
    text: "主は下流を枯らすために水を奪っている", topic: "safety", origin: null, dormant: true, misinfo: true,
    keywords: ["下流を枯らす", "水を奪って"],
    opposes: "lord_protects_downstream",
  },
  // 訂正 Claim: 第3室の事情 (証拠) を根拠に立つ
  lord_protects_downstream: {
    text: "主は下流の人々が渇かぬよう、水を抱えて守っている", topic: "safety", origin: null, dormant: true,
    keywords: ["守っている", "下流のため", "渇かぬよう"],
    opposes: "lord_starves_downstream",
  },
  // 第1章の Claim 群
  sprout_stopped: {
    text: "ミナセでは芽の育ちが止まったり巻き戻ったりしている", topic: "food", origin: "ミナセの農民", dormant: true,
    keywords: ["芽が止ま", "芽の育ち", "巻き戻"],
  },
  minase_distrust: {
    text: "ハルノが水を取り戻した代わりに、ミナセの芽が止まったのではないか", topic: "food", origin: "ミナセの農民", dormant: true,
    keywords: ["ハルノが水を取り", "代わりに芽"],
  },
  share_seed_water: {
    text: "ハルノとミナセで、種と水を分け合おう", topic: "food", origin: "アオイ", dormant: true,
    keywords: ["分け合", "種と水"],
  },
  black_streak_minase: {
    text: "ミナセの田に黒い筋が入っている", topic: "safety", origin: "ミナセの農民", dormant: true,
    keywords: ["黒い筋"],
  },
};

// 伏線 Claim (序章)。回収 = 信者 (強度0.5以上) >=3人 または 手がかり確認
const CLUE_CLAIMS = ["tower_seals_water", "well_wall_crack", "animals_avoid_tower", "sound_below_well"];

// ---------- 座標定数 (functions/*.mcfunction と一致させること) ----------
const WELL = { x: 8, y: 64, z: 8 };
const REPAIR_SPOTS = [
  { x: 5, y: 64, z: 5, type: "minecraft:oak_planks" },
  { x: 6, y: 64, z: 5, type: "minecraft:barrel" },
  { x: 5, y: 64, z: 6, type: "minecraft:scaffolding" },
  { x: 11, y: 64, z: 5, type: "minecraft:standing_sign" },
];
// 塔: 中心 (48, 8)、土台 x44..52 / z4..12。入口は西面 (44, *, 8)
const SEAL_SPOTS = [
  { x: 44, y: 64, z: 8 },
  { x: 44, y: 65, z: 8 },
];
const SEAL_BLOCK = "minecraft:obsidian"; // 再設置できる封印材 (設計の bedrock 相当)
const BOSS_NAME = "水を抱える主";
const BOSS_TYPE = "minecraft:wither_skeleton";
const BOSS_ID = "water_lord";
const BOSS_SPAWN = { x: 75, y: 43, z: 8 };
const ROOM2_POINT = { x: 62, y: 43, z: 8 }; // 押し戻し先 (第2室)
const ROOM3_CLUE_SIGN = { x: 72, y: 43, z: 3 };
const TRIAL_MONUMENT = { x: 43, y: 65, z: 11 }; // 試練の碑 (塔入口の西。入口の正面 (43,8) は動線のため空け、南へずらした)
const CLUE_SIGNS = [
  { claimId: "tower_seals_water", pos: { x: 10, y: 65, z: -13 }, label: "図書室の古記録" },
  { claimId: "well_wall_crack", pos: { x: 11, y: 64, z: 8 }, label: "井戸の壁の亀裂" },
  { claimId: "animals_avoid_tower", pos: { x: -11, y: 64, z: 17 }, label: "家畜小屋の様子" },
  { claimId: "sound_below_well", pos: { x: 5, y: 64, z: 8 }, label: "井戸の底の音" },
];
const SIGN_TEXTS = [
  { pos: { x: 10, y: 65, z: -13 }, text: "古記録\n塔は水を\n封じるために\n建てられた" },
  { pos: { x: 11, y: 64, z: 8 }, text: "井戸の壁に\n新しい亀裂\n下から掘った跡\n— ダイチ" },
  { pos: { x: -11, y: 64, z: 17 }, text: "家畜が塔の方へ\n行きたがらない\n— メグ" },
  { pos: { x: 5, y: 64, z: 8 }, text: "井戸の底で\n水音と違う音\n— カイト" },
  { pos: { x: 72, y: 43, z: 3 }, text: "主は下流の人々が\n渇かぬよう\n水を抱えている\n奪えば下流が枯れる" },
  { pos: { x: 59, y: 43, z: 3 }, text: "貯水室\n仕分けされた水" },
  { pos: { x: 45, y: 43, z: 5 }, text: "乾燥した\n地下水路" },
  { pos: { x: 136, y: 65, z: 76 }, text: "ミナセの田に\n黒い筋が\n入っている" }, // F16 (回収は第3章)
];
// 解決C (修理): 亀裂3箇所 = 石レンガx2 + 鉄格子 (setup_city2 が亀裂の初期状態を置く)
const CRACK_REPAIR_SPOTS = [
  { x: 7, y: 64, z: 6, type: "minecraft:stone_bricks" },
  { x: 8, y: 64, z: 6, type: "minecraft:stone_bricks" },
  { x: 8, y: 65, z: 6, type: "minecraft:iron_bars" },
];
// 解決B (交渉): 約束の箱 (掲示板横)
const PROMISE_CHEST = { x: 6, y: 64, z: 15 };
const FISH_ITEMS = ["minecraft:cod", "minecraft:salmon", "minecraft:tropical_fish", "minecraft:cooked_cod", "minecraft:cooked_salmon"];
const FOOD_ITEMS = ["minecraft:bread", "minecraft:carrot", "minecraft:potato", "minecraft:baked_potato", "minecraft:apple", "minecraft:cooked_beef", "minecraft:cooked_porkchop", "minecraft:cooked_chicken", "minecraft:cooked_mutton", "minecraft:beetroot_soup", "minecraft:pumpkin_pie"];
const PROMISE_NEED = { fish: 4, food: 4 };
const SLUICE_POST = { x: 40, y: 64, z: 8 }; // 水門の守り手の持ち場
const POND_CENTER = { x: 28, y: 63, z: 24 };
const POND_SPOTS = [];
for (let px = 25; px <= 31; px++) for (let pz = 21; pz <= 27; pz++) POND_SPOTS.push({ x: px, y: 63, z: pz });
const POND_INNER = POND_SPOTS.filter((s) => s.x >= 27 && s.x <= 29 && s.z >= 23 && s.z <= 25);
const WELL_WATER_FULL = [
  { x: 8, y: 64, z: 8 }, { x: 7, y: 64, z: 8 }, { x: 9, y: 64, z: 8 }, { x: 8, y: 64, z: 7 }, { x: 8, y: 64, z: 9 },
];
const OUTCOME_A_BLOCKS = [
  { x: 43, y: 64, z: 6, type: "minecraft:cobblestone" },
  { x: 43, y: 64, z: 10, type: "minecraft:cobblestone" },
  { x: 42, y: 64, z: 8, type: "minecraft:stone_bricks" },
  { x: 43, y: 65, z: 8, type: "minecraft:cobblestone" },
  { x: 15, y: 64, z: 17, type: "minecraft:oak_planks" },
  { x: 16, y: 64, z: 17, type: "minecraft:barrel" },
  { x: 15, y: 64, z: 18, type: "minecraft:chest" },
  { x: 16, y: 64, z: 18, type: "minecraft:scaffolding" },
];
const OUTCOME_B_BLOCKS = [
  { x: 39, y: 64, z: 7, type: "minecraft:stone_bricks" },
  { x: 39, y: 64, z: 9, type: "minecraft:stone_bricks" },
  { x: 41, y: 64, z: 7, type: "minecraft:stone_bricks" },
  { x: 41, y: 64, z: 9, type: "minecraft:stone_bricks" },
  { x: 39, y: 65, z: 7, type: "minecraft:stone_bricks" },
  { x: 39, y: 65, z: 9, type: "minecraft:stone_bricks" },
  { x: 41, y: 65, z: 7, type: "minecraft:stone_bricks" },
  { x: 41, y: 65, z: 9, type: "minecraft:stone_bricks" },
  { x: 39, y: 66, z: 8, type: "minecraft:oak_planks" },
  { x: 40, y: 66, z: 8, type: "minecraft:oak_planks" },
  { x: 41, y: 66, z: 8, type: "minecraft:oak_planks" },
  { x: 40, y: 64, z: 8, type: "minecraft:water" },
  { x: 40, y: 65, z: 10, type: "minecraft:lever" },
];
// 謎 (状態判定型, §13.3): 序-1 の溝 / 序-2 の受けマス / 予備素材箱
const GROOVE_SPOTS = [
  { x: 50, y: 42, z: 5 }, { x: 51, y: 42, z: 5 }, { x: 52, y: 42, z: 5 },
];
const PUZZLE2_DOWNSTREAM = { x: 66, y: 43, z: 12 }; // 水があってよい側 (床 y42 の上のセル)
const PUZZLE2_BOSS_SIDE = { x: 66, y: 43, z: 4 };   // 水があってはいけない側
const RESERVE_CHEST = { x: 45, y: 43, z: 10 };      // 序-1 解2 の予備素材箱
// 第1章: ミナセ (中心 140, 80) と種蔵
const MINASE_CENTER = { x: 140, y: 64, z: 80 };
const TURI_NAME = "芽を数える者トゥリ";
const TURI_ID = "sprout_turi";
const TURI_SPAWN = { x: 148, y: 65, z: 88 };
const VAULT_CHESTS = [
  { pos: { x: 146, y: 65, z: 90 }, item: "minecraft:wheat_seeds", key: "wheat", label: "小麦の種" },
  { pos: { x: 148, y: 65, z: 90 }, item: "minecraft:carrot", key: "carrot", label: "ニンジン" },
  { pos: { x: 150, y: 65, z: 90 }, item: "minecraft:potato", key: "potato", label: "ジャガイモ" },
];
const SEED_TALLY = { wheat: 7, carrot: 5, potato: 4 }; // 種蔵の正解数 (数え直しの答え)
const ANCIENT_SEED_CHEST = { x: 148, y: 65, z: 86 };   // 決着後に古種が届く箱
const SKYLIGHT_SPOTS = [ // 1-1 温室の天窓 (屋根 y70)
  { x: 133, y: 70, z: 74 }, { x: 134, y: 70, z: 74 }, { x: 135, y: 70, z: 74 }, { x: 134, y: 70, z: 73 }, { x: 134, y: 70, z: 75 },
];
const SKYLIGHT_COVERS = ["minecraft:glass", "minecraft:glass_pane", "minecraft:oak_leaves", "minecraft:birch_leaves", "minecraft:spruce_leaves", "minecraft:oak_trapdoor", "minecraft:oak_slab", "minecraft:oak_planks"];
const SEEDBED_TRENCHES = [ // 1-2 苗床の給水溝 (A/B に水、C は乾いたまま)
  { key: "A", pos: { x: 132, y: 64, z: 72 } },
  { key: "B", pos: { x: 132, y: 64, z: 74 } },
  { key: "C", pos: { x: 132, y: 64, z: 76 } },
];
const MINASE_FIELDS = [ // 第1章の戦闘解決で一斉に実る田 (代表マス)
  { x: 124, y: 64, z: 70 }, { x: 125, y: 64, z: 70 }, { x: 126, y: 64, z: 70 },
  { x: 124, y: 64, z: 71 }, { x: 125, y: 64, z: 71 }, { x: 126, y: 64, z: 71 },
];
const TRADE_STANDS = [ // 和解後に並ぶ交易の配置
  { x: 18, y: 64, z: 15, type: "minecraft:barrel" },
  { x: 19, y: 64, z: 15, type: "minecraft:chest" },
  { x: 128, y: 64, z: 78, type: "minecraft:barrel" },
  { x: 129, y: 64, z: 78, type: "minecraft:chest" },
];

// ---------- 状態キー ----------
const BRAIN_KEY = "autocity:brain";
const CITY_KEY = "autocity:city";
const CLAIMS_KEY = "autocity:claims";
const ASSIGN_KEY = "autocity:assigned";
const SCENARIO_KEY = "autocity:scenario";
const TRIAL_KEY = "autocity:trial";
const PLAYERS_KEY = "autocity:players";
const INTERVENTION_KEY = "autocity:interventions";
const CITY_BUILT_KEY = "autocity:city_built";
const LIGHTS_KEY = "autocity:lights_v2"; // v2: 建築レビュー F5 の扉前・東の道の照明を追加
const REPAIRS_KEY = "autocity:repairs_v1";
// 到着地点の設計値: 広場の南 (鐘と掲示板のそば)。地表は整地で y=63、足元は y=64 のはず。
// ただしこの値を未実測のまま使ったことで壁の中への窒息事故が起きたため、実際の到着地点は
// 起動時の実測スキャンで決める (下の「到着地点の実測と安全化」)。この値は希望位置にすぎない。
const ARRIVAL_DESIGN_POINT = { x: 8.5, y: 64, z: 17.5 };

// ---------- 小物 ----------
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function round2(v) { return Math.round(v * 100) / 100; }
function absDay() { return Math.floor(world.getAbsoluteTime() / 24000); }
function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; return dx * dx + dy * dy + dz * dz; }

function loadJson(key, fallback) {
  try {
    const raw = world.getDynamicProperty(key);
    if (typeof raw === "string" && raw.length > 0) return JSON.parse(raw);
  } catch (e) { /* fall through */ }
  return fallback;
}
function saveJson(key, value) {
  try { world.setDynamicProperty(key, JSON.stringify(value)); } catch (e) { console.log(`[autocity] save failed ${key}: ${e}`); }
}

function getClaims() {
  const claims = loadJson(CLAIMS_KEY, null);
  if (claims) return claims;
  return JSON.parse(JSON.stringify(INITIAL_CLAIMS));
}
function saveClaims(claims) { saveJson(CLAIMS_KEY, claims); }

// Claim を生成 (dormant を解く)。origin が決まった時点で初めて街に存在する
function activateClaim(claimId, origin) {
  const claims = getClaims();
  const c = claims[claimId];
  if (!c) return null;
  if (c.dormant) {
    c.dormant = false;
    if (origin) c.origin = origin;
    saveClaims(claims);
  }
  return claims[claimId];
}

function getCity() {
  return loadJson(CITY_KEY, { decidedDay: -1, appliedDay: -1, pendingMode: "normal", mode: "normal", lastSummary: "", waterLevel: "low", previewDay: -1 });
}
function saveCity(city) { saveJson(CITY_KEY, city); }

// シナリオ状態: 序章 (phase) + 第1章 (ch1)
function getScenario() {
  const sc = loadJson(SCENARIO_KEY, null);
  if (sc) {
    // 旧版で保存された状態への移行: 欠けたフィールドは初期値で埋める
    const fresh = getScenarioDefault();
    for (const key of Object.keys(fresh)) {
      if (sc[key] === undefined) sc[key] = fresh[key];
    }
    for (const key of Object.keys(fresh.ch1)) {
      if (sc.ch1[key] === undefined) sc.ch1[key] = fresh.ch1[key];
    }
    return sc;
  }
  return getScenarioDefault();
}
function getScenarioDefault() {
  return {
    phase: "rumor", // rumor -> clues -> unsealed -> confrontation -> post_first_encounter -> resolved
    clues: {}, // claimId -> { recovered, believers, signRead }
    conclusionGenerated: false,
    conclusionOrigin: null,
    t4Fired: false, t5Fired: false, t6Fired: false,
    knowledgeSluice: false, // T4 で「封印は水門だった」が共通認識 (交渉の知識の代替経路)
    room3ClueRead: false,
    bossState: "sealed", // sealed / awake / defeated / guardian / sleeping
    resolution: null, // "A" | "B" | "C"
    resolutionNote: "",
    pendingResolution: null, // { route, note, day, accidental } (M-5 の予告段階)
    cancelUsed: false,
    misinfo: { spawned: false, invalidated: false },
    discreditedSources: [], // H-4 経路2: 誤伝が確定した出典
    puzzles: {}, // puzzleId -> true (ラッチ)
    pendingSeeds: [], // { claimId, targetName, strength, source } プレイヤーが住民の近くに戻ったら種まき
    ch1: {
      started: false, turiState: "waiting", // waiting / counting / resolved / defeated
      counting: { wheat: false, carrot: false, potato: false },
      resolution: null, // "coexist" | "battle"
      pendingResolution: null,
      ancientSeed: "none", // none / available / lost
      tradeActive: false,
      letterAlt: false,
    },
  };
}
function saveScenario(sc) { saveJson(SCENARIO_KEY, sc); }

// 認可試練と番人の学習 (§3.1)
const TRIAL_METHODS = {
  survive: { label: "耐久", base: 1800, steps: [1800, 2250, 2700], unit: "tick滞在" },
  strike: { label: "打撃", base: 40, steps: [40, 50, 60], unit: "累積ダメージ" },
  unarmed: { label: "静対", base: 900, steps: [900, 1125, 1350], unit: "tick静対", neverCloses: true },
  evade: { label: "回避", base: 3, steps: [3, 4, 5], unit: "回回避" },
  lore: { label: "読み取り", base: 200, steps: [200, 250, 300], unit: "tick滞在" },
};
function defaultLearning() {
  const learning = {};
  for (const key of Object.keys(TRIAL_METHODS)) learning[key] = { successes: 0, closed: false };
  return learning;
}
function getTrialState() {
  return loadJson(TRIAL_KEY, { players: {}, learning: defaultLearning(), pendingLearning: [], history: [] });
}
function saveTrialState(ts) { saveJson(TRIAL_KEY, ts); }
// 現在の閾値: 成功回数で steps を進める。2回成功で閉じ (静対は閉じない)
function methodStatus(ts, method) {
  const def = TRIAL_METHODS[method];
  const st = ts.learning[method] || { successes: 0, closed: false };
  const idx = Math.min(st.successes, def.steps.length - 1);
  return { threshold: def.steps[idx], closed: st.closed === true, successes: st.successes, label: def.label };
}

// プレイヤー個人状態 (ゲーマータグで引く, §9.5.1)
function getPlayers() { return loadJson(PLAYERS_KEY, {}); }
function savePlayers(p) { saveJson(PLAYERS_KEY, p); }
function getPlayerState(name) {
  const all = getPlayers();
  if (!all[name]) all[name] = { seal: {}, mark: {}, s1Day: -1 };
  return all;
}
function putPlayerState(name, state) {
  const all = getPlayers();
  all[name] = state;
  savePlayers(all);
}

function setBlockSafe(dim, spot, type) {
  try {
    const block = dim.getBlock({ x: spot.x, y: spot.y, z: spot.z });
    if (block) block.setType(type);
    return true;
  } catch (e) { return false; }
}
function getBlockTypeSafe(dim, spot) {
  try {
    const block = dim.getBlock({ x: spot.x, y: spot.y, z: spot.z });
    return block && typeof block.typeId === "string" ? block.typeId : null;
  } catch (e) { return null; }
}
function broadcast(msg) {
  for (const player of world.getAllPlayers()) player.sendMessage(msg);
}

// ---------- 街の実在診断 ----------
// successCount は「関数が実行された」ことしか示さないため、目印ブロックを
// 直接読んで「街がこのワールドに実在するか」を証拠で切り分ける。
const CITY_MARKERS = [
  { label: "広場の床", pos: { x: 4, y: 63, z: 4 }, expect: "minecraft:stone_bricks" },
  { label: "井戸の水", pos: { x: 8, y: 63, z: 8 }, expect: "minecraft:water" },
  { label: "鐘", pos: { x: 8, y: 65, z: 15 }, expect: "minecraft:bell" },
  { label: "掲示板の看板", pos: { x: 4, y: 65, z: 15 }, expect: "minecraft:standing_sign" },
  { label: "家1の床", pos: { x: -11, y: 64, z: -12 }, expect: "minecraft:oak_planks" },
  { label: "約束の箱", pos: { x: 6, y: 64, z: 15 }, expect: "minecraft:chest" },
  { label: "塔の床", pos: { x: 48, y: 63, z: 8 }, expect: "minecraft:stone_bricks" },
  { label: "ミナセの家の床", pos: { x: 119, y: 64, z: 64 }, expect: "minecraft:oak_planks" },
];
function logCityDiagnostics(tag) {
  const dim = world.getDimension("overworld");
  let matched = 0, checked = 0;
  for (const m of CITY_MARKERS) {
    const t = getBlockTypeSafe(dim, m.pos);
    if (t !== null) { checked++; if (t === m.expect) matched++; }
    console.log(`[autocity][diag:${tag}] ${m.label} (${m.pos.x},${m.pos.y},${m.pos.z}) = ${t === null ? "未読込/取得不可" : t} (期待: ${m.expect})`);
  }
  console.log(`[autocity][diag:${tag}] 一致 ${matched}/${CITY_MARKERS.length} (取得できたのは ${checked} 件)`);
  return { matched, checked };
}
// 広場の床と井戸の水の両方が読み取れて両方とも期待と違う場合だけ「街は無い」と判定する
// (未読込 = null の場合は判定しない。誤って再構築して住民を二重化しないため)
function cityConfirmedAbsent() {
  const dim = world.getDimension("overworld");
  const floor = getBlockTypeSafe(dim, { x: 4, y: 63, z: 4 });
  const water = getBlockTypeSafe(dim, { x: 8, y: 63, z: 8 });
  if (floor === null || water === null) return false;
  return floor !== "minecraft:stone_bricks" && water !== "minecraft:water";
}
function cityConfirmedPresent() {
  const dim = world.getDimension("overworld");
  return getBlockTypeSafe(dim, { x: 4, y: 63, z: 4 }) === "minecraft:stone_bricks"
    && getBlockTypeSafe(dim, { x: 8, y: 63, z: 8 }) === "minecraft:water";
}

// ---------- 街全域の立ち入り検証 ----------
// 目印ブロックの点読みだけでは「建物はあるが地形に埋まっている」状態を
// 見抜けない (2026-12-29 の事故の反省)。構造物ごとに代表カラムを実測し、
// 床・足元・頭・屋根より上の空きから「人が立てる・通れる」ことを件数で示す。
// floorY: 床ブロックの y。feetDy/headDy: 床からの相対位置 (ベッド脇はベッドの上を見る)。
// expectFloor: 床の期待ブロック (null なら固体であることだけを見る)。
// topMax: その y より上に固体があってはならない上限 (屋根の高さ)。null は検査なし (地下)。
const STAND_POINTS = [
  // 広場・到着・水門
  { label: "広場(井戸の東)", x: 12, z: 10, floorY: 63, expectFloor: "minecraft:stone_bricks", topMax: 63 },
  { label: "広場北東", x: 13, z: 3, floorY: 63, expectFloor: "minecraft:stone_bricks", topMax: 63 },
  { label: "到着地点", x: 8, z: 17, floorY: 63, expectFloor: null, topMax: 63 },
  { label: "水門前", x: 40, z: 8, floorY: 63, expectFloor: "minecraft:stone_bricks", topMax: 65 },
  // ハルノの家8軒: 中央 (室内に立てるか)
  { label: "家1(アオイ)中央", x: -11, z: -11, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家2(テツヤ)中央", x: -1, z: -11, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家3(シオリ)中央", x: 9, z: -11, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家4(カイト)中央", x: 19, z: -11, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家5(メグ)中央", x: -11, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家6(ソウタ)中央", x: -1, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 71 },
  { label: "家7(リツ)中央", x: 9, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "家8(ダイチ)中央", x: 19, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  // ハルノの家8軒: ベッド脇 (ベッドの上が開いているか。足元/頭はベッドの 1/2 マス上)
  { label: "家1ベッド脇", x: -13, z: -12, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家2ベッド脇", x: -3, z: -12, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家3ベッド脇", x: 7, z: -12, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家4ベッド脇", x: 17, z: -12, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家5ベッド脇", x: -13, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家6ベッド脇", x: -3, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 71 },
  { label: "家7ベッド脇", x: 7, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "家8ベッド脇", x: 17, z: 22, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  // 塔 (地上の間) と地下3室・通路
  { label: "塔の入口内", x: 48, z: 8, floorY: 63, expectFloor: "minecraft:stone_bricks", topMax: 77 },
  { label: "地下第1室", x: 50, z: 8, floorY: 42, expectFloor: "minecraft:stone_bricks", topMax: null },
  { label: "地下第2室", x: 63, z: 8, floorY: 42, expectFloor: "minecraft:stone_bricks", topMax: null },
  { label: "地下第3室(主の間)", x: 75, z: 8, floorY: 42, expectFloor: "minecraft:stone_bricks", topMax: null },
  { label: "地下通路1", x: 57, z: 8, floorY: 42, expectFloor: "minecraft:stone_bricks", topMax: null },
  { label: "地下通路2", x: 69, z: 8, floorY: 42, expectFloor: "minecraft:stone_bricks", topMax: null },
  // ミナセ: 家3軒 (中央とベッド脇)・種蔵・開けた場所・陸路
  { label: "ミナセ家1中央", x: 119, z: 64, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "ミナセ家2中央", x: 133, z: 64, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "ミナセ家3中央", x: 119, z: 94, floorY: 64, expectFloor: "minecraft:oak_planks", topMax: 70 },
  { label: "ミナセ家1ベッド脇", x: 117, z: 64, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "ミナセ家2ベッド脇", x: 131, z: 64, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "ミナセ家3ベッド脇", x: 117, z: 94, floorY: 64, expectFloor: "minecraft:oak_planks", feetDy: 2, headDy: 3, topMax: 70 },
  { label: "種蔵の間", x: 148, z: 88, floorY: 64, expectFloor: "minecraft:stone_bricks", topMax: 69 },
  { label: "ミナセ中央", x: 140, z: 80, floorY: 63, expectFloor: "minecraft:stone_bricks", topMax: 63 },
  { label: "陸路中点", x: 72, z: 24, floorY: 64, expectFloor: "minecraft:gravel", topMax: 64 },
];
// 塔の地下階段 (往路・復路) の実測監査と自己修復。STAND_POINTS は各室の代表
// カラムしか見ないため、階段の段・梯子・落ち口の水はここで個別に読み戻す。
// 設計 (setup_dungeon.mcfunction):
//  往路: 塔の間の床 (y63) から段を下り、最終段 (46,48,11) から西の
//        梯子シャフトへ落ち、水 (45,42,11) で受ける
//  復路: 梯子 (45,43..48,11) を上り、頭抜き (45,49..50,11) を抜けて
//        東の段 (46,48,11) へ移り、階段を上る。梯子の背後は柱 (46,43..47,11)。
//        (46,47,11) は最終段の下の柱の一部であり、段ではない (段は (46,48,11) まで)
//
// 【2026-12-30 実測で確定した2つの欠陥と、旧監査が見逃した理由】
//  (1) 梯子の facing_direction: 5 は「支持体が西 (44,y,11)」を要求するが、
//      設計の柱は東 (46,y,11) で西は第1室の空気だった。無支持の梯子は保存
//      データ上は残り、チャンクが tick し始めた時点で剥がれ落ちる (実測:
//      facing=5 で置くと 40 tick 以内に y43..47 が全て air に戻る。y48 だけは
//      西隣 (44,48,11) が岩盤シェルの石で偶然支持され残った)。生成直後の
//      監査は tick 前の保存データを読むため 62/62 合格になり、実プレイヤーは
//      帰り道を失っていた。正しくは facing_direction=4 (支持体が東の柱)。
//  (2) 頭抜きの off-by-one: シャフト最上部でプレイヤーの頭が入るのは
//      (45,50,11) であり、(45,49,11) は足元。旧設計・旧監査は y49 しか空けて
//      おらず、(45,50,11) の天然石が最終段からシャフトへ入る動き自体を
//      頭で塞いでいた (往路の「降りれない」の直接原因)。
//  旧監査の欠陥はこの2点に加え、(a) 梯子は型しか見ず facing を見なかった、
//  (b) ブロック単体しか見ず「段→シャフト入口→梯子→水→第1室」という接続した
//  経路をプレイヤーの足と頭で通していなかった、(c) 起動時に走らないため
//  生成後の喪失を再検出できなかった。本監査は経路トレースを持ち、起動時に
//  repairTowerShaft と対で毎回走る。
//
// 【2026-12-30 実測で確定した第3の欠陥: 段の遷移頭上 (y+3)】
//  上記是正後も本人は「頭の位置にブロックがある。降りれない」と再報告した
//  (3回目)。本番ワールドの実ブロックを全量ダンプして測ると、全16段とも
//  足元 (y+1) と頭 (y+2) は空いており (だから監査 69/69・経路 27/27 が
//  合格した)、しかし 13 段で y+3 が固体だった。プレイヤーは身長 1.8 で、
//  1 段下りる遷移の間は「上の段の高さのまま」隣の列へ体が入るため、頭は
//  入る列の y+3 のセルを掃く。y+2 までしか空いていない設計 (生成側の
//  「段の上2マスは空ける」) では、頭が石に当たって物理的に前へ進めない。
//  往路の最初の障害は (48,63,5) の stone_bricks (段 (47,61,5) から
//  段 (48,60,5) へ移る遷移)。上りも同じで、ジャンプの頭上として各段の
//  y+3 が必要になる。旧トレースは「段の上に立った姿勢」しか通しておらず、
//  段から段への遷移 (跨ぎ) の姿勢を通していなかったのが見逃しの理由。
//  是正: 生成・修復・監査の全てで各段の y+3 まで空けることを標準とし、
//  トレースに遷移ステップ (straddle) を追加した。
const STAIR_TREADS = [
  [45, 63, 5], [46, 62, 5], [47, 61, 5], [48, 60, 5], [49, 59, 5], [50, 58, 5],
  [50, 57, 6], [50, 56, 7], [50, 55, 8], [50, 54, 9], [50, 53, 10], [50, 52, 11],
  [49, 51, 11], [48, 50, 11], [47, 49, 11], [46, 48, 11],
];
function getBlockStatesSafe(dim, spot) {
  try {
    const block = dim.getBlock({ x: spot.x, y: spot.y, z: spot.z });
    return block ? block.permutation.getAllStates() : null;
  } catch (e) { return null; }
}
// 梯子シャフトの自己修復 (冪等・読み戻し検証つき)。起動ごとに走り、直した
// 箇所は必ずログに残す (再発した場合は「いつ見つけたか」が証拠になる)。
function repairTowerShaft(tag) {
  const dim = world.getDimension("overworld");
  const typeAt = (x, y, z) => getBlockTypeSafe(dim, { x, y, z });
  let fixed = 0, checked = 0, unknown = 0;
  const note = (msg) => console.log(`[autocity][shaft:repair:${tag}] ${msg}`);
  // 梯子: 型と facing (支持体=東の柱 なら 4) の両方を見る
  for (let y = 43; y <= 48; y++) {
    checked++;
    const t = typeAt(45, y, 11);
    if (t === null) { unknown++; continue; }
    const st = getBlockStatesSafe(dim, { x: 45, y, z: 11 });
    if (t === "minecraft:ladder" && st && st.facing_direction === 4) continue;
    try { dim.runCommand(`setblock 45 ${y} 11 ladder ["facing_direction"=4]`); } catch (e) { /* 読み戻しで判定 */ }
    const t2 = typeAt(45, y, 11);
    const st2 = getBlockStatesSafe(dim, { x: 45, y, z: 11 });
    if (t2 === "minecraft:ladder" && st2 && st2.facing_direction === 4) { fixed++; note(`梯子 (45,${y},11) を facing=4 で置き直しました (元: ${t} / facing=${st ? st.facing_direction : "?"})`); }
    else note(`梯子 (45,${y},11) の修復に失敗: 現在 ${t2} / facing=${st2 ? st2.facing_direction : "?"}`);
  }
  // 頭抜き: 足元 (45,49,11) と頭 (45,50,11) の両方を空ける
  for (const y of [49, 50]) {
    checked++;
    const t = typeAt(45, y, 11);
    if (t === null) { unknown++; continue; }
    if (PASSABLE_TYPES.has(t)) continue;
    if (setBlockSafe(dim, { x: 45, y, z: 11 }, "minecraft:air") && typeAt(45, y, 11) === "minecraft:air") { fixed++; note(`頭抜き (45,${y},11) の ${t} を除去しました`); }
    else note(`頭抜き (45,${y},11) の除去に失敗: 現在 ${typeAt(45, y, 11)}`);
  }
  // 段の遷移頭上: 全ての段について y+3 も空ける (第3の欠陥の是正)。
  // 立った姿勢の頭 (y+2) だけでは足りず、段を移る遷移の間に頭が掃く
  // y+3 が固体だと物理的に進めない。生成側 setup_dungeon と同じ標準。
  for (const [tx, ty, tz] of STAIR_TREADS) {
    checked++;
    const hy = ty + 3;
    const t = typeAt(tx, hy, tz);
    if (t === null) { unknown++; continue; }
    if (PASSABLE_TYPES.has(t)) continue;
    if (setBlockSafe(dim, { x: tx, y: hy, z: tz }, "minecraft:air") && typeAt(tx, hy, tz) === "minecraft:air") { fixed++; note(`段の遷移頭上 (${tx},${hy},${tz}) の ${t} を除去しました (段 (${tx},${ty},${tz}) の y+3)`); }
    else note(`段の遷移頭上 (${tx},${hy},${tz}) の除去に失敗: 現在 ${typeAt(tx, hy, tz)}`);
  }
  // 梯子の支持体 (柱) と最終段
  for (let y = 43; y <= 48; y++) {
    checked++;
    const t = typeAt(46, y, 11);
    if (t === null) { unknown++; continue; }
    if (t === "minecraft:stone_bricks") continue;
    if (setBlockSafe(dim, { x: 46, y, z: 11 }, "minecraft:stone_bricks") && typeAt(46, y, 11) === "minecraft:stone_bricks") { fixed++; note(`柱/段 (46,${y},11) を stone_bricks に戻しました (元: ${t})`); }
    else note(`柱/段 (46,${y},11) の修復に失敗: 現在 ${typeAt(46, y, 11)}`);
  }
  // 落ち口の水
  for (const x of [45, 46]) {
    checked++;
    const t = typeAt(x, 42, 11);
    if (t === null) { unknown++; continue; }
    if (t === "minecraft:water" || t === "minecraft:flowing_water") continue;
    if (setBlockSafe(dim, { x, y: 42, z: 11 }, "minecraft:water") && typeAt(x, 42, 11) === "minecraft:water") { fixed++; note(`落ち口の水 (${x},42,11) を戻しました (元: ${t})`); }
    else note(`落ち口の水 (${x},42,11) の修復に失敗: 現在 ${typeAt(x, 42, 11)}`);
  }
  console.log(`[autocity][shaft:repair:${tag}] 梯子シャフト修復: 対象 ${checked} 件 / 修復 ${fixed} 件 / 判定不可 ${unknown} 件`);
  return { fixed, checked, unknown };
}
// プレイヤーの実経路トレース: 足元+頭の2マスで、往路 (塔の間→第1室) と
// 復路 (第1室→梯子→塔の間) の全ステップを通す。ブロック単体の監査では
// 「接続部」(最終段→シャフト入口、梯子の連続、退出) を見られないため。
function traceTowerRoute(dim, tag) {
  // PASSABLE_TYPES はファイル後方で宣言されるため、集合は実行時に組み立てる
  const ROUTE_BODY_PASSABLE = new Set([...PASSABLE_TYPES, ...LIQUID_TYPES, "minecraft:ladder"]);
  const typeAt = (x, y, z) => getBlockTypeSafe(dim, { x, y, z });
  const trace = (name, steps) => {
    let fails = 0;
    for (const s of steps) {
      const [x, y, z] = s.p;
      const feet = typeAt(x, y, z), head = typeAt(x, y + 1, z), below = typeAt(x, y - 1, z);
      const problems = [];
      if (feet === null || head === null || below === null) problems.push("未読込のため判定不可");
      else if (s.mode === "straddle") {
        // 段から段へ移る遷移の途中: 体は出発側の高さのまま入る列にある。
        // 入る列の「出発側の足元の高さ」と「その1つ上 (頭)」の2セルだけを見る
        // (支持の有無は見ない。下は入る段の頭上などで、空いているのが正常)
        if (!ROUTE_BODY_PASSABLE.has(feet)) problems.push(`足元=${feet}`);
        if (!ROUTE_BODY_PASSABLE.has(head)) problems.push(`頭=${head}`);
      }
      else if (s.mode === "ladder") {
        if (feet !== "minecraft:ladder" && below !== "minecraft:ladder") problems.push(`梯子なし (足元=${feet} / 下=${below})`);
        if (!ROUTE_BODY_PASSABLE.has(head)) problems.push(`頭=${head}`);
        const wall = typeAt(x + 1, y, z);
        if (wall === null || ROUTE_BODY_PASSABLE.has(wall)) problems.push(`背後の壁(東)=${wall}`);
      } else if (s.mode === "water") {
        if (!LIQUID_TYPES.has(feet) && !LIQUID_TYPES.has(below)) problems.push(`水なし (足元=${feet} / 下=${below})`);
        if (!ROUTE_BODY_PASSABLE.has(head)) problems.push(`頭=${head}`);
      } else {
        if (!ROUTE_BODY_PASSABLE.has(feet)) problems.push(`足元=${feet}`);
        if (!ROUTE_BODY_PASSABLE.has(head)) problems.push(`頭=${head}`);
        if (ROUTE_BODY_PASSABLE.has(below) && below !== "minecraft:ladder") problems.push(`支持なし (下=${below})`);
      }
      if (problems.length) { fails++; console.log(`[autocity][verify:${tag}] 経路NG ${name} ${s.label || ""} 足元(${x},${y},${z}): ${problems.join(" / ")}`); }
    }
    console.log(`[autocity][verify:${tag}] 塔の経路監査 (${name}): 合格 ${steps.length - fails}/${steps.length}`);
    return fails;
  };
  const down = [
    { p: [48, 64, 8], mode: "stand", label: "塔の間" },
    { p: [46, 64, 6], mode: "stand", label: "階段寄り" },
  ];
  STAIR_TREADS.forEach(([x, y, z], i) => {
    if (i > 0) { const a = STAIR_TREADS[i - 1]; down.push({ p: [x, a[1] + 1, z], mode: "straddle", label: `遷移 段(${a[0]},${a[1]},${a[2]})→段(${x},${y},${z})` }); }
    down.push({ p: [x, y + 1, z], mode: "stand", label: `段(${x},${y},${z})` });
  });
  down.push({ p: [45, 49, 11], mode: "straddle", label: "遷移 最終段→シャフト" });
  down.push({ p: [45, 49, 11], mode: "stand", label: "シャフト入口" });
  for (let y = 48; y >= 44; y--) down.push({ p: [45, y, 11], mode: "ladder", label: `梯子下降 y${y}` });
  down.push({ p: [45, 43, 11], mode: "ladder", label: "梯子最下段" });
  down.push({ p: [45, 42, 11], mode: "water", label: "落ち口の水" });
  down.push({ p: [47, 43, 11], mode: "stand", label: "第1室の床" });
  const up = [
    { p: [47, 43, 11], mode: "stand", label: "第1室の床" },
    { p: [45, 42, 11], mode: "water", label: "落ち口の水" },
  ];
  for (let y = 43; y <= 48; y++) up.push({ p: [45, y, 11], mode: "ladder", label: `梯子上行 y${y}` });
  up.push({ p: [46, 49, 11], mode: "straddle", label: "遷移 梯子→最終段" });
  up.push({ p: [46, 49, 11], mode: "stand", label: "最終段へ退出" });
  for (let i = STAIR_TREADS.length - 2; i >= 0; i--) {
    const [x, y, z] = STAIR_TREADS[i]; const b = STAIR_TREADS[i + 1];
    up.push({ p: [b[0], b[1] + 2, b[2]], mode: "straddle", label: `遷移(上り) 段(${b[0]},${b[1]},${b[2]})→段(${x},${y},${z})` });
    up.push({ p: [x, y + 1, z], mode: "stand", label: `段(${x},${y},${z})` });
  }
  up.push({ p: [48, 64, 8], mode: "stand", label: "塔の間" });
  return trace("往路", down) + trace("復路", up);
}
function auditTowerStairs(tag) {
  const dim = world.getDimension("overworld");
  let pass = 0, total = 0;
  const fails = [];
  const check = (label, x, y, z, expect) => {
    total++;
    const t = getBlockTypeSafe(dim, { x, y, z });
    if (t === null) { fails.push(`${label} (${x},${y},${z}): 未読込のため判定不可`); return; }
    const ok = expect === "PASSABLE" ? PASSABLE_TYPES.has(t) : t === expect;
    if (ok) pass++;
    else fails.push(`${label} (${x},${y},${z})=${t} (期待 ${expect})`);
  };
  for (const [x, y, z] of STAIR_TREADS) {
    check("階段の段", x, y, z, "minecraft:stone_bricks");
    check("段の足元", x, y + 1, z, "PASSABLE");
    check("段の頭上", x, y + 2, z, "PASSABLE");
    check("段の頭上(遷移)", x, y + 3, z, "PASSABLE");
  }
  for (let y = 43; y <= 48; y++) {
    check("帰り道の梯子", 45, y, 11, "minecraft:ladder");
    total++;
    const st = getBlockStatesSafe(dim, { x: 45, y, z: 11 });
    if (st && st.facing_direction === 4) pass++;
    else fails.push(`帰り道の梯子の向き (45,${y},11): facing_direction=${st ? st.facing_direction : "判定不可"} (期待 4 = 支持体は東の柱)`);
  }
  check("梯子の頭抜き(足元)", 45, 49, 11, "PASSABLE");
  check("梯子の頭抜き(頭)", 45, 50, 11, "PASSABLE");
  for (let y = 43; y <= 47; y++) check("梯子の背後の柱", 46, y, 11, "minecraft:stone_bricks");
  check("落ち口の水(梯子足元)", 45, 42, 11, "minecraft:water");
  check("落ち口の水(最終段下)", 46, 42, 11, "minecraft:water");
  console.log(`[autocity][verify:${tag}] 塔の階段監査: 合格 ${pass}/${total} (往路の段 ${STAIR_TREADS.length} 段 / 復路の梯子 6 段)`);
  for (const f of fails) console.log(`[autocity][verify:${tag}] 階段NG: ${f}`);
  const routeFails = traceTowerRoute(dim, tag);
  return { pass, total, routeFails };
}

function verifyCityFootprint(tag) {
  const dim = world.getDimension("overworld");
  let pass = 0, fail = 0, unknown = 0;
  const fails = [];
  for (const p of STAND_POINTS) {
    const floor = getBlockTypeSafe(dim, { x: p.x, y: p.floorY, z: p.z });
    const feet = getBlockTypeSafe(dim, { x: p.x, y: p.floorY + (p.feetDy || 1), z: p.z });
    const head = getBlockTypeSafe(dim, { x: p.x, y: p.floorY + (p.headDy || 2), z: p.z });
    if (floor === null || feet === null || head === null) { unknown++; fails.push(`${p.label} (${p.x},${p.z}): 未読込のため判定不可`); continue; }
    const problems = [];
    if (p.expectFloor) { if (floor !== p.expectFloor) problems.push(`床=${floor} (期待 ${p.expectFloor})`); }
    else if (PASSABLE_TYPES.has(floor) || LIQUID_TYPES.has(floor)) problems.push(`床が固体でない (${floor})`);
    if (!PASSABLE_TYPES.has(feet)) problems.push(`足元(y${p.floorY + (p.feetDy || 1)})=${feet}`);
    if (!PASSABLE_TYPES.has(head)) problems.push(`頭(y${p.floorY + (p.headDy || 2)})=${head}`);
    if (p.topMax !== null && p.topMax !== undefined) {
      for (let y = 120; y > p.topMax; y--) {
        const t = getBlockTypeSafe(dim, { x: p.x, y, z: p.z });
        if (t === null) { problems.push(`上空 y${y} が未読込`); break; }
        if (!PASSABLE_TYPES.has(t) && !LIQUID_TYPES.has(t)) { problems.push(`屋根より上に固体 y${y}=${t}`); break; }
      }
    }
    if (problems.length) { fail++; fails.push(`${p.label} (${p.x},${p.z}): ${problems.join(" / ")}`); }
    else pass++;
  }
  console.log(`[autocity][verify:${tag}] 立ち入り検証: 合格 ${pass}/${STAND_POINTS.length} (不合格 ${fail} / 判定不可 ${unknown})`);
  for (const f of fails) console.log(`[autocity][verify:${tag}] NG: ${f}`);
  // 住民のスポーン確認 (エンティティ数と頭脳の割り当て数)
  const allResidents = dim.getEntities({ type: "autocity:resident" });
  const withBrain = ensureResidents();
  const names = withBrain.map((e) => { const b = getBrain(e); return b ? b.name : "?"; });
  console.log(`[autocity][verify:${tag}] 住民スポーン: エンティティ ${allResidents.length} 体 / 頭脳割当 ${withBrain.length} 人 [${names.join(", ")}]`);
  try { repairTowerShaft(tag); auditTowerStairs(tag); } catch (e) { console.log(`[autocity][verify:${tag}] 塔の階段監査に失敗: ${e}`); }
  return { pass, fail, unknown, residents: withBrain.length };
}
// ============================================================
// 全入口の実測監査と是正
// ------------------------------------------------------------
// 経緯: 本人から「階段がなく一段ジャンプしないと入れない入口がある」
// 「入口に物が置いてあって入れない建物がある」との指摘 (2026-12-29)。
// 生成コードと実ワールドを突き合わせると、不具合は 4 系統あった。
//  (1) 整地の上面が y63 なのに対し全戸の床が y64 で、扉の前に段が無い。
//      どの家も入口で 1 段ジャンプが必須だった
//  (2) 南側 4 軒 (家5〜8) は職場ブロックが扉の真内側 (扉から 1 マス) に
//      置かれ、入ってすぐ動線を塞いでいた (北側 4 軒は奥の壁際で正常)
//  (3) 照明補充 (setup_lights v2) のランタン柱が、北側 4 軒と南側 2 軒で
//      扉の正面 2 マス先に立ち、まっすぐ出入りできない
//  (4) 試練の碑の柱が塔の入口 (封印) の正面マス (43,64,8) にあり、
//      封印が解けても物理的に塔へ入れない
// 監査は設計値でなく実測 (カラムごとの床上面と頭上) で行い、是正は
// 「現物を確認してから動かす」形にする。生成側の setup 群にも同じ
// 修正を入れてあるため、新規ワールドでは是正は全て「済み」になる。
// ============================================================
const ENTRANCES_KEY = "autocity:entrances_v1";
let entranceCountdown = -1; // >0 の間カウントダウンし、0 で入口の是正と監査を実行する

// 監査対象: path は外→内の順のカラム列 (隣り合うカラムは連続させること)。
// doorIdx は扉のカラム (頭上検査を省く)。塔は封印セルを含むため sealed で別扱い。
// 家5 は南が家畜小屋の柵 (z=18) のため、動線は z=19 の帯から取る。
const ENTRANCES = [
  { label: "家1(アオイ)", baseY: 63, doorIdx: 2, path: [[-11, -7], [-11, -8], [-11, -9], [-11, -10], [-11, -11], [-11, -12]] },
  { label: "家2(テツヤ)", baseY: 63, doorIdx: 2, path: [[-1, -7], [-1, -8], [-1, -9], [-1, -10], [-1, -11], [-1, -12]] },
  { label: "家3(シオリ)", baseY: 63, doorIdx: 2, path: [[9, -7], [9, -8], [9, -9], [9, -10], [9, -11], [9, -12]] },
  { label: "家4(カイト)", baseY: 63, doorIdx: 2, path: [[19, -7], [19, -8], [19, -9], [19, -10], [19, -11], [19, -12]] },
  { label: "家5(メグ)", baseY: 63, doorIdx: 1, path: [[-11, 19], [-11, 20], [-11, 21], [-11, 22], [-11, 23]] },
  { label: "家6(ソウタ)", baseY: 63, doorIdx: 2, path: [[-1, 18], [-1, 19], [-1, 20], [-1, 21], [-1, 22], [-1, 23]] },
  { label: "家7(リツ)", baseY: 63, doorIdx: 2, path: [[9, 18], [9, 19], [9, 20], [9, 21], [9, 22], [9, 23]] },
  { label: "家8(ダイチ)", baseY: 63, doorIdx: 2, path: [[19, 18], [19, 19], [19, 20], [19, 21], [19, 22], [19, 23]] },
  { label: "ミナセ家1", baseY: 63, doorIdx: 1, path: [[119, 68], [119, 67], [119, 66], [119, 65]] },
  { label: "ミナセ家2", baseY: 63, doorIdx: 1, path: [[133, 68], [133, 67], [133, 66], [133, 65]] },
  { label: "ミナセ家3", baseY: 63, doorIdx: 1, path: [[119, 91], [119, 92], [119, 93], [119, 94]] },
  { label: "種蔵", baseY: 63, doorIdx: 1, path: [[148, 93], [148, 92], [148, 91]] },
  { label: "塔(封印)", baseY: 63, doorIdx: 1, sealed: true, path: [[43, 8], [44, 8], [45, 8], [46, 8]] },
  { label: "採掘ポイント(西)", baseY: 63, doorIdx: -1, path: [[43, -11], [44, -11], [45, -11]] },
  { label: "採掘ポイント(南)", baseY: 63, doorIdx: -1, path: [[48, -7], [48, -8], [48, -9]] },
  { label: "農地区画", baseY: 63, doorIdx: -1, path: [[-12, 4], [-12, 3], [-12, 2]] },
  { label: "温室跡", baseY: 63, doorIdx: -1, path: [[134, 78], [134, 77], [134, 76]] },
];

// 頭上・足元に入っても塞がないブロックか (看板は衝突なし、扉は開閉する)
function isWalkableCellType(t) {
  if (PASSABLE_TYPES.has(t)) return true;
  if (t.endsWith("sign")) return true;
  if (t.includes("door") && !t.includes("trapdoor")) return true;
  return false;
}

// 1 カラムの床上面の実測: baseY の上下数マスを走査し、最上位の「固体」の
// 上面 (小数つき) を返す。看板と扉は上面の対象から外す (扉は下の床を見る)。
// ハーフブロックは上面が 0.5 刻み、柵と壁は衝突が 1.5 のため障害物として返す。
// チャンク未読込なら null、範囲内に固体が無ければ topY=null を返す。
function columnSurface(dim, x, z, baseY) {
  for (let y = baseY + 3; y >= baseY - 4; y--) {
    const t = getBlockTypeSafe(dim, { x, y, z });
    if (t === null) return null;
    if (PASSABLE_TYPES.has(t) || LIQUID_TYPES.has(t)) continue;
    if (t.endsWith("sign") || (t.includes("door") && !t.includes("trapdoor"))) continue;
    let top = y + 1;
    let obstacle = false;
    if (t.endsWith("_fence") || t.endsWith("_wall")) { top = y + 1.5; obstacle = true; }
    else if (t.endsWith("_slab") && !t.endsWith("_double_slab")) {
      let topBit = false;
      try {
        const b = dim.getBlock({ x, y, z });
        if (b && b.permutation) topBit = b.permutation.getState("top_slot_bit") === true;
      } catch (e) { /* 取得できなければ下付きとして扱う */ }
      top = topBit ? y + 1 : y + 0.5;
    }
    return { topY: top, type: t, blockY: y, obstacle };
  }
  return { topY: null, type: null, blockY: null, obstacle: false };
}

// 全入口の実測監査: 経路カラムの床上面の並びと、段差 (0.6 超はジャンプ必須)、
// 障害物、頭上の塞がりを入口ごとにログへ出す。成功カウントでなく実測が根拠。
function auditEntrances(tag) {
  const dim = world.getDimension("overworld");
  let pass = 0, ng = 0, unknown = 0;
  for (const ent of ENTRANCES) {
    const problems = [];
    const surfaces = [];
    const cols = [];
    let hasUnknown = false;
    for (let i = 0; i < ent.path.length; i++) {
      const [cx, cz] = ent.path[i];
      if (ent.sealed && i === ent.doorIdx) { cols.push(null); continue; }
      const s = columnSurface(dim, cx, cz, ent.baseY);
      if (!s || s.topY === null) { hasUnknown = true; cols.push(null); continue; }
      cols.push(s);
      surfaces.push(s.topY);
      let obstacleNoted = false;
      if (s.obstacle) { problems.push(`(${cx},${cz}) 動線上の障害物=${s.type}`); obstacleNoted = true; }
      // 柵・壁は上にランタン等が乗ると上面の走査では素通りするため、足元〜頭の
      // 高さに柵・壁があるカラムも障害物として数える (扉前のランタン柱の検出用)
      for (const yy of [ent.baseY + 1, ent.baseY + 2]) {
        const t = getBlockTypeSafe(dim, { x: cx, y: yy, z: cz });
        if (t === null) { hasUnknown = true; continue; }
        if (!obstacleNoted && (t.endsWith("_fence") || t.endsWith("_wall"))) {
          problems.push(`(${cx},${cz}) 動線上の障害物=${t} (y${yy})`);
          obstacleNoted = true;
        }
      }
      if (i !== ent.doorIdx) {
        const c1 = Math.ceil(s.topY);
        for (const yy of [c1, c1 + 1]) {
          const t = getBlockTypeSafe(dim, { x: cx, y: yy, z: cz });
          if (t === null) { hasUnknown = true; continue; }
          if (!isWalkableCellType(t)) problems.push(`(${cx},${cz}) y${yy}=${t} が頭上/足元を塞ぐ`);
        }
      }
    }
    for (let i = 0; i + 1 < ent.path.length; i++) {
      if (ent.sealed && (i === ent.doorIdx || i + 1 === ent.doorIdx)) continue;
      const a = cols[i], b = cols[i + 1];
      if (!a || !b) continue;
      const d = b.topY - a.topY;
      if (d > 0.6) problems.push(`(${ent.path[i][0]},${ent.path[i][1]})→(${ent.path[i + 1][0]},${ent.path[i + 1][1]}) 段差 +${d.toFixed(1)} (ジャンプ必須)`);
      if (d < -3.5) problems.push(`(${ent.path[i][0]},${ent.path[i][1]})→(${ent.path[i + 1][0]},${ent.path[i + 1][1]}) 落差 ${(-d).toFixed(1)}`);
    }
    let sealNote = "";
    if (ent.sealed) {
      const s1 = getBlockTypeSafe(dim, { x: 44, y: 64, z: 8 });
      const s2 = getBlockTypeSafe(dim, { x: 44, y: 65, z: 8 });
      if (s1 === null || s2 === null) hasUnknown = true;
      else if (s1 === SEAL_BLOCK && s2 === SEAL_BLOCK) sealNote = "封印中 (物語上の閉鎖。入口まわりは正常)";
      else if (s1 === "minecraft:air" && s2 === "minecraft:air") {
        const s = columnSurface(dim, 44, 8, ent.baseY);
        if (s && s.topY !== null) {
          const prev = cols[ent.doorIdx - 1], next = cols[ent.doorIdx + 1];
          if (prev && s.topY - prev.topY > 0.6) problems.push("封印跡の段差 (外→内)");
          if (next && next.topY - s.topY > 0.6) problems.push("封印跡の段差 (内側)");
          sealNote = "封印は解けている";
        }
      } else sealNote = `封印セルが想定外の状態 (${s1}/${s2})`;
    }
    if (hasUnknown) { unknown++; console.log(`[autocity][entrance:${tag}] ${ent.label}: 判定不可 (未読込のカラムあり)`); continue; }
    if (problems.length) { ng++; console.log(`[autocity][entrance:${tag}] ${ent.label}: NG [${surfaces.join(" → ")}] / ${problems.join(" / ")}`); }
    else { pass++; console.log(`[autocity][entrance:${tag}] ${ent.label}: 合格 [${surfaces.join(" → ")}]${sealNote ? " / " + sealNote : ""}`); }
  }
  console.log(`[autocity][entrance:${tag}] 入口監査: 合格 ${pass}/${ENTRANCES.length} (NG ${ng} / 判定不可 ${unknown})`);
  return { pass, ng, unknown };
}

// 入口の是正 (一度だけ。生成側の setup 群にも同じ修正が入っているため、
// 新規ワールドでは全て「済み」として素通りする)。全件 OK のときだけ
// フラグを立て、NG が残れば次回起動時に再試行する。
async function applyEntranceFixes(force) {
  const dim = world.getDimension("overworld");
  if (!force && world.getDynamicProperty(ENTRANCES_KEY)) { auditEntrances("boot"); return; }
  let okCount = 0, ngCount = 0;
  const report = (desc, good) => {
    if (good) okCount++; else ngCount++;
    console.log(`[autocity][entrance:fix] ${desc}: ${good ? "OK" : "NG"}`);
  };
  const typeAt = (x, y, z) => getBlockTypeSafe(dim, { x, y, z });
  // 備品の移動: 現物 (空気でないブロック) を空きマスへ移す。既に移っていれば OK
  const moveFixture = (desc, from, to) => {
    const fromType = typeAt(from.x, from.y, from.z);
    const toType = typeAt(to.x, to.y, to.z);
    if (fromType === null || toType === null) { report(`${desc} (未読込のため見送り)`, false); return; }
    if (fromType === "minecraft:air" && toType !== "minecraft:air") { report(`${desc} (移動済み: ${toType})`, true); return; }
    // 移動元も移動先も空 = その備品はこのワールドに存在しない。動線に障害物が
    // 無いことが目的で、入口監査 (auditEntrances) が実測で担保するため OK とする
    // (2026-12-30 実ワールドで家6の醸造台がこれに当たり、是正完了フラグが
    // 永遠に立たない不具合があった)
    if (fromType === "minecraft:air") { report(`${desc} (備品なし: 動線に障害物なし)`, true); return; }
    if (toType !== "minecraft:air") { report(`${desc} (移動先が ${toType} で塞がっている)`, false); return; }
    setBlockSafe(dim, to, fromType);
    if (typeAt(to.x, to.y, to.z) !== fromType) { report(`${desc} (設置に失敗)`, false); return; }
    setBlockSafe(dim, from, "minecraft:air");
    report(`${desc}: ${fromType} を (${from.x},${from.y},${from.z}) から (${to.x},${to.y},${to.z}) へ`, typeAt(from.x, from.y, from.z) === "minecraft:air");
  };
  // (4) 試練の碑: 塔の入口正面 (43,8) から南 (43,11) へ
  moveFixture("試練の碑の柱", { x: 43, y: 64, z: 8 }, { x: 43, y: 64, z: 11 });
  moveFixture("試練の碑の看板", { x: 43, y: 65, z: 8 }, { x: 43, y: 65, z: 11 });
  // 採掘ポイントの看板は生成側 (setup_freedom) が (43,-11) に置く形に統一済みで、
  // 実ワールドでも移動済み。(44,-11) は段 (oak_slab) の正規の場所になったため、
  // ここで動かそうとすると毎回「移動先が塞がっている」NG になり是正完了フラグが
  // 立たない。2026-12-30 に移動処理を外した (看板の文面は FREEDOM_SIGNS 側で管理)
  // (3) ランタン柱: 扉の正面から横へずらす (柵とランタンの組で移す)
  const POST_MOVES = [
    [{ x: -11, z: -7 }, { x: -9, z: -7 }], [{ x: -1, z: -7 }, { x: 1, z: -7 }],
    [{ x: 9, z: -7 }, { x: 11, z: -7 }], [{ x: 19, z: -7 }, { x: 21, z: -7 }],
    [{ x: -1, z: 18 }, { x: 1, z: 18 }], [{ x: 19, z: 18 }, { x: 21, z: 18 }],
  ];
  for (const [f, t] of POST_MOVES) {
    moveFixture(`ランタン柱 (${f.x},${f.z}) の柵`, { x: f.x, y: 64, z: f.z }, { x: t.x, y: 64, z: t.z });
    moveFixture(`ランタン柱 (${f.x},${f.z}) のランタン`, { x: f.x, y: 65, z: f.z }, { x: t.x, y: 65, z: t.z });
  }
  // (2) 南側 4 軒の職場ブロック: 扉の真内側 (z=21) から奥の壁際 (z=24) へ
  moveFixture("家5の機織り機", { x: -11, y: 65, z: 21 }, { x: -11, y: 65, z: 24 });
  moveFixture("家6の醸造台", { x: -1, y: 65, z: 21 }, { x: -1, y: 65, z: 24 });
  moveFixture("家7の製図台", { x: 9, y: 65, z: 21 }, { x: 9, y: 65, z: 24 });
  moveFixture("家8の石切台", { x: 19, y: 65, z: 21 }, { x: 19, y: 65, z: 24 });
  // (1) 段: 全入口の扉の外 (と採掘ポイントの土台の縁) にハーフブロックを置く
  const SLAB_SPOTS = [
    [-11, -8], [-1, -8], [9, -8], [19, -8], [-11, 19], [-1, 19], [9, 19], [19, 19],
    [119, 68], [133, 68], [119, 91], [148, 93], [44, -11],
    [45, -8], [46, -8], [47, -8], [48, -8], [49, -8], [50, -8],
  ];
  for (const [sx, sz] of SLAB_SPOTS) {
    const cur = typeAt(sx, 64, sz);
    if (cur === "minecraft:oak_slab") { report(`段 (${sx},64,${sz}) (設置済み)`, true); continue; }
    if (cur !== "minecraft:air") { report(`段 (${sx},64,${sz}) (設置先が ${cur})`, false); continue; }
    setBlockSafe(dim, { x: sx, y: 64, z: sz }, "minecraft:oak_slab");
    report(`段 (${sx},64,${sz})`, typeAt(sx, 64, sz) === "minecraft:oak_slab");
  }
  // 看板の文面は新しい位置へ書き直す (碑と自由度看板)
  try { applySignTexts(); } catch (e) { /* ignore */ }
  try { applyFreedomSignTexts(); } catch (e) { /* ignore */ }
  if (ngCount === 0) {
    world.setDynamicProperty(ENTRANCES_KEY, true);
    console.log(`[autocity][entrance:fix] 入口の是正が完了しました (OK ${okCount} 件)`);
  } else {
    console.log(`[autocity][entrance:fix] 是正に NG が ${ngCount} 件あります (OK ${okCount} 件)。フラグは立てず、次回起動時に再試行します`);
  }
  auditEntrances("fix");
}

// ============================================================
// ポーチの柱の是正 (一度だけ) と、住民の持ち場の読み戻し監査
// ------------------------------------------------------------
// 経緯: 家1・家5 (とミナセ家2) の玄関の庇は、扉の中心の両脇 1 マスに
// 柵の柱が立ち、扉前の動線が「幅1マスの柵の隙間」になっていた。
// 2026-12-30 の再生成後の実測で、住民 (リツ) が家5のポーチ柱の間に
// 挟まって動けなくなっているのが見つかった。柱を扉の中心から
// ±2 マスへ広げる。生成側 (tools/gen_houses.py と setup 群) にも
// 同じ修正を入れてあるため、新規ワールドでは全て「済み」になる。
// ============================================================
const PORCH_KEY = "autocity:porch_v1";
let porchCountdown = -1; // >0 の間カウントダウンし、0 でポーチの是正と持ち場監査を実行する
let towerShaftCountdown = -1; // >0 の間カウントダウンし、0 で梯子シャフトの修復と階段監査を実行する (起動ごとに毎回)
const PORCHES = [
  { label: "家1のポーチ", z: -8, doorX: -11, oldX: [-12, -10], newX: [-13, -9], fence: "minecraft:oak_fence", slab: "minecraft:spruce_slab" },
  { label: "家5のポーチ", z: 19, doorX: -11, oldX: [-12, -10], newX: [-13, -9], fence: "minecraft:oak_fence", slab: "minecraft:spruce_slab" },
  { label: "ミナセ家2のポーチ", z: 68, doorX: 133, oldX: [132, 134], newX: [131, 135], fence: "minecraft:oak_fence", slab: "minecraft:spruce_slab" },
];
function applyPorchFixes(force) {
  const dim = world.getDimension("overworld");
  if (!force && world.getDynamicProperty(PORCH_KEY)) { auditResidentPosts("boot"); return; }
  const typeAt = (x, y, z) => getBlockTypeSafe(dim, { x, y, z });
  let okCount = 0, ngCount = 0;
  const report = (desc, good) => {
    if (good) okCount++; else ngCount++;
    console.log(`[autocity][porch:fix] ${desc}: ${good ? "OK" : "NG"}`);
  };
  for (const p of PORCHES) {
    const colIs = (x, type) => [64, 65, 66].every((y) => typeAt(x, y, p.z) === type);
    const colLoaded = (x) => [64, 65, 66].every((y) => typeAt(x, y, p.z) !== null);
    if (![...p.oldX, ...p.newX].every(colLoaded)) { console.log(`[autocity][porch:fix] ${p.label}: 未読込のため見送り`); continue; }
    const already = p.newX.every((x) => colIs(x, p.fence)) && p.oldX.every((x) => !colIs(x, p.fence));
    if (already) {
      report(`${p.label} (広げ済み)`, true);
    } else if (p.oldX.every((x) => colIs(x, p.fence)) && p.newX.every((x) => colIs(x, "minecraft:air"))) {
      let good = true;
      for (let k = 0; k < 2; k++) {
        for (const y of [64, 65, 66]) setBlockSafe(dim, { x: p.newX[k], y, z: p.z }, p.fence);
        for (const y of [64, 65, 66]) if (typeAt(p.newX[k], y, p.z) !== p.fence) good = false;
        for (const y of [64, 65, 66]) setBlockSafe(dim, { x: p.oldX[k], y, z: p.z }, "minecraft:air");
        for (const y of [64, 65, 66]) if (typeAt(p.oldX[k], y, p.z) !== "minecraft:air") good = false;
      }
      // 屋根のハーフブロックを新しい柱の位置まで伸ばす
      for (const x of p.newX) {
        if (typeAt(x, 67, p.z) === "minecraft:air") setBlockSafe(dim, { x, y: 67, z: p.z }, p.slab);
        if (typeAt(x, 67, p.z) !== p.slab) good = false;
      }
      report(`${p.label}: 柱を x=${p.oldX.join("/")} から x=${p.newX.join("/")} へ広げました`, good);
    } else {
      report(`${p.label} (柱の状態が想定外)`, false);
    }
    // 扉前の動線: 扉の中心と両脇 (±1) の足元・頭上が柵で塞がれていないこと
    const corridorClear = [p.doorX - 1, p.doorX, p.doorX + 1].every((x) =>
      typeAt(x, 65, p.z) !== p.fence && typeAt(x, 66, p.z) !== p.fence);
    report(`${p.label}の扉前の動線`, corridorClear);
  }
  if (ngCount === 0) {
    world.setDynamicProperty(PORCH_KEY, true);
    console.log(`[autocity][porch:fix] ポーチの是正が完了しました (OK ${okCount} 件)`);
  } else {
    console.log(`[autocity][porch:fix] 是正に NG が ${ngCount} 件あります (OK ${okCount} 件)。フラグは立てず、次回起動時に再試行します`);
  }
  auditResidentPosts("fix");
}

// 住民の持ち場 (扉前・室内・仕事場・広場) の全件読み戻し監査。
// 「足場が固体で、足元と頭上が空いている」ことを設計値でなく実測で確認する。
// ポーチ柱のような付属物との干渉を、住民が挟まる前に見つけるための点検。
function auditResidentPosts(tag) {
  const dim = world.getDimension("overworld");
  const spots = [];
  RESIDENT_POSTS.forEach((p, i) => spots.push({ label: `家${i + 1}の扉前 (${RESIDENTS[i].name})`, x: p.x, y: p.y, z: p.z }));
  RESIDENT_INTERIORS.forEach((p, i) => spots.push({ label: `家${i + 1}の室内 (${RESIDENTS[i].name})`, x: p.x, y: p.y, z: p.z }));
  for (const [name, p] of Object.entries(WORK_SPOTS)) spots.push({ label: `${name}の仕事場`, x: p.x, y: p.y, z: p.z });
  PLAZA_SPOTS.forEach((p, i) => spots.push({ label: `広場の集まり${i + 1}`, x: p.x, y: p.y, z: p.z }));
  let ok = 0, ng = 0, unknown = 0;
  const ngs = [];
  for (const s of spots) {
    const below = getBlockTypeSafe(dim, { x: s.x, y: s.y - 1, z: s.z });
    const feet = getBlockTypeSafe(dim, { x: s.x, y: s.y, z: s.z });
    const head = getBlockTypeSafe(dim, { x: s.x, y: s.y + 1, z: s.z });
    if (below === null || feet === null || head === null) { unknown++; continue; }
    const problems = [];
    if (below === "minecraft:air") problems.push("足場が空気");
    if (!PASSABLE_TYPES.has(feet)) problems.push(`足元が ${feet}`);
    if (!PASSABLE_TYPES.has(head)) problems.push(`頭上が ${head}`);
    if (problems.length) { ng++; ngs.push(`${s.label} (${s.x},${s.y},${s.z}): ${problems.join(" / ")}`); }
    else ok++;
  }
  console.log(`[autocity][posts:${tag}] 持ち場の読み戻し監査: 合格 ${ok} / NG ${ng} / 判定不可 ${unknown} (全 ${spots.length} 件)`);
  for (const n of ngs) console.log(`[autocity][posts:${tag}] NG: ${n}`);
}

// ============================================================
// 到着地点の実測と安全化
// ------------------------------------------------------------
// 経緯: 到着地点 (8.5, 64, 17.5) は設計上は空気のはずだったが一度も実測されて
// おらず、実ワールドでは当該カラムが塞がっていて、本人がテレポート直後に
// 壁の中で窒息死した。設計値を信用せず、起動時に広場周辺のカラムを実際に
// 走査して「足元が固体・その上が2マス空気」の場所を到着地点に決める。
// あわせて (1) テレポートは移動直前に行き先を検査してから行い、
// (2) 参加時はタグの有無によらず頭・足元が塞がっていたら救出し、
// (3) 既定スポーンを実測済みの到着地点へ追随させる。
// ============================================================
const ARRIVAL_KEY = "autocity:arrival_v2";
const ARRIVAL_REPAIR_KEY = "autocity:arrival_repair_v1";
// 足元・頭が入っても窒息しないブロック (空気と、衝突のない植物など)
const PASSABLE_TYPES = new Set([
  "minecraft:air",
  "minecraft:grass", "minecraft:short_grass", "minecraft:tall_grass",
  "minecraft:fern", "minecraft:large_fern", "minecraft:dead_bush",
  "minecraft:dandelion", "minecraft:poppy", "minecraft:red_flower", "minecraft:yellow_flower",
  "minecraft:azure_bluet", "minecraft:oxeye_daisy", "minecraft:cornflower",
  "minecraft:lily_of_the_valley", "minecraft:wither_rose", "minecraft:blue_orchid",
  "minecraft:allium", "minecraft:red_tulip", "minecraft:orange_tulip",
  "minecraft:white_tulip", "minecraft:pink_tulip",
  "minecraft:sunflower", "minecraft:lilac", "minecraft:rose_bush", "minecraft:peony",
  "minecraft:double_plant", "minecraft:snow_layer", "minecraft:vine",
]);
const LIQUID_TYPES = new Set([
  "minecraft:water", "minecraft:flowing_water", "minecraft:lava", "minecraft:flowing_lava",
]);

let arrivalCache = null; // {x, y, z} 実測で安全が確認できた足元座標
let arrivalPrepared = false;
let arrivalPreparing = false;
let arrivalCountdown = -1; // >0 の間カウントダウンし、0 で prepareArrival を実行する

// 1カラムを上から走査し、床上面 (最上位の固体ブロック) と、その上の足元・頭の状態を返す。
// チャンク未読込 (取得不可) の場合は null。
// 走査の上限は y=100: 実測で広場一帯の自然地形 (メサ) の上面が y82〜84 以上あり、
// それより低い上限では山の表面を取りこぼすため。
function columnInfo(dim, x, z) {
  let floorY = null, floorType = null;
  for (let y = 100; y >= 50; y--) {
    const t = getBlockTypeSafe(dim, { x, y, z });
    if (t === null) return null;
    if (PASSABLE_TYPES.has(t) || LIQUID_TYPES.has(t)) continue;
    floorY = y; floorType = t; break;
  }
  if (floorY === null) return { x, z, floorY: null, floorType: null, feet: null, head: null, safe: false };
  const feet = getBlockTypeSafe(dim, { x, y: floorY + 1, z });
  const head = getBlockTypeSafe(dim, { x, y: floorY + 2, z });
  const safe = feet !== null && head !== null && PASSABLE_TYPES.has(feet) && PASSABLE_TYPES.has(head);
  return { x, z, floorY, floorType, feet, head, safe };
}

// 広場周辺 (鐘・掲示板の周囲 x=4..12, z=15..19) を全カラム実測してログに残す。
// 広場内側 (x=2..14, z=2..14) は床上面 y=63 のカラム数だけ要約する。
function scanArrivalArea(tag) {
  const dim = world.getDimension("overworld");
  const results = [];
  for (let x = 4; x <= 12; x++) {
    for (let z = 15; z <= 19; z++) {
      const info = columnInfo(dim, x, z);
      if (!info) { console.log(`[autocity][scan:${tag}] (${x},${z}) 未読込のため判定不可`); continue; }
      results.push(info);
      console.log(`[autocity][scan:${tag}] (${x},${z}) 床上面=${info.floorY === null ? "なし" : "y" + info.floorY} 床=${info.floorType} 足元=${info.feet} 頭=${info.head} 安全=${info.safe ? "はい" : "いいえ"}`);
    }
  }
  let interiorTotal = 0, interiorOk = 0;
  const anomalies = [];
  for (let x = 2; x <= 14; x++) {
    for (let z = 2; z <= 14; z++) {
      const info = columnInfo(dim, x, z);
      if (!info) continue;
      interiorTotal++;
      if (info.floorY === 63) interiorOk++;
      else anomalies.push(`(${x},${z})=${info.floorY === null ? "なし" : "y" + info.floorY}`);
    }
  }
  console.log(`[autocity][scan:${tag}] 広場内側: 床上面 y=63 のカラム ${interiorOk}/${interiorTotal}${anomalies.length ? " / 例外: " + anomalies.slice(0, 12).join(" ") : ""}`);
  return results;
}

// 到着アプローチ (x=4..12, z=16..19) の y64..78 に残っている自然地形などを一度だけ除去する。
// 設計ではこの範囲は床 (y63) の上が空気のはずで、初期配置の空抜き fill が
// 体積上限で失敗した疑いがある。除去後に照明 (柵+ランタン) は置き直す (冪等)。
async function repairArrivalZone(tag) {
  if (world.getDynamicProperty(ARRIVAL_REPAIR_KEY)) return;
  const dim = world.getDimension("overworld");
  let cleared = 0;
  for (let x = 4; x <= 12; x++) {
    for (let z = 16; z <= 19; z++) {
      for (let y = 64; y <= 78; y++) {
        const t = getBlockTypeSafe(dim, { x, y, z });
        if (t === null || t === "minecraft:air") continue;
        if (setBlockSafe(dim, { x, y, z }, "minecraft:air")) cleared++;
      }
    }
  }
  try { await dim.runCommandAsync("function setup_lights"); } catch (e) { console.log(`[autocity][arrival:${tag}] setup_lights の再実行に失敗: ${e}`); }
  world.setDynamicProperty(ARRIVAL_REPAIR_KEY, true);
  console.log(`[autocity][arrival:${tag}] 到着アプローチ (x4..12, z16..19, y64..78) の埋没ブロックを ${cleared} 件除去しました`);
}

// 広場と到着アプローチ (x=2..14, z=2..19) の上空を一度だけ掘削して空に開く。
// 実測で判明した根本原因: この一帯はメサ (荒野) の山の中にあり、自然地形の上面は
// y82〜84 以上。初期配置の空抜き fill (-18 64 -18 へ 36 80 36) は体積 51,425 で
// 統合版の fill 上限 32,768 を超えて失敗したらしく、街の構造物だけが岩盤の中に
// 置かれていた。広場の構造物 (井戸の輪と屋根・鐘・看板・箱・柵・ランタン) は
// 保存対象として残し、それ以外の y64..100 を空気に戻す。
const ARRIVAL_EXCAVATE_KEY = "autocity:arrival_excavate_v1";
const EXCAVATE_PRESERVE = new Set([
  "minecraft:bell", "minecraft:chest", "minecraft:standing_sign", "minecraft:wall_sign",
  "minecraft:oak_fence", "minecraft:lantern", "minecraft:soul_lantern",
  "minecraft:cobblestone", "minecraft:oak_planks",
]);
async function excavateArrivalArea(tag) {
  if (world.getDynamicProperty(ARRIVAL_EXCAVATE_KEY)) return;
  const dim = world.getDimension("overworld");
  let cleared = 0, preserved = 0;
  for (let x = 2; x <= 14; x++) {
    for (let z = 2; z <= 19; z++) {
      for (let y = 64; y <= 100; y++) {
        const t = getBlockTypeSafe(dim, { x, y, z });
        if (t === null || t === "minecraft:air") continue;
        if (EXCAVATE_PRESERVE.has(t)) { preserved++; continue; }
        if (setBlockSafe(dim, { x, y, z }, "minecraft:air")) cleared++;
      }
    }
  }
  // 巻き込まれうる小物 (鐘・照明) は冪等な補修関数で置き直す
  try { await dim.runCommandAsync("function setup_repairs"); } catch (e) { console.log(`[autocity][arrival:${tag}] setup_repairs の再実行に失敗: ${e}`); }
  try { await dim.runCommandAsync("function setup_lights"); } catch (e) { console.log(`[autocity][arrival:${tag}] setup_lights の再実行に失敗: ${e}`); }
  world.setDynamicProperty(ARRIVAL_EXCAVATE_KEY, true);
  console.log(`[autocity][arrival:${tag}] 広場と到着アプローチ (x2..14, z2..19, y64..100) を掘削しました: ${cleared} 件除去 / 構造物 ${preserved} 件保存`);
}

// 実測から到着地点を決める。保存済みの地点があれば実測で再検証し、
// 駄目になっていれば走査し直して選び直す。決まれば既定スポーンも追随させる。
function resolveArrival(tag) {
  const dim = world.getDimension("overworld");
  const stored = loadJson(ARRIVAL_KEY, null);
  if (stored) {
    const spot = findSafeStand(dim, Math.floor(stored.x), Math.floor(stored.z), Math.floor(stored.y));
    if (spot && Math.abs(spot.y - stored.y) <= 2) {
      arrivalCache = { x: spot.x, y: spot.y, z: spot.z };
      console.log(`[autocity][arrival:${tag}] 保存済みの到着地点 (${arrivalCache.x}, ${arrivalCache.y}, ${arrivalCache.z}) は実測で安全でした (足場=${spot.below})`);
      return arrivalCache;
    }
    console.log(`[autocity][arrival:${tag}] 保存済みの到着地点が安全でなくなっているため選び直します`);
  }
  const results = scanArrivalArea(tag);
  const candidates = results.filter((r) => r.safe && r.floorY !== null && r.floorY >= 61 && r.floorY <= 67);
  if (candidates.length === 0) {
    console.log(`[autocity][arrival:${tag}] 安全な到着カラムが見つかりませんでした`);
    return null;
  }
  // 設計カラム (8,17) に近く、床上面が設計どおり y=63 のカラムを優先する
  const score = (r) => (r.floorY === 63 ? 0 : 100)
    + (Math.abs(r.x - ARRIVAL_DESIGN_POINT.x) + Math.abs(r.z - 17)) * 2
    + (Math.abs(r.x - 8) + Math.abs(r.z - 15));
  candidates.sort((a, b) => score(a) - score(b));
  const chosen = candidates[0];
  arrivalCache = { x: chosen.x + 0.5, y: chosen.floorY + 1, z: chosen.z + 0.5 };
  saveJson(ARRIVAL_KEY, arrivalCache);
  console.log(`[autocity][arrival:${tag}] 到着地点を実測で決定: (${arrivalCache.x}, ${arrivalCache.y}, ${arrivalCache.z}) 床=${chosen.floorType} (y${chosen.floorY}) 足元=${chosen.feet} 頭=${chosen.head}`);
  return arrivalCache;
}

// 実測スキャン (補修前) → 埋没の補修 → 到着地点の決定 → 既定スポーン追随、を一括で行う
async function prepareArrival(tag) {
  if (arrivalPrepared) return arrivalCache;
  if (arrivalPreparing) return null;
  if (!cityConfirmedPresent()) {
    console.log(`[autocity][arrival:${tag}] 街の実在が確認できないため到着地点の決定を見送ります`);
    return null;
  }
  arrivalPreparing = true;
  try {
    const before = scanArrivalArea(tag + ":before");
    const design = before.find((r) => r.x === Math.floor(ARRIVAL_DESIGN_POINT.x) && r.z === 17);
    if (design) {
      console.log(`[autocity][arrival:${tag}] 旧到着カラム (8,17) の実態: 床上面=${design.floorY === null ? "なし" : "y" + design.floorY} 床=${design.floorType} 足元(y${(design.floorY ?? 63) + 1})=${design.feet} 頭=${design.head} 安全=${design.safe ? "はい" : "いいえ"}`);
    }
    await repairArrivalZone(tag);
    await excavateArrivalArea(tag);
    const arrival = resolveArrival(tag);
    if (arrival) {
      try {
        world.setDefaultSpawnLocation({ x: Math.floor(arrival.x), y: arrival.y, z: Math.floor(arrival.z) });
        console.log(`[autocity][arrival:${tag}] 既定スポーン地点を実測済みの到着地点 (${arrival.x}, ${arrival.y}, ${arrival.z}) に設定しました`);
      } catch (e) { console.log(`[autocity][arrival:${tag}] 既定スポーン地点の設定に失敗: ${e}`); }
      arrivalPrepared = true;
    }
    return arrival;
  } finally {
    arrivalPreparing = false;
  }
}

// 指定カラムで、足元Yの希望値から上下に探して「足場が固体・足元と頭が空いている」位置を返す
function findSafeStand(dim, cx, cz, baseY) {
  const offsets = [0, 1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6];
  for (const dy of offsets) {
    const y = baseY + dy;
    const below = getBlockTypeSafe(dim, { x: cx, y: y - 1, z: cz });
    const feet = getBlockTypeSafe(dim, { x: cx, y, z: cz });
    const head = getBlockTypeSafe(dim, { x: cx, y: y + 1, z: cz });
    if (below === null || feet === null || head === null) continue;
    if (PASSABLE_TYPES.has(below) || LIQUID_TYPES.has(below)) continue;
    if (!PASSABLE_TYPES.has(feet) || !PASSABLE_TYPES.has(head)) continue;
    return { x: cx + 0.5, y, z: cz + 0.5, below, feet, head };
  }
  return null;
}

// テレポートの安全化: 移動直前に行き先を検査し、安全な位置にだけ移す。
// 安全な位置が見つからなければ移動せず、ログに残す。
function safeTeleport(player, target, reason) {
  const dim = player.dimension;
  const spot = findSafeStand(dim, Math.floor(target.x), Math.floor(target.z), Math.floor(target.y));
  if (!spot) {
    console.log(`[autocity][teleport] ${player.name}: 安全な移動先が見つからないため移動しません (希望: ${target.x}, ${target.y}, ${target.z} / ${reason})`);
    return false;
  }
  try {
    player.teleport({ x: spot.x, y: spot.y, z: spot.z });
    console.log(`[autocity][teleport] ${player.name} を (${spot.x}, ${spot.y}, ${spot.z}) へ移動しました (足場=${spot.below} / ${reason})`);
    return true;
  } catch (e) {
    console.log(`[autocity][teleport] ${player.name} の移動に失敗: ${e}`);
    return false;
  }
}

// 参加時救出 (恒常): 到着タグの有無によらず、足元・頭が塞がっていたら
// 実測済みの到着地点へ移す。未読込の場合は判定しない (誤救出を防ぐ)。
function checkRescue(player) {
  try {
    if (!arrivalCache) return;
    const loc = player.location;
    const dim = player.dimension;
    const fx = Math.floor(loc.x), fy = Math.floor(loc.y), fz = Math.floor(loc.z);
    const feet = getBlockTypeSafe(dim, { x: fx, y: fy, z: fz });
    const head = getBlockTypeSafe(dim, { x: fx, y: fy + 1, z: fz });
    if (feet === null || head === null) return;
    if (PASSABLE_TYPES.has(feet) && PASSABLE_TYPES.has(head)) return;
    console.log(`[autocity][rescue] ${player.name} の足元/頭が塞がっています (足元=${feet} 頭=${head} @ ${fx},${fy},${fz})。安全地点へ救出します`);
    if (safeTeleport(player, arrivalCache, "参加時救出")) {
      try { player.sendMessage("§e[自律都市] 壁の中にいたため、広場の安全な場所へ移動しました。"); } catch (e) { /* ignore */ }
    }
  } catch (e) { console.log(`[autocity][rescue] 判定に失敗: ${e}`); }
}

// 既設の街への小さな補修 (鐘の置き直し) を一度だけ適用する
async function applyRepairs() {
  if (world.getDynamicProperty(REPAIRS_KEY)) return;
  const dim = world.getDimension("overworld");
  try {
    const res = await dim.runCommandAsync("function setup_repairs");
    world.setDynamicProperty(REPAIRS_KEY, true);
    console.log(`[autocity][setup] function setup_repairs: 実行完了 (successCount=${res ? res.successCount : "?"})`);
  } catch (e) {
    console.log(`[autocity][setup] function setup_repairs: 失敗: ${e}`);
  }
}
// 到着まわりの照明 (setup_lights) を一度だけ適用する
async function applyArrivalLights() {
  if (world.getDynamicProperty(LIGHTS_KEY)) return;
  const dim = world.getDimension("overworld");
  try {
    const res = await dim.runCommandAsync("function setup_lights");
    world.setDynamicProperty(LIGHTS_KEY, true);
    console.log(`[autocity][setup] function setup_lights: 実行完了 (successCount=${res ? res.successCount : "?"})`);
  } catch (e) {
    console.log(`[autocity][setup] function setup_lights: 失敗: ${e}`);
  }
}
function getBrain(entity) {
  try {
    const raw = entity.getDynamicProperty(BRAIN_KEY);
    if (typeof raw === "string" && raw.length > 0) return JSON.parse(raw);
  } catch (e) { /* fall through */ }
  return null;
}
function saveBrain(entity, brain) {
  try { entity.setDynamicProperty(BRAIN_KEY, JSON.stringify(brain)); } catch (e) { /* ignore */ }
}
// belief の正規形: origin (永続する起点) と sourceChain (直近の経路) を分離する (H-5)
function normalizeBelief(b, claim) {
  if (!b) return b;
  if (!b.origin) b.origin = (b.sourceChain && b.sourceChain[0]) || b.source || (claim ? claim.origin : null) || "自分";
  if (!Array.isArray(b.sourceChain)) b.sourceChain = b.source ? [b.source] : [];
  return b;
}

// ============================================================
// 住民の頭脳: 信頼 / Assertion / 初期化 / 意図 / 伝播
// ============================================================

// 出典への信頼: 話題に詳しい職業ほど重い + プレイヤーは強め。
// H-4 経路2: 誤伝が確定した出典は、他の Claim でも信頼が下がる
function trustIn(brain, sourceName, sourceJob, topic, sc) {
  let trust = 0.45;
  if (sourceName === brain.name) return 1.0;
  const expertise = {
    water: ["漁師", "農民"],
    food: ["農民", "羊飼い"],
    trade: ["鍛冶屋", "製図家", "石工"],
    safety: ["聖職者", "石工"],
  };
  if ((expertise[topic] || []).includes(sourceJob)) trust += 0.3;
  if (sourceJob === "司書") trust += 0.1;
  if (sourceName.startsWith("player:")) trust = 0.8;
  if (sc && Array.isArray(sc.discreditedSources) && sc.discreditedSources.includes(sourceName)) trust -= 0.15;
  return clamp01(trust);
}

// Belief -> Assertion の分離 (核)。H-4 経路3: 物理的証拠を未確認の伏線 Claim は
// 「証拠不足で様子見」になりやすく、強度が高くないと口に出さない
function willAssert(brain, claimId, sc) {
  const claims = getClaims();
  const claim = claims[claimId];
  const b = brain.beliefs[claimId];
  if (!claim || !b || claim.dormant) return false;
  const interest = brain.interests?.[claim.topic] ?? 0.3;
  if (b.strength < 0.55) return false;
  if (!(interest >= 0.4 || b.strength >= 0.85)) return false;
  if (sc && CLUE_CLAIMS.includes(claimId) && brain.name !== claim.origin) {
    const clue = sc.clues[claimId];
    if (clue && !clue.signRead && b.strength < 0.85) return false; // 証拠不足で様子見
  }
  return true;
}

// 住民の見た目: RESIDENTS の並び順 = RP 側の個体テクスチャ (variant 0..7 -> aoi/tetsuya/shiori/kaito/megu/souta/ritsu/daichi)。
// BP の autocity:set_skin_<idx> イベントで minecraft:variant を切り替え、RP のレンダーコントローラが query.variant で描き分ける
const skinAppliedTo = new Map(); // entity.id -> 適用済み skin index (このスクリプトセッション内)
function applyResidentSkin(entity, name) {
  const idx = RESIDENTS.findIndex((r) => r.name === name);
  if (idx < 0) return;
  if (skinAppliedTo.get(entity.id) === idx) return;
  try { entity.triggerEvent(`autocity:set_skin_${idx}`); } catch (e) { /* ignore */ }
  skinAppliedTo.set(entity.id, idx);
  if (skinAppliedTo.size > 128) skinAppliedTo.clear(); // 肥大化防止 (再適用は無害)
}

// 歩行速度の個人差: RESIDENTS の pace を BP のコンポーネントグループで切り替える
const paceAppliedTo = new Map(); // entity.id -> 適用済み pace
function applyResidentPace(entity, name) {
  const profile = RESIDENTS.find((r) => r.name === name);
  if (!profile || !profile.pace) return;
  if (paceAppliedTo.get(entity.id) === profile.pace) return;
  try { entity.triggerEvent(`autocity:set_pace_${profile.pace}`); } catch (e) { /* ignore */ }
  paceAppliedTo.set(entity.id, profile.pace);
  if (paceAppliedTo.size > 128) paceAppliedTo.clear();
}

// 頭脳の項目の移行: 行動AIの作り込み (NPC_AI_DESIGN) で増えた項目を、
// 既存ワールドの頭脳へ既定値で補う (信念や意図などの既存状態は壊さない)
function migrateBrainFields(entity, brain) {
  let changed = false;
  if (typeof brain.savingsStage !== "number") { brain.savingsStage = 1; changed = true; }
  if (typeof brain.desireProgress !== "number") { brain.desireProgress = 0; changed = true; }
  if (typeof brain.desireDay !== "number") { brain.desireDay = -1; changed = true; }
  if (!Array.isArray(brain.intentLog)) { brain.intentLog = []; changed = true; }
  if (typeof brain.intentLogDay !== "number") { brain.intentLogDay = absDay(); changed = true; }
  if (!brain.needs) { brain.needs = { hunger: 0.3, fatigue: 0.2, social: 0.5 }; changed = true; }
  if (changed) saveBrain(entity, brain);
  return brain;
}

// 頭脳の割り当て先を「最も近い扉前 (持ち場)」で決めるための対応表。
// 住民は setup.mcfunction が各家の扉前 (RESIDENT_POSTS の並び = 家1..8) に
// summon するため、スポーン位置がそのまま「誰の家の住民か」を決める。
// 以前は getEntities の発見順に RESIDENTS を配っていたため、名前と家が
// ずれていた (家ごとの設計と住民が食い違う状態だった)。
function profileForLocation(loc, takenNames) {
  const order = RESIDENT_POSTS.map((p, i) => ({ i, d: (p.x - loc.x) ** 2 + (p.z - loc.z) ** 2 }))
    .sort((a, b) => a.d - b.d);
  for (const { i } of order) {
    if (!takenNames.includes(RESIDENTS[i].name)) return RESIDENTS[i];
  }
  return RESIDENTS.find((r) => !takenNames.includes(r.name)) || null;
}

function ensureResidents() {
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  let assigned = loadJson(ASSIGN_KEY, []);
  // 既に頭脳を持つ住民の名前も「使用済み」として扱う (ASSIGN_KEY との不整合対策)
  for (const entity of residents) {
    const b = getBrain(entity);
    if (b && !assigned.includes(b.name)) assigned.push(b.name);
  }
  for (const entity of residents) {
    const existingBrain = getBrain(entity);
    if (existingBrain) {
      migrateBrainFields(entity, existingBrain);
      applyResidentSkin(entity, existingBrain.name);
      applyResidentPace(entity, existingBrain.name);
      continue;
    }
    const profile = profileForLocation(entity.location, assigned);
    if (!profile) continue;
    assigned.push(profile.name);
    const beliefs = {};
    for (const [claimId, strength] of Object.entries(profile.initialBeliefs)) {
      beliefs[claimId] = {
        strength,
        origin: INITIAL_CLAIMS[claimId] ? INITIAL_CLAIMS[claimId].origin : "自分",
        source: INITIAL_CLAIMS[claimId] ? INITIAL_CLAIMS[claimId].origin : "自分",
        sourceChain: [INITIAL_CLAIMS[claimId] ? INITIAL_CLAIMS[claimId].origin : "自分"],
        heardCount: 0,
      };
    }
    const brain = {
      name: profile.name,
      job: profile.job,
      interests: { ...profile.interests },
      beliefs,
      needs: { hunger: 0.3, fatigue: 0.2, social: 0.5 },
      intent: { action: "持ち場で働く", reason: "朝の決まりごと", dest: "work" },
      savingsStage: 1,      // 貯え段階 (0=苦しい / 1=普通 / 2=余裕)。§4.4 の導出値
      desireProgress: 0,    // 欲求の準備が進んだ日数
      desireDay: -1,        // 最後に欲求の準備をした日
      intentLog: [],        // 今日の意図の履歴 (軽量な memory stream。脳サービスへ渡す)
      intentLogDay: absDay(),
    };
    saveBrain(entity, brain);
    try { entity.nameTag = profile.name; } catch (e) { /* ignore */ }
    applyResidentSkin(entity, profile.name);
    applyResidentPace(entity, profile.name);
  }
  saveJson(ASSIGN_KEY, assigned);
  reconcileResidentAssignments(residents);
  return residents.filter((e) => getBrain(e));
}

// 名前と家の対応の是正: 発見順割り当ての名残で頭脳 (名前) と物理的な家が
// ずれている住民がいたら、頭脳ごと入れ替えて「家 i の住民 = RESIDENTS[i]」
// にそろえる。信念などの状態は頭脳に含まれるため名前と一緒に移動する
// (人格と記憶は名前側に属する、という整理)。
// 家の判定は homes 記録 (実際に立っていた扉前から確定した持ち場) を優先し、
// 無い住民は現在地の最寄りの扉前で補う。全員そろっていないとき
// (チャンク未読込で一部しか見えていないとき) は判定しない。
function reconcileResidentAssignments(residents) {
  const brained = [];
  for (const e of residents) { const b = getBrain(e); if (b) brained.push({ e, b }); }
  if (brained.length !== RESIDENTS.length) return;
  const homes = getHomes();
  const usedPosts = new Set();
  const postOf = new Map(); // entity.id -> 持ち場の添字
  for (const { e, b } of brained) {
    const rec = homes[b.name];
    if (rec && Number.isInteger(rec.post)) {
      if (usedPosts.has(rec.post)) return; // 記録が重なっている場合は手を付けない
      usedPosts.add(rec.post); postOf.set(e.id, rec.post);
    }
  }
  for (const { e, b } of brained) {
    if (postOf.has(e.id)) continue;
    let best = -1, bestD = Infinity;
    RESIDENT_POSTS.forEach((p, i) => {
      if (usedPosts.has(i)) return;
      const d = (p.x - e.location.x) ** 2 + (p.z - e.location.z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best < 0) return;
    usedPosts.add(best); postOf.set(e.id, best);
  }
  const brainByName = new Map(brained.map(({ b }) => [b.name, b]));
  let changed = false;
  for (const { e, b } of brained) {
    const want = RESIDENTS[postOf.get(e.id)];
    if (!want || b.name === want.name) continue;
    const target = brainByName.get(want.name);
    if (!target) return; // 対応する頭脳が無い場合は手を付けない
    saveBrain(e, target);
    try { e.nameTag = target.name; } catch (err) { /* ignore */ }
    skinAppliedTo.delete(e.id);
    applyResidentSkin(e, target.name);
    paceAppliedTo.delete(e.id);
    applyResidentPace(e, target.name);
    console.log(`[autocity][assign] 「${b.name}」と表示されていた住民は家${postOf.get(e.id) + 1}の住民でした。頭脳を「${target.name}」に是正しました`);
    changed = true;
  }
  // 家の記録は添字どおりに作り直す (以降は homes も決定的になる)
  const rebuilt = {};
  RESIDENTS.forEach((r, i) => { rebuilt[r.name] = { post: i, door: RESIDENT_POSTS[i], inside: RESIDENT_INTERIORS[i] }; });
  if (JSON.stringify(rebuilt) !== JSON.stringify(homes)) saveJson(HOMES_KEY, rebuilt);
  if (changed) console.log("[autocity][assign] 名前と家の対応を是正しました (家1=アオイ/家2=テツヤ/家3=シオリ/家4=カイト/家5=メグ/家6=ソウタ/家7=リツ/家8=ダイチ)");
}

// ============================================================
// 天気の追跡: Utility の配慮事項の1つとして使う (雨の間は屋外より
// 家を選ぶ分岐)。安定版 API に天気の取得手段は無いため、変化イベントで
// 保持する。購読できない版では Clear のまま (天気の配慮だけが無効化され、
// 他の判断は従来どおり動く)
// ============================================================
let currentWeather = "Clear";
try {
  world.afterEvents.weatherChange.subscribe((ev) => {
    try {
      currentWeather = String(ev.newWeather || "Clear");
      console.log(`[autocity][weather] 天気が ${currentWeather} になりました`);
    } catch (e) { /* ignore */ }
  });
} catch (e) { console.log(`[autocity][weather] weatherChange の購読に失敗しました (天気の配慮は無効): ${e}`); }
function isRaining() { return currentWeather === "Rain" || currentWeather === "Thunder"; }

// ============================================================
// needs の動態と意図選択 (NPC_AI_DESIGN §2)
// - needs は The Sims 型: 時間で不足が増え、合う行動で下がる。増減の速さは
//   住民ごとの needsRate で変える (個人差)
// - 意図選択は Utility 型: 候補 (広告) に配慮事項 (時刻・needs・信念×関心・
//   貯え段階・欲求) のスコアを付け、最大のものを選ぶ。意図には行き先 (dest)
//   を持たせ、生活リズム側が POI で実現できる範囲で体へ結びつける
// - 物語のゲート (決着後・T6・結論 Claim) は Utility より上に残し、
//   スコアでは覆らないようにする
// ============================================================
function updateNeeds(entity, brain, residents) {
  const profile = RESIDENTS.find((r) => r.name === brain.name);
  const rate = (profile && profile.needsRate) || { hunger: 1.0, fatigue: 1.0, social: 1.0 };
  if (!brain.needs) brain.needs = { hunger: 0.3, fatigue: 0.2, social: 0.5 };
  const n = brain.needs;
  const tod = world.getTimeOfDay();
  const phase = lifePhase(tod);
  // 空腹: 日中に増える (仕事中は速い)。食事の意図と夜で下がる
  n.hunger = clamp01(n.hunger + 0.006 * rate.hunger * (phase === "work" ? 1.3 : 1.0));
  if (brain.intent && brain.intent.action === "家で食事をとる") n.hunger = clamp01(n.hunger - 0.06);
  if (phase === "home") n.hunger = Math.max(0.2, n.hunger - 0.01);
  // 疲労: 起きている間に増え、夜 (就寝フェーズ) に戻る
  if (phase === "home") n.fatigue = clamp01(n.fatigue - 0.07);
  else n.fatigue = clamp01(n.fatigue + 0.005 * rate.fatigue);
  // 社交: 一人でいる時間に増え、他の住民の近くにいると下がる
  let near = 0;
  for (const other of residents) {
    if (other.id !== entity.id && dist2(other.location, entity.location) <= 64) near++;
  }
  if (near > 0) n.social = clamp01(n.social - 0.035);
  else n.social = clamp01(n.social + 0.004 * rate.social);
  n.hunger = round2(n.hunger); n.fatigue = round2(n.fatigue); n.social = round2(n.social);
}

// 意図の履歴 (軽量な memory stream): 意図が変わったときだけ記録し、
// 夕方の脳サービスへ「今日どう過ごしたか」として渡す
function recordIntentLog(brain) {
  const today = absDay();
  if (brain.intentLogDay !== today) { brain.intentLog = []; brain.intentLogDay = today; }
  if (!Array.isArray(brain.intentLog)) brain.intentLog = [];
  const last = brain.intentLog[brain.intentLog.length - 1];
  if (!last || last.action !== brain.intent.action) {
    brain.intentLog.push({ tod: world.getTimeOfDay(), action: brain.intent.action });
    if (brain.intentLog.length > 14) brain.intentLog.splice(0, brain.intentLog.length - 14);
  }
}

// 脳プランの文章から行き先を推定する (プランには dest が無いため)
function inferDestFromText(text) {
  const t = String(text || "");
  if (/井戸|広場|皆と|集ま/.test(t)) return "plaza";
  if (/家で|自宅|休|食事|寝/.test(t)) return "home";
  if (/塔/.test(t)) return "tower";
  return "work";
}

function evaluateIntent(entity, brain) {
  const claims = getClaims();
  const tod = world.getTimeOfDay();
  const well = brain.beliefs["well_water_low"];
  const cause = brain.beliefs["cause_below_tower"];
  const sc = getScenario();

  // --- 物語のゲート (Utility の上。スコアでは覆らない) ---
  if (sc.phase === "resolved") {
    const label = { A: "戦いで主を倒した", B: "主と約束を結んだ", C: "封印を直して主を眠らせた" }[sc.resolution] || "";
    brain.intent = { action: "結末の後の街で暮らす", reason: `シナリオは ${label} ことで閉じた (街の状態は翌朝の変化で反映済み)`, dest: "town" };
    recordIntentLog(brain);
    saveBrain(entity, brain);
    return;
  }
  if (sc.t6Fired && tod >= 13000 && (brain.beliefs["sound_below_well"]?.strength ?? 0) >= 0.5
      && dist2(entity.location, WELL) <= 144) {
    brain.intent = { action: "井戸の音が気になって眠れない", reason: "封印が解けた後も、井戸の底の音が続いているから (T6)", dest: "plaza" };
    recordIntentLog(brain);
    saveBrain(entity, brain);
    return;
  }
  if ((sc.phase === "clues" || sc.phase === "unsealed" || sc.phase === "confrontation") && cause && cause.strength >= 0.6) {
    brain.intent = {
      action: "塔の地下の話を確かめたがる",
      reason: `結論「${claims.cause_below_tower.text}」を強く信じている (強度${round2(cause.strength)}, 起点: ${cause.origin}, 経路: ${cause.sourceChain.join("→")}) から`,
      dest: "tower",
    };
    recordIntentLog(brain);
    saveBrain(entity, brain);
    return;
  }

  // --- 日常: Utility で選ぶ ---
  const profile = RESIDENTS.find((r) => r.name === brain.name) || {};
  const needs = brain.needs || { hunger: 0.3, fatigue: 0.2, social: 0.5 };
  const prevAction = brain.intent ? brain.intent.action : "";
  const cands = [];
  const add = (key, action, reason, dest, score) => { if (score > 0) cands.push({ key, action, reason, dest, score }); };

  // 脳サービス (外付けLLM) の意図プラン: 物語ゲートの次に強い候補として入る
  // (従来は日中無条件で優先。体の都合が限界のときだけ日常側が勝つ余地を残す)
  if (brain.intentPlan && brain.intentPlan.day === absDay() && tod < 11000) {
    add("plan", brain.intentPlan.action, brain.intentPlan.reason, inferDestFromText(brain.intentPlan.action), 0.86);
  }
  // 井戸の確認 (信念×関心)。行き先は井戸のある広場
  if (well && well.strength >= 0.7 && (brain.interests?.water ?? 0) >= 0.6) {
    add("well", "井戸の様子を確認しに行く",
      `「${claims.well_water_low.text}」を強く信じている (強度${round2(well.strength)}, 起点: ${well.origin}) し、水は自分の仕事に直結するから`,
      "plaza", 0.45 + 0.35 * ((well.strength - 0.7) / 0.3));
  } else if (well && well.strength >= 0.55) {
    add("talk", "広場で井戸の話をする",
      `「${claims.well_water_low.text}」をそれなりに信じている (強度${round2(well.strength)}, 起点: ${well.origin}) から様子を聞きたい`,
      "plaza", 0.35 + 0.30 * needs.social + 0.20 * ((well.strength - 0.55) / 0.45));
  }
  // 夕方の集まり (社交の不足で強まる)
  if (tod >= 9000 && tod < 12000) {
    add("gather", "広場で皆と過ごす", "夕方の集まりの時間だから", "plaza", 0.50 + 0.40 * needs.social);
  }
  // 雨宿り (天気の配慮): 雨の間は屋外の仕事 (0.42) より家にいることを
  // 選びやすくする。物語ゲートと脳プラン (0.86) よりは弱く置き、
  // 判断の分岐としてログの reason に残る
  if (isRaining() && tod >= 2000 && tod < 12000) {
    add("shelter", "家で雨宿りをする", "雨が降っているから", "home", 0.58);
  }
  // 就寝 (夜、または疲労が限界)
  if (tod >= 12000 && tod < 22000) {
    add("sleep", "寝る支度をする", "夜になったから", "home", 0.92);
  } else if (needs.fatigue >= 0.85) {
    add("sleep", "寝る支度をする", `疲れが限界に近いから (疲労${round2(needs.fatigue)})`, "home", 0.30 + 0.55 * needs.fatigue);
  }
  // 食事・休息 (体の都合)
  if (needs.hunger >= 0.5) {
    add("eat", "家で食事をとる", `空腹が進んでいるから (空腹${round2(needs.hunger)})`, "home", 0.25 + 0.50 * needs.hunger);
  }
  if (needs.fatigue >= 0.55 && tod < 12000) {
    add("rest", "家で少し休む", `疲れがたまっているから (疲労${round2(needs.fatigue)})`, "home", 0.20 + 0.45 * needs.fatigue);
  }
  // 欲求の準備 (§4.3)。日中のみ。選ばれた日は準備が1日進む
  if (profile.desire && tod >= 2000 && tod < 9000) {
    add("desire", profile.desire.prep,
      `欲求「${profile.desire.text}」のため (貯え段階${brain.savingsStage ?? 1} / 準備${brain.desireProgress ?? 0}日)`,
      profile.desire.dest, 0.22 + 0.13 * (brain.savingsStage ?? 1));
  }
  // 仕事 (既定の候補)
  add("work", `${brain.job}として持ち場で働く`, "日課の時間帯だから", "work", (tod >= 2000 && tod < 9000) ? 0.42 : 0.26);

  // commitment (BDI): 前回と同じ行動には小さな固執ボーナス
  for (const c of cands) if (c.action === prevAction) c.score += 0.04;
  cands.sort((a, b) => b.score - a.score);
  const win = cands[0];
  brain.intent = { action: win.action, reason: win.reason, dest: win.dest };

  // 欲求の進行: 準備の意図が選ばれた日は準備が進み、3日ごとに貯え段階が
  // 上がりうる (物語の危機の間は上がらない)。段階は導出値 (§4.4)
  if (win.key === "desire" && brain.desireDay !== absDay()) {
    brain.desireDay = absDay();
    brain.desireProgress = (brain.desireProgress ?? 0) + 1;
    const crisis = sc.phase === "rumor" || sc.phase === "clues";
    if (!crisis && brain.desireProgress % 3 === 0 && (brain.savingsStage ?? 1) < 2) {
      brain.savingsStage = (brain.savingsStage ?? 1) + 1;
      console.log(`[autocity][life] ${brain.name} の貯え段階が ${brain.savingsStage} になりました (欲求の準備 ${brain.desireProgress} 日)`);
    }
  }
  recordIntentLog(brain);
  saveBrain(entity, brain);
}

// belief を1件書き換える共通処理。反証 (H-4 経路1): 対立 Claim があれば同時に下げる
function applyBeliefChange(brain, claimId, nextStrength, sourceName, chain, claims) {
  const cur = normalizeBelief(brain.beliefs[claimId], claims[claimId]) || { strength: 0.1, origin: claims[claimId]?.origin || sourceName, source: "", sourceChain: [], heardCount: 0 };
  brain.beliefs[claimId] = {
    strength: round2(nextStrength),
    origin: cur.origin || claims[claimId]?.origin || sourceName,
    source: sourceName,
    sourceChain: chain.slice(-5),
    heardCount: (cur.heardCount || 0) + 1,
  };
  const opp = claims[claimId] && claims[claimId].opposes;
  if (opp && brain.beliefs[opp]) {
    const ob = normalizeBelief(brain.beliefs[opp], claims[opp]);
    const drop = (nextStrength - cur.strength) * 0.8;
    if (drop > 0) brain.beliefs[opp] = { ...ob, strength: round2(clamp01(ob.strength - drop)) };
  }
}

// Claim の伝播: 近くの住民同士の出会い
function propagate(residents, sc) {
  const claims = getClaims();
  for (const speaker of residents) {
    const sBrain = getBrain(speaker);
    if (!sBrain) continue;
    for (const listener of residents) {
      if (listener.id === speaker.id) continue;
      if (dist2(listener.location, speaker.location) > 64) continue; // 8ブロック以内
      const lBrain = getBrain(listener);
      if (!lBrain) continue;
      let changed = false;
      for (const claimId of Object.keys(claims)) {
        if (!willAssert(sBrain, claimId, sc)) continue;
        const claim = claims[claimId];
        const current = normalizeBelief(lBrain.beliefs[claimId], claim) || { strength: 0.1, origin: claim.origin, source: "", sourceChain: [], heardCount: 0 };
        const trust = trustIn(lBrain, sBrain.name, sBrain.job, claim.topic, sc);
        const interest = lBrain.interests[claim.topic] ?? 0.3;
        const delta = 0.22 * trust * (0.3 + interest);
        const next = clamp01(current.strength + delta * (1 - current.strength));
        if (next - current.strength < 0.01) continue;
        const chain = [...current.sourceChain];
        if (chain.length === 0 && claim.origin) chain.push(claim.origin);
        if (!chain.includes(sBrain.name)) chain.push(sBrain.name);
        applyBeliefChange(lBrain, claimId, next, sBrain.name, chain, claims);
        changed = true;
      }
      if (changed) saveBrain(listener, lBrain);
    }
  }
}

function countBelievers(residents, claimId) {
  let n = 0;
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (!brain) continue;
    const b = brain.beliefs[claimId];
    if (b && b.strength >= 0.5) n++;
  }
  return n;
}
function residentBrain(residents, name) {
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (brain && brain.name === name) return { entity, brain };
  }
  return null;
}
// 指定住民へ Claim の種をまく (出典つき)
function seedBeliefTo(residents, name, claimId, strength, sourceName, chain) {
  const hit = residentBrain(residents, name);
  if (!hit) return false;
  const claims = getClaims();
  const cur = normalizeBelief(hit.brain.beliefs[claimId], claims[claimId]);
  const next = Math.max(strength, cur ? cur.strength : 0);
  const newChain = chain && chain.length ? chain : [sourceName];
  applyBeliefChange(hit.brain, claimId, next, sourceName, newChain, claims);
  saveBrain(hit.entity, hit.brain);
  return true;
}

// ============================================================
// 伏線・結論生成・誤伝 (序章の進行)
// ============================================================

// 伏線の回収状況を再計算し、派生イベント (結論生成/T4/T5/誤伝) を起こす
function updateClues(residents) {
  const sc = getScenario();
  const claims = getClaims();
  let recoveredCount = 0;
  for (const claimId of CLUE_CLAIMS) {
    const believers = countBelievers(residents, claimId);
    const prev = sc.clues[claimId] || { recovered: false, believers: 0, signRead: false };
    const recovered = believers >= 3 || prev.signRead === true;
    if (recovered && !prev.recovered) {
      broadcast(`§e[伏線] 「${claims[claimId].text}」が街の共通認識になりました (${believers}人が信じている${prev.signRead ? " / 手がかり確認済み" : ""})`);
    }
    sc.clues[claimId] = { recovered, believers, signRead: prev.signRead === true };
    if (recovered) recoveredCount++;
  }

  // H-2: 伏線2件の回収で結論Claimを新規生成する。出典は「回収に最も関わった住民」
  // (回収済み伏線の出典 + 各住民の出典連鎖への出現回数で決める)
  if (!sc.conclusionGenerated && recoveredCount >= 2) {
    const involvement = {};
    for (const claimId of CLUE_CLAIMS) {
      if (!sc.clues[claimId].recovered) continue;
      const origin = claims[claimId].origin;
      if (origin) involvement[origin] = (involvement[origin] || 0) + 2;
      for (const entity of residents) {
        const brain = getBrain(entity);
        if (!brain) continue;
        const b = brain.beliefs[claimId];
        if (b) for (const name of b.sourceChain) involvement[name] = (involvement[name] || 0) + 1;
      }
    }
    let best = null, bestScore = -1;
    for (const [name, score] of Object.entries(involvement)) {
      if (!name.startsWith("player:") && score > bestScore) { best = name; bestScore = score; }
    }
    if (!best) best = "カイト";
    activateClaim("cause_below_tower", best);
    sc.conclusionGenerated = true;
    sc.conclusionOrigin = best;
    if (sc.phase === "rumor") sc.phase = "clues";
    // 出典の住民は結論を自分の考えとして持つ。他は伝播で広がる
    seedBeliefTo(residents, best, "cause_below_tower", 0.65, best, [best]);
    broadcast(`§e[シナリオ] 集めた手がかりから、${best} が結論を口にしました: 「井戸が乾く原因は塔の地下にある」。この結論が住民の過半数に信じられれば、夕方集計で封印が解けます。`);
  }

  // T4: tower_seals_water の信者 >=3 で、シオリが「封印は水門だった」を口に出す
  if (!sc.t4Fired && countBelievers(residents, "tower_seals_water") >= 3) {
    sc.t4Fired = true;
    sc.knowledgeSluice = true;
    activateClaim("seal_was_sluice", "シオリ");
    seedBeliefTo(residents, "シオリ", "seal_was_sluice", 0.8, "シオリ", ["シオリ"]);
    broadcast("§e[街] シオリが古記録の一節を読み上げました: 「封印は、もともと水門だった」。— 戦わずに主と約束する道があるのかもしれません。");
  }
  // T5: 家畜のClaimが伏線級 -> 翌朝の配置変化の代わりに、牧場の様子として可視化済み
  // (setup_city2 が家畜を塔と反対側の柵に寄せてある)。ここでは街への通知だけを行う
  if (!sc.t5Fired && countBelievers(residents, "animals_avoid_tower") >= 3) {
    sc.t5Fired = true;
    broadcast("§e[街] 家畜たちは今日も塔と反対側に寄っています。メグは「あれは番人が近づくと分かる合図だ」と言っています。");
  }
  // T6: 封印解放後、音のClaimが伏線級なら夜の意図に効く (evaluateIntent 側で参照)
  if (!sc.t6Fired && sc.phase !== "rumor" && sc.phase !== "clues"
      && countBelievers(residents, "sound_below_well") >= 3) {
    sc.t6Fired = true;
  }
  // 誤伝 (§5.4): 音の信者 >=5 かつ 守る側の知識 (tower_seals) <=2 のときだけ育つ
  if (!sc.misinfo.spawned && !sc.misinfo.invalidated
      && countBelievers(residents, "sound_below_well") >= 5
      && countBelievers(residents, "tower_seals_water") <= 2) {
    sc.misinfo.spawned = true;
    activateClaim("lord_starves_downstream", "カイト");
    // 起点はカイトの「音」の聞き違い。安全利害の高い住民に強く響く
    seedBeliefTo(residents, "カイト", "lord_starves_downstream", 0.6, "カイト", ["カイト"]);
    seedBeliefTo(residents, "ソウタ", "lord_starves_downstream", 0.55, "カイト", ["カイト", "ソウタ"]);
    seedBeliefTo(residents, "ダイチ", "lord_starves_downstream", 0.55, "カイト", ["カイト", "ダイチ"]);
    broadcast("§c[誤伝] 街に妙な噂が流れ始めました: 「主は下流を枯らすために水を奪っている」。出典を辿ると、カイトの聞いた「音」の聞き違いのようです。第3室の事実を知る者が訂正しないと、交渉の前提が崩れます。");
  }
  saveScenario(sc);
  return sc;
}

// ---------- 看板: 文言の書き込みと「読んだ」検知 + 証拠提示 (M-4) ----------
const signReadCooldown = new Map();
function buildMonumentText() {
  const ts = getTrialState();
  const lines = ["試練の碑", "水の主の認可試練"];
  for (const key of Object.keys(TRIAL_METHODS)) {
    const st = methodStatus(ts, key);
    lines.push(st.closed ? `${st.label}: 閉じ` : `${st.label}: ${st.threshold}${TRIAL_METHODS[key].unit}`);
  }
  return lines.slice(0, 4).join("\n"); // 看板は4行まで。全文は近接チャットで出す
}
function monumentChat(player) {
  const ts = getTrialState();
  const lines = ["§d[試練の碑] 水の主の認可試練 — 現在の条件 (変更は翌朝から有効)"];
  for (const key of Object.keys(TRIAL_METHODS)) {
    const st = methodStatus(ts, key);
    lines.push(st.closed
      ? `  ${st.label}: この手口は番人が覚えたため閉じています (成立${st.successes}回)`
      : `  ${st.label}: ${st.threshold}${TRIAL_METHODS[key].unit}まで (成立${st.successes}回)`);
  }
  if (ts.history.length) {
    const last = ts.history[ts.history.length - 1];
    lines.push(`  直近の学習: ${last.day}日目に ${TRIAL_METHODS[last.method]?.label || last.method} が成立 (出典: ${last.by})`);
  }
  player.sendMessage(lines.join("\n"));
}
function applySignTexts() {
  const dim = world.getDimension("overworld");
  const entries = [...SIGN_TEXTS, { pos: TRIAL_MONUMENT, text: buildMonumentText() }];
  for (const entry of entries) {
    try {
      const block = dim.getBlock(entry.pos);
      const comp = block && block.getComponent("minecraft:sign");
      if (comp) comp.setText(entry.text);
    } catch (e) { /* チャンク未ロード / Sign 非対応版は黙って次回 */ }
  }
}

// 証拠提示 (M-4 経路1): プレイヤーが手がかりの現場に住民を連れてくると、
// その住民の belief がプレイヤーへの信頼 (0.8) で判定される
function evidenceBoost(residents, player, claimId, label) {
  const claims = getClaims();
  let shown = [];
  for (const entity of residents) {
    if (dist2(entity.location, player.location) > 64) continue;
    const brain = getBrain(entity);
    if (!brain) continue;
    const cur = normalizeBelief(brain.beliefs[claimId], claims[claimId]) || { strength: 0.1, origin: claims[claimId].origin, source: "", sourceChain: [], heardCount: 0 };
    const next = clamp01(cur.strength + 0.8 * 0.35 * (1 - cur.strength));
    const chain = [...cur.sourceChain, `player:${player.name}`];
    applyBeliefChange(brain, claimId, next, `player:${player.name}`, chain, claims);
    saveBrain(entity, brain);
    shown.push(brain.name);
  }
  if (shown.length) player.sendMessage(`§a[証拠提示] ${label} を ${shown.join("・")} に見せました。信じるかどうかは本人の判断です。`);
}

function checkSignReading(residents) {
  const sc = getScenario();
  let changed = false;
  const now = system.currentTick;
  const allSigns = [
    ...CLUE_SIGNS.map((s) => ({ pos: s.pos, label: s.label, claimId: s.claimId })),
    { pos: ROOM3_CLUE_SIGN, label: "主の間の手がかり", claimId: null },
    { pos: { x: 136, y: 65, z: 76 }, label: "ミナセの田の黒い筋", claimId: "black_streak_minase" },
    { pos: TRIAL_MONUMENT, label: "試練の碑", claimId: null, monument: true },
  ];
  for (const player of world.getAllPlayers()) {
    for (const sign of allSigns) {
      if (dist2(player.location, sign.pos) > 9) continue;
      const key = player.id + ":" + sign.label;
      if (now - (signReadCooldown.get(key) || -100000) < 1200) continue;
      signReadCooldown.set(key, now);
      if (sign.monument) { monumentChat(player); continue; }
      if (sign.claimId === "black_streak_minase") {
        if (!getClaims()["black_streak_minase"].dormant) continue;
        activateClaim("black_streak_minase", "ミナセの農民");
        player.sendMessage("§e[手がかり: 黒い筋] ミナセの田に、黒い筋が入っている。水の汚れ……だけではなさそうです。(この伏線の回収は後の章)");
        continue;
      }
      if (sign.claimId) {
        const cur = sc.clues[sign.claimId] || { recovered: false, believers: 0, signRead: false };
        if (!cur.signRead) { cur.signRead = true; sc.clues[sign.claimId] = cur; changed = true; }
        const claims = getClaims();
        player.sendMessage(`§e[手がかり: ${sign.label}] 「${claims[sign.claimId].text}」— 出典: ${claims[sign.claimId].origin}。物理的な手がかりを確認しました。`);
        evidenceBoost(residents, player, sign.claimId, sign.label);
      } else if (!sc.room3ClueRead) {
        sc.room3ClueRead = true;
        changed = true;
        // 第3室の事情は「主は下流を守っている」という証拠そのもの。訂正Claimが立つ
        activateClaim("lord_protects_downstream", `player:${player.name}`);
        player.sendMessage("§e[手がかり: 主の間] 主は下流の人々が渇かぬよう、水を抱えている。奪えば下流が枯れる — 戦う以外の道 (約束) がありそうです。約束の箱に魚と食料を届け、関係住民の同意があれば交渉できます。");
        // 序-3: 守衛を倒さず・体力を保って看板へ到達したか
        checkPuzzle3(player);
      }
    }
  }
  if (changed) saveScenario(sc);
}

// プレイヤーが住民の近くにいるときに届く「保留中の種まき」(第1章の噂など)
function processPendingSeeds(residents) {
  const sc = getScenario();
  if (!sc.pendingSeeds.length) return;
  let dirty = false;
  const remaining = [];
  for (const seed of sc.pendingSeeds) {
    const hit = residentBrain(residents, seed.targetName);
    let delivered = false;
    if (hit) {
      for (const player of world.getAllPlayers()) {
        if (dist2(player.location, hit.entity.location) <= 64) { delivered = true; break; }
      }
    }
    if (delivered) {
      seedBeliefTo(residents, seed.targetName, seed.claimId, seed.strength, seed.source, [seed.source]);
      dirty = true;
    } else remaining.push(seed);
  }
  if (dirty) { sc.pendingSeeds = remaining; saveScenario(sc); }
}

// ============================================================
// 夕方集計と翌朝の反映 (M-5 の2段階確定を含む)
// ============================================================
function eveningDecision(residents) {
  const city = getCity();
  const day = absDay();
  const tod = world.getTimeOfDay();
  if (tod < 11500 || tod > 13500) return;
  if (city.decidedDay === day) return;
  try { recordCreationSettlementConsent(residents, day); } catch (error) {
    console.log(`[autocity][creation] 集落同意の集計に失敗しました: ${error}`);
  }
  const total = residents.filter((e) => getBrain(e)).length; // 母数は頭脳を持つ住民だけ (設計では8人)
  if (total === 0) return;
  const sc = getScenario();

  // 誤伝の失効 (§5.4): 訂正Claimが決議級になった夕方、誤伝は失効する
  if (sc.misinfo.spawned && !sc.misinfo.invalidated
      && countBelievers(residents, "lord_protects_downstream") * 2 > total) {
    sc.misinfo.invalidated = true;
    if (!sc.discreditedSources.includes("カイト")) sc.discreditedSources.push("カイト");
    const claims = getClaims();
    for (const entity of residents) {
      const brain = getBrain(entity);
      if (!brain || !brain.beliefs["lord_starves_downstream"]) continue;
      const b = normalizeBelief(brain.beliefs["lord_starves_downstream"], claims["lord_starves_downstream"]);
      brain.beliefs["lord_starves_downstream"] = { ...b, strength: round2(b.strength * 0.3) };
      saveBrain(entity, brain);
    }
    saveScenario(sc);
    broadcast("§a[訂正] 「主は下流を守っている」が街の総意になりました。誤伝は失効し、交渉の前提が戻りました。誤伝の履歴と、起点がカイトの聞き違いだったことは記録に残ります。");
  }

  // M-5: 解決の予告 (序章・第1章)。確定は翌朝
  let previewed = false;
  if (sc.pendingResolution && city.previewDay !== day) {
    city.previewDay = day;
    broadcast(`§d[予告] 序章の決着は「${sc.pendingResolution.route}」の形になりそうです: ${sc.pendingResolution.note} 明日の朝に確定します。取り消す場合は今夜のうちに !cancel_resolution と発言してください (取り消しは1回だけ)。`);
    previewed = true;
  }
  if (sc.ch1.pendingResolution && city.previewDay !== day) {
    city.previewDay = day;
    broadcast(`§d[予告] 第1章 (ミナセ) の決着は「${sc.ch1.pendingResolution === "battle" ? "戦闘" : "共存"}」の形になりそうです。明日の朝に確定します。`);
    previewed = true;
  }
  if (previewed) { city.decidedDay = day; saveCity(city); return; }

  // T3 (H-1): 結論Claimが決議級 ∧ 伏線2件回収済み のときだけ封印が解ける
  const causeBelievers = countBelievers(residents, "cause_below_tower");
  const recovered = CLUE_CLAIMS.filter((c) => sc.clues[c] && sc.clues[c].recovered).length;
  if ((sc.phase === "rumor" || sc.phase === "clues") && sc.conclusionGenerated
      && causeBelievers * 2 > total && recovered >= 2) {
    city.pendingMode = "unseal";
    city.decidedDay = day;
    city.lastSummary = `夕方集計: 結論Claim「原因は塔の地下にある」を信じる住民 ${causeBelievers}/${total} (過半数) かつ伏線 ${recovered}件回収済み -> 翌日、塔の封印が解ける`;
    saveCity(city);
    broadcast(`§e[街の集計] ${city.lastSummary}`);
    return;
  }
  // 第1章の和解: 種と水の分け合いが決議級なら翌朝から交易
  if (sc.ch1.resolution && !sc.ch1.tradeActive
      && countBelievers(residents, "share_seed_water") * 2 > total) {
    city.pendingMode = "trade";
    city.decidedDay = day;
    city.lastSummary = "夕方集計: 「種と水を分け合おう」が過半数 -> 翌朝からハルノとミナセの交易が始まる";
    saveCity(city);
    broadcast(`§e[街の集計] ${city.lastSummary}`);
    return;
  }
  // T1: 井戸Claimが決議級なら翌日は井戸修理
  const believers = countBelievers(residents, "well_water_low");
  const ratio = believers / total;
  city.pendingMode = ratio > 0.5 ? "repair" : "normal";
  city.decidedDay = day;
  city.lastSummary = `夕方集計: 井戸Claimを信じる住民 ${believers}/${total} (過半数${ratio > 0.5 ? "あり" : "なし"}) -> 翌日は${city.pendingMode === "repair" ? "井戸修理" : "通常営業"}`;
  saveCity(city);
  broadcast(`§e[街の集計] ${city.lastSummary}`);
}

function applyMorningState() {
  const city = getCity();
  const day = absDay();
  const tod = world.getTimeOfDay();
  if (tod >= 3000) return;
  if (city.appliedDay === day) return;
  const dim = world.getDimension("overworld");
  const sc = getScenario();

  // 番人の学習の確定 (§3.1): 夕方までに記録された成立分を翌朝から有効にする
  applyPendingLearning();

  // M-5: 予告済みの決着を確定する (序章 -> 第1章の順)
  if (sc.pendingResolution && city.previewDay >= 0 && city.previewDay < day) {
    finalizeResolution(dim, sc);
    city.appliedDay = day;
    saveCity(city);
    return;
  }
  if (sc.ch1.pendingResolution && city.previewDay >= 0 && city.previewDay < day) {
    finalizeCh1Resolution(dim, sc);
    city.appliedDay = day;
    saveCity(city);
    return;
  }
  if (city.decidedDay < 0) { city.appliedDay = day; saveCity(city); return; }

  const repair = city.pendingMode === "repair";
  const unseal = city.pendingMode === "unseal";
  for (const spot of REPAIR_SPOTS) setBlockSafe(dim, spot, repair ? spot.type : "minecraft:air");
  if (repair) {
    try {
      const sign = dim.getBlock({ x: 11, y: 64, z: 5 });
      const comp = sign && sign.getComponent("minecraft:sign");
      if (comp) comp.setText("井戸修理中\n水は節約を");
    } catch (e) { /* ignore */ }
  }
  if (city.pendingMode === "trade") {
    for (const spot of TRADE_STANDS) setBlockSafe(dim, spot, spot.type);
    const sc2 = getScenario();
    sc2.ch1.tradeActive = true;
    saveScenario(sc2);
    broadcast("§a[街] ハルノとミナセの交易が始まりました。両方の街に交易の品が並んでいます。");
  }
  city.mode = city.pendingMode;
  city.appliedDay = day;
  saveCity(city);
  if (unseal) {
    for (const spot of SEAL_SPOTS) setBlockSafe(dim, spot, "minecraft:air");
    const sc3 = getScenario();
    if (sc3.phase === "rumor" || sc3.phase === "clues") {
      sc3.phase = "unsealed";
      sc3.bossState = "awake";
      saveScenario(sc3);
    }
    ensureBoss();
    broadcast("§d[街] 昨夜の集計を受けて、塔の封印が解けました。地下で何かが目覚めています。入口には試練の碑が立っています。");
    return;
  }
  broadcast(repair
    ? "§a[街] 昨夜の集計を受けて、今日は井戸修理の日です。広場に資材が出ています。"
    : "§7[街] 昨夜の集計では井戸の件は大事にならず、今日は通常営業です。");
}

// 水位はルート別のパラメータで一元管理する (M-7): low / mid (C) / full (A・B)
function applyWaterLevel(dim, level) {
  const city = getCity();
  city.waterLevel = level;
  saveCity(city);
  if (level === "full") {
    for (const spot of WELL_WATER_FULL) setBlockSafe(dim, spot, "minecraft:water");
    for (const spot of POND_SPOTS) setBlockSafe(dim, spot, "minecraft:water");
  } else if (level === "mid") {
    setBlockSafe(dim, { x: 8, y: 64, z: 8 }, "minecraft:water");
    for (const spot of POND_INNER) setBlockSafe(dim, spot, "minecraft:water");
    for (const spot of POND_SPOTS) {
      if (!POND_INNER.includes(spot)) setBlockSafe(dim, spot, "minecraft:air");
    }
  }
}
function drainPond(dim) {
  const center = getBlockTypeSafe(dim, POND_CENTER);
  if (center !== "minecraft:water" && center !== "minecraft:air") return;
  for (const spot of POND_SPOTS) {
    const edge = spot.x === 25 || spot.x === 31 || spot.z === 21 || spot.z === 27;
    if (edge) setBlockSafe(dim, spot, "minecraft:air");
  }
}

// ============================================================
// 水を抱える主: 個体管理・認可試練・番人の学習 (§3.1)
// ============================================================
function findBoss() {
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: BOSS_TYPE })) {
    let idProp = null;
    try { idProp = e.getDynamicProperty("autocity:boss_id"); } catch (err) { /* ignore */ }
    if (idProp === BOSS_ID || e.nameTag === BOSS_NAME) return e;
  }
  return null;
}
function findGuardian() {
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: "minecraft:iron_golem" })) {
    let idProp = null;
    try { idProp = e.getDynamicProperty("autocity:boss_id"); } catch (err) { /* ignore */ }
    if (idProp === "water_guardian") return e;
  }
  return null;
}
function ensureBoss() {
  const sc = getScenario();
  if (sc.bossState !== "awake") return;
  if (findBoss()) return;
  try {
    const dim = world.getDimension("overworld");
    const boss = dim.spawnEntity(BOSS_TYPE, BOSS_SPAWN);
    boss.nameTag = BOSS_NAME;
    try { boss.setDynamicProperty("autocity:boss_id", BOSS_ID); } catch (e) { /* ignore */ }
    // 試練中に致死の一撃で倒れ落ちないための土台: 体力を底上げし、減衰を付ける。
    // 「勝てない」ことの担保は HP 増量ではなく、試練中の 30% クランプ (下記) が担う
    try { boss.addEffect("health_boost", 1000000, { amplifier: 9, showParticles: false }); } catch (e) { /* ignore */ }
    try { boss.addEffect("resistance", 1000000, { amplifier: 0, showParticles: false }); } catch (e) { /* ignore */ }
    try { boss.addEffect("strength", 1000000, { amplifier: 0, showParticles: false }); } catch (e) { /* ignore */ }
    console.log("[autocity][scenario] boss spawned: 水を抱える主");
  } catch (e) {
    console.log(`[autocity][scenario] boss spawn deferred: ${e}`);
  }
}
function bossHealth(boss) {
  try {
    const h = boss.getComponent("minecraft:health");
    return h ? { current: h.currentValue, max: h.effectiveMax } : null;
  } catch (e) { return null; }
}
function setBossHealth(boss, value) {
  try {
    const h = boss.getComponent("minecraft:health");
    if (h) h.setCurrentValue(value);
  } catch (e) { /* ignore */ }
}
function playerHealth(player) {
  try {
    const h = player.getComponent("minecraft:health");
    return h ? h.currentValue : 20;
  } catch (e) { return 20; }
}
function setPlayerHealth(player, value) {
  try {
    const h = player.getComponent("minecraft:health");
    if (h) h.setCurrentValue(value);
  } catch (e) { /* ignore */ }
}
const WEAPON_ITEMS = new Set([
  "minecraft:wooden_sword", "minecraft:stone_sword", "minecraft:iron_sword", "minecraft:golden_sword", "minecraft:diamond_sword", "minecraft:netherite_sword",
  "minecraft:wooden_axe", "minecraft:stone_axe", "minecraft:iron_axe", "minecraft:golden_axe", "minecraft:diamond_axe", "minecraft:netherite_axe",
  "minecraft:bow", "minecraft:crossbow", "minecraft:trident", "minecraft:mace",
]);
// メインハンド判定 (§5.4-2 の実機確認待ち): 取れない版では null を返し、
// 静対系統は「判定不能 = 成立させない」安全側に倒す
function mainHandItem(player) {
  try {
    const inv = player.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return undefined; // 判定不能
    const item = inv.container.getItem(player.selectedSlotIndex);
    return item ? item.typeId : null; // null = 空手
  } catch (e) { return undefined; }
}

// 試練の実行時状態はメモリ上 (保存しない)。学習と結果だけを保存する
const trialRuntime = new Map(); // playerName -> runtime
let hurtEventWorks = false; // entityHurt が実際に発火したらポーリング加算を止める

// entityHurt が使える版では、攻撃者つきの実ダメージで打撃系統を数え、即時クランプも行う。
// 使えない版では下のポーリングが代替する (二重に数えないよう hurtEventWorks で切り替える)
try {
  world.afterEvents.entityHurt.subscribe((ev) => {
    const hurt = ev.hurtEntity;
    if (!hurt || hurt.typeId !== BOSS_TYPE) return;
    hurtEventWorks = true;
    const sc = getScenario();
    if (sc.bossState !== "awake") return;
    const boss = findBoss();
    if (!boss || hurt.id !== boss.id) return;
    // 試練中は即座に 30% でクランプする (afterEvents のため致死の一撃だけは救えない。
    // health_boost による底上げと合わせて実質的な担保とする — 実機確認待ち)
    if (trialRuntime.size > 0) {
      const hp = bossHealth(boss);
      if (hp && hp.current < hp.max * 0.3) setBossHealth(boss, Math.ceil(hp.max * 0.3));
    }
    const src = ev.damageSource && ev.damageSource.damagingEntity;
    if (src && src.typeId === "minecraft:player") {
      const rt = trialRuntime.get(src.name);
      if (rt) { rt.dmg += ev.damage || 0; rt.attackCooldown = 40; rt.unarmedTicks = 0; }
    }
  });
} catch (e) { console.log(`[autocity][trial] entityHurt unavailable, polling fallback: ${e}`); }

function startTrial(player, boss) {
  const ts = getTrialState();
  trialRuntime.set(player.name, {
    startTick: system.currentTick,
    stayTicks: 0, dmg: 0, unarmedTicks: 0, evade: 0, loreTicks: 0,
    embraceTicks: 0, attackCooldown: 0, lastBossHp: null, attackCycle: 0,
    pendingAttack: null, s1Shown: false,
  });
  const ps = getPlayerState(player.name)[player.name];
  player.sendMessage("§d[認可試練] 水を抱える主があなたを見定めています。倒すことはできません — どう対峙するかが問われます。条件は入口の試練の碑にあります。");
  if (ps.mark && ps.mark.water) {
    player.sendMessage("§d[二度目の対面] 主は第3室の方を向きました。あの看板が、交渉の糸口です。");
  }
  console.log(`[autocity][trial] start: ${player.name}`);
}

function grantSeal(player, pillar) {
  const all = getPlayerState(player.name);
  const ps = all[player.name];
  if (!ps.seal[pillar]) {
    ps.seal[pillar] = { day: absDay() };
    putPlayerState(player.name, ps);
  }
  try { player.addTag(`autocity:seal_${pillar}`); } catch (e) { /* ignore */ }
  return ps;
}

function endTrial(player, result, method) {
  const rt = trialRuntime.get(player.name);
  trialRuntime.delete(player.name);
  const day = absDay();
  const ps = grantSeal(player, "water");
  const sc = getScenario();
  // 合流: Claim「主は殺す気がないらしい」が対峙したプレイヤーを出典として立つ
  activateClaim("lord_not_hostile", `player:${player.name}`);
  sc.pendingSeeds.push({ claimId: "lord_not_hostile", targetName: "カイト", strength: 0.55, source: `player:${player.name}` });
  sc.pendingSeeds.push({ claimId: "lord_not_hostile", targetName: "アオイ", strength: 0.55, source: `player:${player.name}` });
  if (sc.phase === "unsealed" || sc.phase === "confrontation") sc.phase = "post_first_encounter";
  saveScenario(sc);

  if (result === "marked" && method) {
    const ts = getTrialState();
    const generation = (ts.learning[method].successes || 0) + 1;
    ps.mark.water = { method, trial: generation, day };
    putPlayerState(player.name, ps);
    try { player.addTag("autocity:mark_water"); } catch (e) { /* ignore */ }
    // 番人の学習: 成立した手口は Claim として番人側にも伝わり、翌朝から条件が上がる
    const claims = getClaims();
    const learnedId = `guardian_learned_${method}`;
    if (!claims[learnedId]) {
      claims[learnedId] = { text: `水の主は「${TRIAL_METHODS[method].label}」の手口を覚えた`, topic: "safety", origin: `player:${player.name}`, keywords: [] };
      saveClaims(claims);
    }
    ts.pendingLearning.push({ method, by: player.name, day });
    saveTrialState(ts);
    player.sendMessage(`§d[認可試練] 主は、あなたを押し戻しませんでした。刻印 (水・${TRIAL_METHODS[method].label}) が付きました。認め印も記録されています。この手口は番人に伝わり、明日から条件が変わります (試練の碑で確認できます)。`);
    broadcast(`§d[街] ${player.name} が水の主に認められ、刻印を得ました (系統: ${TRIAL_METHODS[method].label})。`);
  } else {
    // 分岐B: 押し戻される。死亡扱いにせず、体力を残して第2室へ
    try { player.teleport(ROOM2_POINT); } catch (e) { /* ignore */ }
    if (playerHealth(player) < 6) setPlayerHealth(player, 6);
    player.sendMessage("§d[認可試練] 主はあなたを殺しませんでした。水と一緒に、外へ押し戻された — 認め印だけが付きました。刻印は失敗ではなく分岐です。決着までは何度でも挑めます。");
    broadcast(`§d[街] ${player.name} が主の間から押し戻されました。主は殺す気がないようです (認め印は付きました)。`);
  }
  console.log(`[autocity][trial] end: ${player.name} result=${result} method=${method || "-"}`);
}

// 番人の学習の確定: 夕方までに記録された成立分を、翌朝に閾値へ反映する (§3.1)
function applyPendingLearning() {
  const ts = getTrialState();
  if (!ts.pendingLearning.length) return;
  for (const entry of ts.pendingLearning) {
    const st = ts.learning[entry.method];
    if (!st) continue;
    const before = methodStatus(ts, entry.method);
    st.successes = (st.successes || 0) + 1;
    if (!TRIAL_METHODS[entry.method].neverCloses && st.successes >= 2) st.closed = true;
    // 少なくとも1系統は初期値で開けておく: 全部が上がる場合は静対を初期値へ戻す
    const allRaised = Object.keys(TRIAL_METHODS).every((k) => methodStatus(ts, k).successes > 0 || methodStatus(ts, k).closed);
    if (allRaised && ts.learning.unarmed.successes > 0 && !ts.history.some((h) => h.method === "unarmed")) {
      // 静対が未成立の間だけの救済。成立済みなら通常どおり上がる
    }
    const after = methodStatus(ts, entry.method);
    ts.history.push({ day: absDay(), pillar: "water", method: entry.method, before: before.threshold, after: after.threshold, by: entry.by, reasonClaimId: `guardian_learned_${entry.method}`, sourceChain: [`player:${entry.by}`] });
    broadcast(`§d[番人の学習] 「${after.label}」の条件が ${before.threshold} → ${after.threshold} になりました${after.closed ? " (この手口は閉じました)" : ""}。出典: ${entry.by} の成立。試練の碑に掲示されています。`);
  }
  ts.pendingLearning = [];
  if (ts.history.length > 50) ts.history = ts.history.slice(-50);
  saveTrialState(ts);
}

// 試練ループ (1秒間隔): クランプ・系統判定・大技 (水柱) ・抱え込み
function trialTick() {
  const sc = getScenario();
  if (sc.bossState !== "awake" || sc.resolution || sc.pendingResolution) {
    trialRuntime.clear();
    return;
  }
  const boss = findBoss();
  if (!boss) return;
  const players = world.getAllPlayers();

  // 試練の開始: 番人の間 (スポーン点から16ブロック以内) に入ったプレイヤーごとに開始
  for (const player of players) {
    if (dist2(player.location, BOSS_SPAWN) > 256) continue;
    const ps = getPlayerState(player.name)[player.name];
    const needsTrial = !ps.mark.water; // 刻印未取得の間は再挑戦できる。認め印だけでは開始しない理由はない
    if (!trialRuntime.has(player.name) && (sc.phase === "unsealed" || sc.phase === "confrontation" || sc.phase === "post_first_encounter")) {
      if (needsTrial) startTrial(player, boss);
    }
    if (sc.phase === "unsealed") {
      sc.phase = "confrontation";
      saveScenario(sc);
      broadcast("§d[シナリオ] 誰かが主の間に入りました。初遭遇は「勝てない戦い」です — 対峙の仕方が問われます。");
    }
  }
  if (trialRuntime.size === 0) return;

  // HP クランプ (ポーリング方式): 試練中は 30% を割らない。打撃の累積は
  // entityHurt が生きている版ではそちらで数え、死んでいる版では HP 差分で近似する
  const hp = bossHealth(boss);
  if (hp) {
    for (const rt of trialRuntime.values()) {
      if (!hurtEventWorks && rt.lastBossHp !== null && hp.current < rt.lastBossHp) {
        rt.dmg += rt.lastBossHp - hp.current;
        rt.attackCooldown = 40;
        rt.unarmedTicks = 0;
      }
      rt.lastBossHp = hp.current;
    }
    if (hp.current < hp.max * 0.3) setBossHealth(boss, Math.ceil(hp.max * 0.3));
  }

  const ts = getTrialState();
  for (const player of players) {
    const rt = trialRuntime.get(player.name);
    if (!rt) continue;
    const inRoom = dist2(player.location, BOSS_SPAWN) <= 256;
    if (!inRoom) { rt.embraceTicks = 0; continue; }
    rt.stayTicks += 20;

    // 読み取り: 手がかり地点 (第3室の看板) の近くに滞在
    if (dist2(player.location, ROOM3_CLUE_SIGN) <= 9) rt.loreTicks += 20;

    // 静対: メインハンドが空/武器以外 ∧ 距離4〜10 ∧ 直近2秒に自分の攻撃がない
    const hand = mainHandItem(player);
    const dBoss = Math.sqrt(dist2(player.location, boss.location));
    if (rt.attackCooldown > 0) rt.attackCooldown -= 20;
    if (hand !== undefined && (hand === null || !WEAPON_ITEMS.has(hand)) && dBoss >= 4 && dBoss <= 10 && rt.attackCooldown <= 0) {
      rt.unarmedTicks += 20;
    }

    // 抱え込み: 5ブロック以内に3秒留まると第2室側へ押し戻される (ダメージ小)
    if (dBoss <= 5) {
      rt.embraceTicks += 20;
      if (rt.embraceTicks >= 60) {
        rt.embraceTicks = 0;
        try { player.applyDamage(2); } catch (e) { /* ignore */ }
        try { player.teleport(ROOM2_POINT); } catch (e) { /* ignore */ }
        player.sendMessage("§d[主] 主に抱え込まれ、第2室へ押し戻されました。殺す気はないようです。");
        continue;
      }
    } else rt.embraceTicks = 0;

    // 大技「水柱」: 予兆 (2秒) -> 発動。範囲外なら回避として数える
    rt.attackCycle += 20;
    if (rt.pendingAttack && system.currentTick >= rt.pendingAttack.tick) {
      const pa = rt.pendingAttack;
      rt.pendingAttack = null;
      if (dist2(player.location, pa.pos) <= 12.25) {
        try { player.applyDamage(4); } catch (e) { /* ignore */ }
        try { player.applyKnockback(player.location.x - pa.pos.x, player.location.z - pa.pos.z, 1.2, 0.8); } catch (e) { /* ignore */ }
        player.sendMessage("§c[主] 水柱に巻き込まれました。");
      } else {
        rt.evade += 1;
        player.sendMessage(`§a[主] 水柱を回避しました (${rt.evade}回)。`);
      }
    } else if (!rt.pendingAttack && rt.attackCycle >= 120) {
      rt.attackCycle = 0;
      rt.pendingAttack = { pos: { ...player.location }, tick: system.currentTick + 40 };
      player.sendMessage("§e[主] 床に亀裂の模様が広がり、水音が大きくなっています — 水柱が来ます。");
      try { player.playSound("ambient.weather.rain", { volume: 0.6 }); } catch (e) { /* ignore */ }
    }

    // 系統判定 (現在の学習状態の閾値で)
    let met = null;
    if (!methodStatus(ts, "survive").closed && rt.stayTicks >= methodStatus(ts, "survive").threshold) met = "survive";
    else if (!methodStatus(ts, "strike").closed && rt.dmg >= methodStatus(ts, "strike").threshold) met = "strike";
    else if (rt.unarmedTicks >= methodStatus(ts, "unarmed").threshold) met = "unarmed";
    else if (!methodStatus(ts, "evade").closed && rt.evade >= methodStatus(ts, "evade").threshold) met = "evade";
    else if (!methodStatus(ts, "lore").closed && rt.loreTicks >= methodStatus(ts, "lore").threshold) met = "lore";
    if (met) { endTrial(player, "marked", met); continue; }

    // 分岐B の終了条件: 体力が下限に達する / 5分経過
    if (playerHealth(player) <= 2 || system.currentTick - rt.startTick >= 6000) {
      endTrial(player, "pushed", null);
    }
  }
}

// ============================================================
// 序章の決着: 検知 (予告まで) -> 翌朝の確定 (M-5)
// ============================================================
function setPendingResolution(sc, route, note, accidental) {
  if (sc.phase === "resolved" || sc.pendingResolution) return;
  sc.pendingResolution = { route, note, day: absDay(), accidental: accidental === true };
  saveScenario(sc);
  broadcast(`§d[シナリオ] 決着の条件が満たされました (${route}): ${note} 今夜の夕方集計で予告され、明日の朝に確定します。`);
  console.log(`[autocity][scenario] pending resolution: ${route} ${note}`);
}

function routeSuppressed(sc, route) {
  return sc.suppressedRoute && sc.suppressedRoute.route === route && absDay() <= sc.suppressedRoute.untilDay;
}
function checkNegotiation(residents) {
  const sc = getScenario();
  if (sc.phase === "resolved" || sc.pendingResolution) return;
  if (routeSuppressed(sc, "B")) return;
  if (sc.phase !== "confrontation" && sc.phase !== "post_first_encounter") return;
  // 知識: 第3室の看板既読 ∨ T4 の共通認識 (シオリ同行の代替経路として設計側が認めた2系統目)
  if (!sc.room3ClueRead && !sc.knowledgeSluice) return;
  // 誤伝が決議級の間は交渉の前提が崩れている (§5.4)
  if (sc.misinfo.spawned && !sc.misinfo.invalidated
      && countBelievers(residents, "lord_starves_downstream") * 2 > residents.length) return;
  // 同意 (§5.3): カイトかアオイの関連beliefが閾値以上 ∨ ソウタの立会い相当
  const kaito = residentBrain(residents, "カイト")?.brain;
  const aoi = residentBrain(residents, "アオイ")?.brain;
  const souta = residentBrain(residents, "ソウタ")?.brain;
  const consent =
    (kaito && (kaito.beliefs["tower_seals_water"]?.strength ?? 0) >= 0.5) ||
    (aoi && (aoi.beliefs["cause_below_tower"]?.strength ?? 0) >= 0.6) ||
    (souta && (souta.beliefs["tower_seals_water"]?.strength ?? 0) >= 0.4);
  if (!consent) return;
  const dim = world.getDimension("overworld");
  let container = null;
  try {
    const block = dim.getBlock(PROMISE_CHEST);
    const inv = block && block.getComponent("minecraft:inventory");
    container = inv ? inv.container : null;
  } catch (e) { container = null; }
  if (!container) return;
  let fish = 0, food = 0;
  for (let i = 0; i < container.size; i++) {
    const item = container.getItem(i);
    if (!item) continue;
    if (FISH_ITEMS.includes(item.typeId)) fish += item.amount;
    else if (FOOD_ITEMS.includes(item.typeId)) food += item.amount;
  }
  if (fish < PROMISE_NEED.fish || food < PROMISE_NEED.food) return;
  setPendingResolution(sc, "B", `約束の箱に魚${fish}・食料${food}が届き、関係住民の同意もそろった。主は水門の守り手になる。`, false);
}

function checkSealRepair() {
  const sc = getScenario();
  if (sc.phase === "resolved" || sc.pendingResolution) return;
  if (routeSuppressed(sc, "C")) return;
  if (sc.phase !== "confrontation" && sc.phase !== "post_first_encounter") return;
  const dim = world.getDimension("overworld");
  for (const spot of CRACK_REPAIR_SPOTS) {
    if (getBlockTypeSafe(dim, spot) !== spot.type) return;
  }
  // M-1: 塔入口の封印ブロックの再設置が必須 (井戸の修理だけでは成立しない)
  for (const spot of SEAL_SPOTS) {
    if (getBlockTypeSafe(dim, spot) !== SEAL_BLOCK) return;
  }
  setPendingResolution(sc, "C", "亀裂が塞がれ、塔入口の封印が再設置された。主は眠りにつく。", false);
}

// 解決A: ボスの死亡。試練中はクランプで死なない前提だが、事故死は予告段階で扱う
world.afterEvents.entityDie.subscribe((ev) => {
  const dead = ev.deadEntity;
  if (!dead) return;
  const sc = getScenario();
  if (dead.typeId === BOSS_TYPE) {
    let idProp = null;
    try { idProp = dead.getDynamicProperty("autocity:boss_id"); } catch (e) { /* ignore */ }
    if (idProp !== BOSS_ID && dead.nameTag !== BOSS_NAME) return;
    if (sc.phase !== "confrontation" && sc.phase !== "post_first_encounter") return;
    trialRuntime.clear();
    const accidental = !(ev.damageSource && ev.damageSource.damagingEntity && ev.damageSource.damagingEntity.typeId === "minecraft:player");
    setPendingResolution(sc, "A", "水を抱える主が倒された。水はすぐに戻るが、塔は崩れる。", accidental);
  }
  if (dead.typeId === "minecraft:sniffer") {
    let idProp = null;
    try { idProp = dead.getDynamicProperty("autocity:boss_id"); } catch (e) { /* ignore */ }
    if (idProp !== TURI_ID) return;
    if (sc.ch1.turiState === "resolved" || sc.ch1.pendingResolution) return;
    sc.ch1.pendingResolution = "battle";
    saveScenario(sc);
    broadcast("§d[第1章] トゥリが倒れました。古種が一斉に発芽します — 今夜の集計で予告され、明日の朝に確定します。");
  }
});

function finalizeResolution(dim, sc) {
  const pending = sc.pendingResolution;
  if (!pending) return;
  const route = pending.route;
  sc.phase = "resolved";
  sc.resolution = route;
  sc.resolutionNote = pending.note;
  sc.pendingResolution = null;
  const boss = findBoss();
  if (route === "A") {
    sc.bossState = "defeated";
    if (boss) { try { boss.remove(); } catch (e) { /* ignore */ } }
    for (const spot of OUTCOME_A_BLOCKS) setBlockSafe(dim, spot, spot.type);
    applyWaterLevel(dim, "full");
    broadcast("§a[街] 主は倒れ、水はすぐに戻りました。けれど塔は崩れ、広場には復興資材置き場ができています。下流への代償は、後から届くでしょう。");
  } else if (route === "B") {
    sc.bossState = "guardian";
    if (boss) { try { boss.remove(); } catch (e) { /* ignore */ } }
    // M-8: ボス個体は除き、同名ではない非敵対の守り手 (別個体) を水門に置く
    try {
      const guardian = dim.spawnEntity("minecraft:iron_golem", SLUICE_POST);
      guardian.nameTag = "水門の守り手";
      try { guardian.setDynamicProperty("autocity:boss_id", "water_guardian"); } catch (e) { /* ignore */ }
    } catch (e) { console.log(`[autocity][scenario] guardian spawn failed: ${e}`); }
    for (const spot of OUTCOME_B_BLOCKS) setBlockSafe(dim, spot, spot.type);
    applyWaterLevel(dim, "full");
    broadcast("§a[街] 主との約束で水門ができました。水は緩やかに戻り、水門には守り手が残りました。下流との供給の分担が、街の仕事になります。");
  } else if (route === "C") {
    sc.bossState = "sleeping";
    if (boss) { try { boss.remove(); } catch (e) { /* ignore */ } }
    applyWaterLevel(dim, "mid");
    broadcast("§a[街] 封印を直し、主は眠りにつきました。水は中程度まで戻っています (井戸も池も)。");
  }
  saveScenario(sc);
  const city = getCity();
  city.mode = "resolved_" + route;
  saveCity(city);
  console.log(`[autocity][scenario] finalized: ${route}`);
}

// 予告の取り消し (M-5): 事故死などの誤確定を1回だけ取り消せる
function cancelPendingResolution(player) {
  const sc = getScenario();
  if (!sc.pendingResolution && !sc.ch1.pendingResolution) {
    player.sendMessage("§c取り消せる予告はありません。");
    return;
  }
  if (sc.cancelUsed) {
    player.sendMessage("§c取り消しは既に1回使われています。");
    return;
  }
  sc.cancelUsed = true;
  if (sc.pendingResolution && sc.pendingResolution.route === "A") {
    sc.bossState = "awake"; // 主は主の間に戻る
    sc.pendingResolution = null;
    saveScenario(sc);
    ensureBoss();
    broadcast(`§e[取り消し] ${player.name} が決着の予告を取り消しました。主は主の間に戻りました。`);
    return;
  }
  if (sc.pendingResolution) {
    // 取り消したルートは翌日まで再予告しない (別ルートでの決着を選べるように)
    sc.suppressedRoute = { route: sc.pendingResolution.route, untilDay: absDay() + 1 };
    sc.pendingResolution = null;
  }
  if (sc.ch1.pendingResolution) sc.ch1.pendingResolution = null;
  saveScenario(sc);
  broadcast(`§e[取り消し] ${player.name} が決着の予告を取り消しました。条件は満たされたままなので、別の形で決着させることもできます。`);
}

// ============================================================
// 第1章「芽の止まる種蔵」
// ============================================================
function findTuri() {
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: "minecraft:sniffer" })) {
    let idProp = null;
    try { idProp = e.getDynamicProperty("autocity:boss_id"); } catch (e) { /* ignore */ }
    if (idProp === TURI_ID || e.nameTag === TURI_NAME) return e;
  }
  return null;
}
function ensureTuri() {
  const sc = getScenario();
  if (sc.ch1.turiState === "resolved" || sc.ch1.turiState === "defeated") return;
  if (findTuri()) return;
  try {
    const dim = world.getDimension("overworld");
    const turi = dim.spawnEntity("minecraft:sniffer", TURI_SPAWN);
    turi.nameTag = TURI_NAME;
    try { turi.setDynamicProperty("autocity:boss_id", TURI_ID); } catch (e) { /* ignore */ }
    console.log("[autocity][ch1] turi spawned");
  } catch (e) { /* チャンク未ロード時は次回 */ }
}
// 種蔵の箱の中身を正解数にそろえる (数え直しの土台)。プレイヤーが触った後は触らない
const vaultFilled = { done: false };
function fillVaultChests() {
  if (vaultFilled.done) return;
  const sc = getScenario();
  if (sc.ch1.resolution) { vaultFilled.done = true; return; }
  const dim = world.getDimension("overworld");
  let allOk = true;
  for (const chest of VAULT_CHESTS) {
    try {
      const block = dim.getBlock(chest.pos);
      const inv = block && block.getComponent("minecraft:inventory");
      if (!inv || !inv.container) { allOk = false; continue; }
      const cur = inv.container.getItem(0);
      if (!cur) inv.container.setItem(0, new ItemStack(chest.item, SEED_TALLY[chest.key]));
    } catch (e) { allOk = false; }
  }
  // 予備素材箱 (序-1 解2) も空なら補充する
  try {
    const block = dim.getBlock(RESERVE_CHEST);
    const inv = block && block.getComponent("minecraft:inventory");
    if (inv && inv.container && !inv.container.getItem(0)) {
      inv.container.setItem(0, new ItemStack("minecraft:stone_bricks", 8));
    }
  } catch (e) { /* ignore */ }
  if (allOk) vaultFilled.done = true;
}
function countVaultItem(chestDef) {
  const dim = world.getDimension("overworld");
  try {
    const block = dim.getBlock(chestDef.pos);
    const inv = block && block.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return null;
    let n = 0;
    for (let i = 0; i < inv.container.size; i++) {
      const item = inv.container.getItem(i);
      if (item && item.typeId === chestDef.item) n += item.amount;
    }
    return n;
  } catch (e) { return null; }
}

function checkChapter1Entry() {
  const sc = getScenario();
  if (sc.ch1.started) return;
  for (const player of world.getAllPlayers()) {
    if (Math.abs(player.location.x - MINASE_CENTER.x) > 28 || Math.abs(player.location.z - MINASE_CENTER.z) > 28) continue;
    sc.ch1.started = true;
    sc.ch1.turiState = "counting";
    activateClaim("sprout_stopped", "ミナセの農民");
    activateClaim("minase_distrust", "ミナセの農民");
    activateClaim("share_seed_water", "アオイ");
    // ミナセの異変は、アオイが聞けば「同じ農民として話したい」と言い出す (手紙の代替も用意)
    sc.pendingSeeds.push({ claimId: "sprout_stopped", targetName: "アオイ", strength: 0.6, source: "ミナセの農民" });
    saveScenario(sc);
    broadcast(`§e[第1章] ${player.name} が川下の村ミナセに着きました。田の一部だけ、芽の育ちが止まったり巻き戻ったりしています。ミナセの人々は「ハルノが水を取り戻した代わりでは」と疑っています。種蔵の奥には、芽を数える者トゥリがいます。`);
    return;
  }
}

function handleCountReport(player, args) {
  const sc = getScenario();
  if (!sc.ch1.started || sc.ch1.resolution) {
    player.sendMessage("§c今は数え直しの最中ではありません。");
    return;
  }
  // 形式: !count wheat 7 / !count carrot 5 / !count potato 4
  const parts = args.split(/\s+/).filter(Boolean);
  const keyMap = { wheat: "wheat", "小麦": "wheat", carrot: "carrot", "ニンジン": "carrot", potato: "potato", "ジャガイモ": "potato" };
  const key = keyMap[parts[0]];
  const num = parseInt(parts[1], 10);
  if (!key || Number.isNaN(num)) {
    player.sendMessage("§c使い方: !count 小麦 7 のように、種類と数を報告してください (小麦/ニンジン/ジャガイモ)。");
    return;
  }
  const chestDef = VAULT_CHESTS.find((c) => c.key === key);
  const actual = countVaultItem(chestDef);
  if (actual === null) {
    player.sendMessage("§c種蔵の箱が読み取れませんでした。近くで再度お試しください。");
    return;
  }
  if (num === actual) {
    sc.ch1.counting[key] = true;
    saveScenario(sc);
    player.sendMessage(`§a[数え直し] ${chestDef.label}: ${num} — 合っています。トゥリの数と一致しました。`);
    const done = Object.values(sc.ch1.counting).every(Boolean);
    if (done && !sc.ch1.pendingResolution) {
      sc.ch1.pendingResolution = "coexist";
      saveScenario(sc);
      broadcast("§d[第1章] 種の数え直しが終わりました。トゥリは発芽を1日ずつ遅らせてきたのです — 決着は今夜の集計で予告され、明日の朝に確定します。");
    }
  } else {
    player.sendMessage(`§e[数え直し] ${chestDef.label}: 報告 ${num} はトゥリの数と合いません。箱の中をよく数えて、もう一度どうぞ (ペナルティは時間だけです)。`);
  }
}

function finalizeCh1Resolution(dim, sc) {
  const route = sc.ch1.pendingResolution;
  sc.ch1.pendingResolution = null;
  sc.ch1.resolution = route;
  if (route === "battle") {
    sc.ch1.turiState = "defeated";
    sc.ch1.ancientSeed = "lost";
    for (const spot of MINASE_FIELDS) setBlockSafe(dim, spot, "minecraft:wheat");
    broadcast("§a[第1章] 古種が一斉に発芽し、この季の田は豊作になりました。けれど古種は尽きました — 終章の条件が厳しくなります。");
  } else {
    sc.ch1.turiState = "resolved";
    sc.ch1.ancientSeed = "available";
    // 古種は種蔵の箱に届く (オフラインでも受け取れるよう、アイテムの直接付与ではなく箱で渡す)
    try {
      const block = dim.getBlock(ANCIENT_SEED_CHEST);
      const inv = block && block.getComponent("minecraft:inventory");
      if (inv && inv.container) inv.container.setItem(0, new ItemStack("minecraft:pitcher_pod", 1));
    } catch (e) { /* ignore */ }
    // 和解の種: 分け合いのClaimがアオイを出典として立つ。アオイの belief が弱い場合は
    // 手紙の代替 (一段弱い和解) として記録する
    const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
    const aoi = residentBrain(residents, "アオイ")?.brain;
    if (!aoi || (aoi.beliefs["sprout_stopped"]?.strength ?? 0) < 0.5) sc.ch1.letterAlt = true;
    seedBeliefTo(residents, "アオイ", "share_seed_water", 0.65, "アオイ", ["アオイ"]);
    broadcast(`§a[第1章] トゥリが古種を1種、分け与えました (種蔵の箱にあります)。${sc.ch1.letterAlt ? "アオイは同行できなかったため、手紙での和解になりました (一段弱い形です)。" : "アオイが同じ農民として間に入り、"}「種と水の分け合い」が夕方集計にかかります。`);
  }
  saveScenario(sc);
  console.log(`[autocity][ch1] finalized: ${route}`);
}

// ============================================================
// 謎 (状態判定型, §13.3): 序-1/序-2/序-3 + 1-1/1-2/1-3
// ============================================================
let puzzle2Timer = 0;
function solvePuzzle(sc, id, msg) {
  if (sc.puzzles[id]) return;
  sc.puzzles[id] = true;
  saveScenario(sc);
  broadcast(`§a[謎] ${msg}`);
}
function checkPuzzle3(player) {
  const sc = getScenario();
  if (sc.puzzles["pro-3"]) return;
  const dim = world.getDimension("overworld");
  let guardsAlive = 0;
  for (const e of dim.getEntities({ type: "minecraft:husk", location: { x: 66, y: 43, z: 8 }, maxDistance: 12 })) guardsAlive++;
  const hp = playerHealth(player);
  let maxHp = 20;
  try { maxHp = player.getComponent("minecraft:health").effectiveMax; } catch (e) { /* ignore */ }
  if (guardsAlive >= 2 && hp >= maxHp * 0.8) {
    solvePuzzle(sc, "pro-3", "序-3「音を立てずに第3室へ」: 守衛を倒さず、傷も浅く、看板へたどり着きました。");
  }
}
function checkPuzzles() {
  const sc = getScenario();
  const dim = world.getDimension("overworld");
  // 序-1: 溝の指定3マスすべてに不透過ブロックがあり、上面がそろっている状態
  if (!sc.puzzles["pro-1"] && (sc.phase === "unsealed" || sc.phase === "confrontation" || sc.phase === "post_first_encounter")) {
    const filled = GROOVE_SPOTS.every((s) => {
      const t = getBlockTypeSafe(dim, s);
      return t && t !== "minecraft:air" && t !== "minecraft:water";
    });
    if (filled) solvePuzzle(sc, "pro-1", "序-1「乾いた水路の継ぎ目」: 溝が埋まり、水路の上面がそろいました。");
  }
  // 序-2: 下流側に水があり、主の間側に水がない状態が10秒継続
  if (!sc.puzzles["pro-2"] && (sc.phase === "unsealed" || sc.phase === "confrontation" || sc.phase === "post_first_encounter")) {
    const down = getBlockTypeSafe(dim, PUZZLE2_DOWNSTREAM) === "minecraft:water";
    const bossSide = getBlockTypeSafe(dim, PUZZLE2_BOSS_SIDE) === "minecraft:water";
    if (down && !bossSide) {
      puzzle2Timer += 10;
      if (puzzle2Timer >= 10) solvePuzzle(sc, "pro-2", "序-2「仕分け樽の向き」: 水は下流へだけ仕分けされています。主は水を奪っていたのではありません。");
    } else puzzle2Timer = 0;
  }
  // 1-1: 天窓の指定5マスのうち4マス以上が覆われている (明るさの直接読みは版差が
  // 大きいため、「覆いの存在」を状態として代替判定する — 実機確認待ち)
  if (!sc.puzzles["ch1-1"] && sc.ch1.started) {
    const covered = SKYLIGHT_SPOTS.filter((s) => SKYLIGHT_COVERS.includes(getBlockTypeSafe(dim, s))).length;
    if (covered >= 4) solvePuzzle(sc, "ch1-1", "1-1「温室の天窓」: 天窓が塞がり、発芽室に明かりが届くようになりました。");
  }
  // 1-2: 苗床の給水溝 A・B に水があり、C は乾いたまま
  if (!sc.puzzles["ch1-2"] && sc.ch1.started) {
    const state = {};
    for (const t of SEEDBED_TRENCHES) state[t.key] = getBlockTypeSafe(dim, t.pos) === "minecraft:water";
    if (state.A && state.B && !state.C) solvePuzzle(sc, "ch1-2", "1-2「発芽を1日遅らせる水」: 2列だけが湿り、1列は乾いたままです。");
  }
  // 1-3: 武器を構えず、保管庫のモブを倒さずにトゥリへ到達
  if (!sc.puzzles["ch1-3"] && sc.ch1.started) {
    const turi = findTuri();
    if (turi) {
      for (const player of world.getAllPlayers()) {
        if (dist2(player.location, turi.location) > 25) continue;
        const hand = mainHandItem(player);
        if (hand === undefined || (hand !== null && WEAPON_ITEMS.has(hand))) continue;
        let guardsAlive = 0;
        for (const e of dim.getEntities({ type: "minecraft:zombie", location: TURI_SPAWN, maxDistance: 14 })) guardsAlive++;
        if (guardsAlive >= 1) solvePuzzle(sc, "ch1-3", "1-3「数える者を驚かせない」: 武器を収めてトゥリのそばへ来ました。");
        break;
      }
    }
  }
}

// ============================================================
// 日常の遊び: 釣り (池の水位で釣果が変わる)
// ============================================================
world.afterEvents.itemUse.subscribe((ev) => {
  const item = ev.itemStack;
  if (!item || item.typeId !== "minecraft:fishing_rod") return;
  const player = ev.source;
  if (dist2(player.location, { ...POND_CENTER, y: player.location.y }) > 64 + 100) return;
  const dx = player.location.x - POND_CENTER.x;
  const dz = player.location.z - POND_CENTER.z;
  if (dx * dx + dz * dz > 64) return;
  const sc = getScenario();
  const level = getCity().waterLevel;
  system.runTimeout(() => {
    try {
      const dim = world.getDimension("overworld");
      if (sc.phase === "resolved" && level === "full") {
        dim.spawnItem(new ItemStack("minecraft:cod", 2), player.location);
        player.sendMessage("§a[釣り] 水が戻った池で、魚が2匹釣れました。約束の供給にも使えます。");
      } else if (sc.phase === "resolved" && level === "mid") {
        dim.spawnItem(new ItemStack("minecraft:cod", 1), player.location);
        player.sendMessage("§a[釣り] 水が中程度まで戻った池で、魚が1匹釣れました。");
      } else if (Math.random() < 0.25) {
        dim.spawnItem(new ItemStack("minecraft:cod", 1), player.location);
        player.sendMessage("§7[釣り] 水位が低い池で、なんとか1匹釣れました。");
      } else {
        player.sendMessage("§7[釣り] 水位が低すぎて、今日は釣れませんでした。井戸と同じく、池も乾いています。");
      }
    } catch (e) { /* ignore */ }
  }, 100);
});

// ============================================================
// 住民の発話 (プレイヤー向け) と内部状態 (管理用) の分離
// ------------------------------------------------------------
// プレイヤーが目にするのは住民の言葉だけにする。強度・起点・経路・
// 「口に出す」フラグといった内部値は residentStatusLines に閉じ、
// 管理用経路 (/scriptevent autocity:status → コンソールログ、
// autocity:dump_state) からだけ出す。会話と近接の挨拶は、信念・
// 意図・欲望を一人称の発話に変換して見せる。
// ============================================================

// 管理用: 住民1人の内部状態 (意図・理由・信念の数値と出典連鎖)。
// プレイヤー向け画面には出さないこと
function residentStatusLines(brain, claims, sc) {
  const lines = [`§b${brain.name}（${brain.job}）`, `  今の意図: ${brain.intent.action}`, `  理由: ${brain.intent.reason}`];
  for (const [claimId, raw] of Object.entries(brain.beliefs)) {
    const c = claims[claimId];
    if (!c) continue;
    const b = normalizeBelief(raw, c);
    lines.push(`  信念「${c.text}」: 強度${round2(b.strength)} / 起点 ${b.origin} / 経路 ${b.sourceChain.join("→") || "なし"} / 口に出す: ${willAssert(brain, claimId, sc) ? "する" : "しない"}`);
  }
  return lines;
}

// 住民の人物像 (STORY_BIBLE §4.3: 仕事・家族・望み)。会話の言葉の材料。
// 物語の必須条件にはしない (暮らし層の情報としてだけ使う)
const RESIDENT_PERSONA = {
  "アオイ": {
    work: "畑の作物を育てて、住民や旅人に売っているんだ",
    family: "夫と子供が2人いるの。下の子はまだ小さくてね",
    desire: "貯えができたら、子供たちを連れて川下ミナセの親戚の家へ、家族旅行に行きたいんだ",
  },
  "テツヤ": {
    work: "道具の販売と修理の注文を受けている。注文がある日は忙しいよ",
    family: "独身でね。街の外に住む老いた親に、仕送りを続けているんだ",
    desire: "親の家の屋根を直す材料を買って、自分の手で直しに行くのが目標だよ",
  },
  "シオリ": {
    work: "記録の代筆や本の貸し出し、解読の謝礼で暮らしているの。薄給だけど安定しているわ",
    family: "一人暮らしよ。養う家族はいないから、貯えは自分のために使えるの",
    desire: "遠くの都の大きな図書館へ、本を見て買う旅行に行くのが夢なの",
  },
  "カイト": {
    work: "魚を売って暮らしている。漁は天候と水位で毎日変わるよ",
    family: "妻と、生まれたばかりの子供がいるんだ。新米の父親だよ",
    desire: "子供が育つ前に、古くなった舟を安全な新しい舟に買い替えたいんだ",
  },
  "メグ": {
    work: "羊毛と乳を売っているの。家畜の健康がそのまま暮らしに響くわ",
    family: "足腰の弱い祖母と2人暮らしなの。祖母の世話が生活の中心よ",
    desire: "祖母を、温泉のある隣町へ連れて行ってやりたいの",
  },
  "ソウタ": {
    work: "祭祀や立会い、記録の謝礼で暮らしている。収入は行事のある時期に寄るな",
    family: "妻とは死別してね。成人した子供は1人、街を出て旅暮らしをしている",
    desire: "旅に出た子供に、会いに行きたいと思っているよ",
  },
  "リツ": {
    work: "地図の販売と測量の依頼を受けている。単価は高いけど仕事は不定期だよ",
    family: "独身だよ。兄夫婦の子供、甥っ子をよく預かっている",
    desire: "まだ描けていない土地を歩く、遠征旅行に出るのが目標だよ",
  },
  "ダイチ": {
    work: "石材の切り出しと建築の注文を受けている。単価は高いけど体には堪える仕事だ",
    family: "妻と子供が3人いる。一番上の子は就職を控えているんだ",
    desire: "子供が増えて狭くなった家を、石造りに増築してやりたいんだ",
  },
};

// Claim を住民の自然な発話 (一人称の一文) に変換する対応表。
// 数値や出典連鎖は含めない。表に無い Claim は本文からの汎用変換で受ける
const CLAIM_SPEECH = {
  well_water_low: "井戸の水位が、日に日に下がってる気がするんだ",
  tower_seals_water: "古い記録じゃ、塔は昔、水を封じるために建てられたって話だよ",
  well_wall_crack: "井戸の壁に新しい亀裂があるんだ。下から掘られた跡みたいでね",
  animals_avoid_tower: "うちの家畜たち、最近は塔の方角を避けてるの。何か感じるのかも",
  sound_below_well: "井戸の底で、水音とは違う音がするんだ。耳を澄ますと聞こえるよ",
  cause_below_tower: "井戸が乾く原因は、塔の地下にあるんじゃないかと思うんだ",
  seal_was_sluice: "古記録によればね、封印はもともと水門だったそうだよ",
  lord_not_hostile: "主は、殺す気がないらしいよ",
  lord_protects_downstream: "主は下流の人々が渇かないよう、水を抱えて守ってるんだって",
  lord_starves_downstream: "主は下流を枯らすために水を奪ってる、なんて話もあるけど…",
  sprout_stopped: "ミナセでは芽の育ちが止まったり、巻き戻ったりしてるらしいよ",
  minase_distrust: "ハルノが水を取り戻した代わりに、ミナセの芽が止まったんじゃないかって話もあるの",
  share_seed_water: "ハルノとミナセで、種と水を分け合えたらいいのにね",
  black_streak_minase: "ミナセの田に、黒い筋が入ってるんだって",
};
function claimSpeech(claimId, claim) {
  if (CLAIM_SPEECH[claimId]) return CLAIM_SPEECH[claimId];
  return `${claim.text}って話を聞いたよ`;
}

// 「口に出す」信念を強い順に返す (発話の材料)
function assertedClaims(brain, claims, sc) {
  const out = [];
  for (const [claimId, raw] of Object.entries(brain.beliefs || {})) {
    const c = claims[claimId];
    if (!c || c.dormant) continue;
    const b = normalizeBelief(raw, c);
    if (!b) continue;
    if (willAssert(brain, claimId, sc)) out.push({ claimId, claim: c, strength: b.strength });
  }
  out.sort((x, y) => y.strength - x.strength);
  return out;
}

// 時間帯の挨拶
function greetingWord() {
  const tod = world.getTimeOfDay();
  if (tod < 4500) return "おはよう";
  if (tod < 9500) return "こんにちは";
  if (tod < 12000) return "もう夕方だね";
  if (tod < 17000) return "こんばんは";
  return "こんな時間まで起きてるの？";
}

// 意図 (内部の行動ラベル) を、そのまま口に出せる一文に変換する。
// 理由 (reason) には内部数値が混ざるため発話には使わない
function intentSpeech(brain) {
  const a = (brain.intent && brain.intent.action) || "持ち場で働く";
  if (a.includes("井戸の様子を確認しに行く")) return "今は井戸の様子を見に行くところだよ";
  if (a.includes("広場で井戸の話をする")) return "今は広場で、井戸のことを皆と話してたところだよ";
  if (a.includes("塔の地下の話を確かめたがる")) return "塔の地下のことが気になってね。確かめてみたいんだ";
  if (a.includes("井戸の音が気になって眠れない")) return "井戸の底の音が気になって、昨夜はよく眠れなかったよ";
  if (a.includes("寝る支度")) return "そろそろ寝る支度をするところだよ";
  if (a.includes("広場で皆と過ごす")) return "夕方は広場で皆と過ごすのが楽しみでね";
  if (a.includes("結末の後の街で暮らす")) return "いろいろあったけど、街の暮らしは続いていくよ";
  if (a.includes("持ち場で働く")) return `今は${brain.job}の仕事をしているところだよ`;
  return `今は${a}ところだよ`;
}

// 脳サービス (外付けLLM) が生成した台詞の保管。会話では、生成済みの
// 自然な台詞を優先して使い、無い場面は上の定型生成で受ける (会話の
// 途中で脳の応答を待たせない)
const BRAIN_LINES_KEY = "autocity:brain_lines";
function getBrainLines() { return loadJson(BRAIN_LINES_KEY, {}); }
function storeBrainLines(lineList) {
  if (!Array.isArray(lineList) || !lineList.length) return;
  const store = getBrainLines();
  for (const ln of lineList) {
    if (!ln || !RESIDENTS.some((r) => r.name === ln.resident) || !ln.text) continue;
    store[ln.resident] = { text: String(ln.text), day: absDay(), tick: system.currentTick };
  }
  saveJson(BRAIN_LINES_KEY, store);
}
function freshBrainLine(name) {
  const rec = getBrainLines()[name];
  if (!rec || typeof rec.text !== "string") return null;
  if (absDay() - rec.day > 1) return null; // 2日以上前の台詞は使わない
  return rec.text;
}

// 会話のついでに、脳サービスへ台詞生成を後追いで依頼する (kind=talk)。
// 応答は保管され、次の会話から自然な台詞として使われる。判断待ちが
// ある間と、短時間の連打では依頼しない。失敗しても会話は止まらない
function maybeRequestTalkLines(residentName) {
  try {
    const st = getBrainSvcState();
    if (st.pending) return;
    const now = system.currentTick;
    if (now - (st.lastTalkTick || -100000) < 6000) return; // 5分に1回まで
    st.lastTalkTick = now;
    saveBrainSvcState(st);
    requestBrainDeliberation("talk", residentName);
  } catch (e) { /* 会話を止めない */ }
}

// 短い一言の表示先: アクションバー優先、使えない環境ではチャットへ
let actionBarOk = null; // null=未確認
function showShortLine(player, text) {
  if (actionBarOk !== false) {
    try {
      player.onScreenDisplay.setActionBar(text);
      actionBarOk = true;
      return;
    } catch (e) { actionBarOk = false; }
  }
  try { player.sendMessage(text); } catch (e) { /* ignore */ }
}

// 近接の挨拶: 住民の近く (3ブロック) に入ったとき、名前と短い一言を
// 画面に出す。ウィンドウは開かない (開くのはタップしたときだけ)。
// 一言は挨拶か、その住民が口に出す信念のどちらか
const shownCooldown = new Map();
function showGreetings(residents) {
  const now = system.currentTick;
  const claims = getClaims();
  const sc = getScenario();
  for (const player of world.getAllPlayers()) {
    for (const entity of residents) {
      const brain = getBrain(entity);
      if (!brain) continue;
      if (dist2(entity.location, player.location) > 9) continue;
      const key = player.id + ":" + brain.name;
      if (now - (shownCooldown.get(key) || -10000) < 1200) continue; // 60秒に1回まで
      shownCooldown.set(key, now);
      const asserted = assertedClaims(brain, claims, sc);
      let speech;
      if (asserted.length && (Math.floor(now / 1200) + brain.name.charCodeAt(0)) % 3 !== 0) {
        speech = claimSpeech(asserted[0].claimId, asserted[0].claim);
      } else {
        speech = greetingWord();
      }
      showShortLine(player, `§a${brain.name}§f「${speech}」`);
    }
  }
}

// 既存Claimへの「言及」を対象住民へ適用する共通処理。
// !tell のキーワード一致時と、会話メニューの話題ボタン選択時で同じ経路を通す
function applyTellClaim(sender, hit, claimId) {
  const claims = getClaims();
  const claim = claims[claimId];
  if (!claim || claim.dormant) return false;
  const cur = normalizeBelief(hit.brain.beliefs[claimId], claim) || { strength: 0.1, origin: claim.origin, source: "", sourceChain: [], heardCount: 0 };
  // 証拠のない言及は通常の伝播より強いが、証拠提示 (0.8) よりは弱い中間の効きにする
  const next = clamp01(cur.strength + 0.8 * 0.3 * (1 - cur.strength));
  const chain = [...cur.sourceChain, `player:${sender.name}`];
  applyBeliefChange(hit.brain, claimId, next, `player:${sender.name}`, chain, claims);
  saveBrain(hit.entity, hit.brain);
  sender.sendMessage(`§a${hit.brain.name} に既存の噂「${claim.text}」への言及として伝えました (出典: あなた)。`);
  return true;
}

// 自由文を対象住民へ伝える共通処理 (!tell / 近くのチャット拾い が共用)。
// 既存Claimのキーワードに一致すれば「言及」、しなければ新規Claim (M-4)
function applyTell(sender, hit, text) {
  const targetName = hit.brain.name;
  const claims = getClaims();
  // 既存Claimへの言及か判定する (dormant は対象外)
  let matchedId = null;
  for (const [claimId, c] of Object.entries(claims)) {
    if (c.dormant) continue;
    if ((c.keywords || []).some((k) => c.creationRequestId ? text === k : text.includes(k))) { matchedId = claimId; break; }
  }
  if (matchedId) { applyTellClaim(sender, hit, matchedId); return; }
  const claimId = "player_" + Math.abs([...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
  if (!claims[claimId]) {
    claims[claimId] = { text, topic: "safety", origin: `player:${sender.name}`, keywords: [] };
    saveClaims(claims);
  }
  hit.brain.beliefs[claimId] = {
    strength: 0.85,
    origin: `player:${sender.name}`,
    source: `player:${sender.name}`,
    sourceChain: [`player:${sender.name}`],
    heardCount: 1,
  };
  saveBrain(hit.entity, hit.brain);
  sender.sendMessage(`§a${targetName} に「${text}」と伝えました (出典: あなた)。広場で他の住民に広まるかは、その人の利害と信頼次第です。`);
}

// !tell / scriptevent 経路: 「住民名 内容」を解決して applyTell に流す
function handleTell(sender, rest) {
  const sp = rest.indexOf(" ");
  if (sp < 0) { sender.sendMessage("§c使い方: !tell 住民名 伝えたい内容"); return; }
  const targetName = rest.slice(0, sp);
  const text = rest.slice(sp + 1).trim();
  if (!text) return;
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  const hit = residentBrain(residents, targetName);
  if (!hit) { sender.sendMessage(`§c住民「${targetName}」が見つかりません。setup 済みか確認してください。`); return; }
  applyTell(sender, hit, text);
}

// 近くのチャット拾い (経路2): コマンドでない通常発言を、発言者の最も近くにいる
// 住民 (12ブロック以内) が聞いたものとして applyTell と同じ経路に流す。
// chatSend 自体がベータAPIのため、この経路は Beta APIs が有効な環境でのみ動く
// (購読側のガードで、無効な環境ではスクリプト本体に影響しない)。
function handleNearbyChat(sender, text) {
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  let best = null;
  let bestD = 144; // 12ブロック以内
  for (const entity of residents) {
    const d = dist2(entity.location, sender.location);
    if (d < bestD) { bestD = d; best = entity; }
  }
  if (!best) return;
  const brain = getBrain(best);
  if (!brain) return;
  sender.sendMessage(`§7(${brain.name} があなたの話を聞いています)`);
  applyTell(sender, { entity: best, brain }, text);
}

// ============================================================
// 会話ウィンドウ (実プレイ用の話しかけ方、本命経路)
// ------------------------------------------------------------
// 住民へのインタラクト (タップ / 右クリック相当) を安定版API
// playerInteractWithEntity で検知し、@minecraft/server-ui の
// ActionFormData で会話ウィンドウを開く。住民は一人称で喋り、
// プレイヤーは話題ボタンで掘り下げる。内部状態の数値は出さない。
// NPCダイアログ (dialogue/*.json) は静的シーン+コマンド実行のみで、
// 動的な発話生成・動的な話題リスト・handleTell への確実な受け渡しが
// できないため採用しなかった (点検記録は story/FEASIBILITY_TALK.md)。
// ============================================================
const TALK_TOPIC_ORDER = [
  "well_water_low", "tower_seals_water", "well_wall_crack", "animals_avoid_tower",
  "sound_below_well", "cause_below_tower", "seal_was_sluice", "lord_not_hostile",
  "lord_protects_downstream", "lord_starves_downstream",
  "sprout_stopped", "minase_distrust", "share_seed_water", "black_streak_minase",
];
const talkCooldown = new Map(); // playerId -> tick (インタラクトの二重発火防止)
const talkOpen = new Set();      // playerId (会話表示中の再入防止)

async function openTalkMenu(player, entity) {
  if (talkOpen.has(player.id)) return;
  const brain0 = getBrain(entity);
  if (!brain0) return;
  talkOpen.add(player.id);
  try {
    // 脳サービスへ台詞生成を後追いで依頼 (応答は次の会話から使われる)
    maybeRequestTalkLines(brain0.name);
    let view = "main";
    while (view) {
      const brain = getBrain(entity);
      if (!brain) return;
      if (view === "main") {
        view = await showTalkMain(player, brain);
        if (view === "tell") { await openTopicMenu(player, entity); return; }
      } else {
        const back = await showTalkReply(player, entity, view);
        view = back ? "main" : null;
      }
    }
  } catch (e) {
    console.log(`[autocity] 会話の表示に失敗: ${e}`);
  } finally {
    talkOpen.delete(player.id);
  }
}

// 会話の冒頭: 挨拶 + 今していること + (脳の台詞があればそれ、
// 無ければ口に出す信念の一言)
async function showTalkMain(player, brain) {
  const claims = getClaims();
  const sc = getScenario();
  let body = `「${greetingWord()}。${intentSpeech(brain)}」`;
  let extra = freshBrainLine(brain.name);
  if (!extra) {
    const asserted = assertedClaims(brain, claims, sc);
    if (asserted.length) extra = claimSpeech(asserted[0].claimId, asserted[0].claim);
  }
  if (extra) body += `\n「${extra}」`;
  const form = new ActionFormData()
    .title(`${brain.name}（${brain.job}）`)
    .body(body)
    .button("近況を聞く")
    .button("噂を聞く")
    .button("仕事と暮らしの話")
    .button("噂を伝える")
    .button("閉じる");
  const res = await form.show(player);
  if (res.canceled || res.selection === undefined) return null;
  return ["status", "rumor", "life", "tell", null][res.selection] ?? null;
}

// 話題への返答: 信念・意図・欲望から、その場の言葉を生成する
async function showTalkReply(player, entity, topic) {
  const brain = getBrain(entity);
  if (!brain) return false;
  const claims = getClaims();
  const sc = getScenario();
  const persona = RESIDENT_PERSONA[brain.name];
  const lines = [];
  if (topic === "status") {
    lines.push(intentSpeech(brain));
    if (sc.phase === "resolved") lines.push("一件落着して、街もほっとしているよ");
    else if (sc.phase === "unsealed" || sc.phase === "confrontation" || sc.phase === "post_first_encounter") lines.push("塔の封印が解けてから、街はそわそわしているよ");
    else lines.push("井戸のことがあって、街は少し落ち着かないよ");
    if (sc.ch1 && sc.ch1.started && !sc.ch1.resolution) lines.push("ミナセの種蔵のことも気になっているんだ");
    if (persona) lines.push(persona.desire);
    const bl = freshBrainLine(brain.name);
    if (bl) lines.push(bl);
  } else if (topic === "rumor") {
    const asserted = assertedClaims(brain, claims, sc);
    if (asserted.length) {
      const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
      let shared = false;
      for (const a of asserted.slice(0, 3)) {
        lines.push(claimSpeech(a.claimId, a.claim));
        if (!shared && countBelievers(residents, a.claimId) >= 3) shared = true;
      }
      if (shared) lines.push("広場でも皆、その話をしているよ");
    } else {
      // 口には出さないが気にしている話は、確かさの弱い言い方で出す
      let best = null;
      for (const [claimId, raw] of Object.entries(brain.beliefs || {})) {
        const c = claims[claimId];
        if (!c || c.dormant) continue;
        const b = normalizeBelief(raw, c);
        if (!b) continue;
        if (!best || b.strength > best.strength) best = { claim: c, strength: b.strength };
      }
      if (best && best.strength >= 0.35) lines.push(`${best.claim.text}って話も聞いたけど、本当かどうかはまだ分からないな`);
      else lines.push("特に変わった話は聞いていないよ。静かなものだね");
    }
  } else if (topic === "life") {
    if (persona) {
      lines.push(persona.work);
      lines.push(persona.family);
      lines.push(persona.desire);
    } else {
      lines.push(`${brain.job}として、持ち場で暮らしているよ`);
    }
  }
  const form = new ActionFormData()
    .title(`${brain.name}（${brain.job}）`)
    .body(lines.map((l) => `「${l}」`).join("\n"))
    .button("戻る")
    .button("閉じる");
  const res = await form.show(player);
  return !res.canceled && res.selection === 0;
}

async function openTopicMenu(player, entity) {
  const brain = getBrain(entity);
  if (!brain) return;
  const claims = getClaims();
  // その時点で存在する (dormant でない) Claim を話題ボタンにする。主要な話題を先に並べる
  const ids = [];
  for (const id of TALK_TOPIC_ORDER) {
    if (claims[id] && !claims[id].dormant) ids.push(id);
  }
  for (const id of Object.keys(claims)) {
    if (!claims[id].dormant && !ids.includes(id)) ids.push(id);
  }
  const topics = ids.slice(0, 12);
  if (topics.length === 0) {
    player.sendMessage("§7今は伝えられる話題がありません。");
    return;
  }
  const form = new ActionFormData()
    .title(`${brain.name} へ伝える噂`)
    .body("どの噂を伝えますか？");
  for (const id of topics) {
    const t = claims[id].text;
    form.button(t.length > 40 ? t.slice(0, 40) + "…" : t);
  }
  form.button("やめる");
  const res = await form.show(player);
  if (res.canceled || res.selection === undefined || res.selection >= topics.length) return;
  const b2 = getBrain(entity);
  if (!b2) return;
  applyTellClaim(player, { entity, brain: b2 }, topics[res.selection]);
}

try {
  if (world.afterEvents.playerInteractWithEntity && typeof world.afterEvents.playerInteractWithEntity.subscribe === "function") {
    world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
      try {
        if (!ev.target || ev.target.typeId !== "autocity:resident") return;
        if (!ev.player) return;
        if (!getBrain(ev.target)) return;
        const now = system.currentTick;
        if (now - (talkCooldown.get(ev.player.id) || -10000) < 20) return; // 1秒の二重発火防止
        talkCooldown.set(ev.player.id, now);
        const player = ev.player;
        const entity = ev.target;
        system.run(() => { openTalkMenu(player, entity); });
      } catch (e) {
        console.log(`[autocity] インタラクト処理に失敗: ${e}`);
      }
    });
  } else {
    console.log("[autocity] playerInteractWithEntity が無いため会話メニューは無効です。");
  }
} catch (e) {
  console.log(`[autocity] playerInteractWithEntity の購読に失敗 (会話メニューは無効): ${e}`);
}

// chatSend は @minecraft/server 安定版 (1.16.0) には存在しないベータAPI。
// 無ガードで購読すると例外でスクリプト全体が止まるため、存在チェック + try/catch で守る。
// 使える環境 (ベータAPI有効時) では従来どおりチャットの !tell 等が効く。
try {
  if (world.afterEvents.chatSend && typeof world.afterEvents.chatSend.subscribe === "function") {
    world.afterEvents.chatSend.subscribe((ev) => {
      const msg = ev.message.trim();
      if (msg.startsWith("!tell")) handleTell(ev.sender, msg.slice("!tell".length).trim());
      else if (msg.startsWith("!count")) handleCountReport(ev.sender, msg.slice("!count".length).trim());
      else if (msg.startsWith("!cancel_resolution")) cancelPendingResolution(ev.sender);
      else if (msg.length > 0) handleNearbyChat(ev.sender, msg); // 近くのチャット拾い (経路2)
    });
  } else {
    console.log("[autocity] chatSend は安定版APIに無いため無効です (近くのチャット拾いも無効)。住民への話しかけはインタラクトの会話メニューが本命経路です。");
  }
} catch (e) {
  console.log(`[autocity] chatSend の購読に失敗 (チャット入力は無効、scriptevent 経路を使ってください): ${e}`);
}

// /scriptevent autocity:tell <住民名> <内容> の受け口 (安定版で !tell を代替する)
function handleTellScriptevent(ev) {
  const rest = (ev.message || "").trim();
  let sender = null;
  try {
    if (ev.sourceEntity && ev.sourceEntity.typeId === "minecraft:player") sender = ev.sourceEntity;
  } catch (e) { /* ignore */ }
  if (!sender) {
    sender = { name: "console", sendMessage: (m) => console.log(`[autocity][tell] ${m}`) };
  }
  if (!rest) { sender.sendMessage("§c使い方: /scriptevent autocity:tell 住民名 伝えたい内容"); return; }
  handleTell(sender, rest);
}

// ============================================================
// Muse (メタAI) 介入インターフェース (§10)
// ------------------------------------------------------------
// サーバーコンソールから /scriptevent で叩く。
//   scriptevent autocity:inject_claim {"claimId":"...","text":"...","topic":"safety","target":"シオリ","strength":0.7}
//   scriptevent autocity:dump_state
//   scriptevent autocity:set_event {"mode":"repair","note":"明日は井戸修理"}
//   scriptevent autocity:adjust_learning {"method":"survive","action":"step_up"|"close","reason":"..."}
// 受け付けた介入は必ずログに残し、出典連鎖には必ず「Muse（メタAI）」が入る。
// adjust_learning は §3.1 の段階表の範囲内だけ (上限+50% / 試練中の変更なし /
// 刻印の直接付与・剥奪は行わない)。変更は翌朝の確定と同じ経路で履歴に残る。
// ============================================================
const META_SOURCE = "Muse（メタAI）";

function logIntervention(kind, payload) {
  const log = loadJson(INTERVENTION_KEY, []);
  const entry = { tick: system.currentTick, kind, payload, by: META_SOURCE };
  log.push(entry);
  saveJson(INTERVENTION_KEY, log.slice(-50));
  console.log(`[autocity][intervention] ${kind} ${JSON.stringify(payload)}`);
  broadcast(`§d[メタAI介入] ${kind}: ${JSON.stringify(payload)}`);
}

function handleInjectClaim(message) {
  let data;
  try { data = JSON.parse(message || "{}"); } catch (e) {
    console.log(`[autocity][intervention] inject_claim JSON parse failed: ${message}`);
    return;
  }
  const claims = getClaims();
  const claimId = data.claimId || ("meta_" + Math.abs([...(data.text || "claim")].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString(36));
  const chain = [META_SOURCE];
  if (data.source && data.source !== META_SOURCE) chain.push(String(data.source));
  if (!claims[claimId]) {
    if (!data.text) { console.log("[autocity][intervention] inject_claim: 新規Claimには text が必要です"); return; }
    claims[claimId] = { text: String(data.text), topic: data.topic || "safety", origin: META_SOURCE, keywords: [] };
    saveClaims(claims);
  }
  if (claims[claimId].dormant) { console.log("[autocity][intervention] inject_claim: 未生成のClaimには投入できません"); return; }
  const strength = typeof data.strength === "number" ? data.strength : 0.6;
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  let seeded = [];
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (!brain) continue;
    if (data.target && brain.name !== data.target) continue;
    // §10 の上限: 対象指定なしは 0.45 まで、指定ありでも単独で口に出す閾値は超えさせない運用
    const s = data.target ? Math.min(strength, 0.54) : Math.min(strength, 0.45);
    const cur = normalizeBelief(brain.beliefs[claimId], claims[claimId]);
    const next = Math.max(s, cur ? cur.strength : 0);
    applyBeliefChange(brain, claimId, next, chain[chain.length - 1], chain, claims);
    saveBrain(entity, brain);
    seeded.push(brain.name);
  }
  logIntervention("inject_claim", { claimId, text: claims[claimId].text, topic: claims[claimId].topic, seededTo: seeded, sourceChain: chain });
}

function handleDumpState() {
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  const brains = [];
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (brain) brains.push(brain);
  }
  const oneLine = JSON.stringify({
    autocity_dump: true, tick: system.currentTick, timeOfDay: world.getTimeOfDay(),
    city: getCity(), claims: getClaims(), scenario: getScenario(),
    trial: getTrialState(), players: getPlayers(), residents: brains,
  });
  console.log(`[autocity:dump_state] ${oneLine}`);
  try { world.getDimension("overworld").runCommand(`say [autocity:dump_state] ${oneLine}`); } catch (e) { /* ignore */ }
  logIntervention("dump_state", { residents: brains.length });
}

// 管理用: 住民の内部状態 (数値・出典連鎖つき) をコンソールログへ出す。
// プレイヤー向け画面には出さない。/scriptevent autocity:status [住民名]
function handleStatusScriptevent(message) {
  const name = (message || "").trim();
  const claims = getClaims();
  const sc = getScenario();
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  let found = false;
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (!brain) continue;
    if (name && brain.name !== name) continue;
    found = true;
    for (const line of residentStatusLines(brain, claims, sc)) console.log(`[autocity][status] ${line}`);
  }
  if (!found) console.log(`[autocity][status] 住民「${name}」が見つかりません`);
}

function handleSetEvent(message) {
  let data;
  try { data = JSON.parse(message || "{}"); } catch (e) {
    console.log(`[autocity][intervention] set_event JSON parse failed: ${message}`);
    return;
  }
  const mode = data.mode === "repair" ? "repair" : "normal";
  const city = getCity();
  city.pendingMode = mode;
  city.decidedDay = absDay();
  city.appliedDay = -1;
  city.eventOverride = { mode, note: data.note || "", by: META_SOURCE, tick: system.currentTick };
  city.lastSummary = `メタAIによる差し替え: 翌日は${mode === "repair" ? "井戸修理" : "通常営業"}${data.note ? ` (${data.note})` : ""} / 出典: ${META_SOURCE}`;
  saveCity(city);
  logIntervention("set_event", { mode, note: data.note || "" });
}

// §3.1: 番人の学習パラメータの変更は Muse の舞台調整としてのみ行う
function handleAdjustLearning(message) {
  let data;
  try { data = JSON.parse(message || "{}"); } catch (e) {
    console.log(`[autocity][intervention] adjust_learning JSON parse failed: ${message}`);
    return;
  }
  const method = data.method;
  if (!TRIAL_METHODS[method]) { console.log("[autocity][intervention] adjust_learning: method が不正です"); return; }
  if (trialRuntime.size > 0) { console.log("[autocity][intervention] adjust_learning: 試練中は変更できません"); return; }
  const ts = getTrialState();
  const st = ts.learning[method];
  const before = methodStatus(ts, method);
  if (data.action === "step_up") {
    if (before.closed) { console.log("[autocity][intervention] adjust_learning: 閉じた系統は上げられません"); return; }
    st.successes = Math.min((st.successes || 0) + 1, TRIAL_METHODS[method].steps.length - 1); // +50% 上限
  } else if (data.action === "close") {
    if (TRIAL_METHODS[method].neverCloses) { console.log("[autocity][intervention] adjust_learning: 静対は閉じられません"); return; }
    const anyOpen = Object.keys(TRIAL_METHODS).some((k) => k !== method && !methodStatus(ts, k).closed);
    if (!anyOpen) { console.log("[autocity][intervention] adjust_learning: 全系統を閉じることはできません"); return; }
    st.closed = true;
  } else {
    console.log("[autocity][intervention] adjust_learning: action は step_up / close のみです");
    return;
  }
  const after = methodStatus(ts, method);
  ts.history.push({ day: absDay(), pillar: "water", method, before: before.threshold, after: after.threshold, by: META_SOURCE, reasonClaimId: data.reasonClaimId || null, sourceChain: [META_SOURCE], viaIntervention: true });
  saveTrialState(ts);
  logIntervention("adjust_learning", { pillar: "water", method, before: before.threshold, after: after.threshold, closed: after.closed, reason: data.reason || "" });
}

// 創造の依頼は介入履歴とは別に保存する。
const CREATION_LEDGER_KEY = "autocity:creation_ledger";
const CREATION_SIGN = { x: 2, y: 65, z: 15 };
const CREATION_CHEST = { x: 1, y: 64, z: 15 };
const CREATION_ITEM_CHEST = { x: 3, y: 64, z: 16 };
// Evidence of a verified removal is valid only while this script instance lives.
const creationPendingItemSaves = new Map();

function isCreationItemChest(block) {
  return block?.dimension?.id === "minecraft:overworld" &&
    block.location.x === CREATION_ITEM_CHEST.x && block.location.y === CREATION_ITEM_CHEST.y && block.location.z === CREATION_ITEM_CHEST.z;
}

function creationItemUnchanged(before, after) {
  return !!after && before.amount === after.amount && before.isStackableWith(after);
}

function creationItemMatchesRecord(item, record) {
  return !!item && item.typeId === record.typeId && (item.nameTag || "") === record.name && item.amount === record.amount;
}

world.beforeEvents?.playerBreakBlock.subscribe((event) => {
  if (isCreationItemChest(event.block)) event.cancel = true;
});
world.beforeEvents?.playerInteractWithBlock.subscribe((event) => {
  if (isCreationItemChest(event.block)) event.cancel = true;
});

function creationLedger() {
  const raw = world.getDynamicProperty(CREATION_LEDGER_KEY);
  if (raw === undefined) return [];
  if (typeof raw !== "string") throw new Error("創造の台帳を読み取れません");
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries)) throw new Error("創造の台帳が不正です");
  return entries;
}

function showCreationQuote(entry, page = 1) {
  const block = world.getDimension("overworld").getBlock(CREATION_SIGN);
  const sign = block && block.getComponent("minecraft:sign");
  if (!sign) throw new Error("創造の台帳の看板がありません");
  const text = entry.status === "取消" || entry.status === "完成" ? JSON.stringify(entry) : entry.status === "拒否" ? `拒否: ${entry.rejection.reason}` : JSON.stringify(entry.quote);
  const pages = [];
  for (let start = 0; start < text.length;) {
    let end = Math.min(start + 400, text.length);
    if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1]) && /[\uDC00-\uDFFF]/.test(text[end])) end--;
    pages.push(text.slice(start, end));
    start = end;
  }
  if (!Number.isSafeInteger(page) || page < 1 || page > pages.length) throw new Error("掲示するページ番号が不正です");
  sign.setText(`創造の台帳 #${entry.id} ${entry.status} ${page}/${pages.length}\n${pages[page - 1]}`);
}

function creationReservedSkillSlots(entries, requester, excludeId) {
  return entries.filter((item) => item.id !== excludeId && item.requester === requester && ["工事中", "納入処理中"].includes(item.status)).reduce((total, item) => {
    const surrendered = [item.surrendered, item.surrenderedSkill].filter((record) => record?.skillId !== undefined &&
      !item.cancellationRequest?.skillRefund?.skillIds?.includes(record.skillId)).length;
    return total + Math.max(item.kind === "skill" ? 1 : 0, surrendered);
  }, 0);
}

function validateCreationSkillSlot(entries, entry, selectedSkill = null, costSkill = null) {
  if (entry.quote.shared || entry.quote.ownership.trim() !== entry.requester) throw new Error("スキルは依頼者本人の所有です");
  const skills = entries.filter((item) => item.kind === "skill" && item.status === "完成" && item.owner === entry.requester);
  if (skills.some((item) => typeof item.skillActive !== "boolean")) throw new Error("既存スキルの保有状態を確認できません");
  const reserved = creationReservedSkillSlots(entries, entry.requester, entry.id);
  const active = skills.filter((item) => item.skillActive === true && item !== selectedSkill && item !== costSkill).length;
  const current = entry.status === "工事中" ? 1 : Math.max(1, Number(!!selectedSkill) + Number(!!costSkill));
  if (active + reserved + current > 3) throw new Error("スキル枠が満杯です。本人がスキルを選択してください");
}

function validateCreationConsent(entry) {
  const q = entry.quote;
  if (!(q.scale >= 4 || (q.scale === 3 && q.shared))) return;
  const claimId = `creation_consent_${entry.id}_${entry.quoteRevision}`;
  const claim = getClaims()[claimId];
  if (!claim || claim.creationRequestId !== entry.id || claim.quoteRevision !== entry.quoteRevision) throw new Error("この見積もりへの住民の同意を確認できません");
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  for (const name of q.residents) {
    const resident = residentBrain(residents, name);
    if (!resident || !(resident.brain.beliefs[claimId]?.strength >= 0.55)) throw new Error(`住民 ${name} の同意を確認できません`);
  }
}

// Existing requests naming Haruno as their location predate the settlement field.
function creationSettlement(entry) {
  return entry.quote?.settlement ?? (entry.location === "ハルノ" ? "ハルノ" : undefined);
}

// §1.2 identifies the eight named residents with Haruno; other settlements have no roster here.
function recordCreationSettlementConsent(residents, day) {
  const entries = creationLedger();
  const claims = getClaims();
  let changed = false;
  for (const entry of entries) {
    if (entry.status !== "合意" || entry.quote?.scale !== 5 || creationSettlement(entry) !== "ハルノ") continue;
    const claimId = `creation_settlement_consent_${entry.id}_${entry.quoteRevision}`;
    const claim = claims[claimId];
    if (!claim || claim.creationRequestId !== entry.id || claim.quoteRevision !== entry.quoteRevision || claim.settlement !== "ハルノ") continue;
    const withdrawn = entry.settlementWithdrawals?.[claimId] || [];
    const supporting = RESIDENTS.filter(({ name }) => !withdrawn.includes(name) && residentBrain(residents, name)?.brain.beliefs[claimId]?.strength >= 0.55).map(({ name }) => name);
    if (supporting.length * 2 <= RESIDENTS.length ||
        (entry.settlementConsent?.quoteRevision === entry.quoteRevision && JSON.stringify(entry.settlementConsent.supporting) === JSON.stringify(supporting))) continue;
    entry.settlementConsent = { settlement: "ハルノ", quoteRevision: entry.quoteRevision, claimId, supporting, day };
    changed = true;
  }
  if (changed) world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
}

function validateCreationSettlementConsent(entry) {
  if (entry.quote.scale !== 5) return;
  const consent = entry.settlementConsent;
  const claimId = `creation_settlement_consent_${entry.id}_${entry.quoteRevision}`;
  const claim = getClaims()[claimId];
  if (creationSettlement(entry) !== "ハルノ" || !claim || claim.creationRequestId !== entry.id || claim.quoteRevision !== entry.quoteRevision || claim.settlement !== "ハルノ" ||
      !consent || consent.settlement !== "ハルノ" || consent.quoteRevision !== entry.quoteRevision || consent.claimId !== claimId ||
      !Array.isArray(consent.supporting) || new Set(consent.supporting).size !== consent.supporting.length ||
      consent.supporting.length * 2 <= RESIDENTS.length || !consent.supporting.every((name) => RESIDENTS.some((resident) => resident.name === name))) {
    throw new Error("集落の同意はまだ確認できません");
  }
}

function creationMaintenanceActor(entity) {
  if (entity?.typeId === "minecraft:player") return entity.name;
  if (entity?.typeId !== "autocity:resident") return null;
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  return residents.includes(entity) ? getBrain(entity)?.name : null;
}

function handleCreationRequest(ev) {
  const player = ev.sourceEntity;
  const reply = (text) => {
    if (player && player.typeId === "minecraft:player") player.sendMessage(text);
    else console.log(`[autocity:creation] ${text}`);
  };
  try {
    const input = JSON.parse(ev.message || "{}");
    const entries = creationLedger();
    if (input.action === "remember_item") {
      if (!player || player.typeId !== "minecraft:player") throw new Error("品物の記録はプレイヤー本人が行ってください");
      if (typeof input.note !== "string" || !input.note.trim()) throw new Error("品物の記録内容が必要です");
      const inventory = player.getComponent("minecraft:inventory");
      const container = inventory && inventory.container;
      if (!container || !Number.isInteger(input.slot) || input.slot < 0 || input.slot >= container.size) throw new Error("記録する持ち物のスロットが不正です");
      const item = container.getItem(input.slot);
      if (!item) throw new Error("記録する持ち物がありません");
      const all = getPlayerState(player.name);
      const state = all[player.name];
      if (state.keepsakes !== undefined && !Array.isArray(state.keepsakes)) throw new Error("品物の記録を読み取れません");
      const keepsakes = state.keepsakes || [];
      const typeId = item.typeId;
      const name = item.nameTag || "";
      state.keepsakes = [...keepsakes.filter((record) => record.typeId !== typeId || record.name !== name), { typeId, name, note: input.note.trim() }];
      putPlayerState(player.name, state);
      reply("品物を本人の記録に残しました。持ち物は消費していません。");
      return;
    }
    if (input.action === "view") {
      const entry = entries.find((item) => item.id === input.id);
      if (!entry) throw new Error("依頼が見つかりません");
      reply(`§b[創造の台帳] ${JSON.stringify(entry)}`);
      return;
    }
    const entry = entries.find((item) => item.id === input.id);
    const pendingSave = creationPendingItemSaves.get(input.id);
    if (pendingSave && input.action === pendingSave.action) {
      const authorized = pendingSave.action === "complete"
        ? !player && !ev.sourceBlock && !ev.initiator
        : player?.typeId === "minecraft:player" && player.name === entry?.requester;
      if (!authorized) throw new Error("処理を再開する権限がありません");
      if (!entry || JSON.stringify(entry) !== pendingSave.before) {
        creationPendingItemSaves.delete(input.id);
        throw new Error("台帳が変更されたため品物の処理結果を確認できません");
      }
      const storage = world.getDimension("overworld").getBlock(CREATION_ITEM_CHEST)?.getComponent("minecraft:inventory")?.container;
      if (!storage || pendingSave.slot < 0 || pendingSave.slot >= storage.size || storage.getItem(pendingSave.slot)) throw new Error("品物の処理結果を確認できません");
      if (pendingSave.action === "complete") {
        validateCreationConsent(entry);
        validateCreationSettlementConsent(entry);
        if (entry.kind === "skill") validateCreationSkillSlot(entries, entry);
      }
      entries[entries.indexOf(entry)] = pendingSave.after;
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      creationPendingItemSaves.delete(input.id);
      if (pendingSave.action === "complete") {
        broadcast(`§b[創造の台帳] 依頼 ${input.id} の完成を保存しました。`);
        try { showCreationQuote(pendingSave.after); } catch (error) {
          broadcast(`§c[創造の台帳] 依頼 ${input.id} の完成は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
        }
      } else reply(`依頼 ${input.id} の使用済み品物を記録しました。`);
      return;
    }
    if (input.action === "reject") {
      if (player || ev.sourceBlock || ev.initiator) throw new Error("依頼の拒否は Muse がコンソールから報告します");
      if (!entry || !["受付", "見積もり", "合意"].includes(entry.status)) throw new Error("着手前の依頼が必要です");
      if (typeof input.reason !== "string" || !input.reason.trim()) throw new Error("拒否した理由が必要です");
      entry.status = "拒否";
      entry.rejection = { reason: input.reason.trim(), by: "Muse", tick: world.getAbsoluteTime() };
      entry.agreement = null;
      entry.surrenderSelection = null;
      entry.slotSurrenderSelection = null;
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} は拒否されました: ${entry.rejection.reason}`);
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の拒否は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      return;
    }
    if (input.action === "confirm_maintenance") {
      if (player || ev.sourceBlock || ev.initiator) throw new Error("維持担当の確認は Muse がコンソールから報告します");
      if (!entry || entry.status !== "完成" || !entry.quote?.shared || !entry.quote.maintenance?.trim()) throw new Error("維持の対価がある完成済み共有物が必要です");
      const keeper = entry.maintenanceKeeper || entry.requester;
      if (input.keeper !== keeper || !["departure", "unable_to_pay"].includes(input.reason) || typeof input.note !== "string" || !input.note.trim()) throw new Error("現在の維持担当者と確認した事情が必要です");
      if (entry.maintenanceOffer || entry.maintenanceConfirmation) throw new Error("引き継ぎの申し出または確認は既にあります");
      entry.maintenanceConfirmation = { keeper, reason: input.reason, note: input.note.trim(), by: "Muse", tick: world.getAbsoluteTime() };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} の維持担当者の事情を Muse が確認しました。`);
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の確認は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      return;
    }
    if (input.action === "offer_maintenance") {
      if (!entry || entry.status !== "完成" || !entry.quote?.shared || !entry.quote.maintenance?.trim()) throw new Error("維持の対価がある完成済み共有物が必要です");
      const keeper = entry.maintenanceKeeper || entry.requester;
      const actor = creationMaintenanceActor(player);
      if (!actor || actor !== keeper) throw new Error("現在の維持担当者のみ申し出できます");
      if (input.reason !== undefined && input.reason !== "departure" && input.reason !== "unable_to_pay") throw new Error("引き継ぎの理由が不正です");
      entry.maintenanceOffer = { by: actor, tick: world.getAbsoluteTime(), reason: input.reason === "departure" ? "街を離れる申告" : "支払い不可の申告" };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の引き継ぎの申し出は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      reply(`依頼 ${entry.id} の維持担当の引き継ぎを申し出ました。`);
      return;
    }
    if (input.action === "accept_maintenance") {
      if (!entry || entry.status !== "完成" || !entry.quote?.shared || !entry.quote.maintenance?.trim() || (!entry.maintenanceOffer && !entry.maintenanceConfirmation)) throw new Error("引き継ぎの申し出または確認がありません");
      const keeper = entry.maintenanceKeeper || entry.requester;
      const acceptor = creationMaintenanceActor(player);
      const offer = entry.maintenanceOffer;
      const confirmation = entry.maintenanceConfirmation;
      if (!acceptor || acceptor === keeper || (offer ? offer.by !== keeper : confirmation.keeper !== keeper)) throw new Error("別のプレイヤーまたは住民本人が引き受けてください");
      if (!entry.maintenanceHandoffs) entry.maintenanceHandoffs = [];
      entry.maintenanceHandoffs.push({ from: keeper, to: acceptor, tick: world.getAbsoluteTime(), reason: offer ? offer.reason : confirmation.reason, ...(confirmation ? { confirmation } : {}) });
      entry.maintenanceKeeper = acceptor;
      entry.maintenanceOffer = null;
      delete entry.maintenanceConfirmation;
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} の維持担当を ${acceptor} が引き継ぎました。維持費の納入は別途必要です。`);
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の引き継ぎは保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      return;
    }
    if (input.action === "withdraw_consent") {
      if (!entry || !["合意", "工事中"].includes(entry.status) || entry.cancellationRequest || !entry.quote || input.quoteRevision !== entry.quoteRevision || player?.typeId !== "autocity:resident") throw new Error("撤回できる同意がありません");
      const actor = creationMaintenanceActor(player);
      if (input.scope === "settlement") {
        const consent = entry.settlementConsent;
        const settlement = creationSettlement(entry);
        const settlementClaimId = `creation_settlement_consent_${entry.id}_${entry.quoteRevision}`;
        const settlementClaim = getClaims()[settlementClaimId];
        if (!actor || entry.quote.scale !== 5 || settlement !== "ハルノ" || !consent || consent.claimId !== settlementClaimId || consent.quoteRevision !== entry.quoteRevision || consent.settlement !== settlement || !consent.supporting.includes(actor) || !settlementClaim || settlementClaim.creationRequestId !== entry.id || settlementClaim.quoteRevision !== entry.quoteRevision || settlementClaim.settlement !== settlement) throw new Error("対象の集落支持を確認できません");
        if (!entry.settlementWithdrawals) entry.settlementWithdrawals = {};
        if (!entry.settlementWithdrawals[settlementClaimId]) entry.settlementWithdrawals[settlementClaimId] = [];
        entry.settlementWithdrawals[settlementClaimId].push(actor);
        consent.supporting = consent.supporting.filter((name) => name !== actor);
        if (consent.supporting.length * 2 <= RESIDENTS.length && entry.status === "工事中") {
          entry.cancellationRequest = { by: actor, tick: world.getAbsoluteTime(), consentWithdrawal: { resident: actor, quoteRevision: entry.quoteRevision, claimId: settlementClaimId, settlement } };
        }
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        broadcast(`§b[創造の台帳] 依頼 ${entry.id} の集落支持を ${actor} が撤回しました。`);
        return;
      }
      if (input.scope !== undefined) throw new Error("撤回できる同意がありません");
      const claimId = `creation_consent_${entry.id}_${entry.quoteRevision}`;
      const claim = getClaims()[claimId];
      if (!actor || !entry.quote.residents?.includes(actor) || !claim || claim.creationRequestId !== entry.id || claim.quoteRevision !== entry.quoteRevision) throw new Error("対象の住民の同意を確認できません");
      if (entry.status === "合意") {
        if (!(getBrain(player)?.beliefs?.[claimId]?.strength >= 0.55)) throw new Error("対象の住民の同意を確認できません");
        if (!Array.isArray(entry.consentWithdrawalHistory)) entry.consentWithdrawalHistory = [];
        entry.consentWithdrawalHistory.push({ consentWithdrawal: { resident: actor, quoteRevision: entry.quoteRevision, claimId }, tick: world.getAbsoluteTime() });
        entry.status = "受付";
        entry.agreement = null;
        entry.surrenderSelection = null;
        entry.slotSurrenderSelection = null;
        delete entry.settlementConsent;
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        try {
          const sign = world.getDimension("overworld").getBlock(CREATION_SIGN)?.getComponent("minecraft:sign");
          if (!sign) throw new Error("創造の台帳の看板がありません");
          sign.setText(`創造の台帳 #${entry.id}\n再見積もり待ち`);
        } catch (error) {
          broadcast(`§c[創造の台帳] 依頼 ${entry.id} は受付に戻りましたが、看板の更新に失敗しました: ${error}`);
        }
        broadcast(`§b[創造の台帳] 依頼 ${entry.id} の同意を ${actor} が撤回し、受付に戻しました。再見積もりが必要です。`);
        return;
      }
      entry.cancellationRequest = { by: actor, tick: world.getAbsoluteTime(), consentWithdrawal: { resident: actor, quoteRevision: entry.quoteRevision, claimId } };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} の同意が撤回されました。返却の確認が必要です。`);
      return;
    }
    if (input.action === "cancel") {
      if (!entry || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !["受付", "見積もり", "合意", "工事中"].includes(entry.status)) throw new Error("依頼者本人が取り消してください");
      if (entry.status === "工事中") {
        if (entry.cancellationRequest) throw new Error("取消の確認は既に依頼されています");
        entry.cancellationRequest = { by: player.name, tick: world.getAbsoluteTime() };
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        reply(`依頼 ${entry.id} の取消を受け付けました。使用量と返却は未確認です。`);
        return;
      }
      entry.status = "取消";
      entry.agreement = null;
      entry.surrenderSelection = null;
      entry.slotSurrenderSelection = null;
      entry.cancelledAt = world.getAbsoluteTime();
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の取消は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      reply(`依頼 ${entry.id} を取り消しました。着手前のため納入箱からの消費はありません。`);
      return;
    }
    if (input.action === "refund_cancel_materials" || input.action === "refund_complete_materials") {
      const isCompletion = input.action === "refund_complete_materials";
      const refundOwner = isCompletion ? entry?.completion : entry?.cancellationRequest;
      if (!entry || entry.status !== (isCompletion ? "完成" : "工事中") || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !entry.payment || !refundOwner?.usageConfirmation || refundOwner.materialRefund) throw new Error("返却可能な材料の確認がありません");
      const inventory = player.getComponent("minecraft:inventory");
      if (!inventory || !inventory.container) throw new Error("依頼者の持ち物を確認できません");
      const container = inventory.container;
      const used = refundOwner.usageConfirmation.usedMaterials;
      const returned = entry.payment.materials.map((item) => {
        const confirmed = used.find((report) => report.typeId === item.typeId);
        if (!confirmed || !Number.isSafeInteger(confirmed.amount) || confirmed.amount < 0 || confirmed.amount > item.amount) throw new Error("取消時の使用量を確認できません");
        return { typeId: item.typeId, amount: item.amount - (!isCompletion && refundOwner.consentWithdrawal ? 0 : confirmed.amount) };
      });
      const emptySlots = [];
      for (let slot = 0; slot < container.size; slot++) if (!container.getItem(slot)) emptySlots.push(slot);
      const changes = [];
      for (const item of returned) {
        let remaining = item.amount;
        while (remaining > 0) {
          const stack = new ItemStack(item.typeId, 1);
          const amount = Math.min(remaining, stack.maxAmount);
          if (!Number.isSafeInteger(amount) || amount <= 0 || changes.length >= emptySlots.length) throw new Error("返却先の空きが足りません");
          stack.amount = amount;
          changes.push({ slot: emptySlots[changes.length], stack });
          remaining -= amount;
        }
      }
      refundOwner.materialRefund = { status: "返却処理中", materials: returned, tick: world.getAbsoluteTime() };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      const attempted = [];
      try {
        for (const change of changes) {
          attempted.push(change);
          container.setItem(change.slot, change.stack);
          const received = container.getItem(change.slot);
          if (!received || received.typeId !== change.stack.typeId || received.amount !== change.stack.amount) throw new Error("材料の返却を確認できません");
        }
        refundOwner.materialRefund.status = "返却済み";
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      } catch (error) {
        const failures = [];
        for (const change of attempted.reverse()) {
          try {
            const received = container.getItem(change.slot);
            if (!received) continue;
            if (received.typeId !== change.stack.typeId || received.amount !== change.stack.amount) throw new Error("返却先の内容が変わりました");
            container.setItem(change.slot, undefined);
            if (container.getItem(change.slot)) throw new Error("返却の取り消しを確認できません");
          } catch (e) { failures.push(`スロット${change.slot}: ${e}`); }
        }
        if (failures.length) throw new Error(`材料返却の復旧を確認できません。台帳と持ち物を確認してください: ${failures.join(", ")}`);
        delete refundOwner.materialRefund;
        try { world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries)); } catch (e) {
          throw new Error(`返却を取り消しましたが、台帳を復旧できません: ${e}`);
        }
        throw new Error(`材料返却に失敗し、再試行できます: ${error}`);
      }
      reply(`依頼 ${entry.id} の未使用材料を返却しました。`);
      return;
    }
    if (input.action === "refund_cancel_payment") {
      const confirmation = entry?.cancellationRequest?.usageConfirmation?.usedPayment;
      if (!entry || entry.status !== "工事中" || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !entry.payment || !confirmation || entry.cancellationRequest.paymentRefund) throw new Error("返却可能な対価の確認がありません");
      for (const key of ["emeralds", "experience"]) {
        if (!Number.isSafeInteger(entry.payment[key]) || !Number.isSafeInteger(confirmation[key]) || confirmation[key] < 0 || confirmation[key] > entry.payment[key]) throw new Error("対価の使用量を確認できません");
      }
      const emeralds = entry.payment.emeralds - (entry.cancellationRequest.consentWithdrawal ? 0 : confirmation.emeralds);
      const experience = entry.payment.experience - (entry.cancellationRequest.consentWithdrawal ? 0 : confirmation.experience);
      const container = player.getComponent("minecraft:inventory")?.container;
      if (!container) throw new Error("依頼者の持ち物を確認できません");
      const changes = [];
      let remaining = emeralds;
      for (let slot = 0; slot < container.size && remaining > 0; slot++) {
        if (container.getItem(slot)) continue;
        const stack = new ItemStack("minecraft:emerald", 1);
        stack.amount = Math.min(remaining, stack.maxAmount);
        if (!Number.isSafeInteger(stack.amount) || stack.amount <= 0) throw new Error("返却量が不正です");
        changes.push({ slot, stack });
        remaining -= stack.amount;
      }
      if (remaining) throw new Error("返却先の空きが足りません");
      const xpBefore = player.getTotalXp();
      entry.cancellationRequest.paymentRefund = { status: "返却処理中", emeralds, experience, tick: world.getAbsoluteTime() };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      const attempted = [];
      try {
        for (const change of changes) {
          attempted.push(change);
          container.setItem(change.slot, change.stack);
          const actual = container.getItem(change.slot);
          if (!actual || actual.typeId !== change.stack.typeId || actual.amount !== change.stack.amount) throw new Error("エメラルドの返却を確認できません");
        }
        if (experience) player.addExperience(experience);
        if (player.getTotalXp() !== xpBefore + experience) throw new Error("経験値の返却を確認できません");
        entry.cancellationRequest.paymentRefund.status = "返却済み";
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      } catch (error) {
        const failures = [];
        try {
          const difference = xpBefore - player.getTotalXp();
          if (difference) player.addExperience(difference);
          if (player.getTotalXp() !== xpBefore) throw new Error("経験値を復元できません");
        } catch (e) { failures.push(`経験値: ${e}`); }
        for (const change of attempted.reverse()) {
          try {
            const actual = container.getItem(change.slot);
            if (!actual) continue;
            if (actual.typeId !== change.stack.typeId || actual.amount !== change.stack.amount) throw new Error("返却先の内容が変わりました");
            container.setItem(change.slot, undefined);
            if (container.getItem(change.slot)) throw new Error("返却の取り消しを確認できません");
          } catch (e) { failures.push(`スロット${change.slot}: ${e}`); }
        }
        if (failures.length) throw new Error(`対価返却の復旧を確認できません: ${failures.join(", ")}`);
        delete entry.cancellationRequest.paymentRefund;
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        throw new Error(`対価返却に失敗し、再試行できます: ${error}`);
      }
      reply(`依頼 ${entry.id} の確認済み対価を返却しました。`);
      return;
    }
    if (input.action === "confirm_cancel_skills") {
      if (player || ev.sourceBlock || ev.initiator) throw new Error("使用量の確認は Muse がコンソールから送信します");
      if (!entry || entry.status !== "工事中" || !entry.cancellationRequest?.usageConfirmation || entry.cancellationRequest.skillConfirmation || entry.cancellationRequest.skillRefund) throw new Error("確認できる取消要求がありません");
      const records = [entry.surrendered, entry.surrenderedSkill].filter((record) => record && record.skillId !== undefined);
      const unused = input.unusedSkillIds;
      const used = input.usedSkillIds === undefined ? [] : input.usedSkillIds;
      if (!records.length || !Array.isArray(unused) || !Array.isArray(used) || unused.length + used.length !== records.length ||
          new Set([...unused, ...used]).size !== records.length ||
          !records.every((record) => record.by === entry.requester && [...unused, ...used].includes(record.skillId))) throw new Error("返却対象のスキルを確認できません");
      entry.cancellationRequest.skillConfirmation = { by: "Muse", tick: world.getAbsoluteTime(), unusedSkillIds: [...unused], usedSkillIds: [...used] };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} の未使用スキルを確認しました。返却は未確認です。`);
      return;
    }
    if (input.action === "refund_cancel_skills") {
      if (!entry || entry.status !== "工事中" || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !entry.cancellationRequest?.skillConfirmation || entry.cancellationRequest.skillRefund) throw new Error("返却可能なスキルの確認がありません");
      const records = [entry.surrendered, entry.surrenderedSkill].filter((record) => record && record.skillId !== undefined);
      const ids = entry.cancellationRequest.consentWithdrawal ? records.map((record) => record.skillId) : entry.cancellationRequest.skillConfirmation.unusedSkillIds;
      const used = entry.cancellationRequest.skillConfirmation.usedSkillIds || [];
      const reported = entry.cancellationRequest.skillConfirmation.unusedSkillIds;
      if (!records.length || !Array.isArray(reported) || !Array.isArray(used) || reported.length + used.length !== records.length || new Set([...reported, ...used]).size !== records.length || !records.every((record) => record.by === player.name && [...reported, ...used].includes(record.skillId))) throw new Error("返却対象のスキルを確認できません");
      const skills = entries.filter((item) => item.kind === "skill" && item.status === "完成" && item.owner === player.name);
      if (skills.some((item) => typeof item.skillActive !== "boolean")) throw new Error("スキルの保有状態を確認できません");
      const targets = ids.map((id) => skills.find((item) => item.id === id && item.requester === player.name && item.skillActive === false));
      if (targets.some((item) => !item)) throw new Error("返却対象のスキルの保有状態を確認できません");
      const reserved = creationReservedSkillSlots(entries, player.name, entry.id);
      if (skills.filter((item) => item.skillActive).length + reserved + targets.length > 3) throw new Error("スキル枠が不足しています");
      for (const target of targets) target.skillActive = true;
      entry.cancellationRequest.skillRefund = { by: player.name, tick: world.getAbsoluteTime(), skillIds: [...ids] };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      reply(`依頼 ${entry.id} のスキルを台帳上で返却しました。`);
      return;
    }
    if (input.action === "confirm_cancel_item") {
      if (player || ev.sourceBlock || ev.initiator || !entry || entry.status !== "工事中" || !entry.cancellationRequest?.usageConfirmation || !entry.surrendered || entry.surrendered.skillId !== undefined || entry.cancellationRequest.itemConfirmation || typeof input.used !== "boolean") throw new Error("取消時の品物を確認できません");
      entry.cancellationRequest.itemConfirmation = { by: "Muse", used: input.used, tick: world.getAbsoluteTime() };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      return;
    }
    if (input.action === "refund_cancel_item") {
      const record = entry?.surrendered;
      const cancellation = entry?.cancellationRequest;
      if (!entry || entry.status !== "工事中" || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !record || record.by !== player.name || !Number.isInteger(record.storageSlot) || !cancellation?.itemConfirmation || cancellation.itemRefund) throw new Error("返却可能な品物を確認できません");
      const storage = world.getDimension("overworld").getBlock(CREATION_ITEM_CHEST)?.getComponent("minecraft:inventory")?.container;
      const destination = player.getComponent("minecraft:inventory")?.container;
      if (!storage || !destination || record.storageSlot < 0 || record.storageSlot >= storage.size || !storage.getItem(record.storageSlot)) throw new Error("保管された品物を確認できません");
      const before = storage.getItem(record.storageSlot);
      if (!creationItemMatchesRecord(before, record)) throw new Error("保管された品物が台帳と一致しません");
      if (cancellation.itemConfirmation.used && !cancellation.consentWithdrawal) {
        cancellation.itemRefund = { status: "処理中", tick: world.getAbsoluteTime() };
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        const pendingEntry = JSON.stringify(entry);
        try {
          storage.setItem(record.storageSlot, undefined);
          if (storage.getItem(record.storageSlot)) throw new Error("使用済み品物の処理を確認できません");
        } catch (error) {
          if (creationItemUnchanged(before, storage.getItem(record.storageSlot))) {
            delete cancellation.itemRefund;
            world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
          }
          throw error;
        }
        cancellation.itemRefund.status = "使用済み";
        try { world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries)); } catch (error) {
          creationPendingItemSaves.set(entry.id, { action: input.action, slot: record.storageSlot, before: pendingEntry, after: entry });
          throw error;
        }
        return;
      }
      let slot = -1;
      for (let i = 0; i < destination.size; i++) if (!destination.getItem(i)) { slot = i; break; }
      if (slot < 0) throw new Error("返却先の空きがありません");
      cancellation.itemRefund = { status: "返却処理中", slot, tick: world.getAbsoluteTime() };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      try {
        storage.moveItem(record.storageSlot, slot, destination);
        if (storage.getItem(record.storageSlot) || !destination.getItem(slot)) throw new Error("品物の返却を確認できません");
      } catch (error) {
        if (!destination.getItem(slot) && creationItemUnchanged(before, storage.getItem(record.storageSlot))) {
          delete cancellation.itemRefund;
          world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        }
        throw error;
      }
      cancellation.itemRefund.status = "返却済み";
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      return;
    }
    if (input.action === "finish_cancel") {
      if (!entry || entry.status !== "工事中" || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || !entry.cancellationRequest?.usageConfirmation || entry.cancellationRequest.materialRefund?.status !== "返却済み" || !entry.payment) throw new Error("返却が確認された取消要求が必要です");
      const hasSurrenderedSkills = entry.surrendered?.skillId !== undefined || entry.surrenderedSkill?.skillId !== undefined;
      if (((entry.payment.emeralds !== 0 || entry.payment.experience !== 0) && entry.cancellationRequest.paymentRefund?.status !== "返却済み") || (entry.surrendered && entry.surrendered.skillId === undefined && !["返却済み", "使用済み"].includes(entry.cancellationRequest.itemRefund?.status)) || (hasSurrenderedSkills && !entry.cancellationRequest.skillRefund)) throw new Error("材料以外の対価の返却を確認できません");
      if (entry.cancellationRequest.consentWithdrawal) {
        const cancellation = entry.cancellationRequest;
        if (!entry.payment.materials.every((item) => cancellation.materialRefund.materials?.some((returned) => returned.typeId === item.typeId && returned.amount === item.amount)) ||
            ((entry.payment.emeralds !== 0 || entry.payment.experience !== 0) && (cancellation.paymentRefund.emeralds !== entry.payment.emeralds || cancellation.paymentRefund.experience !== entry.payment.experience)) ||
            (entry.surrendered && entry.surrendered.skillId === undefined && cancellation.itemRefund?.status !== "返却済み") ||
            (hasSurrenderedSkills && ![entry.surrendered, entry.surrenderedSkill].filter((record) => record?.skillId !== undefined).every((record) => cancellation.skillRefund.skillIds?.includes(record.skillId) && entries.some((skill) => skill.id === record.skillId && skill.owner === entry.requester && skill.skillActive === true)))) throw new Error("全額の返却を確認できません");
        if (!Array.isArray(entry.consentWithdrawalHistory)) entry.consentWithdrawalHistory = [];
        entry.consentWithdrawalHistory.push({ ...entry.cancellationRequest, payment: entry.payment, startedAt: entry.startedAt, surrendered: entry.surrendered, surrenderedSkill: entry.surrenderedSkill, finishedAt: world.getAbsoluteTime() });
        entry.status = "受付";
        entry.agreement = null;
        entry.surrenderSelection = null;
        entry.slotSurrenderSelection = null;
        delete entry.cancellationRequest;
        delete entry.payment;
        delete entry.startedAt;
        delete entry.progressStartIndex;
        delete entry.surrendered;
        delete entry.surrenderedSkill;
      } else {
        entry.status = "取消";
        entry.cancelledAt = world.getAbsoluteTime();
      }
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の取消は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
      }
      reply(`依頼 ${entry.id} の${entry.status === "受付" ? "着手前扱いへの復帰" : "取消"}を完了しました。`);
      return;
    }
    if (input.action === "request_consent") {
      if (!entry || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || entry.status !== "合意" || !entry.quote || !Number.isSafeInteger(entry.quoteRevision)) throw new Error("依頼者本人の合意済み見積もりが必要です");
      if (!(entry.quote.scale >= 4 || (entry.quote.scale === 3 && entry.quote.shared))) throw new Error("住民の同意は不要です");
      const claimId = `creation_consent_${entry.id}_${entry.quoteRevision}`;
      const token = `創造同意#${entry.id}:${entry.quoteRevision}`;
      const claims = getClaims();
      if (claims[claimId]) throw new Error("この見積もりの同意確認は既に始まっています");
      claims[claimId] = { text: `依頼 ${entry.id} の見積もり ${entry.quoteRevision} を支持する`, topic: "safety", origin: `player:${player.name}`, keywords: [token], creationRequestId: entry.id, quoteRevision: entry.quoteRevision };
      if (entry.quote.scale === 5 && creationSettlement(entry) === "ハルノ") {
        const settlementClaimId = `creation_settlement_consent_${entry.id}_${entry.quoteRevision}`;
        const settlementToken = `集落同意#${entry.id}:${entry.quoteRevision}`;
        if (claims[settlementClaimId]) throw new Error("この見積もりの集落同意確認は既に始まっています");
        claims[settlementClaimId] = { text: `ハルノが依頼 ${entry.id} の見積もり ${entry.quoteRevision} を支持する`, topic: "safety", origin: `player:${player.name}`, keywords: [settlementToken], creationRequestId: entry.id, quoteRevision: entry.quoteRevision, settlement: "ハルノ" };
      }
      world.setDynamicProperty(CLAIMS_KEY, JSON.stringify(claims));
      reply(`関係住民に ${token} と伝えてください。住民の信念が閾値に届くまで同意は成立しません。`);
      if (entry.quote.scale === 5 && creationSettlement(entry) === "ハルノ") reply(`集落同意には住民に 集落同意#${entry.id}:${entry.quoteRevision} と伝え、夕方の集計を待ってください。`);
      else if (entry.quote.scale === 5) reply("対象集落の同意は確認できません。見積もりの集落を確認してください。");
      return;
    }
    if (input.action === "start") {
      if (!entry || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || entry.status !== "合意" || !entry.agreement || !entry.quote) throw new Error("依頼者の見積もりへの合意が必要です");
      const q = entry.quote;
      validateCreationSettlementConsent(entry);
      validateCreationConsent(entry);
      let selectedSkill = null;
      let costSkill = null;
      let costItem = null;
      if (q.surrender) {
        const selection = entry.surrenderSelection;
        if (input.slot === undefined && selection?.skillId !== undefined && selection.by === player.name) {
          costSkill = entries.find((item) => item.id === selection.skillId && item.kind === "skill" && item.status === "完成" && item.owner === player.name && item.requester === player.name && item.skillActive === true);
          if (!costSkill) throw new Error("選択した対価のスキルを確認できません");
        } else {
          const inventory = player.getComponent("minecraft:inventory");
          const container = inventory && inventory.container;
          if (!container || !Number.isInteger(input.slot) || input.slot < 0 || input.slot >= container.size) throw new Error("着手時に手放す持ち物のスロットを指定してください");
          const item = container.getItem(input.slot);
          if (!item) throw new Error("指定したスロットに持ち物がありません。選び直してください");
          const after = item.amount === 1 ? undefined : item.clone();
          if (after) after.amount--;
          const storage = world.getDimension("overworld").getBlock(CREATION_ITEM_CHEST)?.getComponent("minecraft:inventory")?.container;
          if (!storage) throw new Error("手放す品物の保管箱を確認できません");
          const reserved = new Set(entries.filter((record) => !["返却済み", "使用済み"].includes(record.cancellationRequest?.itemRefund?.status) && record.surrendered?.disposal !== "完了").map((record) => record.surrendered?.storageSlot).filter(Number.isInteger));
          let storageSlot = -1;
          for (let i = 0; i < storage.size; i++) {
            if (!reserved.has(i) && !storage.getItem(i)) { storageSlot = i; break; }
          }
          if (storageSlot < 0) throw new Error("手放す品物の保管箱に空きがありません");
          const stored = item.clone();
          stored.amount = 1;
          costItem = { container, slot: input.slot, before: item, after, storage, storageSlot, stored };
        }
      }
      if (entry.kind === "skill") {
        const slotSelection = q.surrender ? entry.slotSurrenderSelection : entry.surrenderSelection;
        if (slotSelection?.skillId !== undefined) {
          selectedSkill = entries.find((item) => item.id === slotSelection.skillId && item.kind === "skill" && item.status === "完成" && item.owner === player.name && item.requester === player.name && item.skillActive === true);
          if (!selectedSkill || slotSelection.by !== player.name || selectedSkill === costSkill) throw new Error("枠のために選択した別のスキルを確認できません");
        }
        validateCreationSkillSlot(entries, entry, selectedSkill, costSkill);
      }
      const block = world.getDimension("overworld").getBlock(CREATION_CHEST);
      const inventory = block && block.getComponent("minecraft:inventory");
      if (!inventory || !inventory.container) throw new Error("納入箱を確認できません");
      const container = inventory.container;
      const required = [...q.materials.map((item) => ({ ...item }))];
      if (q.emeralds) required.push({ typeId: "minecraft:emerald", amount: q.emeralds });
      const changes = [];
      for (const needed of required) {
        let remaining = needed.amount;
        for (let slot = 0; slot < container.size && remaining; slot++) {
          const item = container.getItem(slot);
          if (!item || item.typeId !== needed.typeId) continue;
          const used = Math.min(remaining, item.amount);
          const after = used === item.amount ? undefined : item.clone();
          if (after) after.amount -= used;
          changes.push({ slot, before: item, after });
          remaining -= used;
        }
        if (remaining) throw new Error(`納入箱の ${needed.typeId} が不足しています`);
      }
      const experienceBefore = q.experience ? player.getTotalXp() : 0;
      if (experienceBefore < q.experience) throw new Error("経験値が不足しています");
      entry.status = "納入処理中";
      if (costItem) entry.surrendered = { typeId: costItem.before.typeId, name: costItem.before.nameTag || "", amount: 1, by: player.name, storageSlot: costItem.storageSlot, tick: world.getAbsoluteTime() };
      try { world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries)); } catch (error) {
        throw new Error(`着手の準備の保存に失敗しました。対価は消費していません: ${error}`);
      }
      const applied = [];
      let itemApplied = false;
      let storageApplied = false;
      try {
        for (const change of changes) {
          applied.push(change);
          container.setItem(change.slot, change.after);
          const remaining = container.getItem(change.slot);
          if (change.after ? !remaining || remaining.typeId !== change.after.typeId || remaining.amount !== change.after.amount : !!remaining) {
            throw new Error("材料の消費を確認できません");
          }
        }
        if (q.experience) {
          player.addExperience(-q.experience);
          if (player.getTotalXp() !== experienceBefore - q.experience) throw new Error("経験値の消費を確認できません");
        }
        if (costItem) {
          storageApplied = true;
          costItem.storage.setItem(costItem.storageSlot, costItem.stored);
          if (!costItem.storage.getItem(costItem.storageSlot)) throw new Error("保管した品物を確認できません");
          itemApplied = true;
          costItem.container.setItem(costItem.slot, costItem.after);
          const remaining = costItem.container.getItem(costItem.slot);
          if (costItem.after ? !remaining || remaining.typeId !== costItem.after.typeId || remaining.amount !== costItem.after.amount : !!remaining) throw new Error("手放した持ち物を確認できません");
        }
        if (costSkill) costSkill.skillActive = false;
        if (q.surrender && costSkill) entry.surrendered = { skillId: costSkill.id, by: player.name, tick: world.getAbsoluteTime() };
        if (selectedSkill) {
          selectedSkill.skillActive = false;
          entry.surrenderedSkill = { skillId: selectedSkill.id, by: player.name, tick: world.getAbsoluteTime() };
        }
        entry.payment = { materials: q.materials, emeralds: q.emeralds, experience: q.experience };
        entry.startedAt = world.getAbsoluteTime();
        entry.progressStartIndex = (entry.progress || []).length;
        entry.status = "工事中";
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      } catch (error) {
        const failures = [];
        if (itemApplied) {
          try {
            costItem.container.setItem(costItem.slot, costItem.before);
            const restored = costItem.container.getItem(costItem.slot);
            if (!restored || restored.typeId !== costItem.before.typeId || restored.amount !== costItem.before.amount) throw new Error("持ち物の復元を確認できません");
          } catch (e) { failures.push(`持ち物: ${e}`); }
        }
        if (storageApplied && !failures.length) {
          try {
            costItem.storage.setItem(costItem.storageSlot, undefined);
            if (costItem.storage.getItem(costItem.storageSlot)) throw new Error("保管箱の復元を確認できません");
          } catch (e) { failures.push(`保管箱: ${e}`); }
        }
        if (q.experience) {
          try {
            const difference = experienceBefore - player.getTotalXp();
            if (difference) player.addExperience(difference);
            if (player.getTotalXp() !== experienceBefore) throw new Error("経験値が元に戻っていません");
          } catch (e) { failures.push(`経験値: ${e}`); }
        }
        for (const change of applied.reverse()) {
          try {
            container.setItem(change.slot, change.before);
            const restored = container.getItem(change.slot);
            if (!restored || restored.typeId !== change.before.typeId || restored.amount !== change.before.amount) {
              throw new Error("材料の種類または数量が元に戻っていません");
            }
          } catch (e) { failures.push(`スロット${change.slot}: ${e}`); }
        }
        if (failures.length) throw new Error(`着手の保存または消費に失敗し、返却を確認できません。納入処理中の台帳と箱を確認してください: ${failures.join(", ")}`);
        entry.status = "合意";
        if (selectedSkill) selectedSkill.skillActive = true;
        if (costSkill) costSkill.skillActive = true;
        delete entry.surrendered;
        delete entry.surrenderedSkill;
        delete entry.payment;
        delete entry.startedAt;
        delete entry.progressStartIndex;
        try { world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries)); } catch (e) {
          throw new Error(`消費分は返却しましたが、台帳を復旧できません。納入処理中の台帳を確認してください: ${e}`);
        }
        throw new Error(`着手に失敗し、消費分を返却しました: ${error}`);
      }
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} は納入を確認し着手しました。工事中です。`);
      return;
    }
    if (input.action === "progress" || input.action === "complete" || input.action === "confirm_cancel_usage") {
      if (player || ev.sourceBlock || ev.initiator) throw new Error("作業報告は Muse がコンソールから送信します");
      if (!entry || entry.status !== "工事中" || !entry.payment || !Number.isFinite(entry.startedAt)) throw new Error("着手済みの依頼がありません");
      const confirmingCancellation = input.action === "confirm_cancel_usage";
      if (confirmingCancellation && !entry.cancellationRequest) throw new Error("確認できる取消要求がありません");
      if (confirmingCancellation && entry.cancellationRequest.usageConfirmation) {
        const confirmation = entry.cancellationRequest.usageConfirmation;
        const usedPayment = input.usedPayment;
        if (confirmation.usedPayment !== undefined || entry.cancellationRequest.paymentRefund || input.usedMaterials !== undefined ||
            !usedPayment || typeof usedPayment !== "object" || Array.isArray(usedPayment) ||
            Object.keys(usedPayment).some((key) => !["emeralds", "experience"].includes(key)) ||
            !["emeralds", "experience"].every((key) => Number.isSafeInteger(entry.payment[key]) && entry.payment[key] >= 0 && Number.isSafeInteger(usedPayment[key]) && usedPayment[key] >= 0 && usedPayment[key] <= entry.payment[key])) throw new Error("取消時の対価の追加確認が不正です");
        confirmation.usedPayment = { emeralds: usedPayment.emeralds, experience: usedPayment.experience };
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        broadcast(`§b[創造の台帳] 依頼 ${entry.id} の取消時の対価使用量を追加記録しました。`);
        return;
      }
      if (!confirmingCancellation && entry.cancellationRequest) throw new Error("取消の確認中は作業報告できません");
      if (typeof input.note !== "string" || !input.note.trim()) throw new Error("作業報告の内容が必要です");
      if (confirmingCancellation && input.usedMaterials === undefined) throw new Error("取消時の使用済み材料が必要です");
      if (input.action === "complete" && input.usedMaterials === undefined) throw new Error("完成時の使用済み材料が必要です");
      if (input.action === "complete" && world.getAbsoluteTime() - entry.startedAt < entry.quote.days * 24000) throw new Error("完成予定までの時間が経過していません");
      if (input.action === "complete") { validateCreationConsent(entry); validateCreationSettlementConsent(entry); }
      if (input.action === "complete" && entry.kind === "skill") validateCreationSkillSlot(entries, entry);
      if (input.action === "complete" && entry.surrendered && entry.surrendered.skillId === undefined && entry.surrendered.disposal) throw new Error("品物の処理状態を確認してください");
      let usedMaterials;
      if (input.usedMaterials !== undefined) {
        const paid = entry.payment.materials;
        if (!Array.isArray(paid) || !Array.isArray(input.usedMaterials) || input.usedMaterials.length !== paid.length ||
            !paid.every((item) => item && typeof item.typeId === "string" && Number.isSafeInteger(item.amount) && item.amount > 0) ||
            new Set(paid.map((item) => item.typeId)).size !== paid.length ||
            !input.usedMaterials.every((item) => item && typeof item.typeId === "string" && Number.isSafeInteger(item.amount) && item.amount >= 0) ||
            new Set(input.usedMaterials.map((item) => item.typeId)).size !== paid.length) throw new Error("使用済み材料の報告が不正です");
        const previousReport = (entry.progress || []).slice(entry.progressStartIndex || 0).reverse().find((report) => report.usedMaterials);
        const previous = previousReport && previousReport.usedMaterials;
        usedMaterials = paid.map((item) => {
          const used = input.usedMaterials.find((reported) => reported.typeId === item.typeId);
          const prior = previous?.find((reported) => reported.typeId === item.typeId);
          if (!used || used.amount > item.amount || (prior && used.amount < prior.amount)) throw new Error("使用済み材料の数量が不正です");
          return { typeId: item.typeId, amount: used.amount };
        });
      }
      if (confirmingCancellation) {
        const usedPayment = input.usedPayment;
        if (usedPayment !== undefined) {
          if (!usedPayment || typeof usedPayment !== "object" || Array.isArray(usedPayment) || Object.keys(usedPayment).some((key) => !["emeralds", "experience"].includes(key)) ||
              !["emeralds", "experience"].every((key) => Number.isSafeInteger(entry.payment[key]) && entry.payment[key] >= 0 && Number.isSafeInteger(usedPayment[key]) && usedPayment[key] >= 0 && usedPayment[key] <= entry.payment[key])) throw new Error("取消時の対価の使用量が不正です");
        }
        entry.cancellationRequest.usageConfirmation = { by: "Muse", tick: world.getAbsoluteTime(), note: input.note.trim(), usedMaterials, ...(usedPayment === undefined ? {} : { usedPayment: { emeralds: usedPayment.emeralds, experience: usedPayment.experience } }) };
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        broadcast(`§b[創造の台帳] 依頼 ${entry.id} の取消時の使用量を記録しました。返却は未確認です。`);
        return;
      }
      if (!entry.progress) entry.progress = [];
      entry.progress.push({ tick: world.getAbsoluteTime(), note: input.note.trim(), by: "Muse", ...(usedMaterials ? { usedMaterials } : {}) });
      let pendingItemEntry;
      if (input.action === "complete") {
        entry.completion = { usageConfirmation: { by: "Muse", tick: world.getAbsoluteTime(), usedMaterials } };
        if (entry.surrendered && entry.surrendered.skillId === undefined) {
          const record = entry.surrendered;
          const storage = world.getDimension("overworld").getBlock(CREATION_ITEM_CHEST)?.getComponent("minecraft:inventory")?.container;
          if (!storage || !Number.isInteger(record.storageSlot) || record.storageSlot < 0 || record.storageSlot >= storage.size || !storage.getItem(record.storageSlot)) throw new Error("完成時の品物を確認できません");
          const before = storage.getItem(record.storageSlot);
          if (!creationItemMatchesRecord(before, record)) throw new Error("保管された品物が台帳と一致しません");
          record.disposal = "処理中";
          world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
          pendingItemEntry = JSON.stringify(entry);
          try {
            storage.setItem(record.storageSlot, undefined);
            if (storage.getItem(record.storageSlot)) throw new Error("完成時の品物の処理を確認できません");
          } catch (error) {
            if (creationItemUnchanged(before, storage.getItem(record.storageSlot))) {
              delete record.disposal;
              world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
            }
            throw error;
          }
          record.disposal = "完了";
        }
        entry.status = "完成";
        entry.completedAt = world.getAbsoluteTime();
        entry.owner = entry.quote.shared ? "街" : entry.requester;
        if (entry.kind === "skill") entry.skillActive = true;
        if (entry.quote.shared && entry.quote.maintenance.trim()) entry.maintenanceKeeper = entry.requester;
      }
      try { world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries)); } catch (error) {
        if (pendingItemEntry !== undefined) creationPendingItemSaves.set(entry.id, { action: input.action, slot: entry.surrendered.storageSlot, before: pendingItemEntry, after: entry });
        throw error;
      }
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} の${input.action === "complete" ? "完成" : "進捗"}を Muse が報告しました: ${input.note.trim()}`);
      if (input.action === "complete") {
        try { showCreationQuote(entry); } catch (error) {
          broadcast(`§c[創造の台帳] 依頼 ${entry.id} の完成は保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
        }
      }
      return;
    }
    if (input.action === "publish") {
      if (!entry || !(["取消", "拒否", "完成"].includes(entry.status) || (entry.quote && ["見積もり", "合意"].includes(entry.status)))) throw new Error("掲示できる見積もりがありません");
      showCreationQuote(entry, input.page === undefined ? 1 : input.page);
      reply(`依頼 ${entry.id} の${["取消", "拒否", "完成"].includes(entry.status) ? entry.status : "見積もり"}を看板に掲示しました`);
      return;
    }
    if (input.action === "quote") {
      if (player || ev.sourceBlock || ev.initiator) throw new Error("見積もりは Muse がコンソールから提示します");
      if (!entry || !["受付", "見積もり", "合意"].includes(entry.status)) throw new Error("見積もり可能な依頼がありません");
      const q = input.quote;
      if (!q || !Number.isInteger(q.scale) || q.scale < 1 || q.scale > 5 ||
          !Array.isArray(q.axes) || !q.axes.length ||
          !q.axes.every((axis) => axis && typeof axis.name === "string" && axis.name.trim() && Number.isInteger(axis.scale) && axis.scale >= 1 && axis.scale <= 5) ||
          Math.max(...q.axes.map((axis) => axis.scale)) !== q.scale ||
          !Array.isArray(q.materials) || !q.materials.length ||
          !q.materials.every((item) => item && typeof item.typeId === "string" && item.typeId.startsWith("minecraft:") && Number.isSafeInteger(item.amount) && item.amount > 0) ||
          !Number.isSafeInteger(q.emeralds) || q.emeralds < 0 || !Number.isSafeInteger(q.experience) || q.experience < 0 ||
          typeof q.days !== "number" || !Number.isFinite(q.days) || q.days <= 0 ||
          typeof q.maintenance !== "string" || typeof q.ownership !== "string" || !q.ownership.trim() ||
          typeof q.shared !== "boolean" || typeof q.surrender !== "boolean") throw new Error("見積もりの規模・根拠・内訳が不正です");
      if (Object.keys(q).some((key) => !["scale", "axes", "materials", "emeralds", "experience", "days", "maintenance", "ownership", "shared", "surrender", "residents", "occupation", "settlement"].includes(key))) throw new Error("未知の対価は指定できません");
      if (q.settlement !== undefined && (q.scale !== 5 || typeof q.settlement !== "string" || !q.settlement.trim())) throw new Error("同意対象の集落が不正です");
      if (q.settlement !== undefined) q.settlement = q.settlement.trim();
      if (entry.repair && q.scale !== entry.repair.originalScale - 1) throw new Error("修理の規模は元の依頼より1段低くしてください");
      if (q.materials.some((item) => item.typeId === "minecraft:emerald") || new Set(q.materials.map((item) => item.typeId)).size !== q.materials.length) throw new Error("材料の指定が重複しています");
      if (q.scale === 1 && (q.experience || q.maintenance.trim() || q.surrender || q.days > 1)) throw new Error("第1規模の条件に合いません");
      if (q.scale === 2 && (!q.emeralds || !q.experience || q.maintenance.trim() || q.surrender || q.days < 1 || q.days > 2)) throw new Error("第2規模の条件に合いません");
      if (q.scale >= 3 && (!q.emeralds || !q.experience || (q.scale === 3 && q.days < 1))) throw new Error("対価または時間が不足しています");
      if (q.scale === 3 && q.surrender) throw new Error("第3規模では手放すものを指定できません");
      if (q.scale >= 4 && !q.maintenance.trim()) throw new Error("維持の対価が必要です");
      if (q.scale === 5 && !q.surrender) throw new Error("第5規模では手放すものが必要です");
      if ((q.scale >= 4 || (q.scale === 3 && q.shared)) && (!Array.isArray(q.residents) || !q.residents.length || !q.residents.every((name) => typeof name === "string" && name.trim()))) throw new Error("関係住民の指定が必要です");
      if (q.shared && (typeof q.occupation !== "string" || !q.occupation.trim())) throw new Error("共有地の占有範囲と期間が必要です");
      if (q.shared && q.ownership.trim() !== "街") throw new Error("共有地の所有者は街です");
      if (entry.kind === "construction" && !q.shared && q.ownership.trim() !== entry.requester) throw new Error("私有地の所有者は依頼者本人です");
      if (entry.previousQuote) {
        const prior = entry.previousQuote;
        const itemTypes = [...new Set([...prior.materials.map((item) => item.typeId), ...q.materials.map((item) => item.typeId)])];
        q.difference = {
          materials: itemTypes.map((typeId) => ({ typeId, amount: (q.materials.find((item) => item.typeId === typeId)?.amount || 0) - (prior.materials.find((item) => item.typeId === typeId)?.amount || 0) })),
          emeralds: q.emeralds - prior.emeralds,
          experience: q.experience - prior.experience,
          days: q.days - prior.days,
        };
      }
      entry.quoteRevision = (entry.quoteRevision || 0) + 1;
      entry.quote = q;
      delete entry.settlementConsent;
      entry.agreement = null;
      entry.surrenderSelection = null;
      entry.slotSurrenderSelection = null;
      entry.status = "見積もり";
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      broadcast(`§b[創造の台帳] 依頼 ${entry.id} 見積もり: ${JSON.stringify(q)}`);
      if (q.scale === 4 || q.scale === 5) broadcast(`§b[創造の台帳] 期間の目安: ${q.scale === 4 ? "1週間規模" : "季節単位"}。規模の根拠と見積もり日数を確認してください。`);
      try { showCreationQuote(entry); } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${entry.id} の見積もりは保存されましたが、看板の更新に失敗しました。publish で再掲してください: ${error}`);
        return;
      }
      reply(`依頼 ${entry.id} の見積もりを保存しました`);
      return;
    }
    if (input.action === "agree") {
      if (!entry || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester || entry.status !== "見積もり") throw new Error("依頼者本人のみ見積もりに合意できます");
      entry.agreement = { by: player.name, tick: system.currentTick };
      entry.status = "合意";
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      reply(`依頼 ${entry.id} の見積もりに合意しました。納入は未確認です。`);
      return;
    }
    if (input.action === "candidates" || input.action === "select_surrender") {
      if (!entry || !player || player.typeId !== "minecraft:player" || player.name !== entry.requester ||
          !["見積もり", "合意"].includes(entry.status) || !entry.quote) {
        throw new Error("手放す候補は依頼者本人が対象の見積もりについて選んでください");
      }
      if (input.purpose !== undefined && input.purpose !== "skill_slot") throw new Error("手放す目的が不正です");
      const slotOnly = !entry.quote.surrender || input.purpose === "skill_slot";
      if (slotOnly) {
        const skills = entries.filter((item) => item.kind === "skill" && item.status === "完成" && item.owner === player.name);
        const reserved = creationReservedSkillSlots(entries, player.name, entry.id);
        if (entry.kind !== "skill" || skills.some((item) => typeof item.skillActive !== "boolean") ||
            skills.filter((item) => item.skillActive === true).length + reserved < 3) {
          throw new Error("手放す候補が必要な見積もりではありません");
        }
      }
      let container;
      if (!slotOnly && (input.action === "candidates" || input.skillId === undefined)) {
        const inventory = player.getComponent("minecraft:inventory");
        if ((!inventory || !inventory.container) && input.action !== "candidates") throw new Error("持ち物を確認できません");
        container = inventory && inventory.container;
      }
      if (input.action === "candidates") {
        const candidates = [];
        const playerState = getPlayers()[player.name];
        const keepsakes = playerState?.keepsakes;
        if (keepsakes !== undefined && !Array.isArray(keepsakes)) throw new Error("品物の記録を読み取れません");
        if (container) {
          for (let slot = 0; slot < container.size; slot++) {
            const item = container.getItem(slot);
            if (item) {
              const name = item.nameTag || "";
              const record = keepsakes?.find((saved) => saved.typeId === item.typeId && saved.name === name);
              candidates.push({ slot, typeId: item.typeId, amount: item.amount, name, ...(record ? { memory: record.note } : {}) });
            }
          }
        }
        const skills = entries.filter((item) => item.kind === "skill" && item.status === "完成" && item.skillActive === true && item.requester === player.name && item.owner === player.name)
          .map((item) => ({ skillId: item.id, description: item.description }));
        const items = !slotOnly && !container ? "確認できません" : JSON.stringify(candidates);
        reply(`手放す候補（持ち物）: ${items}\n手放す候補（台帳で保有中のスキル）: ${JSON.stringify(skills)}`);
        return;
      }
      if (input.skillId !== undefined) {
        const skill = entries.find((item) => item.id === input.skillId && item.kind === "skill" && item.status === "完成" && item.skillActive === true && item.requester === player.name && item.owner === player.name);
        if (!skill) throw new Error("本人の完成済みスキルが見つかりません");
        const selection = { skillId: skill.id, by: player.name, tick: system.currentTick };
        if (entry.quote.surrender && slotOnly) entry.slotSurrenderSelection = selection;
        else entry.surrenderSelection = selection;
        world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
        reply("手放すスキルを選択しました。納入・消費はまだ行われていません。");
        return;
      }
      if (slotOnly) throw new Error("スキル枠のために手放すスキルを選んでください");
      if (!Number.isInteger(input.slot) || input.slot < 0 || input.slot >= container.size) throw new Error("持ち物のスロットが不正です");
      const item = container.getItem(input.slot);
      if (!item) throw new Error("選択した持ち物がありません");
      entry.surrenderSelection = { slot: input.slot, typeId: item.typeId, name: item.nameTag || "", amount: item.amount, by: player.name, tick: system.currentTick };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      reply("手放す候補を選択しました。納入・消費はまだ行われていません。");
      return;
    }
    if (input.action !== "request" || !player || player.typeId !== "minecraft:player") {
      throw new Error("依頼はプレイヤー本人が送信してください");
    }
    if (!["skill", "construction"].includes(input.kind) ||
        ![input.description, input.location, input.purpose, input.scope].every((value) => typeof value === "string" && value.trim().length > 0)) {
      throw new Error("種別・内容・場所・目的・範囲を指定してください");
    }
    const location = input.location.trim();
    const purpose = input.purpose.trim();
    if (input.repairOf !== undefined) {
      const original = entries.find((item) => item.id === input.repairOf);
      if (!Number.isSafeInteger(input.repairOf) || !original || original.status !== "完成" || original.kind !== "construction" || input.kind !== "construction" || original.location !== location || original.purpose !== purpose || !["natural", "accident"].includes(input.damageCause) || !Number.isInteger(original.quote?.scale) || original.quote.scale < 2 || original.quote.scale > 5) throw new Error("修理元の完成記録または破損理由を確認できません");
      if (original.requester !== player.name) throw new Error("修理元の依頼者本人が申請してください");
      if (entries.some((item) => item.location === location && item.purpose === purpose && ["受付", "見積もり", "合意", "納入処理中", "工事中"].includes(item.status))) throw new Error("同じ目的の依頼が進行中です");
      if (!entries.every((item) => Number.isSafeInteger(item.id) && item.id > 0) || new Set(entries.map((item) => item.id)).size !== entries.length) throw new Error("創造の台帳の番号が不正です");
      const id = entries.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      if (!Number.isSafeInteger(id)) throw new Error("創造の台帳の番号を採番できません");
      const repair = { originalId: original.id, originalScale: original.quote.scale, damageCause: input.damageCause };
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify([...entries, { id, requester: player.name, kind: input.kind, description: input.description.trim(), location, purpose, scope: input.scope.trim(), status: "受付", repair }]));
      reply(`§b[創造の台帳] 修理依頼 ${id} を受け付けました。残骸の材料も納入箱に納めてください。`);
      return;
    }
    const existing = entries.find((item) => item.location === location && item.purpose === purpose && !["拒否", "取消"].includes(item.status));
    if (existing) {
      if (existing.requester !== player.name || existing.kind !== input.kind || !["受付", "見積もり", "合意"].includes(existing.status)) throw new Error("この依頼には追加できません");
      if (!existing.parts) existing.parts = [{ description: existing.description, scope: existing.scope }];
      existing.parts.push({ description: input.description.trim(), scope: input.scope.trim() });
      if (existing.quote) existing.previousQuote = existing.quote;
      existing.quote = null;
      delete existing.settlementConsent;
      existing.agreement = null;
      existing.surrenderSelection = null;
      existing.slotSurrenderSelection = null;
      existing.status = "受付";
      world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify(entries));
      try {
        const signBlock = world.getDimension("overworld").getBlock(CREATION_SIGN);
        const sign = signBlock && signBlock.getComponent("minecraft:sign");
        if (!sign) throw new Error("創造の台帳の看板がありません");
        sign.setText(`創造の台帳 #${existing.id}\n再見積もり待ち`);
      } catch (error) {
        broadcast(`§c[創造の台帳] 依頼 ${existing.id} は追加されましたが、看板の更新に失敗しました。再見積もり後に publish で再掲してください: ${error}`);
      }
      reply(`§b[創造の台帳] 依頼 ${existing.id} に追加しました。再見積もりが必要です。`);
      return;
    }
    if (!entries.every((entry) => Number.isSafeInteger(entry.id) && entry.id > 0) || new Set(entries.map((entry) => entry.id)).size !== entries.length) {
      throw new Error("創造の台帳の番号が不正です");
    }
    const id = entries.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
    if (!Number.isSafeInteger(id)) throw new Error("創造の台帳の番号を採番できません");
    const newEntry = { id, requester: player.name, kind: input.kind, description: input.description.trim(), location, purpose, scope: input.scope.trim(), status: "受付" };
    world.setDynamicProperty(CREATION_LEDGER_KEY, JSON.stringify([...entries, newEntry]));
    reply(`§b[創造の台帳] 依頼 ${id} を受け付けました。見積もりは未提示です。`);
  } catch (error) {
    reply(`§c[創造の台帳] ${error}`);
  }
}

// ============================================================
// 脳サービス連携 (外付けLLM = 住民の「前頭葉」, §16 の判断委譲)
// ------------------------------------------------------------
// @minecraft/server-net で HOME-SERVER 上の脳サービス
// (http://127.0.0.1:8791, Muse が判断) に住民の状態スナップ
// ショットを送り、判断 (Claim 注入 / 意図プラン / 会話の一言) を
// 受け取って適用する。判断は非同期: 夕方集計の後に依頼し、結果が
// 返った時点で適用する。適用した判断は全て logIntervention に残り、
// Claim の出典連鎖には必ず「脳サービス」が入る。
// 脳サービスが落ちていても街は止まらない (依頼は失敗ログのみ)。
// 手動発火: /scriptevent autocity:brain_now
// ============================================================
const BRAIN_URL = "http://127.0.0.1:8791";
const BRAIN_STATE_KEY = "autocity:brain_state";
const BRAIN_SOURCE = "脳サービス";

function getBrainSvcState() { return loadJson(BRAIN_STATE_KEY, { pending: null, lastEveningDay: -1, lastPollTick: 0 }); }
function saveBrainSvcState(s) { saveJson(BRAIN_STATE_KEY, s); }

function buildBrainSnapshot(kind, residents, focusResident) {
  const claims = getClaims();
  const sc = getScenario();
  const city = getCity();
  const claimList = [];
  for (const [id, c] of Object.entries(claims)) {
    if (c.dormant) continue;
    claimList.push({ id, text: c.text, topic: c.topic, believers: countBelievers(residents, id) });
  }
  const residentList = [];
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (!brain) continue;
    const beliefs = [];
    for (const [cid, b0] of Object.entries(brain.beliefs || {})) {
      const b = normalizeBelief(b0, claims[cid]);
      if (!b || !claims[cid] || b.strength < 0.25) continue;
      beliefs.push({ id: cid, text: claims[cid].text, strength: round2(b.strength), origin: b.origin, sourceChain: b.sourceChain });
    }
    beliefs.sort((a, b) => b.strength - a.strength);
    const profile = RESIDENTS.find((r) => r.name === brain.name);
    residentList.push({
      name: brain.name, job: brain.job, interests: brain.interests, needs: brain.needs,
      intent: brain.intent, beliefs: beliefs.slice(0, 6),
      // 行動AIの作り込み: 貯え段階・欲求の進み・今日の意図履歴 (reflection の材料)
      savingsStage: brain.savingsStage ?? 1,
      desire: profile && profile.desire ? { text: profile.desire.text, progressDays: brain.desireProgress ?? 0 } : null,
      intentHistory: Array.isArray(brain.intentLog) ? brain.intentLog.slice(-8) : [],
    });
  }
  return {
    kind, focusResident: focusResident || null, day: absDay(), timeOfDay: world.getTimeOfDay(),
    city: { pendingMode: city.pendingMode, lastSummary: city.lastSummary || "" },
    scenario: {
      phase: sc.phase, resolution: sc.resolution || null,
      ch1Started: !!(sc.ch1 && sc.ch1.started), ch1Resolution: (sc.ch1 && sc.ch1.resolution) || null,
      tradeActive: !!(sc.ch1 && sc.ch1.tradeActive),
    },
    claims: claimList,
    residents: residentList,
  };
}

async function brainHttp(method, path, body) {
  const req = new HttpRequest(BRAIN_URL + path);
  req.method = method;
  if (body !== undefined) {
    req.body = JSON.stringify(body);
    req.addHeader("Content-Type", "application/json");
  }
  try { req.timeout = 20; } catch (e) { /* 古いAPIでは未対応 */ }
  return await http.request(req);
}

function requestBrainDeliberation(kind, focusResident) {
  const st = getBrainSvcState();
  if (st.pending) { console.log(`[autocity][brain] 既に判断待ち (${st.pending.cycleId}) のため ${kind} はスキップします`); return; }
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  const snapshot = buildBrainSnapshot(kind, residents, focusResident);
  if (snapshot.residents.length === 0) { console.log("[autocity][brain] 住民の頭脳が無いため判断を依頼しません"); return; }
  const cycleId = `d${snapshot.day}-${kind}-${system.currentTick}`;
  st.pending = { cycleId, kind, requestedTick: system.currentTick, day: snapshot.day };
  st.lastPollTick = 0;
  saveBrainSvcState(st);
  console.log(`[autocity][brain] 判断を依頼しました cycle=${cycleId} kind=${kind} residents=${snapshot.residents.length}`);
  brainHttp(HttpRequestMethod.Post, "/deliberate", { cycleId, kind, snapshot }).then((res) => {
    if (res.status !== 202 && res.status !== 200) {
      console.log(`[autocity][brain] 脳サービスが依頼を拒否しました status=${res.status} body=${res.body}`);
      const s2 = getBrainSvcState();
      if (s2.pending && s2.pending.cycleId === cycleId) { s2.pending = null; saveBrainSvcState(s2); }
    }
  }).catch((e) => {
    console.log(`[autocity][brain] 脳サービスへの接続に失敗しました (街は通常運転を続けます): ${e}`);
    const s2 = getBrainSvcState();
    if (s2.pending && s2.pending.cycleId === cycleId) { s2.pending = null; saveBrainSvcState(s2); }
  });
}

function applyBrainDecision(decision, cycleId, kind) {
  const planDay = kind === "evening" ? absDay() + 1 : absDay();
  const applied = { claims: 0, intents: 0, lines: 0 };
  logIntervention("brain_cycle", { cycleId, kind, summary: decision.summary || "" });
  // 会話用の判断 (kind=talk): 台詞だけを保管し、会話ウィンドウで使う。
  // Claim 注入と意図プランの適用は、夕方/手動の判断に限る
  if (kind === "talk") {
    const talkLines = Array.isArray(decision.lines) ? decision.lines.slice(0, 3) : [];
    storeBrainLines(talkLines);
    applied.lines = talkLines.filter((l) => l && l.resident && l.text).length;
    if (applied.lines) logIntervention("brain_lines", { cycleId, lines: talkLines.filter((l) => l && l.text).map((l) => ({ resident: l.resident, text: l.text })) });
    console.log(`[autocity][brain] 会話用台詞を保管しました cycle=${cycleId} lines=${applied.lines}`);
    brainHttp(HttpRequestMethod.Post, "/applied", { cycleId, applied }).catch(() => { /* ack は best effort */ });
    return;
  }
  // Claim: 既存の介入経路 (強さ上限・出典連鎖つき) をそのまま使う
  for (const c of (Array.isArray(decision.claims) ? decision.claims.slice(0, 3) : [])) {
    if (!c || typeof c.text !== "string" || !c.text) continue;
    handleInjectClaim(JSON.stringify({
      claimId: typeof c.claimId === "string" ? c.claimId : undefined,
      text: c.text, topic: c.topic || "safety",
      target: c.target || undefined, strength: typeof c.strength === "number" ? c.strength : 0.5,
      source: BRAIN_SOURCE,
    }));
    applied.claims++;
  }
  // 意図プラン: 対象日の日中、evaluateIntent のルール判定より優先される
  const intentList = Array.isArray(decision.intents) ? decision.intents.slice(0, 8) : [];
  if (intentList.length) {
    const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
    const done = [];
    for (const it of intentList) {
      if (!it || !RESIDENTS.some((r) => r.name === it.resident) || !it.action) continue;
      for (const entity of residents) {
        const brain = getBrain(entity);
        if (!brain || brain.name !== it.resident) continue;
        brain.intentPlan = { action: String(it.action), reason: String(it.reason || ""), day: planDay, by: BRAIN_SOURCE };
        saveBrain(entity, brain);
        done.push(it.resident);
        applied.intents++;
      }
    }
    if (done.length) logIntervention("brain_intents", { cycleId, planDay, residents: done });
  }
  // 会話の一言: その場で住民の台詞として流し、会話用にも保管する
  const lineList = Array.isArray(decision.lines) ? decision.lines.slice(0, 3) : [];
  storeBrainLines(lineList);
  for (const ln of lineList) {
    if (!ln || !RESIDENTS.some((r) => r.name === ln.resident) || !ln.text) continue;
    broadcast(`§a${ln.resident}§f: 「${String(ln.text)}」`);
    applied.lines++;
  }
  if (applied.lines) logIntervention("brain_lines", { cycleId, lines: lineList.filter((l) => l && l.text).map((l) => ({ resident: l.resident, text: l.text })) });
  console.log(`[autocity][brain] 判断を適用しました cycle=${cycleId} claims=${applied.claims} intents=${applied.intents} lines=${applied.lines} planDay=${planDay}`);
  brainHttp(HttpRequestMethod.Post, "/applied", { cycleId, applied }).catch(() => { /* ack は best effort */ });
}

function pollBrain() {
  const st = getBrainSvcState();
  if (!st.pending) return;
  const now = system.currentTick;
  if (now - st.pending.requestedTick > 12000) { // 10分で見切る
    console.log(`[autocity][brain] 判断がタイムアウトしました cycle=${st.pending.cycleId} (破棄します)`);
    st.pending = null; saveBrainSvcState(st); return;
  }
  if (now - (st.lastPollTick || 0) < 100) return;
  st.lastPollTick = now; saveBrainSvcState(st);
  const cycleId = st.pending.cycleId;
  const kind = st.pending.kind;
  brainHttp(HttpRequestMethod.Get, `/decision/${cycleId}`).then((res) => {
    let data = {};
    try { data = JSON.parse(res.body || "{}"); } catch (e) { /* ignore */ }
    const s2 = getBrainSvcState();
    if (!s2.pending || s2.pending.cycleId !== cycleId) return;
    if (data.status === "ready") {
      s2.pending = null; saveBrainSvcState(s2);
      applyBrainDecision(data.decision || {}, cycleId, kind);
    } else if (data.status === "failed" || data.status === "unknown") {
      console.log(`[autocity][brain] 判断を取得できませんでした cycle=${cycleId} status=${data.status}: ${data.error || ""}`);
      s2.pending = null; saveBrainSvcState(s2);
    }
  }).catch((e) => { console.log(`[autocity][brain] 判断の取得に失敗 (継続します): ${e}`); });
}

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  const message = (ev.message || "").trim();
  if (ev.id === "autocity:creation") handleCreationRequest(ev);
  else if (ev.id === "autocity:inject_claim") handleInjectClaim(message);
  else if (ev.id === "autocity:dump_state") handleDumpState();
  else if (ev.id === "autocity:set_event") handleSetEvent(message);
  else if (ev.id === "autocity:adjust_learning") handleAdjustLearning(message);
  else if (ev.id === "autocity:brain_now") { logIntervention("brain_now", { manual: true }); requestBrainDeliberation("manual"); }
  else if (ev.id === "autocity:status") handleStatusScriptevent(message);
  else if (ev.id === "autocity:tell") handleTellScriptevent(ev);
  else if (ev.id === "autocity:setup") { logIntervention("setup", { manual: true }); runCitySetup(true); }
  else if (ev.id === "autocity:verify") { logIntervention("verify", { manual: true }); verifyCityFootprint("manual"); }
  else if (ev.id === "autocity:audit_entrances") { logIntervention("audit_entrances", { manual: true }); auditEntrances("manual"); }
  else if (ev.id === "autocity:fix_entrances") { logIntervention("fix_entrances", { manual: true }); applyEntranceFixes(true); }
  else if (ev.id === "autocity:fix_porch") { logIntervention("fix_porch", { manual: true }); applyPorchFixes(true); }
  else if (ev.id === "autocity:fix_tower_shaft") { logIntervention("fix_tower_shaft", { manual: true }); repairTowerShaft("manual"); auditTowerStairs("manual"); }
  else if (ev.id === "autocity:fix_beds") { logIntervention("fix_beds", { manual: true }); repairHouseBeds("manual"); }
  else if (ev.id === "autocity:kit") { logIntervention("kit", { manual: true }); handleKitScriptevent(ev); }
  else if (ev.id === "autocity:setup_freedom") { logIntervention("setup_freedom", { manual: true }); initFreedom(true, false); }
  else if (ev.id === "autocity:claim_plot") { logIntervention("claim_plot", { manual: true }); handleClaimPlotScriptevent(ev); }
  else if (ev.id === "autocity:steer_rollout") {
    const m = message.toLowerCase();
    if (m === "off" || m === "subset" || m === "all") {
      try { world.setDynamicProperty("autocity:steer_rollout", m); } catch (err) { console.log(`[autocity][steer] rollout の保存に失敗: ${err}`); }
      logIntervention("steer_rollout", { mode: m });
      console.log(`[autocity][steer] 操舵の導入範囲を "${m}" に設定しました`);
    } else console.log(`[autocity][steer] steer_rollout の引数は off / subset / all のいずれかです (受信: "${message}")`);
  }
  else if (ev.id === "autocity:sleep_now") { logIntervention("sleep_now", { manual: true }); handleSleepNowScriptevent(message); }
  else if (ev.id === "autocity:wake_now") { logIntervention("wake_now", { manual: true }); handleWakeNowScriptevent(message); }
});

// ============================================================
// 初期配置の自動実行
// ------------------------------------------------------------
// worldLoad は安定版APIに無いため使わない。最初のインターバル実行で
// 一度だけ初期化し、autocity:city_built が未設定なら tickingarea で
// スポーン周辺 (ハルノとミナセ) を常時読み込みにしてから
// setup -> setup_city2 -> setup_dungeon -> setup_chapter1 を順に実行する。
// 失敗した関数はログに残し、フラグは立てない (次回起動時に再試行できる)。
// 手動の再実行は /scriptevent autocity:setup (scriptEventReceive 側)。
// ============================================================
let bootInitDone = false;
let setupCountdown = -1; // >0 の間カウントダウンし、0 になったら配置を実行する
let setupRunning = false;

function addSetupTickingAreas(dim) {
  const areas = [
    "tickingarea add circle 24 64 8 4 autocity_setup_haruno",
    "tickingarea add circle 140 64 80 4 autocity_setup_minase",
  ];
  for (const cmd of areas) {
    try { dim.runCommand(cmd); } catch (e) { console.log(`[autocity][setup] tickingarea 追加に失敗 (${cmd}): ${e}`); }
  }
}

// ============================================================
// setup 再実行時の住民退避 (2026-12-31 事故の恒久対策)
// ------------------------------------------------------------
// 事故: §14 配置のため稼働中ワールドで setup を再実行したところ、
//  (1) setup.mcfunction の無条件 summon で住民が二重化し、
//  (2) 扉に詰まっていたソウタの頭位置へ壁の fill が及び窒息死、
//      頭脳 (信念・履歴) が初期化された。
// 対策は3層:
//  1. setup.mcfunction 冒頭の tp で全住民を広場へ寄せる
//     (関数を直接実行する経路でも効く)
//  2. setup.mcfunction の summon を住民数の数え直しで条件付き化
//     (重複召喚の根絶)
//  3. ここでは関数実行の前に、就寝中の住民を起こし・操舵を中断して
//     全員を広場の持ち場 (PLAZA_SPOTS) へ分散退避させ、実行中は
//     操舵・生活リズム・就寝保持を止める (setupEvacuationActive)。
//     完了後は各人の扉前へ戻す。就寝保持に引き戻されたり、歩いて
//     工事中の家へ戻ったりする余地を残さないため。
// ============================================================
let setupEvacuationActive = false;

function evacuateResidentsForSetup(tag) {
  const dim = world.getDimension("overworld");
  let moved = 0;
  try {
    const residents = dim.getEntities({ type: "autocity:resident" });
    residents.forEach((e, i) => {
      try {
        const brain = getBrain(e);
        const name = brain ? brain.name : null;
        if (name && sleepStates.has(name)) wakeResident(e, name, "setup 再実行前の退避");
        if (name && steerTrips.has(name)) {
          steerTrips.delete(name);
          try { setSteerVelocity(e, { x: 0, y: 0, z: 0 }); } catch (err) { /* ignore */ }
          try { restoreLifeGroup(e, name); } catch (err) { /* ignore */ }
        }
        const spot = PLAZA_SPOTS[i % PLAZA_SPOTS.length];
        // 置く前に行き先を検証する (塞がっていれば近くの安全なセルへ。
        // 検証できない場合は従来どおり広場の持ち場へ寄せる)
        const safe = findResidentSafeSpot(dim, { x: spot.x + 0.5, y: spot.y, z: spot.z + 0.5 }, name);
        e.teleport(safe ? { x: safe.x, y: safe.y, z: safe.z } : { x: spot.x + 0.5, y: spot.y, z: spot.z + 0.5 });
        moved++;
      } catch (err) { /* 1人の退避失敗で全体を止めない */ }
    });
  } catch (err) { console.log(`[autocity][setup] 住民の退避に失敗: ${err}`); }
  if (moved > 0) console.log(`[autocity][setup] 住民 ${moved} 人を広場へ退避しました (${tag})`);
  return moved;
}

function releaseResidentsAfterSetup(tag) {
  const dim = world.getDimension("overworld");
  let back = 0;
  try {
    const homes = getHomes();
    const residents = dim.getEntities({ type: "autocity:resident" });
    for (const e of residents) {
      try {
        const brain = getBrain(e);
        if (!brain) continue;
        const idx = RESIDENTS.findIndex((r) => r.name === brain.name);
        const dest = (homes[brain.name] && homes[brain.name].door) || (idx >= 0 ? RESIDENT_POSTS[idx] : null);
        if (!dest) continue;
        // 置く前に行き先を検証する (setup の fill で持ち場が塞がっていたら
        // 近くの安全なセルへ。検証できない場合は従来どおり扉前へ戻す)
        const safe = findResidentSafeSpot(dim, { x: dest.x + 0.5, y: dest.y, z: dest.z + 0.5 }, brain.name);
        e.teleport(safe ? { x: safe.x, y: safe.y, z: safe.z } : { x: dest.x + 0.5, y: dest.y, z: dest.z + 0.5 });
        back++;
      } catch (err) { /* ignore */ }
    }
  } catch (err) { console.log(`[autocity][setup] 住民の復帰に失敗: ${err}`); }
  if (back > 0) console.log(`[autocity][setup] 退避していた住民 ${back} 人を持ち場 (扉前) へ戻しました (${tag})`);
  return back;
}

async function runCitySetup(manual) {
  if (setupRunning) { console.log("[autocity][setup] 既に実行中のためスキップします"); return; }
  if (!manual && world.getDynamicProperty(CITY_BUILT_KEY)) return;
  setupRunning = true;
  const dim = world.getDimension("overworld");
  try {
    addSetupTickingAreas(dim);
    // 配置の fill / setblock が住民へ及ぶ前に退避させる (上の節を参照)。
    // 住民がいない新規ワールドでは 0 人で、フラグも立てない
    if (evacuateResidentsForSetup(manual ? "手動再実行" : "起動時の再構築") > 0) setupEvacuationActive = true;
    const steps = ["setup", "setup_city2", "setup_dungeon", "setup_chapter1", "setup_freedom"];
    let allOk = true;
    for (const fn of steps) {
      try {
        const res = await dim.runCommandAsync(`function ${fn}`);
        console.log(`[autocity][setup] function ${fn}: 実行完了 (successCount=${res ? res.successCount : "?"})`);
      } catch (e) {
        allOk = false;
        console.log(`[autocity][setup] function ${fn}: 失敗: ${e}`);
      }
    }
    if (allOk) {
      world.setDynamicProperty(CITY_BUILT_KEY, true);
      logCityDiagnostics("after_setup");
      // 到着地点は設計値でなく実測で決める (既定スポーンも追随する)
      await prepareArrival("setup");
      await applyArrivalLights();
      await applyEntranceFixes(false);
      applyPorchFixes(false);
      // 点読みで終わらせず、街全域の立ち入りを実測で検証する
      verifyCityFootprint("after_setup");
      // 自由度 第1段階 (区画・農地・採掘・キット) の script 側初期化。
      // 配置関数 setup_freedom は steps で実行済みなので skipFunction=true
      await initFreedom(false, true);
      broadcast("§a[自律都市 v3] 街の初期配置が完了しました。序章「乾く井戸」と第1章「芽の止まる種蔵」が始まっています。");
    } else {
      console.log("[autocity][setup] 一部の関数が失敗したため autocity:city_built は立てませんでした。次回起動時、または /scriptevent autocity:setup で再試行できます。");
    }
  } finally {
    // 退避した住民は、成否によらず必ず持ち場へ戻す (広場に置き去りにしない)
    if (setupEvacuationActive) {
      setupEvacuationActive = false;
      releaseResidentsAfterSetup(manual ? "手動再実行" : "起動時の再構築");
    }
    setupRunning = false;
  }
}

// ============================================================
// メインループ
// ============================================================
system.runInterval(async () => {
  // 起動時の一度だけの初期化 (worldLoad の代替: 最初のインターバル実行で行う)
  if (!bootInitDone) {
    bootInitDone = true;
    try { saveClaims(getClaims()); saveScenario(getScenario()); } catch (e) { console.log(`[autocity] 初期化に失敗: ${e}`); }
    console.log("[autocity] 頭脳スクリプトが起動しました (初期化は最初のインターバル実行で実施)");
    // 街の実在診断: フラグが立っていても目印ブロックで裏を取る
    try { addSetupTickingAreas(world.getDimension("overworld")); } catch (e) { /* ignore */ }
    if (world.getDynamicProperty(CITY_BUILT_KEY)) await applyRepairs();
    if (world.getDynamicProperty(CITY_BUILT_KEY)) entranceCountdown = 6; // 入口の是正と監査 (チャンク読み込みを待ってから)
    if (world.getDynamicProperty(CITY_BUILT_KEY)) porchCountdown = 9; // ポーチの是正と持ち場監査 (入口の是正の後)
    if (world.getDynamicProperty(CITY_BUILT_KEY)) towerShaftCountdown = 12; // 梯子シャフトの修復と階段監査 (生成後の喪失を起動ごとに再検出する)
    logCityDiagnostics("boot");
    if (world.getDynamicProperty(CITY_BUILT_KEY) && cityConfirmedAbsent()) {
      // フラグはあるのに街が無い (別ワールドに建った等) → フラグを倒して再構築する
      console.log("[autocity][diag:boot] city_built フラグは立っていますが目印ブロックが自然地形でした。このワールドに街が無いため、フラグをリセットして再構築します。");
      try { world.setDynamicProperty(CITY_BUILT_KEY, false); } catch (e) { /* ignore */ }
    }
    if (!world.getDynamicProperty(CITY_BUILT_KEY)) {
      setupCountdown = 3; // tickingarea のチャンク読み込みを待ってから配置する
    } else if (cityConfirmedPresent()) {
      // 街がある: 到着地点を実測で決め直し (既定スポーンも追随)、到着まわりの照明を補う
      arrivalCountdown = 3; // tickingarea のチャンク読み込みを待ってから実測する
      applyArrivalLights();
    } else {
      console.log("[autocity][diag:boot] 目印が揃わなかったため、到着まわりの整備は見送ります (詳細は上の diag 行。次回参加時の診断で再確認)");
    }
    // 既存ワールド (街はあるが自由度 第1段階が未適用) は、チャンク読み込みを待ってから適用する
    if (world.getDynamicProperty(CITY_BUILT_KEY) && !world.getDynamicProperty(FREEDOM_KEY)) {
      freedomCountdown = 5;
    }
  }
  if (setupCountdown > 0) {
    setupCountdown--;
    if (setupCountdown === 0) runCitySetup(false);
  }
  if (arrivalCountdown > 0) {
    arrivalCountdown--;
    if (arrivalCountdown === 0) prepareArrival("boot");
  }
  if (freedomCountdown > 0) {
    freedomCountdown--;
    if (freedomCountdown === 0) initFreedom(false, false);
  }
  if (entranceCountdown > 0) {
    entranceCountdown--;
    if (entranceCountdown === 0) applyEntranceFixes(false);
  }
  if (porchCountdown > 0) {
    porchCountdown--;
    if (porchCountdown === 0) applyPorchFixes(false);
  }
  if (towerShaftCountdown > 0) {
    towerShaftCountdown--;
    if (towerShaftCountdown === 0) { try { repairTowerShaft("boot"); auditTowerStairs("boot"); } catch (e) { console.log(`[autocity][shaft:boot] 梯子シャフトの修復/監査に失敗: ${e}`); } try { repairHouseBeds("boot"); } catch (e) { console.log(`[autocity][bed:boot] ベッド片割れ修復に失敗: ${e}`); } }
  }
  const residents = ensureResidents();
  if (residents.length === 0) return;
  // 起動時の配置安全: 生活グループの初回適用 (約30秒後) より前に、
  // 壁際セルに保存された住民を安全なセルへ寄せておく (詳細は配置安全の節)
  try { bootPositionSafetySweep(); } catch (e) { console.log(`[autocity][safety] 起動時の保存位置の検査に失敗: ${e}`); }
  for (const entity of residents) {
    const brain = getBrain(entity);
    if (brain) { updateNeeds(entity, brain, residents); evaluateIntent(entity, brain); }
  }
  const sc0 = getScenario();
  propagate(residents, sc0);
  showGreetings(residents);
  applySignTexts();
  checkSignReading(residents);
  const sc = updateClues(residents);
  processPendingSeeds(residents);
  fillVaultChests();
  checkChapter1Entry();
  if (sc.ch1.started) ensureTuri();
  checkPuzzles();
  if (sc.phase === "rumor" || sc.phase === "clues") {
    try { drainPond(world.getDimension("overworld")); } catch (e) { /* ignore */ }
  }
  if (sc.phase === "unsealed" || sc.phase === "confrontation" || sc.phase === "post_first_encounter") {
    ensureBoss();
    checkNegotiation(residents);
    checkSealRepair();
  }
  if (sc.bossState === "guardian" && !findGuardian()) {
    // 守り手が事故で消えた場合は持ち場に戻す (決着の形は世界に残す)
    try {
      const dim = world.getDimension("overworld");
      const guardian = dim.spawnEntity("minecraft:iron_golem", SLUICE_POST);
      guardian.nameTag = "水門の守り手";
      try { guardian.setDynamicProperty("autocity:boss_id", "water_guardian"); } catch (e) { /* ignore */ }
    } catch (e) { /* ignore */ }
  }
}, 200); // 10秒ごと

system.runInterval(() => { trialTick(); }, 20); // 1秒ごと (試練の判定用)

system.runInterval(() => {
  const residents = world.getDimension("overworld").getEntities({ type: "autocity:resident" });
  eveningDecision(residents);
  applyMorningState();
  // 脳サービス: 夕方集計が済んだ日は、その夜のうちに翌日分の判断を依頼する
  const bst = getBrainSvcState();
  if (getCity().decidedDay === absDay() && bst.lastEveningDay !== absDay()) {
    bst.lastEveningDay = absDay(); saveBrainSvcState(bst);
    requestBrainDeliberation("evening");
  }
  pollBrain();
}, 100); // 5秒ごと (時刻の窓を逃さないため)

// ============================================================
// 世界の安全管理 (2026-12-29 本人方針)
//  - 敵は「澱みから生まれる固有の存在」が前提。バニラの敵性モブは
//    この世界の敵として使わないため、自然湧きを全域で抑止する。
//    設計で配置した個体 (番人・守衛など、名前つき / boss_id つき) は対象外。
//  - 住民は定期センサスで実数・体力を記録し、欠けた場合は持ち場へ復旧する。
//  - 住民がモブに襲われた分は体力を戻す (安全網。プレイヤーの攻撃は対象外)。
// ============================================================
const VANILLA_HOSTILES = new Set([
  // 注意: 村人ゾンビは現行 BDS では minecraft:zombie_villager_v2 として湧く
  // (2026-12-29 21:21 の住民死亡ログで実証。旧IDだけでは抑止をすり抜ける)
  "minecraft:zombie", "minecraft:zombie_villager", "minecraft:zombie_villager_v2", "minecraft:husk", "minecraft:drowned",
  "minecraft:skeleton", "minecraft:stray", "minecraft:bogged", "minecraft:wither_skeleton",
  "minecraft:spider", "minecraft:cave_spider", "minecraft:creeper", "minecraft:enderman",
  "minecraft:witch", "minecraft:silverfish", "minecraft:endermite", "minecraft:slime",
  "minecraft:magma_cube", "minecraft:phantom", "minecraft:pillager", "minecraft:vindicator",
  "minecraft:evoker", "minecraft:vex", "minecraft:ravager", "minecraft:guardian",
  "minecraft:elder_guardian", "minecraft:ghast", "minecraft:blaze", "minecraft:zombie_pigman",
  "minecraft:piglin_brute", "minecraft:hoglin", "minecraft:zoglin", "minecraft:shulker",
]);
let suppressedHostiles = 0; // センサス間の抑止件数 (ログで報告してリセット)

function isDesignedEntity(e) {
  // 設計配置の個体は名前つき (召喚時に命名) か boss_id を持つ。自然湧きはどちらも無い
  try { if (e.nameTag && e.nameTag.length > 0) return true; } catch (err) { /* ignore */ }
  try { if (e.getDynamicProperty("autocity:boss_id")) return true; } catch (err) { /* ignore */ }
  return false;
}

try {
  world.afterEvents.entitySpawn.subscribe((ev) => {
    const e = ev.entity;
    if (!e || !VANILLA_HOSTILES.has(e.typeId)) return;
    if (isDesignedEntity(e)) return;
    try { e.remove(); suppressedHostiles++; } catch (err) { /* ignore */ }
  });
  console.log("[autocity][spawn-control] バニラ敵性モブの自然湧き抑止を開始しました (全域 / 設計配置の個体は対象外)");
} catch (e) { console.log(`[autocity][spawn-control] entitySpawn の購読に失敗: ${e}`); }

// 定期スイープ: 抑止前に湧いていた個体や、迷い込んだ無名のバニラ敵性も除去する
// 2026-12-30 負荷対処: 抑止の実効は entitySpawn (湧いた瞬間に除去) が担うため、
// 全エンティティ走査のスイープは保険として 30 秒ごとに緩めた (5 秒ごとの全走査が
// 参加直後の負荷警告の一因にならないようにする。本人の参加中は夜間の湧き除去が
// 毎分 30〜50 体規模で発生していた)
system.runInterval(() => {
  try {
    const dim = world.getDimension("overworld");
    for (const e of dim.getEntities()) {
      if (!VANILLA_HOSTILES.has(e.typeId)) continue;
      if (isDesignedEntity(e)) continue;
      try { e.remove(); suppressedHostiles++; } catch (err) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}, 600); // 30秒ごと

// 住民の死亡をログに残す (切り分け用。これまで死亡が記録されず「消えた」原因を追えなかった)
try {
  world.afterEvents.entityDie.subscribe((ev) => {
    const dead = ev.deadEntity;
    if (!dead || dead.typeId !== "autocity:resident") return;
    let nm = "?";
    try { const b = getBrain(dead); nm = b ? b.name : (dead.nameTag || "?"); } catch (e) { /* ignore */ }
    const src = ev.damageSource;
    const cause = src ? (src.cause || "?") : "?";
    const by = src && src.damagingEntity ? src.damagingEntity.typeId : "-";
    console.log(`[autocity][resident-death] ${nm} が死亡しました (cause=${cause} by=${by})`);
  });
} catch (e) { console.log(`[autocity] 住民死亡ログの購読に失敗: ${e}`); }

// 住民がモブ等 (プレイヤー以外) から受けたダメージは翌tickに回復する安全網。
// entityHurt は afterEvents のため一撃死は防げないが、ゾンビ等の小ダメージは相殺できる
try {
  world.afterEvents.entityHurt.subscribe((ev) => {
    const victim = ev.hurtEntity;
    if (!victim || victim.typeId !== "autocity:resident") return;
    const dmg = ev.damage;
    if (!(dmg > 0)) return;
    const attacker = ev.damageSource && ev.damageSource.damagingEntity;
    if (attacker && attacker.typeId === "minecraft:player") return; // プレイヤーの行為は対象外
    system.run(() => {
      try {
        const h = victim.getComponent("minecraft:health");
        if (h) h.setValue(Math.min(h.currentValue + dmg, h.effectiveMax));
      } catch (e) { /* 既に消えている等 */ }
    });
  });
} catch (e) { console.log(`[autocity] 住民保護 (entityHurt) の購読に失敗: ${e}`); }

// 住民センサス (60秒ごと): 実数・名前・座標・体力をログに出す。
// 欠けた住民は、街のチャンクが読めている状態が続く場合のみ持ち場へ復旧する
const RESIDENT_POSTS = [ // setup.mcfunction の summon 位置 (家1..8 の扉前)
  { x: -11, y: 65, z: -8 }, { x: -1, y: 65, z: -8 }, { x: 9, y: 65, z: -8 }, { x: 19, y: 65, z: -8 },
  { x: -11, y: 65, z: 18 }, { x: -1, y: 65, z: 18 }, { x: 9, y: 65, z: 18 }, { x: 19, y: 65, z: 18 },
];
// 各家の室内 (ベッド脇)。RESIDENT_POSTS と同じ並び (家1..8)
const RESIDENT_INTERIORS = [
  { x: -12, y: 65, z: -12 }, { x: -2, y: 65, z: -12 }, { x: 8, y: 65, z: -12 }, { x: 18, y: 65, z: -12 },
  { x: -12, y: 65, z: 22 }, { x: -2, y: 65, z: 22 }, { x: 8, y: 65, z: 22 }, { x: 18, y: 65, z: 22 },
];
// 住民の「家」の記録 (名前 -> {post, door, inside})。
// 頭脳の割り当てはエンティティの発見順で、RESIDENTS の並びとは一致しない
// (名前と家の対応がずれる既知の状態)。そのため再配置や帰宅の行き先は、
// RESIDENTS の添字ではなく「実際に立っている扉前」から確定した記録を使う。
// (添字で戻すと別人の扉前に重ねて再配置してしまう: 2026-12-29 アオイの件)
const HOMES_KEY = "autocity:homes";
function getHomes() { return loadJson(HOMES_KEY, {}); }
function ensureHomes(entities) {
  const homes = getHomes();
  const missing = [];
  for (const e of entities) {
    const b = getBrain(e);
    if (b && !homes[b.name]) missing.push({ name: b.name, loc: e.location });
  }
  if (!missing.length) return homes;
  const taken = new Set(Object.values(homes).map((h) => h.post));
  const pairs = [];
  for (const m of missing) {
    RESIDENT_POSTS.forEach((p, i) => {
      if (!taken.has(i)) pairs.push({ name: m.name, i, d: (p.x - m.loc.x) ** 2 + (p.z - m.loc.z) ** 2 });
    });
  }
  pairs.sort((a, b) => a.d - b.d); // 近い組み合わせから順に確定させる (取り違えを最小化)
  const usedNames = new Set();
  for (const pr of pairs) {
    if (usedNames.has(pr.name) || taken.has(pr.i)) continue;
    usedNames.add(pr.name); taken.add(pr.i);
    homes[pr.name] = { post: pr.i, door: RESIDENT_POSTS[pr.i], inside: RESIDENT_INTERIORS[pr.i] };
    console.log(`[autocity][life] ${pr.name} の家を記録しました (扉前 ${RESIDENT_POSTS[pr.i].x},${RESIDENT_POSTS[pr.i].z})`);
  }
  saveJson(HOMES_KEY, homes);
  return homes;
}
const residentMissingStreak = new Map(); // name -> 連続未確認回数
let zeroResidentStreak = 0; // 全員不在の連続回数
function residentCensus() {
  const dim = world.getDimension("overworld");
  const entities = dim.getEntities({ type: "autocity:resident" });
  const homes = ensureHomes(entities); // 再配置の行き先 (実際の扉前) を先に確定させる
  const presentNames = new Set();
  const lines = [];
  for (const e of entities) {
    const b = getBrain(e);
    let hp = "?";
    try { const h = e.getComponent("minecraft:health"); if (h) hp = `${Math.round(h.currentValue)}/${h.effectiveMax}`; } catch (err) { /* ignore */ }
    const loc = e.location;
    if (b) presentNames.add(b.name);
    let variant = "?";
    try { const vc = e.getComponent("minecraft:variant"); if (vc) variant = String(vc.value); } catch (err) { /* ignore */ }
    const fx = Math.floor(loc.x), fy = Math.floor(loc.y), fz = Math.floor(loc.z);
    const belowB = getBlockTypeSafe(dim, { x: fx, y: fy - 1, z: fz });
    const feetB = getBlockTypeSafe(dim, { x: fx, y: fy, z: fz });
    lines.push(`${b ? b.name : "(頭脳なし)"}@(${loc.x.toFixed(0)},${loc.y.toFixed(0)},${loc.z.toFixed(0)}) HP${hp} v${variant} 下=${belowB} 足元=${feetB}`);
    // 安全網: 減った体力は少しずつ戻す (襲撃以外の小ダメージのケア)
    try {
      const h = e.getComponent("minecraft:health");
      if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) h.setValue(Math.min(h.currentValue + 4, h.effectiveMax));
    } catch (err) { /* ignore */ }
  }
  console.log(`[autocity][census] 住民 ${entities.length} 体 / 頭脳 ${presentNames.size} 人 / 抑止したバニラ敵性 ${suppressedHostiles} 体 / tod=${world.getTimeOfDay()} | ${lines.join(" / ") || "なし"}`);
  suppressedHostiles = 0;
  // 全員不在の復旧: 街の実在が目印ブロックで確認できる (=チャンクが読めている) のに
  // 住民が1人もいない状態が続く場合は、事故 (襲撃等) で全員を失ったとみなして再配置する。
  // チャンク未読込では目印が読めず present=false になるため、誤発しない
  if (entities.length === 0) {
    let present = false;
    try { present = !!world.getDynamicProperty(CITY_BUILT_KEY) && cityConfirmedPresent(); } catch (e) { /* ignore */ }
    if (present) {
      zeroResidentStreak++;
      if (zeroResidentStreak >= 2) {
        try {
          saveJson(ASSIGN_KEY, []);
          saveJson(HOMES_KEY, {}); // 家の記録も作り直す (新しい割り当てで再確定する)
          for (const post of RESIDENT_POSTS) { try { dim.spawnEntity("autocity:resident", verifiedSpawnSpot(dim, post)); } catch (e) { /* ignore */ } }
          console.log("[autocity][census] 街の実在が確認できるのに住民が全員不在の状態が続いたため、8人を各持ち場へ再配置しました (頭脳は次の評価ループで割り当て直し。信念は初期値から再開)");
          zeroResidentStreak = 0;
        } catch (e) { console.log(`[autocity][census] 全員再配置に失敗: ${e}`); }
      }
    } else zeroResidentStreak = 0;
    return;
  }
  zeroResidentStreak = 0;
  // 重複体の除去 (2026-12-31 事故の再発防止): 8人の頭脳が全員そろっているのに
  // 頭脳のない住民がいる場合、それは二重にスポーンした余分な体なので取り除く。
  // setup 側の summon 条件付き化と対の防御で、万一重複が生じても自己回復する。
  // 「全員そろっている場合に限る」ため、頭脳の割り当て直前の体や、欠けた住民の
  // 復旧で生まれた直後の体を誤って消すことはない
  if (presentNames.size >= RESIDENTS.length) {
    for (const e of entities) {
      if (getBrain(e)) continue;
      try {
        e.remove();
        console.log("[autocity][census] 頭脳のない重複した住民を取り除きました (8人の頭脳は全員そろっています)");
      } catch (err) { /* ignore */ }
    }
  }
  // 復旧判定: 半数以上が確認できる (=街のチャンクが読めている) ときだけ欠けを数える。
  // チャンク未読込の「見えない」を死亡と誤認して二重スポーンさせないため
  if (presentNames.size < 4) return;
  RESIDENTS.forEach((profile, i) => {
    if (presentNames.has(profile.name)) { residentMissingStreak.delete(profile.name); return; }
    const n = (residentMissingStreak.get(profile.name) || 0) + 1;
    residentMissingStreak.set(profile.name, n);
    if (n < 3) return;
    try {
      const assigned = loadJson(ASSIGN_KEY, []).filter((nm) => nm !== profile.name);
      saveJson(ASSIGN_KEY, assigned);
      // 行き先は記録済みの「本人の扉前」。RESIDENTS の添字は頭脳の割り当て順と
      // 一致しないため、添字の持ち場に戻すと別人の扉前に重なってしまう
      const dest = (homes[profile.name] && homes[profile.name].door) || RESIDENT_POSTS[i];
      // 置く前に行き先を検証する (持ち場セルが塞がっていれば安全なセルへ)
      const at = verifiedSpawnSpot(dim, dest);
      dim.spawnEntity("autocity:resident", at);
      console.log(`[autocity][census] 住民 ${profile.name} が ${n} 回連続で未確認のため、持ち場 (${at.x},${at.y},${at.z}) に再配置しました (頭脳は次の評価ループで再割り当て。信念は初期値から再開)`);
      residentMissingStreak.delete(profile.name);
    } catch (e) { console.log(`[autocity][census] 住民 ${profile.name} の再配置に失敗: ${e}`); }
  });
}
system.runInterval(() => { try { residentCensus(); } catch (e) { console.log(`[autocity][census] 失敗: ${e}`); } }, 1200); // 60秒ごと

// ============================================================
// 住民の配置安全 (2026-12-31 setup 検証ラウンド3の実測への恒久対策)
// ------------------------------------------------------------
// 【実測された事故】住民が壁際のセルに立ったまま保存されると、起動後の
// 生活グループ適用で壁へ押し込まれ窒息しうる。本番コピーでソウタが
// 家6の壁際 (-2,64,20) の保存位置から起動約40秒後に窒息死したのを
// ラウンド3で実測した (本番では未発生。本番のソウタは野外にいた)。
// 06:31 のソウタ事故の前提 (扉に詰まっていた) と同族のリスクで、
// 根本は「衝突箱が固体ブロックと重なりうる位置から、生活グループの
// 適用 (=移動の開始) がかかる」ことにある。
// 【追加実測 2026-12-31】修正前 BP の再現ランで、家5の壁に密着して
// 保存されていたヒナタが朝の生活再開の直後に窒息死した。衝突箱は
// 壁に触れているだけでブロックへは食い込んでいなかったため、危険の
// 定義には「食い込み」だけでなく「壁面との隙間 0.05 未満の密着」を
// 含める。セル中心に立つ通常の姿勢は壁面まで 0.2 の隙間があるため、
// 密着判定にはかからない。
// 対策は「住民を置く・動かし始める前に、衝突箱が固体と重なっていない
// ことを実測で確かめる」ことに統一する:
//  - 起動時: 生活グループの初回適用の前に全住民を検査し、危険なら
//    最寄りの安全なセル中心へ寄せてから適用する (bootPositionSafetySweep
//    と applyLifeGroups の初回ゲート)
//  - restoreLifeGroup (操舵の到着・起床・見張りからの復帰) でも、
//    グループ適用の直前に同じ検査を通す
//  - census の復旧・setup の退避/復帰・就寝の載せ先は、置く前に
//    findSafeStand 系で検証し、塞がっていれば周囲の安全セルを探す
// ============================================================

// ブロックがそのセルの中で占める上面の高さ (セル底面からのオフセット)。
// 足元行の「上に立っているだけ」を重なりと誤判定しないために使う
function blockTopOffset(dim, spot, typeId) {
  if (typeId.endsWith("_slab") && !typeId.endsWith("_double_slab")) {
    const st = getBlockStatesSafe(dim, spot);
    return st && st.top_slot_bit === true ? 1 : 0.5;
  }
  if (typeId.indexOf("bed") >= 0 && typeId !== "minecraft:bedrock") return 0.5625;
  if (typeId.endsWith("carpet")) return 0.0625;
  if (typeId.indexOf("pressure_plate") >= 0) return 0.0625;
  if (typeId === "minecraft:grass_path" || typeId === "minecraft:farmland") return 0.9375;
  if (typeId === "minecraft:soul_sand") return 0.875;
  if (typeId.endsWith("_fence") || typeId.endsWith("_wall")) return 1.5;
  return 1;
}

// 住民の衝突箱 (幅0.6・高さ1.9) が固体ブロックと重なるか、壁面に
// 密着していないかを実測する。立ち位置の列だけでなく、箱がはみ出す
// 隣接列も見る (壁際セルで中心が壁側へ寄っていると、箱が壁の列へ
// はみ出すため)。密着の判定は箱を 0.05 広げて行う。
// 戻り値: 危険なブロック {x,y,z,type} / 安全なら false /
//         範囲内に未読込セルがあれば null (判定しない)
// 足元行については、上面が足元以下にあるブロック (ハーフブロック・
// ベッド・カーペット・土の道等の上に立っているだけ) は重なりとみなさない。
function residentAabbHazard(dim, loc) {
  const HW = 0.3, HEIGHT = 1.9, EPS = 0.001, MARGIN = 0.05;
  const minX = Math.floor(loc.x - HW - MARGIN + EPS), maxX = Math.floor(loc.x + HW + MARGIN - EPS);
  const minZ = Math.floor(loc.z - HW - MARGIN + EPS), maxZ = Math.floor(loc.z + HW + MARGIN - EPS);
  const y0 = Math.floor(loc.y);
  const y1 = Math.floor(loc.y + HEIGHT - EPS);
  for (let x = minX; x <= maxX; x++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let y = y0; y <= y1; y++) {
        const t = getBlockTypeSafe(dim, { x, y, z });
        if (t === null) return null;
        if (isWalkableCellType(t)) continue;
        if (y === y0 && y + blockTopOffset(dim, { x, y, z }, t) <= loc.y + 0.01) continue; // 上に立っているだけ
        return { x, y, z, type: t };
      }
    }
  }
  return false;
}

// 安全な立ち位置を探す: 現在セルを第一候補に、近いセルから順に
// findSafeStand (下が固体・足元と頭が通過可能なセル中心) を試す。
// セル中心に立てば衝突箱 (半幅0.3) はセルの内側に収まり、壁へはみ出さない。
// 周囲に無ければ既知の安全点 (本人の扉前→広場) を同じ検証で試す。
function findResidentSafeSpot(dim, loc, name) {
  const fx = Math.floor(loc.x), fy = Math.floor(loc.y), fz = Math.floor(loc.z);
  const seen = new Set();
  const tryCell = (cx, cz) => {
    const key = `${cx},${cz}`;
    if (seen.has(key)) return null;
    seen.add(key);
    return findSafeStand(dim, cx, cz, fy);
  };
  let spot = tryCell(fx, fz);
  for (let r = 1; r <= 3 && !spot; r++) {
    const ring = [];
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      ring.push({ x: fx + dx, z: fz + dz, d: dx * dx + dz * dz });
    }
    ring.sort((a, b) => a.d - b.d);
    for (const c of ring) { spot = tryCell(c.x, c.z); if (spot) break; }
  }
  if (spot) return spot;
  const fallbacks = [];
  if (name) {
    const homes = getHomes();
    const idx = RESIDENTS.findIndex((r) => r.name === name);
    const door = (homes[name] && homes[name].door) || (idx >= 0 ? RESIDENT_POSTS[idx] : null);
    if (door) fallbacks.push(door);
    if (idx >= 0 && PLAZA_SPOTS[idx]) fallbacks.push(PLAZA_SPOTS[idx]);
  }
  for (const p of fallbacks) {
    const s = findSafeStand(dim, p.x, p.z, p.y);
    if (s) return s;
  }
  return null;
}

// 住民の現在位置が危険 (衝突箱が固体と重なっている) なら、最寄りの
// 安全なセル中心へ寄せる。
// 戻り値: true=寄せた / false=安全だった (寄せる先が無い場合も含む) /
//         null=判定できなかった (未読込。呼び出し側は次回に回せる)
function ensureResidentPositionSafe(e, name, reason) {
  const dim = world.getDimension("overworld");
  const hazard = residentAabbHazard(dim, e.location);
  if (hazard === null) return null;
  if (hazard === false) return false;
  const from = e.location;
  const spot = findResidentSafeSpot(dim, from, name);
  if (!spot) {
    console.log(`[autocity][safety] ${name} の周囲に安全なセルが見つからず、その場に留めます (${reason} / 重なり: ${hazard.type} @ ${hazard.x},${hazard.y},${hazard.z})`);
    return false;
  }
  try {
    e.teleport({ x: spot.x, y: spot.y, z: spot.z });
    console.log(`[autocity][safety] ${name} が壁に押し込まれうる位置にいたため、安全なセルへ寄せました (${reason} / 重なり: ${hazard.type} @ ${hazard.x},${hazard.y},${hazard.z} / (${from.x.toFixed(1)},${from.y.toFixed(1)},${from.z.toFixed(1)}) -> (${spot.x},${spot.y},${spot.z}))`);
    return true;
  } catch (err) {
    console.log(`[autocity][safety] ${name} を安全なセルへ寄せるのに失敗: ${err} (${reason})`);
    return false;
  }
}

// 再配置 (census 復旧) の行き先を検証する: 持ち場セルが塞がっていれば
// 安全なセル中心を返し、検証できない・見つからない場合は元の持ち場を
// そのまま返す (復旧そのものは止めない)
function verifiedSpawnSpot(dim, post) {
  const spot = findSafeStand(dim, post.x, post.z, post.y);
  if (spot) return { x: spot.x, y: spot.y, z: spot.z };
  const near = findResidentSafeSpot(dim, { x: post.x + 0.5, y: post.y, z: post.z + 0.5 }, null);
  return near ? { x: near.x, y: near.y, z: near.z } : post;
}

// 起動時の配置安全: 生活グループの初回適用 (起動後 約30秒の生活 tick)
// より前に、全住民の保存位置を検査する。10秒ごとのメインループから
// 呼ばれ、判定を終えた住民から bootPositionChecked に入る。
// 判定できない (未読込) 住民は次回に回す。就寝中・操舵中の住民は
// 位置の所有者が別にいるため対象外 (起動直後はどちらも存在しない)
const bootPositionChecked = new Set(); // name -> 起動後の配置安全の検査を終えた
function bootPositionSafetySweep() {
  if (setupEvacuationActive) return; // setup 退避中は退避側が位置を所有する
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: "autocity:resident" })) {
    const brain = getBrain(e);
    if (!brain) continue;
    if (bootPositionChecked.has(brain.name)) continue;
    if (sleepStates.has(brain.name) || steerTrips.has(brain.name)) { bootPositionChecked.add(brain.name); continue; }
    const r = ensureResidentPositionSafe(e, brain.name, "起動時の保存位置の検査");
    if (r !== null) bootPositionChecked.add(brain.name);
  }
}

// ============================================================
// スクリプト操舵の状態 (案2の正式採用。本体は生活リズム節の後に置く。
// ここで宣言だけ先に置くのは、生活リズム側の関数が実行時に参照するため)
// ============================================================
const STEER_ROLLOUT_KEY = "autocity:steer_rollout"; // 上書き用 world プロパティ ("off"/"subset"/"all")
const STEER_SUBSET = ["アオイ", "カイト", "メグ"]; // 段階導入の少数 cohort (北の家・南の家・長距離の仕事を持つ3人)
const steerTrips = new Map(); // name -> 進行中の移動 (route/期限/詰まり情報)
const steerSettled = new Map(); // name -> {sig, at, failed} 到着済みの行き先シグネチャ
const steerTotals = { subsetTrips: 0, subsetArrivals: 0 }; // 段階導入の拡大判定用 (時間帯で消えない累計)
const steerBootAt = Date.now();
let steerExpanded = false; // 少数 cohort の実測が基準を超えたら全住民へ自動拡大する
const sleepStates = new Map(); // name -> {id, pos, yaw, headPos, forced, since, corrections} スクリプト就寝中の住民
const pendingSleepForced = new Set(); // 帰宅したら時刻によらず寝かせる予約 (検証用 scriptevent)
const sleepFailLogAt = new Map(); // name -> ベッド未発見ログの最終時刻 (連投防止)

// ============================================================
// 生活リズム: 頭脳の意図 (evaluateIntent) と同じ時刻帯で、住民の居場所を
// 体にも反映させる。従来は意図が文章だけで、移動と就寝は村人AI任せだったが、
// 住民エンティティには stroll が無く work/mingle もほぼ動かないため、
// 住民は一日中 自分の家の扉前に立ち続け、広場に姿が見えなかった。
// 時間帯の切り替えと歩行はゲーム側の Mob AI が担う:
//  - フェーズ切替は BP の minecraft:scheduler + コンポーネントグループ
//    (autocity:work / gather / sleep) が時刻で切り替えるのが本来の設計。
//    ただし再生成後の実測で scheduler の発火が確認できなかったため、
//    スクリプトからもイベントを発火させて確実にする (applyLifeGroups)。
//    切り替えるのは行動グループだけで、移動そのものは Mob AI が行う
//  - グループは時間帯を土台に、頭脳の意図の行き先 (dest) で住民ごとに
//    変える (NPC_AI_DESIGN §3 の実現表: POI で動ける行き先に限る)
//  - 移動は各フェーズのビヘイビア (behavior.work / mingle / sleep /
//    move_indoors と random_stroll) と navigation.walk が歩いて行う
// スクリプトのテレポートで定期的に居場所を寄せる方式は廃止した
// (住民が「生活している」ように見えない一因だったため)。
// 固着の見守りは2段構え: 日中・夕方に行き先へ近づけないまま約2.5分
// 止まっていたら、まず行き先イベントの再発火で経路を引き直す (第1段)。
// それでも解消しない場合だけ、事故や障害物で固まったとみなして
// フェーズのアンカーへ1回だけ救済する (第2段・外傷治療のテレポート)。
// 救済でもプレイヤーの目の前では移さない:
//  - 住民の 12 ブロック以内にプレイヤーがいたら、その回は移さない
//  - 行き先の 6 ブロック以内にプレイヤーがいたら、その回は移さない
// ============================================================
const PLAZA_SPOTS = [ // 夕方の集まり: 広場の井戸まわり (広場は x2..14, z2..14)
  { x: 5, y: 64, z: 5 }, { x: 11, y: 64, z: 5 }, { x: 5, y: 64, z: 11 }, { x: 11, y: 64, z: 11 },
  { x: 8, y: 64, z: 3 }, { x: 8, y: 64, z: 13 }, { x: 3, y: 64, z: 8 }, { x: 13, y: 64, z: 8 },
];
const WORK_SPOTS = { // 仕事場の屋外スポット。無い住民は自分の家の扉前で働く
  "アオイ": { x: -12, y: 64, z: 0 },  // 農地区画の中 (アオイの家の南)
  "カイト": { x: 28, y: 64, z: 19 },  // 釣り池の北岸
  "メグ": { x: -11, y: 64, z: 12 },   // 家畜小屋の北側
};
function lifePhase(tod) { // evaluateIntent の時刻帯と揃える
  if (tod >= 9000 && tod < 12000) return "gather"; // 夕方: 広場で皆と過ごす
  if (tod >= 2000 && tod < 9000) return "work";    // 日中: 持ち場で働く
  return "home";                                    // 夜と早朝: 家の中
}
let lastLifePhase = null;
const residentStillness = new Map(); // name -> {x, z, ticks, repathed} 同じ場所に留まり続けている回数
const REPATH_STILL_TICKS = 5; // 30秒 x 5回 = 約2.5分。まず経路の引き直し (第1段)、
// 解消しなければ従来の救済 (第2段) へ。時間帯の長さを超える閾値だと、時間帯が
// 変わるたびに数え直されて永遠に発火しないため、時間帯内に収まる値にする
// 行き先グループ: 時間帯 (フェーズ) を土台に、頭脳の意図の行き先 (dest) で
// 住民ごとに行き先を変える。実現できる行き先は Bedrock の POI で動く範囲に
// 限る (NPC_AI_DESIGN §3): work=職場POI / gather=鐘POI (広場・井戸) /
// sleep=ベッドPOI / home_stay=家の中 (食事・休息)
const GROUP_EVENTS = { work: "autocity:start_work", gather: "autocity:start_gather", sleep: "autocity:start_sleep", home_stay: "autocity:start_home_stay" };
const appliedGroupByName = new Map(); // name -> 最後にスクリプトが適用したグループ
function desiredGroupFor(brain, phase) {
  if (phase === "home") return "sleep";
  const dest = brain.intent ? brain.intent.dest : null;
  if (dest === "home") return "home_stay";
  if (dest === "plaza") return "gather";
  if (phase === "gather") return "gather";
  return "work";
}
// フェーズ切替はエンティティ JSON の minecraft:scheduler に委ねていたが、
// 再生成後の実測 (2026-12-30 朝) では work/gather/home の全時間帯で住民が
// 扉前から動かず、scheduler のイベントが発火していない疑いが濃い。
// 切り分けと確実化のため、スクリプトからもイベントを発火させる
// (切り替えるのは行動グループだけで、移動そのものは Mob AI が担う)。
function applyLifeGroups(phase, residents) {
  let applied = 0;
  for (const e of residents) {
    const brain = getBrain(e);
    if (!brain) continue;
    if (steerTrips.has(brain.name)) continue; // 操舵中はグループを切り替えない (移動は操舵側が所有する)
    if (sleepStates.has(brain.name)) continue; // 就寝中はグループを切り替えない (姿勢は就寝側が所有する)
    const grp = desiredGroupFor(brain, phase);
    if (appliedGroupByName.get(brain.name) === grp) continue;
    // 起動後の初回適用では、先に保存位置の安全を確かめる (壁際セルに
    // 保存された住民へそのまま適用すると、壁へ押し込まれて窒息しうる。
    // ラウンド3で実測。検査の本体は配置安全の節)
    if (!bootPositionChecked.has(brain.name)) {
      const r = ensureResidentPositionSafe(e, brain.name, "生活グループ初回適用前の検査");
      if (r !== null) bootPositionChecked.add(brain.name);
    }
    try { e.triggerEvent(GROUP_EVENTS[grp]); appliedGroupByName.set(brain.name, grp); applied++; } catch (err) { /* ignore */ }
  }
  if (applied) console.log(`[autocity][life] 生活グループを ${applied} 人に適用しました (時間帯 ${phase})`);
}
// 活動の計測: 時間帯ごとの移動距離・意図の種類・再経路・救済を数え、
// 時間帯の切り替わりにまとめてログへ出す (作り込みの効果判定用)
const activityStats = new Map(); // name -> {dist, intents:Set, repaths, rescues}
const lastPosByName = new Map(); // name -> {x, z}
function statFor(name) {
  let s = activityStats.get(name);
  if (!s) { s = { dist: 0, intents: new Set(), repaths: 0, rescues: 0, trips: 0, arrivals: 0, steerFails: 0 }; activityStats.set(name, s); }
  return s;
}
function trackActivity(name, loc, intent) {
  const s = statFor(name);
  const prev = lastPosByName.get(name);
  if (prev) {
    const d = Math.hypot(loc.x - prev.x, loc.z - prev.z);
    if (d <= 40) s.dist += d; // テレポート救済などの跳躍は数えない
  }
  lastPosByName.set(name, { x: loc.x, z: loc.z });
  if (intent && intent.action) s.intents.add(intent.action);
}
function logActivitySummary(phase) {
  if (!activityStats.size) return;
  const parts = [];
  for (const r of RESIDENTS) {
    const s = activityStats.get(r.name);
    if (!s) continue;
    parts.push(`${r.name}: 移動${Math.round(s.dist)}m/意図${s.intents.size}種/再経路${s.repaths}/救済${s.rescues}/操舵到達${s.arrivals || 0}/${s.trips || 0}`);
  }
  if (parts.length) console.log(`[autocity][life] 時間帯まとめ (${phase} 終了): ${parts.join(" | ")}`);
  activityStats.clear();
}
function lifeRhythmTick() {
  if (setupEvacuationActive) return; // setup 退避中は救済テレポートやグループ切替で住民を動かさない
  const dim = world.getDimension("overworld");
  const tod = world.getTimeOfDay();
  const phase = lifePhase(tod);
  if (phase !== lastLifePhase) {
    if (lastLifePhase) logActivitySummary(lastLifePhase);
    console.log(`[autocity][life] 生活リズムの時間帯が ${phase} になりました (tod=${tod})`);
    lastLifePhase = phase;
    residentStillness.clear();
  }
  const residents = dim.getEntities({ type: "autocity:resident" });
  if (!residents.length) return;
  applyLifeGroups(phase, residents);
  const homes = ensureHomes(residents);
  const players = world.getAllPlayers();
  residents.forEach((e, k) => {
    const brain = getBrain(e);
    if (!brain) return;
    const loc = e.location;
    trackActivity(brain.name, loc, brain.intent);
    if (steerTrips.has(brain.name)) return; // 操舵中は詰まり判定と救済を操舵側に委ねる (操舵が諦めた後は通常の見守りに戻る)
    if (sleepStates.has(brain.name)) return; // 就寝中は静止が正常なので、静止検出と救済の対象にしない
    const rec = residentStillness.get(brain.name);
    if (rec && (loc.x - rec.x) ** 2 + (loc.z - rec.z) ** 2 <= 1.0) rec.ticks++;
    else residentStillness.set(brain.name, { x: loc.x, z: loc.z, ticks: 0, repathed: false });
    const still = residentStillness.get(brain.name);
    if (!still || still.ticks < REPATH_STILL_TICKS) return;
    if (phase === "home") return; // 夜に家の中で静止しているのは正常 (就寝はゲーム側AIの領分)
    // 行き先アンカー: 意図の行き先 (広場) か、時間帯のアンカーで判定する
    const home = homes[brain.name];
    let target = null, label = "";
    const dest = brain.intent ? brain.intent.dest : null;
    if (phase === "gather" || dest === "plaza") { const ri = RESIDENTS.findIndex((r) => r.name === brain.name); target = PLAZA_SPOTS[(ri >= 0 ? ri : k) % PLAZA_SPOTS.length]; label = "広場"; }
    else { target = WORK_SPOTS[brain.name] || (home && home.door) || null; label = "日課の仕事場"; }
    if (!target) return;
    const dx = loc.x - (target.x + 0.5), dz = loc.z - (target.z + 0.5);
    if (dx * dx + dz * dz <= 6.25) { still.ticks = 0; still.repathed = false; return; } // アンカー付近で静止しているだけなら何もしない
    if (!still.repathed) {
      // 第1段: 行き先イベントを再発火して経路を引き直す (テレポートはしない)
      const grp = desiredGroupFor(brain, phase);
      try { e.triggerEvent(GROUP_EVENTS[grp]); } catch (err) { /* ignore */ }
      console.log(`[autocity][life][stall] ${brain.name} が「${label}」へ向かう途中で止まっているため、行き先イベント ${GROUP_EVENTS[grp]} を再発火して経路を引き直しました (${Math.floor(loc.x)},${Math.floor(loc.z)} / tod=${tod})`);
      statFor(brain.name).repaths++;
      still.ticks = 0;
      still.repathed = true;
      return;
    }
    // 第2段: 再経路でも解消しない場合だけ、従来の救済 (外傷治療のテレポート)
    for (const p of players) { // 目の前では移さない
      if (dist2(p.location, loc) <= 144) return; // 住民の 12 ブロック以内
      if (dist2(p.location, target) <= 36) return; // 行き先の 6 ブロック以内
    }
    const spot = findSafeStand(dim, target.x, target.z, target.y);
    if (!spot) return; // チャンク未読込・安全な足場なしは次回
    try {
      e.teleport({ x: spot.x, y: spot.y, z: spot.z });
      console.log(`[autocity][life] ${brain.name} が再経路でも解消せず長時間固着していたため「${label}」のアンカーへ救済しました (${Math.floor(loc.x)},${Math.floor(loc.z)} -> ${spot.x},${spot.z} / tod=${tod})`);
      statFor(brain.name).rescues++;
      still.ticks = 0;
      still.repathed = false;
    } catch (err) { /* ignore */ }
  });
}
system.runInterval(() => { try { if (world.getDynamicProperty(CITY_BUILT_KEY)) lifeRhythmTick(); } catch (e) { console.log(`[autocity][life] 失敗: ${e}`); } }, 600); // 30秒ごと

// ============================================================
// スクリプト操舵 (案2の正式採用、2026-12-30 本人決定)
// ------------------------------------------------------------
// 経緯: POI 指向ビヘイビア (behavior.work/sleep/mingle) はカスタム体では
// 発動しないことを navtest で実測し (NPC_AI_DESIGN §7)、3案比較実験
// (tools/exp3) で「スクリプト操舵だけが全目的地へ毎回到達した」ため、
// 本人が案2の採用を決めた。§16.3 の「スクリプトは座標を書き換えない」
// 原則は、目的地への歩行に限って本人の決定で置き換える (テレポートは
// 引き続き外傷治療だけに使う)。
// 設計:
//  - 行き先は固定スケジュールでなく、その時点の判断 (evaluateIntent の
//    Utility: 物語ゲート > 脳プラン > 信念・needs・天気) が決めた
//    brain.intent.dest を、住民ごとの具体座標へ解決して歩かせる。
//    判断の reason は出発ログに残し、「なぜそこへ行くか」を追えるようにする
//  - 操舵中は autocity:steer グループで生活グループの移動系ビヘイビアを
//    外し、移動はスクリプトの速度操舵が所有する (exp3 の実証方式:
//    setVelocity、段差はホップ補助、扉は開けて閉める)。
//    到着したら生活グループへ戻し、目的地では Mob AI の stroll 等で過ごす
//  - 経路は中継点つきで組む: 家の出入りは扉前経由、家畜小屋の囲いは脇を
//    回る、農地は南の入口から、塔は水門の北を回る、井戸を横切る場合は
//    広場の縁を通る。詰まったら左右への迂回で経路を組み直し (最大3回)、
//    それでも駄目なら諦めて従来の見守り (静止検出→救済) に委ねる
//  - 段階導入: まず少数 cohort (STEER_SUBSET) で走らせ、到達率の実測が
//    基準 (6回以上の移動で到達率 70% 以上) を超えたら全住民へ自動拡大
//    する。/scriptevent autocity:steer_rollout <off|subset|all> で上書き可
// ============================================================
const HOUSE_DOORS = [ // 家1..8 の扉カラム (x,z) と内側の向き (ENTRANCES の実測と一致)。insideDir: 内側が -z なら -1、+z なら +1
  { x: -11, z: -9, insideDir: -1 }, { x: -1, z: -9, insideDir: -1 }, { x: 9, z: -9, insideDir: -1 }, { x: 19, z: -9, insideDir: -1 },
  { x: -11, z: 20, insideDir: 1, ap: 1.2 }, { x: -1, z: 20, insideDir: 1 }, { x: 9, z: 20, insideDir: 1 }, { x: 19, z: 20, insideDir: 1 }, // 家5だけ ap (寄せの距離) が短い: 前が家畜小屋の囲いで、3.2 先は囲いの中になるため
];
const PEN_RECT = { x1: -16.5, x2: -5.5, z1: 13.5, z2: 18.5 }; // 家畜小屋の囲い (setup_city2 の柵の範囲)
const TOWER_FRONT = { x: 43.5, z: 8.5 }; // 塔の入口前 (封印セル 44,8 の西)
const STEER_ARRIVE_FINAL = 1.8; // 最終目的地への到着半径
const STEER_ARRIVE_WP = 1.3;    // 中継点への到着半径
const STEER_DRIFT_RADIUS = 10;  // 到着後にこれ以上離れたら (かつ2分経過で) 持ち場へ歩いて戻る
const STEER_SETTLE_COOLDOWN_MS = 120000;
const STEER_FAILED_BACKOFF_MS = 300000; // 諦めた行き先は5分間は再挑戦しない

function clampN(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function segCrossesRect(x1, z1, x2, z2, r) {
  const dx = x2 - x1, dz = z2 - z1;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-9) { if (x1 < r.x1 || x1 > r.x2) return false; }
  else { let a = (r.x1 - x1) / dx, b = (r.x2 - x1) / dx; if (a > b) { const t = a; a = b; b = t; } tmin = Math.max(tmin, a); tmax = Math.min(tmax, b); if (tmin > tmax) return false; }
  if (Math.abs(dz) < 1e-9) { if (z1 < r.z1 || z1 > r.z2) return false; }
  else { let a = (r.z1 - z1) / dz, b = (r.z2 - z1) / dz; if (a > b) { const t = a; a = b; b = t; } tmin = Math.max(tmin, a); tmax = Math.min(tmax, b); if (tmin > tmax) return false; }
  return true;
}
function segDistToPoint(x1, z1, x2, z2, px, pz) {
  const dx = x2 - x1, dz = z2 - z1;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((px - x1) * dx + (pz - z1) * dz) / len2 : 0;
  t = clampN(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}
function isInsideHouse(idx, loc) {
  const door = HOUSE_DOORS[idx];
  if (!door) return false;
  // 判定は扉セルの中央平面で行う。旧基準 (扉カラムから 0.5 内側) では、
  // 扉の内側に張り付いた住民が「外側」と誤判定され、ドア開閉も退出の
  // 回廊も働かなかった (navtest 実測 2026-12-30 朝の退出詰まり)
  return (loc.z - (door.z + 0.5)) * door.insideDir > 0 && Math.abs(loc.x - (door.x + 0.5)) <= 3.5;
}
function doorFrontOf(idx) {
  const door = HOUSE_DOORS[idx];
  if (!door) return null;
  return { x: door.x + 0.5, z: door.z - door.insideDir * 1.5 }; // 扉の外側 1.5 マス (扉前の帯)
}

// 判断 (brain.intent) を具体的な行き先座標へ解決する。夜 (home フェーズ) は
// 意図によらず帰宅が優先 (従来の生活グループと同じ整理)
function steerDestination(brain, phase, homes) {
  const home = homes[brain.name];
  const idx = home && Number.isInteger(home.post) ? home.post : RESIDENTS.findIndex((r) => r.name === brain.name);
  const inside = (home && home.inside) || RESIDENT_INTERIORS[idx] || { x: 0, z: 0 };
  const front = doorFrontOf(idx);
  const dest = brain.intent ? brain.intent.dest : null;
  const base = { idx, action: brain.intent ? brain.intent.action : "", reason: brain.intent ? brain.intent.reason : "" };
  if (phase === "home" || dest === "home") return { ...base, key: "home", label: "家", x: inside.x + 0.5, z: inside.z + 0.5 };
  if (dest === "tower") return { ...base, key: "tower", label: "塔の前", x: TOWER_FRONT.x, z: TOWER_FRONT.z };
  if (dest === "plaza" || dest === "town") {
    const s = PLAZA_SPOTS[(idx >= 0 ? idx : 0) % PLAZA_SPOTS.length];
    return { ...base, key: "plaza", label: "広場", x: s.x + 0.5, z: s.z + 0.5 };
  }
  const ws = WORK_SPOTS[brain.name];
  if (ws) return { ...base, key: "work", label: "仕事場", x: ws.x + 0.5, z: ws.z + 0.5 };
  return { ...base, key: "work", label: "持ち場", x: front ? front.x : inside.x + 0.5, z: front ? front.z : inside.z + 0.5 };
}

// 現在地から目的地までの中継点列を組む (街並みの障害物への対処)
// 扉の通過は「回廊」で組む: 扉の軸上に 寄せ (3.2先) → 扉前 (1.5先) →
// 戸口の内側 (1.5内) と並べ、壁に対して垂直に抜ける。斜め進入でドア脇の
// 壁に嵌る事故 (navtest 実測 2026-12-30) への是正。到着半径は小さめ (r)
function doorCorridor(door, dir) {
  const ax = door.x + 0.5;
  const approach = { x: ax, z: door.z - door.insideDir * (door.ap || 3.2), label: "扉の寄せ", r: 0.9, corridor: true };
  const front = { x: ax, z: door.z - door.insideDir * 1.5, label: "扉前", r: 0.9, corridor: true };
  const insideP = { x: ax, z: door.z + door.insideDir * 1.5, label: "戸口の内側", r: 0.9, corridor: true };
  return dir === "in" ? [approach, front, insideP] : [insideP, front, approach];
}
function buildSteerRoute(name, from, dest) {
  const route = [];
  const door = HOUSE_DOORS[dest.idx];
  const insideNow = door ? isInsideHouse(dest.idx, from) : false;
  const finalInside = dest.key === "home";
  if (door && insideNow && !finalInside) route.push(...doorCorridor(door, "out"));
  const cur = () => (route.length ? route[route.length - 1] : from);
  // 家畜小屋の囲いを横切る場合は、東西どちらか近い側の「角2点」で回る。
  // 1点だけの迂回は、その点への斜め移動が囲いの角の柵を横切って詰まった
  // (本番実測 2026-12-30: メグが東の柵に張り付いた)。角は南の小路 (z=19.2)
  // と北の外側 (z=12.0) に置き、進行方向の順に並べる
  {
    const c = cur();
    const startInPen = c.x > PEN_RECT.x1 && c.x < PEN_RECT.x2 && c.z > PEN_RECT.z1 && c.z < PEN_RECT.z2;
    if (!startInPen && segCrossesRect(c.x, c.z, dest.x, dest.z, PEN_RECT)) {
      const mkSide = (x) => [{ x, z: 19.2, label: "家畜小屋の脇" }, { x, z: 12.0, label: "家畜小屋の脇" }];
      const order = (pts) => (c.z >= dest.z ? pts : [pts[1], pts[0]]); // 南→北なら小路側が先、北→南なら北側が先
      const pathLen = (pts) => { let L = 0, px = c.x, pz = c.z; for (const p of pts) { L += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; } return L + Math.hypot(dest.x - px, dest.z - pz); };
      const wPts = order(mkSide(-17.5)), ePts = order(mkSide(-4.5));
      route.push(...(pathLen(wPts) <= pathLen(ePts) ? wPts : ePts));
    }
  }
  // 農地 (アオイの仕事場) は柵の無い南の入口から入る
  if (name === "アオイ" && dest.key === "work" && cur().z < 3.5) {
    route.push({ x: -11.5, z: 4.5, label: "農地の入口" });
  }
  // 塔へは水門 (x38/42 の壁) の北を回ってから入口前へ
  if (dest.key === "tower" && from.x < 38) {
    route.push({ x: 40.5, z: 4.5, label: "水門の北" });
    route.push({ x: 43.5, z: 5.0, label: "塔の北西" });
  }
  // 広場の井戸 (中心 8.5,8.5) を横切る場合は広場の縁を通る
  if (dest.key === "plaza") {
    const c = cur();
    if (segDistToPoint(c.x, c.z, dest.x, dest.z, 8.5, 8.5) < 2.6) {
      route.push({ x: 8.5, z: c.z < 8.5 ? 2.0 : 15.0, label: "広場の縁" });
    }
  }
  if (finalInside && door) {
    // 家へ入る場合も回廊で垂直に抜ける (室内にいる扱いでも、目的地から
    // 離れていれば回廊の内側点から組み直す)
    const dFinal = Math.hypot(from.x - dest.x, from.z - dest.z);
    if (!insideNow) route.push(...doorCorridor(door, "in"));
    if (!insideNow || dFinal > 2.0) route.push({ x: dest.x, z: dest.z, label: dest.label });
    if (!route.length) route.push({ x: dest.x, z: dest.z, label: dest.label });
  } else {
    route.push({ x: dest.x, z: dest.z, label: dest.label });
  }
  return route;
}

// ---------- 扉の開閉 (自分の家の扉だけを扱う) ----------
function findDoorBlock(dim, door) {
  let fallback = null;
  for (let y = 63; y <= 67; y++) {
    const t = getBlockTypeSafe(dim, { x: door.x, y, z: door.z });
    if (!t || !t.includes("door") || t.includes("trapdoor")) continue;
    const pos = { x: door.x, y, z: door.z };
    if (!fallback) fallback = pos;
    try {
      const b = dim.getBlock(pos);
      if (b && b.permutation && b.permutation.getState("upper_block_bit") === false) return pos; // 下半分が正
    } catch (e) { /* 状態が取れなければ最下の扉ブロックで代用 */ }
  }
  return fallback;
}
function setDoorOpen(dim, trip, open) {
  if (trip.doorOpen === open) return;
  if (!trip.doorPos) trip.doorPos = findDoorBlock(dim, HOUSE_DOORS[trip.dest.idx]);
  if (!trip.doorPos) return;
  try {
    // 扉は上下2ブロックで1組。下半分だけ open_bit を書き換える旧方式では
    // 上半分のパネルが閉じたまま残り、通路を塞いだ (2026-12-30 夜に本番の
    // 入室と検証環境の退室の両方で実測: 下 open_bit=true でも扉前で足踏み)。
    // 両半分に必ず書く
    let any = false, changed = false;
    for (const dy of [0, 1, -1]) {
      const pos = { x: trip.doorPos.x, y: trip.doorPos.y + dy, z: trip.doorPos.z };
      const t = getBlockTypeSafe(dim, pos);
      if (!t || !t.includes("door") || t.includes("trapdoor")) continue;
      const b = dim.getBlock(pos);
      if (!b || !b.permutation) continue;
      any = true;
      if (b.permutation.getState("open_bit") !== open) {
        b.setPermutation(b.permutation.withState("open_bit", open));
        changed = true;
      }
    }
    if (!any) { trip.doorPos = null; return; }
    trip.doorOpen = open;
    if (changed) console.log(`[autocity][steer][door] ${trip.name} の扉を${open ? "開け" : "閉め"}ました (上下両半分, ${trip.doorPos.x},${trip.doorPos.z})`);
  } catch (e) { trip.doorPos = null; /* 次回に探し直す */ }
}
function steerDoorAssist(dim, trip, pos) {
  const door = HOUSE_DOORS[trip.dest.idx];
  if (!door) return;
  const dDoor = Math.hypot(pos.x - (door.x + 0.5), pos.z - (door.z + 0.5));
  if (dDoor < 2.6 && !trip.doorLogged) {
    // 切り分け用: 扉に近づいた移動ごとに1回、扉の実状態を記録する
    trip.doorLogged = true;
    const dp = findDoorBlock(dim, door);
    if (dp) {
      const stL = getBlockStatesSafe(dim, dp);
      const stU = getBlockStatesSafe(dim, { x: dp.x, y: dp.y + 1, z: dp.z });
      console.log(`[autocity][steer][door] ${trip.name} の扉 (${dp.x},${dp.y},${dp.z}) 状態: open_bit 下=${stL ? stL.open_bit : "?"} 上=${stU ? stU.open_bit : "?"} direction=${stL ? stL.direction : "?"} hinge=${stL ? stL.door_hinge_bit : "?"}`);
    } else console.log(`[autocity][steer][door] ${trip.name} の扉ブロックが範囲内に見つかりません (${door.x},${door.z})`);
  }
  if (dDoor < 2.2) {
    // 開ける条件は「今いる側と、最終目的地か現在の中継点のどちらかの側が
    // 違う」こと。中継点だけと比べる旧方式は迂回中継点が同じ側だと開かず、
    // 最終目的地だけと比べる方式は回廊の向きとずれる場合があるため併用する
    const residentInside = isInsideHouse(trip.dest.idx, pos);
    const finalInside = trip.dest.key === "home";
    const wp = trip.route[0];
    const wpInside = wp ? ((wp.z - (door.z + 0.5)) * door.insideDir > 0) : residentInside;
    if (residentInside !== finalInside || wpInside !== residentInside) {
      if (!trip.doorPos) {
        trip.doorPos = findDoorBlock(dim, door);
        if (!trip.doorPos && !trip.doorWarned) {
          trip.doorWarned = true;
          console.log(`[autocity][steer][door] ${trip.name} の家の扉ブロックが見つかりません (${door.x},${door.z})`);
        }
      }
      setDoorOpen(dim, trip, true);
    }
  } else if (dDoor > 3.0) {
    setDoorOpen(dim, trip, false);
  }
}

// ---------- 速度操舵 (exp3 で実証した方式) ----------
function setSteerVelocity(e, v) {
  try { e.setVelocity(v); return; } catch (err) { /* fall through */ }
  try {
    const c = e.getVelocity();
    e.applyImpulse({ x: v.x - c.x, y: v.y - c.y, z: v.z - c.z });
  } catch (err) { /* チャンク外など。次の tick で再試行 */ }
}

function steerDeadline(from, route) {
  let total = 0, px = from.x, pz = from.z;
  for (const w of route) { total += Math.hypot(w.x - px, w.z - pz); px = w.x; pz = w.z; }
  return Date.now() + Math.min(300000, 45000 + total * 2500);
}

function restoreLifeGroup(e, name) {
  const brain = getBrain(e);
  if (!brain) return;
  // グループを戻す前に配置の安全を確かめる (操舵の到着・起床など、移動の
  // 終わりに壁へ押し込まれた姿勢のまま適用されると窒息しうるため。
  // 就寝中は位置の所有者が就寝側なので対象外)
  if (!sleepStates.has(name)) {
    try { ensureResidentPositionSafe(e, name, "生活グループ再適用前の検査"); } catch (err) { /* ignore */ }
  }
  const grp = desiredGroupFor(brain, lifePhase(world.getTimeOfDay()));
  try { e.triggerEvent(GROUP_EVENTS[grp]); } catch (err) { /* ignore */ }
  appliedGroupByName.set(name, grp);
}

function startSteerTrip(e, brain, dest, sig, why) {
  // 就寝中の住民を動かすときは必ず先に起こす (横臥を付けたまま歩かせない)
  if (sleepStates.has(brain.name)) wakeResident(e, brain.name, "移動の開始");
  const route = buildSteerRoute(brain.name, e.location, dest);
  const trip = {
    name: brain.name, id: e.id, sig, dest, route,
    startedAt: Date.now(), deadline: steerDeadline(e.location, route),
    hist: [], lastHopAt: 0, hops: 0, wpHops: 0, reroutes: 0, timeouts: 0,
    doorPos: null, doorOpen: false, label: dest.label,
  };
  steerTrips.set(brain.name, trip);
  try { e.triggerEvent("autocity:start_steer"); } catch (err) { /* ignore */ }
  appliedGroupByName.set(brain.name, "steer");
  statFor(brain.name).trips++;
  if (STEER_SUBSET.includes(brain.name) && !steerExpanded) steerTotals.subsetTrips++;
  console.log(`[autocity][steer] ${brain.name} が「${dest.label}」へ出発 (判断: 「${dest.action}」理由: ${dest.reason} / 経路 ${route.length} 点 / ${why})`);
  return trip;
}

function completeSteerTrip(e, trip) {
  steerTrips.delete(trip.name);
  const secs = Math.round((Date.now() - trip.startedAt) / 1000);
  statFor(trip.name).arrivals++;
  if (STEER_SUBSET.includes(trip.name) && !steerExpanded) steerTotals.subsetArrivals++;
  try { const vy = e.getVelocity().y; setSteerVelocity(e, { x: 0, y: vy, z: 0 }); } catch (err) { /* ignore */ }
  steerSettled.set(trip.name, { sig: trip.sig, at: Date.now(), failed: false });
  console.log(`[autocity][steer] ${trip.name} が「${trip.label}」へ到着 (${secs} 秒 / ホップ ${trip.hops} / 経路再構成 ${trip.reroutes})`);
  // 夜に家へ着いたら、そのままベッドに入る (スクリプト就寝。本体は操舵節の後)
  const forcedSleep = pendingSleepForced.has(trip.name);
  if (trip.dest.key === "home" && (forcedSleep || isNightForSleep(world.getTimeOfDay()))) {
    pendingSleepForced.delete(trip.name);
    if (tryEnterSleep(e, trip.name, trip.dest.idx, forcedSleep)) { maybeExpandSteerRollout(); return; }
  }
  restoreLifeGroup(e, trip.name);
  maybeExpandSteerRollout();
}

function giveUpSteerTrip(e, trip, why) {
  steerTrips.delete(trip.name);
  statFor(trip.name).steerFails++;
  try { const vy = e.getVelocity().y; setSteerVelocity(e, { x: 0, y: vy, z: 0 }); } catch (err) { /* ignore */ }
  restoreLifeGroup(e, trip.name);
  steerSettled.set(trip.name, { sig: trip.sig, at: Date.now(), failed: true });
  console.log(`[autocity][steer][giveup] ${trip.name} の「${trip.label}」への移動を諦めました (${why})。従来の見守り (静止検出→救済) に委ねます`);
}

function rerouteSteerTrip(e, trip, pos) {
  trip.reroutes++;
  if (trip.reroutes > 3) { giveUpSteerTrip(e, trip, "経路の組み直しが上限に達した"); return; }
  const wp = trip.route[0];
  if (wp && wp.corridor) {
    // 回廊 (扉の通過) で詰まったら横へ逃がさず、現在地から経路全体を
    // 組み直す (寄せの点から入り方をやり直すのが正しい立て直し)
    trip.route = buildSteerRoute(trip.name, pos, trip.dest);
    trip.wpHops = 0;
    trip.hist = [];
    trip.deadline += 30000;
    statFor(trip.name).repaths++;
    console.log(`[autocity][steer][reroute] ${trip.name} の経路を組み直しました (${trip.reroutes} 回目: 扉の回廊から組み直し)`);
    return;
  }
  const dx = wp.x - pos.x, dz = wp.z - pos.z;
  const d = Math.hypot(dx, dz) || 1;
  const side = trip.reroutes % 2 === 1 ? 1 : -1; // 1回目は左、2回目は右、と交互に逃がす
  const detour = {
    x: pos.x + (-dz / d) * side * 3.5 + (dx / d) * 1.5,
    z: pos.z + (dx / d) * side * 3.5 + (dz / d) * 1.5,
    label: "迂回",
  };
  trip.route.unshift(detour);
  trip.wpHops = 0;
  trip.hist = [];
  trip.deadline += 30000;
  statFor(trip.name).repaths++;
  console.log(`[autocity][steer][reroute] ${trip.name} の経路を組み直しました (${trip.reroutes} 回目: ${side > 0 ? "左" : "右"}へ迂回)`);
}

// ---------- 段階導入 ----------
function steerMode() {
  let forced = null;
  try { forced = world.getDynamicProperty(STEER_ROLLOUT_KEY); } catch (e) { /* ignore */ }
  if (forced === "off" || forced === "subset" || forced === "all") return forced;
  return steerExpanded ? "all" : "subset";
}
function maybeExpandSteerRollout() {
  if (steerExpanded) return;
  let forced = null;
  try { forced = world.getDynamicProperty(STEER_ROLLOUT_KEY); } catch (e) { /* ignore */ }
  if (forced) return; // 明示指定があるときは自動拡大しない
  if (Date.now() - steerBootAt < 900000) return; // 起動から15分は様子を見る
  const t = steerTotals.subsetTrips, a = steerTotals.subsetArrivals;
  if (t >= 6 && a / t >= 0.7) {
    steerExpanded = true;
    console.log(`[autocity][steer] 段階導入: 少数住民の操舵が ${a}/${t} 到達 (到達率 ${Math.round((a / t) * 100)}%) のため、全住民へ拡大しました`);
  }
}

// ---------- 判断 → 出発の管理 (10秒ごと。意図評価と同じ周期) ----------
function steerManagerTick() {
  if (setupEvacuationActive) return; // setup 退避中は新規の出発を立てない
  if (!world.getDynamicProperty(CITY_BUILT_KEY)) return;
  const mode = steerMode();
  if (mode === "off") return;
  const dim = world.getDimension("overworld");
  const residents = dim.getEntities({ type: "autocity:resident" });
  if (!residents.length) return;
  const homes = ensureHomes(residents);
  const tod = world.getTimeOfDay();
  const phase = lifePhase(tod);
  for (const e of residents) {
    const brain = getBrain(e);
    if (!brain) continue;
    if (sleepStates.has(brain.name)) continue; // 就寝中は起こさない (起床は sleepTick 側が担う)
    if (mode === "subset" && !STEER_SUBSET.includes(brain.name)) continue;
    // 水中にいる住民は、判断の行き先へ歩いて戻す (広場の井戸に落ちたまま
    // 放置すると溺れて頭脳が初期化される事故が navtest で起きたため)
    if (!steerTrips.has(brain.name)) {
      const bodyBlock = getBlockTypeSafe(dim, { x: Math.floor(e.location.x), y: Math.floor(e.location.y + 0.5), z: Math.floor(e.location.z) });
      if (bodyBlock === "minecraft:water") {
        const destW = steerDestination(brain, phase, homes);
        startSteerTrip(e, brain, destW, `${destW.key}:${destW.x.toFixed(1)},${destW.z.toFixed(1)}`, "水の中にいたため陸へ戻る");
        continue;
      }
    }
    const dest = steerDestination(brain, phase, homes);
    const sig = `${dest.key}:${dest.x.toFixed(1)},${dest.z.toFixed(1)}`;
    const trip = steerTrips.get(brain.name);
    if (trip) {
      if (trip.sig !== sig) startSteerTrip(e, brain, dest, sig, "意図が変わったため経路を作り直し");
      continue;
    }
    const d = Math.hypot(e.location.x - dest.x, e.location.z - dest.z);
    if (d <= STEER_ARRIVE_FINAL) { // 既に目的地にいる
      // 夜に家にいる住民は、その場からベッドに入る (歩行済みの扱い)
      if (dest.key === "home" && (pendingSleepForced.has(brain.name) || isNightForSleep(tod))) {
        const forcedSleep = pendingSleepForced.has(brain.name);
        pendingSleepForced.delete(brain.name);
        tryEnterSleep(e, brain.name, dest.idx, forcedSleep);
      }
      steerSettled.set(brain.name, { sig, at: Date.now(), failed: false });
      continue;
    }
    const settled = steerSettled.get(brain.name);
    if (settled && settled.sig === sig) {
      if (settled.failed) { if (Date.now() - settled.at < STEER_FAILED_BACKOFF_MS) continue; }
      else if (d <= STEER_DRIFT_RADIUS || Date.now() - settled.at < STEER_SETTLE_COOLDOWN_MS) continue; // 到着後の散歩の範囲は邪魔しない
      startSteerTrip(e, brain, dest, sig, "持ち場から離れたため復帰");
      continue;
    }
    startSteerTrip(e, brain, dest, sig, "判断による出発");
  }
}
system.runInterval(() => { try { steerManagerTick(); } catch (e) { console.log(`[autocity][steer] 管理 tick に失敗: ${e}`); } }, 200); // 10秒ごと

// ---------- 操舵の実行 (4 tick ごと。exp3 の実証周期) ----------
function steerTick() {
  if (setupEvacuationActive) return; // setup 退避中は操舵で動かさない
  if (!steerTrips.size) return;
  const dim = world.getDimension("overworld");
  const byId = new Map();
  for (const e of dim.getEntities({ type: "autocity:resident" })) byId.set(e.id, e);
  const now = Date.now();
  for (const [name, trip] of [...steerTrips]) {
    const e = byId.get(trip.id);
    if (!e) { steerTrips.delete(name); continue; } // チャンク外に出た。グループは生活側が戻し、必要なら管理 tick が立て直す
    const wp = trip.route[0];
    if (!wp) { completeSteerTrip(e, trip); continue; }
    const pos = e.location;
    steerDoorAssist(dim, trip, pos);
    const dx = wp.x - pos.x, dz = wp.z - pos.z;
    const d = Math.hypot(dx, dz);
    const arriveR = wp.r || (trip.route.length === 1 ? STEER_ARRIVE_FINAL : STEER_ARRIVE_WP);
    if (d <= arriveR) {
      trip.route.shift();
      trip.wpHops = 0;
      trip.hist = [];
      if (!trip.route.length) completeSteerTrip(e, trip);
      continue;
    }
    if (now > trip.deadline) {
      trip.timeouts++;
      if (trip.timeouts >= 2) { giveUpSteerTrip(e, trip, "制限時間を超過した"); continue; }
      trip.route = buildSteerRoute(name, pos, trip.dest);
      trip.deadline = steerDeadline(pos, trip.route);
      trip.wpHops = 0;
      trip.hist = [];
      statFor(name).repaths++;
      console.log(`[autocity][steer][reroute] ${name} が制限時間を超えたため、現在地から経路を引き直しました`);
      continue;
    }
    const profile = RESIDENTS.find((r) => r.name === name);
    const paceMax = profile && profile.pace === "brisk" ? 0.26 : profile && profile.pace === "slow" ? 0.20 : 0.23;
    const speed = clampN(d * 0.15, 0.07, paceMax);
    const vx = (dx / d) * speed, vz = (dz / d) * speed;
    // 詰まり検出と段差ホップ補助: 一定時間ほぼ動けていなければ障害物とみなす。
    // ホップは「頭の高さの前方ブロックが空気」のときだけ (1段の段差)。
    // 頭の高さまで壁がある場合は登ろうとせず、経路の組み直しに数える
    // (2段壁へのホップで壁の上に登ってしまう事故の是正: navtest 実測)
    trip.hist.push({ t: now / 1000, x: pos.x, z: pos.z });
    while (trip.hist.length && now / 1000 - trip.hist[0].t > 1.0) trip.hist.shift();
    let hop = false;
    if (trip.hist.length >= 3 && now - trip.lastHopAt > 1200) {
      const h0 = trip.hist[0];
      const stuckDist = wp.corridor ? 1.1 : 2.5; // 回廊の中継点は近いので閾値も近くする
      if (Math.hypot(pos.x - h0.x, pos.z - h0.z) < 0.12 && d > stuckDist) {
        trip.lastHopAt = now;
        const fx = Math.floor(pos.x + (dx / d) * 0.9), fz = Math.floor(pos.z + (dz / d) * 0.9), fy = Math.floor(pos.y);
        const feetB = getBlockTypeSafe(dim, { x: fx, y: fy, z: fz });
        const headB = getBlockTypeSafe(dim, { x: fx, y: fy + 1, z: fz });
        if (!trip.lastStuckLogAt || now - trip.lastStuckLogAt > 5000) {
          trip.lastStuckLogAt = now;
          console.log(`[autocity][steer][stuck] ${name} が (${pos.x.toFixed(1)},${pos.z.toFixed(1)}) で足踏み: 前方 足元=${feetB} 頭=${headB} 目標=${wp.label || trip.label}`);
        }
        if (headB === "minecraft:air") { hop = true; trip.hops++; }
        trip.wpHops++;
        if (trip.wpHops >= 3) { rerouteSteerTrip(e, trip, pos); continue; }
      }
    }
    let vy = 0;
    try { vy = e.getVelocity().y; } catch (err) { /* ignore */ }
    setSteerVelocity(e, { x: vx, y: hop ? 0.45 : vy, z: vz });
    const yaw = (Math.atan2(-vx, vz) * 180) / Math.PI;
    try { e.setRotation({ x: 0, y: yaw }); } catch (err) { /* ignore */ }
  }
}
system.runInterval(() => { try { steerTick(); } catch (e) { /* 操舵は次の tick で再試行 */ } }, 4);

// ============================================================
// スクリプト就寝 (2026-12-30 本人指示「ベッドは何とかならない？
// スクリプトやプログラムで」への対応)
// ------------------------------------------------------------
// ネイティブの behavior.sleep はカスタム体では発動しない (NPC_AI_DESIGN
// §7 の実測どおり) ため、「寝る」をスクリプトとアニメーションで作る:
//  1. 夜の判断で家に着いた住民は、操舵の到着処理から tryEnterSleep へ進む
//     (既に家にいる住民は管理 tick の到着済み分岐から入る)
//  2. ベッドは homes の室内点 (ベッド脇) の周辺を走査して実物から特定し、
//     head_piece_bit で頭側セルを決める。位置と向きは実測ベースなので、
//     家ごとのベッドの向きが変わっても追従する
//  3. 横臥の見た目は RP 側: プロパティ autocity:lying (client_sync) を
//     立てると、専用コントローラーが body ボーンを -90° 回す
//     animation.autocity.sleep に切り替える (仰向け・頭は枕側)
//  4. 姿勢グループ autocity:sleep_pose で移動 0・重力オフにし、原点を
//     ベッド上面 (足側セル中心+頭方向へ 0.15、上面+背の厚み分) に置く。
//     sleepTick (1秒ごと) が位置と向きを保持し直し、頭の上に Zzz
//     (minecraft:villager_sleeping) を出す
//  5. 朝 (tod が就寝帯を抜ける) に sleepTick が起こす: プロパティを戻し、
//     生活グループへ復帰させる。以後の行動は通常の判断と操舵に戻る
// 検証用: /scriptevent autocity:sleep_now [名前] (時刻によらず就寝。
// 家の外の住民は操舵で帰宅してから寝る) / autocity:wake_now [名前]
// ============================================================
const SLEEP_Y_OFFSET = 0.78; // ベッドブロック上面 (0.5625) + 背の厚み (約0.22)。原点=足元ピボット
let lyingPropertyBroken = false; // autocity:lying が使えない個体/環境では就寝を無効化する (失敗ログの連投防止)
function isNightForSleep(tod) { return tod >= 12000 && tod < 22500; } // 就寝帯 (日没〜未明)。生活フェーズの sleep 意図とほぼ一致

function scanBedCells(dim, inside) {
  const cells = [];
  for (let x = inside.x - 3; x <= inside.x + 3; x++)
    for (let z = inside.z - 3; z <= inside.z + 3; z++)
      for (let y = 63; y <= 67; y++) { // y は 2026-12-31 に 64..66 から拡張 (床高のばらつきへの保険)
        const t = getBlockTypeSafe(dim, { x, y, z });
        if (t && t.indexOf("bed") >= 0 && t !== "minecraft:bedrock") cells.push({ x, y, z });
      }
  return cells;
}
// ベッドの direction 状態 -> 足側→頭側のベクトル (0=南(+z), 1=西(-x), 2=北(-z), 3=東(+x))。
// 裏付けは direction=0 (生成時の既定) の実測: setblock 位置が頭側、足側は頭の -z。
const BED_DIR_VECTORS = [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 1, z: 0 }];
function findHomeBed(dim, idx, inside) {
  const cells = scanBedCells(dim, inside);
  if (cells.length === 1) {
    // 片割れフォールバック: 頭側セルだけが見つかった場合、direction から足側を
    // 復元する。足側セルが空気のときだけ採用する (家具等で埋まっている場合は
    // repairHouseBeds の領分なので、ここでは無理に寝かせない)。
    const c = cells[0];
    const st = getBlockStatesSafe(dim, c);
    if (st && st.head_piece_bit === true && typeof st.direction === "number") {
      const v = BED_DIR_VECTORS[st.direction & 3];
      const footCell = { x: c.x - v.x, y: c.y, z: c.z - v.z };
      if (getBlockTypeSafe(dim, footCell) === "minecraft:air") {
        console.log(`[autocity][sleep] ベッドの足側セルが走査で見つからなかったため direction から復元しました (頭 ${c.x},${c.z} / 足 ${footCell.x},${footCell.z})`);
        return bedPose(footCell, c);
      }
    }
    return null;
  }
  if (cells.length !== 2) return null; // ベッドは2セルちょうど。曖昧な場合は安全側に倒して諦める
  let head = null, foot = null;
  for (const c of cells) {
    const st = getBlockStatesSafe(dim, c);
    if (st && st.head_piece_bit === true) head = c;
    else if (st && st.head_piece_bit === false) foot = c;
  }
  if (!head || !foot) { // 状態が取れない場合は、扉から遠い側を頭とする
    const door = HOUSE_DOORS[idx] || { x: inside.x, z: inside.z };
    const byDist = cells.slice().sort((a, b) => (Math.hypot(b.x - door.x, b.z - door.z) - Math.hypot(a.x - door.x, a.z - door.z)));
    head = byDist[0]; foot = byDist[1];
  }
  return bedPose(foot, head);
}
function bedPose(foot, head) {
  const dx = head.x - foot.x, dz = head.z - foot.z;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len; // 足側→頭側の単位ベクトル
  return {
    foot, head,
    // 横臥の原点: 足側セル中心から頭方向へ少し入れ、上面に背の厚み分を足す
    pos: { x: foot.x + 0.5 + ux * 0.15, y: foot.y + SLEEP_Y_OFFSET, z: foot.z + 0.5 + uz * 0.15 },
    // 横臥アニメーションは頭をローカル +Z へ倒すため、+Z が頭方向を向くヨーにする
    yaw: (Math.atan2(ux, -uz) * 180) / Math.PI,
    headPos: { x: foot.x + 0.5 + ux * 1.65, y: foot.y + 1.0, z: foot.z + 0.5 + uz * 1.65 },
  };
}

function tryEnterSleep(e, name, idx, forced) {
  if (lyingPropertyBroken) return false;
  // 横臥は「夜・自宅のベッドの上」だけ。呼び出し側の時刻条件が将来崩れても、
  // 昼間に寝かせないための本体側の歯止め (検証用の forced は除く)
  if (!forced && !isNightForSleep(world.getTimeOfDay())) return false;
  const inside = RESIDENT_INTERIORS[idx];
  if (!inside) return false;
  const dim = world.getDimension("overworld");
  const bed = findHomeBed(dim, idx, inside);
  if (!bed) {
    const last = sleepFailLogAt.get(name) || 0;
    if (Date.now() - last > 300000) { // 失敗ログは5分に1回まで
      sleepFailLogAt.set(name, Date.now());
      const foundCells = scanBedCells(dim, inside).length;
      console.log(`[autocity][sleep] ${name} の家のベッドが特定できず、立ったまま休みます (室内点 ${inside.x},${inside.z} 周辺 / 走査で見つかったベッドセル ${foundCells} 件)`);
    }
    return false;
  }
  // 載せる前に、横臥位置で衝突箱が壁などの固体と重ならないことを確かめる
  // (ベッドの上に載る分は足元行の判定で免除される。重なりがある・
  // 判定できないときは載せず、立ったまま休む側に倒す)
  const sleepHazard = residentAabbHazard(dim, bed.pos);
  if (sleepHazard !== false) {
    const last = sleepFailLogAt.get(name) || 0;
    if (Date.now() - last > 300000) { // 失敗ログは5分に1回まで
      sleepFailLogAt.set(name, Date.now());
      if (sleepHazard) console.log(`[autocity][sleep] ${name} のベッドの上に障害物 (${sleepHazard.type} @ ${sleepHazard.x},${sleepHazard.y},${sleepHazard.z}) があるため、今夜は立ったまま休みます`);
      else console.log(`[autocity][sleep] ${name} のベッド周辺が読み込めないため、今夜は立ったまま休みます`);
    }
    return false;
  }
  try { e.setProperty("autocity:lying", true); }
  catch (err) {
    lyingPropertyBroken = true; // この起動中は就寝を無効化する (10秒ごとの再試行とログ連投を防ぐ)
    console.log(`[autocity][sleep] 就寝プロパティ autocity:lying が使えないため、この起動ではスクリプト就寝を無効化します: ${err}`);
    return false;
  }
  try { e.triggerEvent("autocity:start_sleep_pose"); } catch (err) { /* ignore */ }
  appliedGroupByName.set(name, "sleep_pose");
  try { setSteerVelocity(e, { x: 0, y: 0, z: 0 }); } catch (err) { /* ignore */ }
  try { e.teleport(bed.pos, { rotation: { x: 0, y: bed.yaw } }); }
  catch (err) { console.log(`[autocity][sleep] ${name} をベッドへ載せるのに失敗: ${err}`); }
  sleepStates.set(name, { id: e.id, pos: bed.pos, yaw: bed.yaw, headPos: bed.headPos, forced: !!forced, since: Date.now(), corrections: 0 });
  console.log(`[autocity][sleep] ${name} がベッドで寝ました (ベッド足側 ${bed.foot.x},${bed.foot.z} / 頭側 ${bed.head.x},${bed.head.z} / 向き ${Math.round(bed.yaw)}°)`);
  return true;
}

function wakeResident(e, name, why) {
  const st = sleepStates.get(name);
  sleepStates.delete(name);
  pendingSleepForced.delete(name);
  try { e.setProperty("autocity:lying", false); } catch (err) { /* ignore */ }
  restoreLifeGroup(e, name);
  const mins = st ? Math.max(0, Math.round((Date.now() - st.since) / 60000)) : 0;
  console.log(`[autocity][sleep] ${name} が起きました (${why} / 就寝 ${mins} 分 / 位置の固定し直し ${st ? st.corrections : 0} 回)`);
}

// ---------- 家のベッド欠けの自己修復 (起動ごと) ----------
// 【2026-12-31 実測で確定した欠陥】家3 (シオリ) では生成時に本棚
// (7,65,-13) がベッドの足側セルを上書きし、その後、対を失った頭側セルも
// 消えて、ベッドが丸ごと無くなっていた (本番コピーのプローブ実測:
// 家3だけベッドセル 0 件、頭側 (7,65,-12) は air、足側は bookshelf。
// 他7軒は頭/足の2セルが揃っている)。findHomeBed は「2セルちょうど」を
// 要求するため特定できず、シオリだけが立ったまま休んでいた
// (本番ログ 2026-12-30 22:18 / 22:23、室内点 8,-12)。
// 生成側 (gen_houses.py / setup.mcfunction) の本棚は除去済みだが、生成済みの
// ワールドには欠けが残るため、起動ごとに「ベッドが特定できない家」だけを
// 対象に、頭側セルがベッドか空気のとき (想定外の固体ブロックは壊さない)
// setblock でベッドを置き直す (冪等・findHomeBed の読み戻し検証つき)。
const BED_HEAD_SPOTS = [ // 家1..8 のベッド頭側セル (生成時の setblock 位置)。足側は頭の -z
  { x: -13, y: 65, z: -12 }, { x: -3, y: 65, z: -12 }, { x: 7, y: 65, z: -12 }, { x: 17, y: 65, z: -12 },
  { x: -13, y: 65, z: 22 }, { x: -3, y: 65, z: 22 }, { x: 7, y: 65, z: 22 }, { x: 17, y: 65, z: 22 },
];
function repairHouseBeds(tag) {
  const dim = world.getDimension("overworld");
  const note = (msg) => console.log(`[autocity][bed:repair:${tag}] ${msg}`);
  const isBed = (t) => !!t && t.indexOf("bed") >= 0 && t !== "minecraft:bedrock";
  for (let idx = 0; idx < BED_HEAD_SPOTS.length; idx++) {
    const inside = RESIDENT_INTERIORS[idx];
    if (findHomeBed(dim, idx, inside)) continue; // 特定できる家は健全。そのまま触らない
    const head = BED_HEAD_SPOTS[idx];
    const foot = { x: head.x, y: head.y, z: head.z - 1 };
    const ht = getBlockTypeSafe(dim, head);
    const ft = getBlockTypeSafe(dim, foot);
    if (ht === null || ft === null) continue; // 未読込は判定しない
    if (isBed(ht) && isBed(ft)) { note(`家${idx + 1}: 頭・足ともベッドなのに特定できません (状態の読み取り側の問題の可能性)`); continue; }
    if (!isBed(ht) && ht !== "minecraft:air") { note(`家${idx + 1}: 頭側セルが想定外のブロック (${ht}) のため修復しません`); continue; }
    try { dim.runCommand(`setblock ${head.x} ${head.y} ${head.z} bed`); } catch (e) { /* 読み戻しで判定 */ }
    if (findHomeBed(dim, idx, inside)) note(`家${idx + 1} のベッドを置き直しました (頭 ${head.x},${head.z} / 元は 頭=${ht} 足=${ft})`);
    else note(`家${idx + 1} のベッド修復に失敗: 頭=${getBlockTypeSafe(dim, head)} 足=${getBlockTypeSafe(dim, foot)}`);
  }
}

// ---------- 就寝の保持と起床 (1秒ごと) ----------
// 【2026-12-31 実測で確定した漏れ】autocity:lying はワールドに保存される
// エンティティプロパティだが、就寝状態 (sleepStates) はメモリ上だけにある。
// 就寝中にサーバーが再起動すると状態だけが消え、解除の唯一の経路である
// wakeResident が二度と呼ばれず、住民が昼間・屋外で横臥したまま残った
// (2026-12-31 06:24 の §14 配置再起動で就寝中だったダイチとリツが被害。
// 本人が 07:13 に町の草地と水門付近で横臥した姿を撮影して確定)。
// チャンク外で状態を落とす経路も同種の漏れになる。対策は下の見張り:
// 「状態が無いのに lying=true」は理由を問わず必ず解除する。
let sleepZzzOk = true;
let sleepTickCount = 0;
function sleepTick() {
  if (setupEvacuationActive) return; // setup 退避中はベッド位置へ引き戻さない (退避時に全員起こし済み)
  sleepTickCount++;
  const dim = world.getDimension("overworld");
  const byId = new Map();
  for (const e of dim.getEntities({ type: "autocity:resident" })) byId.set(e.id, e);
  const tod = world.getTimeOfDay();
  for (const [name, st] of [...sleepStates]) {
    const e = byId.get(st.id);
    if (!e) {
      // チャンク外。状態は即落とさず保持し (戻れば就寝を続ける)、長時間
      // 見つからないときだけ落とす。プロパティ側の始末は見張りが担う
      st.unseenSec = (st.unseenSec || 0) + 1;
      if (st.unseenSec >= 300) sleepStates.delete(name);
      continue;
    }
    st.unseenSec = 0;
    if (!st.forced && !isNightForSleep(tod)) { wakeResident(e, name, "朝になった"); continue; }
    const p = e.location;
    // 引き戻し先 (st.pos) は就寝に入るときに衝突箱の重なりを検証済み。
    // 就寝中に周囲のブロックが変わるのは setup 再実行だけで、その経路は
    // 先に全員を起こすため、保持側で再検証はしない
    if (Math.hypot(p.x - st.pos.x, p.z - st.pos.z) > 0.35 || Math.abs(p.y - st.pos.y) > 0.4) {
      try { e.teleport(st.pos, { rotation: { x: 0, y: st.yaw } }); st.corrections++; } catch (err) { /* ignore */ }
    } else {
      try { e.setRotation({ x: 0, y: st.yaw }); } catch (err) { /* ignore */ }
    }
    try { e.setProperty("autocity:lying", true); } catch (err) { /* ignore */ }
    if (sleepZzzOk) {
      try { dim.spawnParticle("minecraft:villager_sleeping", st.headPos); }
      catch (err) { sleepZzzOk = false; console.log(`[autocity][sleep] Zzz パーティクル (minecraft:villager_sleeping) は使えませんでした: ${err}`); }
    }
  }
  // 見張りは5秒ごと。就寝保持の本体と周期を分け、読み取りの頻度を抑える
  if (sleepTickCount % 5 === 0) lyingWatchdog(dim);
}

// ---------- 横臥の見張り ----------
// 就寝状態 (sleepStates) が無い住民に autocity:lying=true が残っていたら、
// 理由を問わず解除する。再起動・チャンク外・手動起床の取りこぼしなど、
// 「状態が消えてプロパティだけ残る」あらゆる経路の受け皿。
// prop-test の実施中 (3秒だけ既存個体に true を立てる) は対象外にする。
function lyingWatchdog(dim) {
  if (lyingPropertyBroken) return;
  if (typeof propTestStage === "number" && propTestStage < 2) return;
  for (const e of dim.getEntities({ type: "autocity:resident" })) {
    const brain = getBrain(e);
    if (!brain) continue;
    if (sleepStates.has(brain.name)) continue; // 就寝中は sleepTick 側が所有する
    let lying = null;
    try { lying = e.getProperty("autocity:lying"); } catch (err) { continue; }
    if (lying !== true) continue;
    try { e.setProperty("autocity:lying", false); } catch (err) { /* ignore */ }
    restoreLifeGroup(e, brain.name); // sleep_pose グループも確実に外す
    const p = e.location;
    console.log(`[autocity][sleep][watchdog] ${brain.name} の横臥が就寝状態なしで残っていたため解除しました (位置 ${Math.floor(p.x)},${Math.floor(p.y)},${Math.floor(p.z)} / tod=${world.getTimeOfDay()})`);
  }
}
system.runInterval(() => { try { sleepTick(); } catch (e) { /* 就寝の保持は次の tick で再試行 */ } }, 20); // 1秒ごと

// ---------- 検証用 scriptevent のハンドラ ----------
function handleSleepNowScriptevent(message) {
  const dim = world.getDimension("overworld");
  const residents = dim.getEntities({ type: "autocity:resident" });
  const homes = ensureHomes(residents);
  const target = (message || "").trim();
  let acted = 0;
  for (const e of residents) {
    const brain = getBrain(e);
    if (!brain) continue;
    if (target && brain.name !== target) continue;
    if (sleepStates.has(brain.name)) continue;
    const home = homes[brain.name];
    const idx = home && Number.isInteger(home.post) ? home.post : RESIDENTS.findIndex((r) => r.name === brain.name);
    if (idx < 0) continue;
    if (isInsideHouse(idx, e.location)) {
      if (tryEnterSleep(e, brain.name, idx, true)) acted++;
    } else {
      // 家の外にいる住民は、操舵で帰宅させてから寝かせる (到着処理が予約を見る)
      pendingSleepForced.add(brain.name);
      if (!steerTrips.has(brain.name)) {
        const dest = steerDestination(brain, "home", homes);
        startSteerTrip(e, brain, dest, `${dest.key}:${dest.x.toFixed(1)},${dest.z.toFixed(1)}`, "就寝の検証のため帰宅");
      }
      acted++;
    }
  }
  console.log(`[autocity][sleep] sleep_now: ${acted} 人に就寝を指示しました (対象: ${target || "全員"})`);
}
function handleWakeNowScriptevent(message) {
  const target = (message || "").trim();
  const dim = world.getDimension("overworld");
  const byName = new Map();
  for (const e of dim.getEntities({ type: "autocity:resident" })) { const b = getBrain(e); if (b) byName.set(b.name, e); }
  for (const [name] of [...sleepStates]) {
    if (target && name !== target) continue;
    const e = byName.get(name);
    if (e) wakeResident(e, name, "手動の起床指示");
    else sleepStates.delete(name);
  }
  if (target) pendingSleepForced.delete(target); else pendingSleepForced.clear();
  console.log(`[autocity][sleep] wake_now: 起床処理をしました (対象: ${target || "全員"})`);
}

// ---------- 一度だけの切り分け (BP 1.0.5〜): autocity:lying の効き方。
// 実測の経緯: 置き場所が誤り (minecraft:entity 直下) の間はスキーマ警告と
// "does not exist" で全滅。description 内へ移すと例外は消えたが、同 tick の
// 読み戻しでは false のままだったため、遅延読み戻しで確定させる。
// あわせて既存個体 (プロパティ追加前からいる住民) でも効くかを確認する ----------
let propTestStage = 0; // 0=未実施 1=設定済み・読み戻し待ち 2=完了
let propTestAt = 0;
let propTestFreshId = null;
let propTestOldId = null;
system.runInterval(() => {
  try {
    if (propTestStage === 2) return;
    const dim = world.getDimension("overworld");
    if (propTestStage === 0) {
      if (world.getDynamicProperty("autocity:prop_test_109")) { propTestStage = 2; return; }
      if (!world.getDynamicProperty(CITY_BUILT_KEY)) return;
      let fresh;
      try { fresh = dim.spawnEntity("autocity:resident", { x: 8.5, y: 65, z: 17.5 }); }
      catch (err) { return; } // チャンク未読込の間は次の tick で再試行する (完了印は成功後にだけ付ける)
      world.setDynamicProperty("autocity:prop_test_109", true);
      propTestFreshId = fresh.id;
      fresh.setProperty("autocity:lying", true);
      for (const e of dim.getEntities({ type: "autocity:resident" })) {
        if (e.id === propTestFreshId) continue;
        const b = getBrain(e);
        if (!b) continue;
        propTestOldId = e.id;
        e.setProperty("autocity:lying", true);
        console.log(`[autocity][prop-test] 既存個体 (${b.name}) にも autocity:lying=true を設定`);
        break;
      }
      propTestAt = Date.now();
      propTestStage = 1;
      console.log("[autocity][prop-test] テスト個体をスポーンし autocity:lying=true を設定 (読み戻しは3秒後)");
      return;
    }
    if (Date.now() - propTestAt < 3000) return;
    propTestStage = 2;
    for (const e of dim.getEntities({ type: "autocity:resident" })) {
      if (e.id === propTestFreshId) {
        console.log(`[autocity][prop-test] 新規個体の3秒後の読み戻し: value=${String(e.getProperty("autocity:lying"))}`);
        e.remove();
      } else if (e.id === propTestOldId) {
        console.log(`[autocity][prop-test] 既存個体の3秒後の読み戻し: value=${String(e.getProperty("autocity:lying"))} (false へ戻します)`);
        e.setProperty("autocity:lying", false);
      }
    }
  } catch (err) { console.log(`[autocity][prop-test] 実施に失敗: ${String(err).slice(0, 120)}`); propTestStage = 2; }
}, 20);

// ============================================================
// アドベンチャーモード対応: ブロック設置ができないため、設置で解く
// 仕組みは「材料を手に持って対象に触れる (または近づく) と、
// スクリプトが材料を消費して代わりに設置する」形に置き換える。
// 判定は従来どおりブロックの状態で読むので、既存の判定側は無変更。
// ============================================================
const SCRIPTED_PLACE_ACTIONS = [];
for (const s of CRACK_REPAIR_SPOTS) SCRIPTED_PLACE_ACTIONS.push({ pos: s, kind: "item", label: "亀裂の補修", accept: (id) => (id === s.type ? s.type : null) });
for (const s of SEAL_SPOTS) SCRIPTED_PLACE_ACTIONS.push({ pos: s, kind: "item", label: "封印の再設置", accept: (id) => (id === "minecraft:obsidian" ? "minecraft:obsidian" : null) });
const GROOVE_BLOCKS = ["minecraft:stone", "minecraft:stone_bricks", "minecraft:cobblestone", "minecraft:mossy_cobblestone", "minecraft:oak_planks", "minecraft:spruce_planks", "minecraft:birch_planks", "minecraft:dirt", "minecraft:sandstone", "minecraft:bricks", "minecraft:andesite", "minecraft:diorite", "minecraft:granite", "minecraft:deepslate_bricks", "minecraft:polished_deepslate"];
for (const s of GROOVE_SPOTS) SCRIPTED_PLACE_ACTIONS.push({ pos: s, kind: "item", label: "乾いた水路の継ぎ目", accept: (id) => (GROOVE_BLOCKS.includes(id) ? id : null) });
for (const s of SKYLIGHT_SPOTS) SCRIPTED_PLACE_ACTIONS.push({ pos: s, kind: "item", label: "天窓の覆い", accept: (id) => (SKYLIGHT_COVERS.includes(id) ? id : null) });
for (const t of SEEDBED_TRENCHES) {
  if (t.key === "C") continue; // C は乾いたままが正解なので設置対象にしない
  SCRIPTED_PLACE_ACTIONS.push({ pos: t.pos, kind: "bucket_fill", label: `苗床の給水溝${t.key}`, accept: (id) => (id === "minecraft:water_bucket" ? "minecraft:water" : null) });
}
SCRIPTED_PLACE_ACTIONS.push({ pos: PUZZLE2_DOWNSTREAM, kind: "bucket_fill", label: "仕分け樽の下流側", accept: (id) => (id === "minecraft:water_bucket" ? "minecraft:water" : null) });
for (const p of [PUZZLE2_BOSS_SIDE, PUZZLE2_DOWNSTREAM]) SCRIPTED_PLACE_ACTIONS.push({ pos: p, kind: "bucket_scoop", label: "水の汲み取り", accept: (id) => (id === "minecraft:bucket" ? "minecraft:air" : null) });

function consumeMainHand(player, kind) {
  try {
    const inv = player.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return false;
    const slot = player.selectedSlotIndex;
    const item = inv.container.getItem(slot);
    if (!item) return false;
    if (kind === "bucket_fill") { inv.container.setItem(slot, new ItemStack("minecraft:bucket", 1)); return true; }
    if (kind === "bucket_scoop") { inv.container.setItem(slot, new ItemStack("minecraft:water_bucket", 1)); return true; }
    if (item.amount > 1) inv.container.setItem(slot, new ItemStack(item.typeId, item.amount - 1));
    else inv.container.setItem(slot, undefined);
    return true;
  } catch (e) { return false; }
}

function tryScriptedPlace(player, action, blockType) {
  const dim = world.getDimension("overworld");
  const cur = getBlockTypeSafe(dim, action.pos);
  if (action.kind === "bucket_scoop") { if (cur !== "minecraft:water") return false; }
  else if (cur !== "minecraft:air") return false; // 設置済み or 未読込
  setBlockSafe(dim, action.pos, blockType);
  if (getBlockTypeSafe(dim, action.pos) !== blockType) return false; // 設置できたか裏を取る
  if (!consumeMainHand(player, action.kind)) return false;
  try { player.sendMessage(`§a[代行設置] ${action.label}: 材料を使って、代わりに設置しました。`); } catch (e) { /* ignore */ }
  console.log(`[autocity][adventure] 代行設置: ${player.name} / ${action.label} -> ${blockType} @ (${action.pos.x},${action.pos.y},${action.pos.z})`);
  return true;
}

// 触れたブロックそのもの、または隣接マスが設置対象なら発動する
try {
  world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
    const player = ev.player;
    const bp = ev.block && ev.block.location;
    if (!player || !bp) return;
    const hand = mainHandItem(player);
    if (!hand) return;
    for (const a of SCRIPTED_PLACE_ACTIONS) {
      if (Math.abs(a.pos.x - bp.x) <= 1 && Math.abs(a.pos.y - bp.y) <= 1 && Math.abs(a.pos.z - bp.z) <= 1) {
        const bt = a.accept(hand);
        if (bt) { tryScriptedPlace(player, a, bt); return; }
      }
    }
  });
  console.log("[autocity][adventure] playerInteractWithBlock を購読しました (材料を持って触れると代行設置)");
} catch (e) { console.log(`[autocity][adventure] playerInteractWithBlock は利用不可のため近接ポーリングで代替します: ${e}`); }

// 代替経路: 材料を手に持って対象のすぐそば (2.2マス) に立つと代行設置する
system.runInterval(() => {
  try {
    const dim = world.getDimension("overworld");
    for (const player of world.getAllPlayers()) {
      const hand = mainHandItem(player);
      if (!hand) continue;
      for (const a of SCRIPTED_PLACE_ACTIONS) {
        const cur = getBlockTypeSafe(dim, a.pos);
        const needs = a.kind === "bucket_scoop" ? cur === "minecraft:water" : cur === "minecraft:air";
        if (!needs) continue;
        if (dist2(player.location, { x: a.pos.x + 0.5, y: a.pos.y, z: a.pos.z + 0.5 }) > 4.9) continue;
        const bt = a.accept(hand);
        if (bt) { tryScriptedPlace(player, a, bt); break; }
      }
    }
  } catch (e) { /* ignore */ }
}, 20); // 1秒ごと


// ゲームモード強制 (アドベンチャー) の実体。適用前後のモードをログに残し、
// 「適用したはずなのにサバイバルだった」を後から切り分けられるようにする
function enforceAdventure(player, phase) {
  let before = "?";
  try { before = player.getGameMode(); } catch (e) { /* ignore */ }
  if (before !== GameMode.Adventure) {
    try { player.setGameMode(GameMode.Adventure); } catch (e) { console.log(`[autocity][gamemode] ${player.name}: 設定に失敗 (${phase}): ${e}`); }
  }
  let after = "?";
  try { after = player.getGameMode(); } catch (e) { /* ignore */ }
  console.log(`[autocity][gamemode] ${player.name}: ${phase} before=${before} after=${after}`);
}

// 参加時メッセージ: worldLoad (安定版に存在しない) の代替として、
// 安定版にある playerSpawn を使う。初期化はメインループの初回実行側で行う。
try {
  world.afterEvents.playerSpawn.subscribe(async (ev) => {
    const player = ev.player;
    // 切り分け用: 参加のたびに名前と座標をログへ出す
    try {
      const loc = player.location;
      console.log(`[autocity][spawn] player=${player.name} initial=${ev.initialSpawn} location=(${loc.x.toFixed(1)}, ${loc.y.toFixed(1)}, ${loc.z.toFixed(1)})`);
    } catch (e) { /* ignore */ }
    // ゲームモードはアドベンチャーを基本とする (本人方針)。server.properties は
    // 既存プレイヤーに効かないため、参加のたびに全員へ適用して強制する。
    // ただし spawn 直後の適用だけでは、プレイヤー保存分のゲームモードが後から
    // 効いてサバイバルに戻る事象があった (2026-12-29 21:20 の参加で実見されたため、
    // spawn 時 + 数秒後の再確認で適用し、before/after をログに残す)
    enforceAdventure(player, "spawn");
    try {
      system.runTimeout(() => { try { if (world.getAllPlayers().some((p) => p.id === player.id)) enforceAdventure(player, "spawn+3s"); } catch (e) { /* ignore */ } }, 60);
      system.runTimeout(() => { try { if (world.getAllPlayers().some((p) => p.id === player.id)) enforceAdventure(player, "spawn+10s"); } catch (e) { /* ignore */ } }, 200);
    } catch (e) { /* ignore */ }
    // 到着地点が未決定なら、ここで実測して決める (救出と案内の前提になる)
    if (!arrivalPrepared) {
      try { await prepareArrival("spawn"); } catch (e) { console.log(`[autocity][spawn] 到着地点の決定に失敗: ${e}`); }
    }
    // 参加時救出: 到着タグの有無によらず、足元/頭が塞がっていたら安全地点へ移す
    checkRescue(player);
    if (!ev.initialSpawn) return;
    try { logCityDiagnostics("spawn"); } catch (e) { /* ignore */ }
    // 初回参加 (到着タグなし) は広場の到着地点へ案内する。
    // 街の実在が目印ブロックで確認でき、到着地点が実測で決まっている場合のみ
    // (自然地形や未検証の座標への誤転送を防ぐ)。移動は行き先検査つきで行う。
    let arrived = false;
    try { arrived = player.hasTag("autocity:arrived"); } catch (e) { /* ignore */ }
    if (!arrived) {
      if (cityConfirmedPresent() && arrivalCache) {
        if (safeTeleport(player, arrivalCache, "初回参加の案内")) {
          try { player.addTag("autocity:arrived"); } catch (e) { /* ignore */ }
        }
      } else {
        console.log(`[autocity][spawn] ${player.name}: 街の実在または到着地点が確認できないため到着案内を見送ります`);
      }
    }
    try {
      player.sendMessage("§a[自律都市 v3] ようこそ。ここは広場です。住民に近づくと挨拶してくれます。話しかけるときは住民をタップ (使う/右クリック) すると会話が始まります。\n§7この世界はアドベンチャーモードです。ブロックは壊せませんが、修理などの設置は「材料を手に持って対象に触れる」と代わりに設置されます。\n§7自由に遊ぶための道具は、広場の「工作キットの箱」にあります。建築区画・農地区画・採掘ポイントで使えます。");
    } catch (e) { /* ignore */ }
  });
} catch (e) {
  console.log(`[autocity] playerSpawn の購読に失敗 (参加時メッセージは無効): ${e}`);
}

// ============================================================
// 自由度 第1段階 (STORY_BIBLE §15: ブレワイ/ティアキン式の自由)
// ------------------------------------------------------------
// アドベンチャーモードで失われた農業・建築・採掘を、「世界の側が
// 用意した仕組み」として戻す。地形と物語の構造物は壊せないままにし、
// 決められた道具・決められた場所でのみ手を動かせるようにする。
//
// 道具の権限 (can_destroy / can_place_on) は統合版では NBT コンポーネント
// であり、アイテム定義 JSON への直書きでは付与できない (付与は /give の
// JSON か、スクリプトの ItemStack.setCanDestroy / setCanPlaceOn で行う)。
// ここではキットの補充時にスクリプトで付与する方式を正とする。
// 付与メソッドが無い版では、区画内設置は block_placer 本来の設置 +
// 下の afterEvents 是正で最低限の意味を保ち、実機確認待ちとして扱う。
//
// 区画の保護は2層: beforeEvents.playerPlaceBlock / playerBreakBlock が
// 使える版ではキャンセルで未然に防ぎ、使えない版では afterEvents で
// 「置かれたら除去して返却」「壊されたら復元してドロップ回収」を行う。
// ============================================================
const FREEDOM_KEY = "autocity:freedom_v1";
const PLOTS_KEY = "autocity:plots";
const ORE_KEY = "autocity:ore";
let freedomCountdown = 0; // 起動時カウントダウン (メインループ側で処理)
let freedomReady = false;

// 建築区画 (座標は functions/setup_freedom.mcfunction と一致させること)
const PLOTS = [
  { id: "A", minX: 25, maxX: 32, minZ: -14, maxZ: -7, sign: { x: 28, y: 64, z: -6 } },
  { id: "B", minX: 25, maxX: 32, minZ: -4, maxZ: 3, sign: { x: 28, y: 64, z: 4 } },
];
// 農地区画の畑 (y63 の土の層)。水路は x=-13 (setup_freedom 側で配置)
const FARM_FIELD = { minX: -15, maxX: -10, minZ: -3, maxZ: 2, y: 63 };
// 採掘ポイントの露頭スポット (土台の石は setup_freedom 側、岩本体はここが正)
const OUTCROP_SPOTS = [
  { x: 46, y: 65, z: -13 }, { x: 47, y: 65, z: -13 }, { x: 48, y: 65, z: -12 },
  { x: 46, y: 65, z: -11 }, { x: 49, y: 65, z: -11 }, { x: 47, y: 66, z: -12 },
  { x: 48, y: 66, z: -11 }, { x: 46, y: 66, z: -13 }, { x: 49, y: 65, z: -13 },
  { x: 50, y: 65, z: -10 },
];
const ORE_REGEN_TICKS = 12000; // 掘ってから約10分で再生する
const KIT_CHEST = { x: 12, y: 64, z: 15 };
const WORK_PLACE_ON = [
  "minecraft:grass_block", "minecraft:dirt", "minecraft:farmland", "minecraft:stone",
  "minecraft:stone_bricks", "minecraft:cobblestone", "minecraft:oak_planks",
  "minecraft:sand", "minecraft:gravel", "autocity:work_block",
];
const FREEDOM_SIGNS = [
  { pos: { x: 11, y: 64, z: 15 }, text: "工作キットの箱\nつるはし→塔の手前の岩\nくわ→アオイの南の畑\n工作材→北東の区画" },
  { pos: { x: 13, y: 64, z: 15 }, text: "区画の看板に触ると\n自分の場所になる\n工作材は区画の中で\nだけ置ける" },
  { pos: { x: -12, y: 64, z: 4 }, text: "農地区画\n工作くわで耕して\n種をまこう" },
  { pos: { x: 43, y: 64, z: -11 }, text: "採掘ポイント\n工作つるはしで\n掘れる岩\n約10分で再生する" },
];
const KIT_GUIDE_SIGN = { x: 13, y: 64, z: 15 }; // キットの箱の隣の案内看板 (setup_freedom 側にも同座標あり)

function getPlots() { return loadJson(PLOTS_KEY, {}); }
function savePlots(p) { saveJson(PLOTS_KEY, p); }
function plotAt(x, z) {
  for (const p of PLOTS) if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) return p;
  return null;
}
function plotOwnerName(plot) {
  const rec = getPlots()[plot.id];
  return rec && rec.owner ? rec.owner : null;
}

// --- 工作キット ---
// can_destroy / can_place_on は ItemStack への付与が正 (冒頭コメント参照)
function applyKitComponents(stack) {
  try {
    if (stack.typeId === "autocity:work_pickaxe" && typeof stack.setCanDestroy === "function") {
      stack.setCanDestroy(["autocity:ore_rock", "autocity:work_block"]);
    }
    if (stack.typeId === "autocity:work_material" && typeof stack.setCanPlaceOn === "function") {
      stack.setCanPlaceOn(WORK_PLACE_ON);
    }
  } catch (e) { console.log(`[autocity][freedom] キットの権限付与に失敗 (${stack.typeId}): ${e}`); }
  return stack;
}
function makeKitStack(typeId, amount) {
  return applyKitComponents(new ItemStack(typeId, amount || 1));
}
function stockKitChest() {
  try {
    const dim = world.getDimension("overworld");
    const block = dim.getBlock(KIT_CHEST);
    const inv = block && block.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return;
    const c = inv.container;
    const s0 = c.getItem(0);
    if (!s0 || s0.typeId !== "autocity:work_pickaxe") c.setItem(0, makeKitStack("autocity:work_pickaxe", 1));
    const s1 = c.getItem(1);
    if (!s1 || s1.typeId !== "autocity:work_hoe") c.setItem(1, makeKitStack("autocity:work_hoe", 1));
    const s2 = c.getItem(2);
    if (!s2 || s2.typeId !== "autocity:work_material") c.setItem(2, makeKitStack("autocity:work_material", 32));
  } catch (e) { /* チャンク未ロード等は次回 */ }
}
function giveItemFreedom(player, typeId, amount) {
  try {
    const inv = player.getComponent("minecraft:inventory");
    if (inv && inv.container) {
      const left = inv.container.addItem(new ItemStack(typeId, amount));
      if (!left) return true;
      amount = left.amount;
    }
  } catch (e) { /* 足元へ落とす経路へ */ }
  try { player.dimension.spawnItem(new ItemStack(typeId, amount), player.location); return true; }
  catch (e) { return false; }
}
function giveKit(player) {
  try {
    const inv = player.getComponent("minecraft:inventory");
    if (!inv || !inv.container) return;
    inv.container.addItem(makeKitStack("autocity:work_pickaxe", 1));
    inv.container.addItem(makeKitStack("autocity:work_hoe", 1));
    inv.container.addItem(makeKitStack("autocity:work_material", 32));
    player.sendMessage("§a[工作キット] 工作つるはし・工作くわ・工作材キットを渡しました。");
    console.log(`[autocity][freedom] 工作キットを ${player.name} に渡しました`);
  } catch (e) { console.log(`[autocity][freedom] キット配布に失敗: ${e}`); }
}
function handleKitScriptevent(ev) {
  const src = ev.sourceEntity;
  if (src && src.typeId === "minecraft:player") giveKit(src);
  else console.log("[autocity][freedom] autocity:kit はプレイヤーからの発信でのみ配布します");
}

// --- 建築区画の取得 ---
function claimPlot(player, plot) {
  const plots = getPlots();
  const cur = plots[plot.id] && plots[plot.id].owner;
  if (cur === player.name) { player.sendMessage(`§a[区画] 区画${plot.id} は、あなたの区画です。`); return; }
  if (cur) { player.sendMessage(`§e[区画] 区画${plot.id} は ${cur} の区画です。`); return; }
  plots[plot.id] = { owner: player.name, day: absDay() };
  savePlots(plots);
  player.sendMessage(`§a[区画] 区画${plot.id} があなたの場所になりました。工作材は、この区画の中にだけ置けます。`);
  console.log(`[autocity][freedom] 区画${plot.id} を ${player.name} が取得しました`);
  applyFreedomSignTexts();
}
function handleClaimPlotScriptevent(ev) {
  const src = ev.sourceEntity;
  if (!src || src.typeId !== "minecraft:player") return;
  const id = (ev.message || "").trim().toUpperCase();
  const plot = PLOTS.find((p) => p.id === id);
  if (plot) claimPlot(src, plot);
  else src.sendMessage("§e[区画] 区画の指定は A か B です。");
}

// --- 看板 ---
let freedomSignsVerified = false; // 起動後に1回だけ、書き込んだ文面を読み戻してログで裏付ける
let guideSignRepairTried = false; // 案内看板の置き直しは起動後に1回だけ試す
function applyFreedomSignTexts() {
  const dim = world.getDimension("overworld");
  // 案内看板 (キットの箱の隣) の実体確認と置き直し: 2026-12-29 の初回配置以来、
  // このマスだけ sign コンポーネントが無い状態が続いた (読み戻しで判明)。
  // initFreedom は FREEDOM_KEY 設定後は起動時に走らないため、30秒ごとの定期処理側で
  // 実体を見て、看板でない／コンポーネントが無い場合は setblock コマンドで置き直す
  // (コマンド配置の看板は block entity を持ち、他の5枚はこの経路で正常)
  if (!guideSignRepairTried) {
    try {
      const gt = getBlockTypeSafe(dim, KIT_GUIDE_SIGN);
      if (gt !== null) {
        const blk = dim.getBlock(KIT_GUIDE_SIGN);
        const comp = blk && blk.getComponent("minecraft:sign");
        if (!comp) {
          guideSignRepairTried = true;
          console.log(`[autocity][freedom] 案内看板の場所 (${KIT_GUIDE_SIGN.x},${KIT_GUIDE_SIGN.y},${KIT_GUIDE_SIGN.z}) は ${gt} で sign コンポーネントがありません。setblock で置き直します`);
          dim.runCommand(`setblock ${KIT_GUIDE_SIGN.x} ${KIT_GUIDE_SIGN.y} ${KIT_GUIDE_SIGN.z} standing_sign`);
        } else {
          guideSignRepairTried = true;
        }
      }
    } catch (e) { /* チャンク未ロード等は次回 */ }
  }
  const entries = [...FREEDOM_SIGNS];
  for (const p of PLOTS) {
    const owner = plotOwnerName(p);
    entries.push({ pos: p.sign, text: `建築区画${p.id}\n持ち主: ${owner || "なし"}\n${owner ? "工作材で自由に建てられる" : "触れると自分の区画になる"}` });
  }
  for (const entry of entries) {
    try {
      const block = dim.getBlock(entry.pos);
      const comp = block && block.getComponent("minecraft:sign");
      if (comp) comp.setText(entry.text);
    } catch (e) { /* チャンク未ロード等は次回 */ }
  }
  if (!freedomSignsVerified) {
    freedomSignsVerified = true;
    for (const entry of entries) {
      try {
        const block = dim.getBlock(entry.pos);
        const comp = block && block.getComponent("minecraft:sign");
        let readBack = "(sign コンポーネントなし)";
        if (comp) {
          try { readBack = comp.getText(); } catch (e1) { try { readBack = comp.getText("front"); } catch (e2) { readBack = `(読み戻し不可: ${e2})`; } }
        }
        console.log(`[autocity][freedom] 看板の読み戻し (${entry.pos.x},${entry.pos.y},${entry.pos.z}): ${JSON.stringify(readBack)}`);
      } catch (e) { console.log(`[autocity][freedom] 看板の読み戻しに失敗 (${entry.pos.x},${entry.pos.z}): ${e}`); }
    }
  }
}

// --- 初期化 ---
// 配置関数 (setup_freedom) の実行 + 露頭の岩の配置 + 看板 + キット補充。
// 既存ワールドへは起動時のカウントダウン経由、新規ワールドへは
// runCitySetup の steps 実行後 (skipFunction=true) に呼ばれる。
async function initFreedom(manual, skipFunction) {
  const dim = world.getDimension("overworld");
  if (!skipFunction) {
    try {
      const res = await dim.runCommandAsync("function setup_freedom");
      console.log(`[autocity][freedom] function setup_freedom: 実行完了 (successCount=${res ? res.successCount : "?"})`);
    } catch (e) {
      console.log(`[autocity][freedom] function setup_freedom: 失敗: ${e}`);
      if (!manual) return; // フラグは立てず、次回起動時に再試行する
    }
  }
  let orePlaced = 0;
  for (const s of OUTCROP_SPOTS) {
    if (getBlockTypeSafe(dim, s) === "minecraft:air" && setBlockSafe(dim, s, "autocity:ore_rock")) orePlaced++;
  }
  // キットの箱の隣の案内看板 (2枚目)。看板でないものが居座っていると文面を
  // 書けないため (2026-12-30 の読み戻しで sign コンポーネントなしが続いた)、
  // 看板以外なら実体をログに残して置き直す
  const guideType = getBlockTypeSafe(dim, KIT_GUIDE_SIGN);
  if (guideType !== null && !guideType.endsWith("_sign")) {
    console.log(`[autocity][freedom] 案内看板の場所 (${KIT_GUIDE_SIGN.x},${KIT_GUIDE_SIGN.y},${KIT_GUIDE_SIGN.z}) は ${guideType} でした。standing_sign に置き直します`);
    setBlockSafe(dim, KIT_GUIDE_SIGN, "minecraft:standing_sign");
  }
  applyFreedomSignTexts();
  stockKitChest();
  world.setDynamicProperty(FREEDOM_KEY, true);
  freedomReady = true;
  console.log(`[autocity][freedom] 自由度 第1段階の初期化が完了しました (露頭の岩 ${orePlaced} 個を配置)`);
}

// --- 採掘ポイントの再生 ---
function checkOreRegen() {
  const dim = world.getDimension("overworld");
  const state = loadJson(ORE_KEY, {});
  let changed = false;
  const now = system.currentTick;
  for (const s of OUTCROP_SPOTS) {
    const key = `${s.x},${s.y},${s.z}`;
    const cur = getBlockTypeSafe(dim, s);
    if (cur === "autocity:ore_rock") {
      if (state[key]) { delete state[key]; changed = true; }
    } else if (cur === "minecraft:air") {
      if (state[key] === undefined) { state[key] = now; changed = true; }
      else if (now - state[key] >= ORE_REGEN_TICKS) {
        if (setBlockSafe(dim, s, "autocity:ore_rock")) {
          delete state[key]; changed = true;
          console.log(`[autocity][freedom] 露頭の岩が再生しました @ (${s.x},${s.y},${s.z})`);
        }
      }
    }
    // air でも岩でもない (未読込含む) ときは何もしない
  }
  if (changed) saveJson(ORE_KEY, state);
}

// --- 農地区画と区画看板のインタラクト ---
function handleFreedomInteract(ev) {
  const player = ev.player;
  const block = ev.block;
  if (!player || !block) return;
  const loc = block.location;
  const typeId = block.typeId;
  // 区画の看板に触れる = 区画の取得 (未所有のとき)
  for (const p of PLOTS) {
    if (p.sign.x === loc.x && p.sign.y === loc.y && p.sign.z === loc.z) { claimPlot(player, p); return; }
  }
  const dim = world.getDimension("overworld");
  const hand = mainHandItem(player);
  // 耕す: 畑の範囲の土・草を、工作くわで触れると耕地になる
  if (loc.y === FARM_FIELD.y && loc.x >= FARM_FIELD.minX && loc.x <= FARM_FIELD.maxX && loc.z >= FARM_FIELD.minZ && loc.z <= FARM_FIELD.maxZ) {
    if (hand === "autocity:work_hoe" && (typeId === "minecraft:dirt" || typeId === "minecraft:grass_block")) {
      if (setBlockSafe(dim, loc, "minecraft:farmland")) {
        player.sendMessage("§a[農地] 耕しました。種をまけます。");
        console.log(`[autocity][freedom] ${player.name} が畑を耕しました @ (${loc.x},${loc.y},${loc.z})`);
      }
      return;
    }
    // 植える: 耕地に小麦の種を手に触れると、真上に苗が出る
    if (hand === "minecraft:wheat_seeds" && typeId === "minecraft:farmland") {
      const above = { x: loc.x, y: loc.y + 1, z: loc.z };
      if (getBlockTypeSafe(dim, above) === "minecraft:air" && setBlockSafe(dim, above, "minecraft:wheat")) {
        consumeMainHand(player, "item");
        console.log(`[autocity][freedom] ${player.name} が種をまきました @ (${above.x},${above.y},${above.z})`);
      }
      return;
    }
  }
  // 収穫: 実った小麦 (growth=7) に触れると収穫できる
  if (typeId === "minecraft:wheat") {
    let growth = null;
    try { growth = block.permutation.getState("growth"); } catch (e) { /* 状態が読めない版では収穫扱いにしない */ }
    if (growth === 7) {
      if (setBlockSafe(dim, loc, "minecraft:air")) {
        giveItemFreedom(player, "minecraft:wheat", 2);
        giveItemFreedom(player, "minecraft:wheat_seeds", 1);
        player.sendMessage("§a[農地] 収穫しました。");
        console.log(`[autocity][freedom] ${player.name} が小麦を収穫しました @ (${loc.x},${loc.y},${loc.z})`);
      }
    } else if (growth !== null && growth !== undefined) {
      player.sendMessage(`§7[農地] まだ育っていません (成長 ${growth}/7)。`);
    }
  }
}
try {
  world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
    try { handleFreedomInteract(ev); } catch (e) { console.log(`[autocity][freedom] インタラクト処理に失敗: ${e}`); }
  });
  console.log("[autocity][freedom] playerInteractWithBlock (自由度) を購読しました");
} catch (e) { console.log(`[autocity][freedom] playerInteractWithBlock の購読に失敗: ${e}`); }

// --- 区画の保護 (設置と破壊) ---
function notifyLater(player, msg) {
  system.run(() => { try { player.sendMessage(msg); } catch (e) { /* ignore */ } });
}
let freedomBeforePlace = false;
let freedomBeforeBreak = false;
try {
  if (world.beforeEvents.playerPlaceBlock && typeof world.beforeEvents.playerPlaceBlock.subscribe === "function") {
    world.beforeEvents.playerPlaceBlock.subscribe((ev) => {
      try {
        const perm = ev.permutationToPlace || ev.permutationBeingPlaced;
        if (!perm || perm.typeId !== "autocity:work_block") return;
        const loc = ev.block && ev.block.location;
        if (!loc) return;
        const plot = plotAt(loc.x, loc.z);
        if (!plot) { ev.cancel = true; notifyLater(ev.player, "§e[区画] 工作材は、自分の建築区画の中にだけ置けます。"); }
        else if (plotOwnerName(plot) !== ev.player.name) { ev.cancel = true; notifyLater(ev.player, "§e[区画] ここは自分の区画ではありません。"); }
      } catch (e) { /* beforeEvent 内では何もしない */ }
    });
    freedomBeforePlace = true;
    console.log("[autocity][freedom] beforeEvents.playerPlaceBlock を購読しました (区画の設置保護)");
  }
} catch (e) { console.log(`[autocity][freedom] beforeEvents.playerPlaceBlock は利用不可のため afterEvents 是正で代替します: ${e}`); }
try {
  if (world.beforeEvents.playerBreakBlock && typeof world.beforeEvents.playerBreakBlock.subscribe === "function") {
    world.beforeEvents.playerBreakBlock.subscribe((ev) => {
      try {
        const block = ev.block;
        if (!block) return;
        const loc = block.location;
        if (block.typeId === "autocity:work_block") {
          const plot = plotAt(loc.x, loc.z);
          if (plot && plotOwnerName(plot) !== ev.player.name) {
            ev.cancel = true;
            notifyLater(ev.player, "§e[区画] 他の人の区画の工作材は壊せません。");
          }
        } else if (block.typeId === "autocity:ore_rock") {
          if (!OUTCROP_SPOTS.some((s) => s.x === loc.x && s.y === loc.y && s.z === loc.z)) ev.cancel = true;
        }
      } catch (e) { /* beforeEvent 内では何もしない */ }
    });
    freedomBeforeBreak = true;
    console.log("[autocity][freedom] beforeEvents.playerBreakBlock を購読しました (区画の破壊保護)");
  }
} catch (e) { console.log(`[autocity][freedom] beforeEvents.playerBreakBlock は利用不可のため afterEvents 是正で代替します: ${e}`); }
// afterEvents 是正: beforeEvents が無い版でも、区画の意味が崩れないようにする
try {
  world.afterEvents.playerPlaceBlock.subscribe((ev) => {
    try {
      if (!ev.block || ev.block.typeId !== "autocity:work_block") return;
      const loc = ev.block.location;
      const plot = plotAt(loc.x, loc.z);
      if (plot && plotOwnerName(plot) === ev.player.name) return; // 自分の区画は正規
      if (freedomBeforePlace && plot) return; // before で防げているはずの経路は素通し
      const dim = ev.player.dimension;
      if (setBlockSafe(dim, loc, "minecraft:air")) {
        giveItemFreedom(ev.player, "autocity:work_material", 1);
        ev.player.sendMessage("§e[区画] 工作材は、自分の建築区画の中にだけ置けます。材料は返却しました。");
        console.log(`[autocity][freedom] 区画外の工作材設置を是正しました: ${ev.player.name} @ (${loc.x},${loc.y},${loc.z})`);
      }
    } catch (e) { /* ignore */ }
  });
} catch (e) { console.log(`[autocity][freedom] afterEvents.playerPlaceBlock の購読に失敗: ${e}`); }
try {
  world.afterEvents.playerBreakBlock.subscribe((ev) => {
    try {
      const perm = ev.brokenBlockPermutation;
      if (!perm || perm.typeId !== "autocity:work_block") return;
      const loc = ev.block && ev.block.location;
      if (!loc) return;
      const plot = plotAt(loc.x, loc.z);
      if (!plot || plotOwnerName(plot) === ev.player.name) return; // 自分の区画と区画外は正規
      if (freedomBeforeBreak) return; // before で防げているはずの経路は素通し
      const dim = ev.player.dimension;
      if (setBlockSafe(dim, loc, "autocity:work_block")) {
        // 壊れて落ちた工作材ブロックを1つ回収する (近似: 近くのアイテム個体を探す)
        try {
          const items = dim.getEntities({ type: "minecraft:item", location: { x: loc.x + 0.5, y: loc.y + 0.5, z: loc.z + 0.5 }, maxDistance: 2.5 });
          for (const it of items) {
            const comp = it.getComponent("minecraft:item");
            if (comp && comp.itemStack && comp.itemStack.typeId === "autocity:work_block") { it.remove(); break; }
          }
        } catch (e) { /* ignore */ }
        ev.player.sendMessage("§e[区画] 他の人の区画の工作材は壊せません。");
        console.log(`[autocity][freedom] 他人の区画の工作材破壊を復元しました: ${ev.player.name} @ (${loc.x},${loc.y},${loc.z})`);
      }
    } catch (e) { /* ignore */ }
  });
} catch (e) { console.log(`[autocity][freedom] afterEvents.playerBreakBlock の購読に失敗: ${e}`); }

// 30秒ごと: 露頭の再生、キットの補充、区画看板の持ち主表示の追随
system.runInterval(() => {
  try {
    if (!freedomReady && !world.getDynamicProperty(FREEDOM_KEY)) return;
    freedomReady = true;
    checkOreRegen();
    stockKitChest();
    applyFreedomSignTexts();
  } catch (e) { console.log(`[autocity][freedom] 定期処理に失敗: ${e}`); }
}, 600);

// ============================================================
// exp3: 住民の「決まった場所へ行く生活」3案の比較実験。
//   案1 navtest:plan1  = 現行本番の体 (POI ビヘイビア任せ) … レーン x=600
//   案2 navtest:plan2  = 同じ体 + スクリプト操舵 (速度操舵 + ドア開閉 + 段差ホップ)
//                        … レーン x=760
//   案3 minecraft:villager_v2 = 村人本体の本物の POI 生活 … レーン x=920
// 各レーンに 家 (ベッド + ドア) / 仕事場 (コンポスター) / 広場 (鐘) を
// 同じ相対配置で作り、同じフェーズ列 (昼=仕事場 → 夕=鐘 → 夜=ベッド) を
// 繰り返す。10秒ごとに目標までの距離を記録し、サイクル末に VERDICT を出す。
// 時刻は dodaylightcycle=false で固定し、フェーズごとに setTimeOfDay する。
// ============================================================
import { world, system, BlockPermutation, BlockComponentTypes } from "@minecraft/server";

const LANES = [
  { key: "plan1", cx: 600, type: "navtest:plan1", name: "案1 コウタ（現行）", steer: false, custom: true, pillar: "minecraft:white_concrete" },
  { key: "plan2", cx: 760, type: "navtest:plan2", name: "案2 ソラ（操舵）", steer: true, custom: true, pillar: "minecraft:orange_concrete" },
  // plan3 の切り分け結果 (2026-12-30 実測, VERDICT cyc=0 x4):
  //  (a) 家内ベッド + 時刻固定     → 不成立 (sleep minDist 33.1, 寝ない)
  //  (b) 屋外ベッド + 時刻固定     → 不成立 (sleep 35.0, 寝ない)
  //  (c) 屋外ベッド + 自然時刻進行 → 成立 (sleep 1.2 到達, slept=true, work 3.9 まで接近)
  //  (d) 家内ベッド + 自然時刻進行 → 不成立 (sleep 20.6, 寝ない)
  // つまり案3の POI 生活には「自然な時刻進行」と「確保できるベッド」の両方が要る。
  // ドアつきの家の中のベッドは (スポーン位置から壁とドアの向こうにある限り)
  // 単独の村人には確保されなかった。本人の観察用には成立条件 (c) で置く。
  { key: "plan3", cx: 920, type: "minecraft:villager_v2", name: "案3 ムラタ（村人）", steer: false, custom: false, pillar: "minecraft:lime_concrete", bedOutside: true },
];

const PHASES = [
  { name: "work", label: "昼：仕事場へ", dur: 240, tod: 3000, event: "autocity:start_work", target: "job" },
  { name: "gather", label: "夕方：広場の鐘へ", dur: 180, tod: 10000, event: "autocity:start_gather", target: "bell" },
  { name: "sleep", label: "夜：家へ帰ってベッドへ", dur: 240, tod: 15000, event: "autocity:start_sleep", target: "bed" },
];
const ARRIVE_DIST = 2.5;

let elapsed = 0; // seconds since script start
const S = {
  stage: "ticking", // ticking -> build -> run
  laneIdx: 0,
  view: null, // built viewpoint {x,y,z,floorY,signA,signB}
  viewFails: 0,
  waitUntil: 0,
  lanes: [], // built lane records {…LANES, gy, top, door, targets, sub}
  phaseIdx: -1,
  phaseEndsAt: -1,
  cycle: 0,
  stats: {}, // subId -> phaseName -> {minDist, arrivedAt, stuck, slept}
};

function dim() { return world.getDimension("overworld"); }
function log(msg) { console.log(`[exp3] ${msg}`); }

function runCmd(cmd) {
  try { return dim().runCommand(cmd).successCount; }
  catch (e) { log(`cmd failed: ${cmd} -> ${e}`); return 0; }
}

function findGroundY(x, z) {
  const d = dim();
  for (let y = 120; y >= -63; y--) {
    try {
      const b = d.getBlock({ x, y, z });
      if (b && b.typeId !== "minecraft:air") return y;
    } catch (e) { /* not loaded */ }
  }
  return null;
}

function setBlock(x, y, z, type) {
  try { dim().getBlock({ x, y, z }).setType(type); return true; }
  catch (e) { log(`setBlock ${type} @ ${x},${y},${z} failed: ${e}`); return false; }
}

function blockType(x, y, z) {
  try { const b = dim().getBlock({ x, y, z }); return b ? b.typeId : "none"; }
  catch (e) { return "unloaded"; }
}

function placeBed(x, y, z) {
  // 1.26 のベッドのブロック状態は head_piece_bit / occupied_bit (bool)。
  // navtest ハーネスの head_piece 指定は resolve に失敗していた (実測)。
  const attempts = [
    { direction: 0, head_piece_bit: false, occupied_bit: false },
    { direction: 0, head_piece: false, occupied: false },
  ];
  for (const st of attempts) {
    try {
      const headKey = "head_piece_bit" in st ? "head_piece_bit" : "head_piece";
      const occKey = "occupied_bit" in st ? "occupied_bit" : "occupied";
      const foot = BlockPermutation.resolve("minecraft:bed", st);
      const head = BlockPermutation.resolve("minecraft:bed", { direction: 0, [headKey]: true, [occKey]: false });
      dim().getBlock({ x, y, z }).setPermutation(foot);
      dim().getBlock({ x, y, z: z + 1 }).setPermutation(head);
      if (blockType(x, y, z) === "minecraft:bed" && blockType(x, y, z + 1) === "minecraft:bed") {
        log(`bed placed @ ${x},${y},${z} states=${JSON.stringify(dim().getBlock({ x, y, z }).permutation.getAllStates())}`);
        return true;
      }
    } catch (e) { /* try next state spelling */ }
  }
  // 最終手段: デフォルト permutation を読み、withState で head を作る
  try {
    const def = dim().getBlock({ x, y, z }).permutation; // current (air) is useless; resolve default instead
    const base = BlockPermutation.resolve("minecraft:bed");
    dim().getBlock({ x, y, z }).setPermutation(base);
    let head = base;
    for (const k of ["head_piece_bit", "head_piece"]) {
      try { head = head.withState(k, true); } catch (e) { /* not this spelling */ }
    }
    dim().getBlock({ x, y, z: z + 1 }).setPermutation(head);
    const ok = blockType(x, y, z) === "minecraft:bed" && blockType(x, y, z + 1) === "minecraft:bed";
    log(`bed placed (fallback) @ ${x},${y},${z} ok=${ok} states=${JSON.stringify(dim().getBlock({ x, y, z: z + 1 }).permutation.getAllStates())}`);
    return ok;
  } catch (e) { log(`placeBed @ ${x},${y},${z} failed: ${e}`); return false; }
}

const DOOR_IDS = ["minecraft:oak_door", "minecraft:wooden_door"];
function placeDoor(x, y, z) {
  for (const id of DOOR_IDS) {
    try {
      // direction=1 (南向き) で置くと開いても板が通路を塞ぎ、操舵個体が
      // 通れなかった (2026-12-30 cycle1 実測)。東西に抜ける通路には
      // direction=0 (東向き: 閉時の板が YZ 平面 = 壁と同一平面) が正しい。
      const lower = BlockPermutation.resolve(id, { direction: 0, door_hinge_bit: false, open_bit: false, upper_block_bit: false });
      const upper = BlockPermutation.resolve(id, { direction: 0, door_hinge_bit: false, open_bit: false, upper_block_bit: true });
      dim().getBlock({ x, y, z }).setPermutation(lower);
      dim().getBlock({ x, y: y + 1, z }).setPermutation(upper);
      const got = blockType(x, y, z);
      log(`door placed @ ${x},${y},${z} as ${got}`);
      return { x, y, z, id: got, open: false };
    } catch (e) { /* try next id */ }
  }
  log(`door placement failed @ ${x},${y},${z}`);
  return { x, y, z, id: null, open: false };
}

function setDoor(door, open, why) {
  if (!door.id || door.open === open) return;
  try {
    const b = dim().getBlock({ x: door.x, y: door.y, z: door.z });
    b.setPermutation(b.permutation.withState("open_bit", open));
    door.open = open;
    log(`door ${open ? "OPEN" : "CLOSE"} (${why})`);
  } catch (e) { log(`setDoor failed: ${e}`); }
}

// ---------- lane construction ----------
function buildLane(def) {
  const cx = def.cx;
  const gy = findGroundY(cx, 0);
  if (gy === null) { log(`lane ${def.key}: ground not found`); return null; }
  const top = gy + 1;
  // platform 70 x 30 (split fills stay under the 32768 block limit)
  for (const [x1, x2] of [[cx - 35, cx - 1], [cx, cx + 34]]) {
    runCmd(`fill ${x1} ${gy} -15 ${x2} ${gy} 15 minecraft:stone`);
    runCmd(`fill ${x1} ${gy + 1} -15 ${x2} ${gy + 4} 15 minecraft:air`);
    runCmd(`fill ${x1} ${gy + 5} -15 ${x2} ${gy + 7} 15 minecraft:air`);
  }
  // house: walls x cx-28..cx-22, z -4..4, height 3; door gap at (cx-22, z=0)
  for (let x = cx - 28; x <= cx - 22; x++) {
    for (let z = -4; z <= 4; z++) {
      const isWall = x === cx - 28 || x === cx - 22 || z === -4 || z === 4;
      if (!isWall) continue;
      for (let dy = 0; dy < 3; dy++) {
        if (x === cx - 22 && z === 0 && dy < 2) continue; // door gap
        if (x === cx - 25 && z === -4 && dy === 1) { setBlock(x, top + dy, z, "minecraft:glass"); continue; }
        if (x === cx - 25 && z === 4 && dy === 1) { setBlock(x, top + dy, z, "minecraft:glass"); continue; }
        setBlock(x, top + dy, z, "minecraft:stone_bricks");
      }
    }
  }
  runCmd(`fill ${cx - 29} ${top + 3} -5 ${cx - 21} ${top + 3} 5 minecraft:stone_brick_slab`);
  setBlock(cx - 25, top + 2, 0, "minecraft:glowstone"); // ceiling lamp inside
  const door = placeDoor(cx - 22, top, 0);
  if (def.bedOutside) placeBed(cx - 19, top, -1);
  else placeBed(cx - 26, top, -1);
  // jobsite + plaza
  setBlock(cx - 4, top, 0, "minecraft:composter");
  setBlock(cx + 16, top, 0, "minecraft:stone_bricks");
  setBlock(cx + 16, top + 1, 0, "minecraft:bell");
  // 1-block step across the walking line between spawn and jobsite (gaps at |z|>2)
  for (let z = -2; z <= 2; z++) setBlock(cx - 12, top, z, "minecraft:stone");
  // lane marker pillar
  for (let dy = 0; dy < 4; dy++) setBlock(cx - 34, top + dy, -13, def.pillar);
  const lane = {
    ...def, gy, top, door,
    spawn: { x: cx - 16 + 0.5, y: top, z: 0.5 },
    targets: {
      job: { x: cx - 5.5, y: top, z: 0.5 },
      bell: { x: cx + 14.5, y: top, z: 0.5 },
      bed: def.bedOutside ? { x: cx - 17.5, y: top, z: 0.5 } : { x: cx - 25 + 0.5, y: top, z: 0.5 },
    },
    sub: null,
  };
  log(`lane ${def.key} built @ cx=${cx} gy=${gy} bedOutside=${!!def.bedOutside} bed=${blockType(def.bedOutside ? cx - 19 : cx - 26, top, -1)} job=${blockType(cx - 4, top, 0)} bell=${blockType(cx + 16, top + 1, 0)}`);
  return lane;
}

// ---------- viewpoint (本人が迷子になった対策, 2026-12-30) ----------
// レーンは x=600/760/920 と点在し、ワールドスポーン (原点付近) からは
// 見えない。本人が入った瞬間に3レーンを見渡せる観覧地点を中央レーン
// (x=760) の南に作り、ワールドスポーンと参加時テレポートをそこへ寄せる。
function setSignText(x, y, z, text, label) {
  for (const id of ["minecraft:oak_standing_sign", "minecraft:standing_sign"]) {
    try {
      let perm = null;
      try { perm = BlockPermutation.resolve(id, { ground_sign_direction: 0 }); }
      catch (e) { perm = BlockPermutation.resolve(id); }
      const b = dim().getBlock({ x, y, z });
      b.setPermutation(perm);
      const comp = b.getComponent(BlockComponentTypes.Sign);
      if (!comp) { log(`sign ${label}: no sign component on ${id}`); continue; }
      comp.setText(text);
      try { comp.setWaxed(true); } catch (e) { /* ignore */ }
      const back = comp.getText();
      log(`sign ${label} set via ${id}: ${JSON.stringify(back)}`);
      return back === text;
    } catch (e) { log(`sign ${label} via ${id} failed: ${e}`); }
  }
  return false;
}

function buildViewpoint() {
  const cx = 760, cz = 48; // 中央レーンの南。レーンは z=-15..15
  const g = findGroundY(cx, cz);
  if (g === null) return null;
  const laneTop = S.lanes.length ? Math.max(...S.lanes.map((l) => l.top)) : g + 1;
  const FY = Math.max(g + 1, laneTop) + 9; // 床面の高さ (この上に立つ)
  runCmd(`fill 752 ${FY} 42 768 ${FY} 54 minecraft:stone_bricks`);
  for (const [px, pz] of [[752, 42], [768, 42], [752, 54], [768, 54]]) {
    const gy = findGroundY(px, pz);
    if (gy !== null && gy < FY) runCmd(`fill ${px} ${gy} ${pz} ${px} ${FY - 1} ${pz} minecraft:stone_bricks`);
  }
  // 手すり (ガラス) と隅の明かり
  for (let x = 752; x <= 768; x++) { setBlock(x, FY + 1, 42, "minecraft:glass"); setBlock(x, FY + 1, 54, "minecraft:glass"); }
  for (let z = 43; z <= 53; z++) { setBlock(752, FY + 1, z, "minecraft:glass"); setBlock(768, FY + 1, z, "minecraft:glass"); }
  setBlock(752, FY + 1, 42, "minecraft:glowstone");
  setBlock(768, FY + 1, 42, "minecraft:glowstone");
  // 方角を示す色柱: 北(正面)=橙 案2 / 西(左)=白 案1 / 東(右)=緑 案3
  for (const [px, pz, mat] of [[760, 43, "minecraft:orange_concrete"], [753, 48, "minecraft:white_concrete"], [767, 48, "minecraft:lime_concrete"]]) {
    setBlock(px, FY + 1, pz, mat);
    setBlock(px, FY + 2, pz, mat);
  }
  const okA = setSignText(758, FY + 1, 44,
    "3案実験 観覧地点\n正面=橙 案2ソラ(操舵)\n左=白 案1コウタ(現行)\n右=緑 案3ムラタ(村人)", "guide-main");
  const okB = setSignText(762, FY + 1, 44,
    "各レーンの並び\n西=家 中央=仕事場 東=鐘\n昼→仕事場 夕→鐘\n夜→ベッド 約11分で循環", "guide-lanes");
  const view = { x: 760.5, y: FY + 1, z: 50.5, floorY: FY, signA: okA, signB: okB };
  log(`viewpoint built @ (760,${FY},48) landing=(${view.x},${view.y},${view.z}) signs=${okA}/${okB}`);
  return view;
}

function spawnOrAdopt(lane, fresh = false) {
  if (fresh) {
    // 実験の初期条件を揃える: レーン周辺の同種は一旦消してスポーンし直す
    const stale = dim().getEntities({ type: lane.type, location: lane.spawn, maxDistance: 60 });
    for (const s of stale) { try { s.remove(); } catch (err) { /* ignore */ } }
  }
  const found = dim().getEntities({ type: lane.type, location: lane.spawn, maxDistance: 44 });
  let e = found[0] || null;
  for (let i = 1; i < found.length; i++) { try { found[i].remove(); } catch (err) { /* ignore */ } }
  if (!e) {
    try { e = dim().spawnEntity(lane.type, lane.spawn); }
    catch (err) {
      runCmd(`summon ${lane.type} ${lane.spawn.x} ${lane.spawn.y} ${lane.spawn.z}`);
      const near = dim().getEntities({ type: lane.type, location: lane.spawn, maxDistance: 4 });
      e = near[0] || null;
    }
  }
  if (!e) { log(`lane ${lane.key}: subject spawn FAILED`); return null; }
  try { e.nameTag = lane.name; } catch (err) { /* ignore */ }
  const sub = { lane, id: e.id, lastPos: null, stillSamples: 0, stuckCounted: false };
  lane.sub = sub;
  log(`subject ready: ${lane.name} (${lane.type}) id=${e.id}`);
  return sub;
}

function getSubEntity(sub) {
  const all = dim().getEntities({ type: sub.lane.type });
  for (const e of all) if (e.id === sub.id) return e;
  return null;
}

// ---------- plan2 steering (diag-proven velocity method) ----------
const steerState = { hist: [], lastHopAt: -10, arrived: false };

function setVel(e, v) {
  try { e.setVelocity(v); return; } catch (err) { /* fall through */ }
  try {
    const c = e.getVelocity();
    e.applyImpulse({ x: v.x - c.x, y: v.y - c.y, z: v.z - c.z });
  } catch (err) { /* unloaded chunk; retried next tick */ }
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function steerTick() {
  const lane = S.lanes.find((l) => l.steer);
  if (!lane || !lane.sub || S.phaseIdx < 0) return;
  const e = getSubEntity(lane.sub);
  if (!e) return;
  const phase = PHASES[S.phaseIdx];
  const target = lane.targets[phase.target];
  const pos = e.location;
  const dx = target.x - pos.x, dz = target.z - pos.z;
  const d = Math.hypot(dx, dz);
  const tSec = elapsed;

  // --- door assist (the bed is inside the house; the door is the only way in)
  const doorC = { x: lane.door.x + 0.5, z: lane.door.z + 0.5 };
  const dDoor = Math.hypot(doorC.x - pos.x, doorC.z - pos.z);
  const targetInside = phase.target === "bed";
  const entityInside = pos.x < lane.door.x;
  if (dDoor < 2.0 && targetInside !== entityInside) setDoor(lane.door, true, "plan2 passing");
  else if (dDoor > 2.8) setDoor(lane.door, false, "plan2 passed");

  if (d <= 1.4) {
    if (!steerState.arrived) { steerState.arrived = true; log(`plan2 ARRIVED ${phase.name} at ${tSec - (S.phaseEndsAt - phase.dur)}s into phase`); }
    const vy = (() => { try { return e.getVelocity().y; } catch (err) { return 0; } })();
    setVel(e, { x: 0, y: vy, z: 0 });
    return;
  }
  steerState.arrived = false;
  const speed = clamp(d * 0.18, 0.10, 0.30);
  const vx = (dx / d) * speed, vz = (dz / d) * speed;
  // --- step assist: little forward progress while far from target -> hop
  steerState.hist.push({ t: tSec, x: pos.x, z: pos.z });
  while (steerState.hist.length && tSec - steerState.hist[0].t > 1.0) steerState.hist.shift();
  let hop = false;
  if (steerState.hist.length >= 3 && tSec - steerState.lastHopAt > 1.2) {
    const h0 = steerState.hist[0];
    const moved = Math.hypot(pos.x - h0.x, pos.z - h0.z);
    if (moved < 0.12 && d > 2.5) {
      hop = true;
      steerState.lastHopAt = tSec;
      const fx = Math.floor(pos.x + (dx / d) * 0.9), fz = Math.floor(pos.z + (dz / d) * 0.9);
      const fy = Math.floor(pos.y);
      log(`plan2 STUCK hop @ (${pos.x.toFixed(1)},${pos.z.toFixed(1)}) obstacle feet=${blockType(fx, fy, fz)} head=${blockType(fx, fy + 1, fz)} target=${phase.name} d=${d.toFixed(1)}`);
      const st = phaseStats(lane.sub, phase.name); if (st) st.stuck++;
    }
  }
  const vy = hop ? 0.45 : (() => { try { return e.getVelocity().y; } catch (err) { return 0; } })();
  setVel(e, { x: vx, y: vy, z: vz });
  const yaw = (Math.atan2(-vx, vz) * 180) / Math.PI;
  try { e.setRotation({ x: 0, y: yaw }); } catch (err) { /* ignore */ }
}

// ---------- stats / sampling ----------
function phaseStats(sub, phaseName) {
  const bySub = S.stats[sub.id] || (S.stats[sub.id] = {});
  return bySub[phaseName] || (bySub[phaseName] = { minDist: Infinity, arrivedAt: null, stuck: 0, slept: false });
}

function resetPhaseStats(phaseName) {
  // フェーズ開始時に消すのは「これから始まるフェーズ分」だけにする。
  // 全消しすると VERDICT 時点で最後のフェーズしか残らない (cycle0 実測)。
  for (const lane of S.lanes) {
    if (!lane.sub) continue;
    lane.sub.stillSamples = 0;
    lane.sub.stuckCounted = false;
    if (S.stats[lane.sub.id]) delete S.stats[lane.sub.id][phaseName];
  }
}

function sample() {
  const phase = PHASES[S.phaseIdx];
  const phaseT = elapsed - (S.phaseEndsAt - phase.dur);
  for (const lane of S.lanes) {
    const sub = lane.sub; if (!sub) continue;
    const e = getSubEntity(sub);
    if (!e) { log(`[${phase.name} t=${phaseT}] ${lane.name}: NOT FOUND`); continue; }
    const target = lane.targets[phase.target];
    const loc = e.location;
    const d = Math.hypot(loc.x - target.x, loc.z - target.z);
    const st = phaseStats(sub, phase.name);
    st.minDist = Math.min(st.minDist, d);
    if (d <= ARRIVE_DIST && st.arrivedAt === null) st.arrivedAt = phaseT;
    let sleeping = false;
    try { sleeping = !!e.isSleeping; } catch (err) { /* ignore */ }
    if (sleeping) st.slept = true;
    // stuck detection for the non-steered plans (sampling based)
    if (!lane.steer && phaseT > 30 && d > 3.0 && sub.lastPos) {
      const moved = Math.hypot(loc.x - sub.lastPos.x, loc.z - sub.lastPos.z);
      if (moved < 0.3) {
        sub.stillSamples++;
        if (sub.stillSamples >= 3 && !sub.stuckCounted) { sub.stuckCounted = true; st.stuck++; log(`${lane.name} STUCK in ${phase.name} @ (${loc.x.toFixed(1)},${loc.z.toFixed(1)}) dTarget=${d.toFixed(1)}`); }
      } else { sub.stillSamples = 0; sub.stuckCounted = false; }
    }
    sub.lastPos = { x: loc.x, z: loc.z };
    log(`[${phase.name} t=${phaseT}] ${lane.name} pos=(${loc.x.toFixed(1)},${loc.y.toFixed(1)},${loc.z.toFixed(1)}) dTarget(${phase.target})=${d.toFixed(1)} sleeping=${sleeping}`);
  }
}

function verdict() {
  for (const lane of S.lanes) {
    const sub = lane.sub; if (!sub) continue;
    for (const p of PHASES) {
      const st = (S.stats[sub.id] || {})[p.name];
      if (!st) { log(`[VERDICT cyc=${S.cycle}] ${lane.name} ${p.name}: no data`); continue; }
      const f = (v) => (v === Infinity ? "-" : v.toFixed(1));
      log(`[VERDICT cyc=${S.cycle}] ${lane.name} ${p.name}: minDist=${f(st.minDist)} arrived=${st.arrivedAt !== null ? `YES@${st.arrivedAt}s` : "NO"} stuck=${st.stuck} slept=${st.slept}`);
    }
  }
}

function announce(text) {
  try { dim().runCommand(`tellraw @a ${JSON.stringify({ rawtext: [{ text }] })}`); } catch (e) { /* no players */ }
  log(`ANNOUNCE ${text}`);
}

function startPhase(idx) {
  S.phaseIdx = idx;
  const p = PHASES[idx];
  S.phaseEndsAt = elapsed + p.dur;
  resetPhaseStats(p.name);
  steerState.hist = []; steerState.arrived = false;
  try { world.setTimeOfDay(p.tod); } catch (e) { /* ignore */ }
  for (const lane of S.lanes) {
    if (!lane.custom || !lane.sub) continue;
    const e = getSubEntity(lane.sub);
    if (e) { try { e.triggerEvent(p.event); } catch (err) { /* ignore */ } }
  }
  announce(`§e[3案実験] §fサイクル${S.cycle + 1} ─ ${p.label}（${p.dur}秒） §7案1:x600 / 案2:x760 / 案3:x920`);
}

// ---------- main loops ----------
system.runInterval(() => {
  try {
    elapsed++;
    if (S.stage === "ticking") {
      for (const def of LANES) {
        runCmd(`tickingarea remove exp3_${def.key}`);
        runCmd(`tickingarea add ${def.cx - 40} -64 -45 ${def.cx + 40} 96 45 exp3_${def.key} false`);
      }
      runCmd("tickingarea remove exp3_view");
      runCmd("tickingarea add 720 -64 20 800 96 75 exp3_view false");
      // 変数切り分け: ベッド屋外でも案3が成立しなかったため、残る差分である
      // 「時刻固定 (dodaylightcycle=false)」を疑い、自然な時刻進行に戻す。
      // ワールドに保存された false を上書きするため明示的に true を入れる。
      runCmd("gamerule dodaylightcycle true");
      runCmd("weather clear 100000");
      S.stage = "build";
      S.waitUntil = elapsed + 5;
      return;
    }
    if (S.stage === "build") {
      if (elapsed < S.waitUntil) return;
      if (S.laneIdx < LANES.length) {
        const def = LANES[S.laneIdx];
        const lane = buildLane(def);
        if (!lane) {
          // チャンク未読込などで地面が取れない場合は諦めずに再試行する
          // (再起動直後に tickingarea を張り直すと読込が間に合わない。
          //  2026-12-30 17:43 の run は全レーン未構築のまま空転した)
          S.buildFails = (S.buildFails || 0) + 1;
          if (S.buildFails % 10 === 1) {
            log(`lane ${def.key}: build retry ${S.buildFails} (ground not ready)`);
            runCmd(`tickingarea remove exp3_${def.key}`);
            runCmd(`tickingarea add ${def.cx - 40} -64 -45 ${def.cx + 40} 96 45 exp3_${def.key} false`);
          }
          if (S.buildFails > 120) { log(`lane ${def.key}: build GIVEN UP after 120 retries`); S.laneIdx++; S.buildFails = 0; }
          S.waitUntil = elapsed + 3;
          return;
        }
        S.buildFails = 0;
        S.lanes.push(lane);
        spawnOrAdopt(lane, true);
        S.laneIdx++;
        return;
      }
      if (!S.view) {
        const v = buildViewpoint();
        if (!v) {
          S.viewFails++;
          if (S.viewFails % 10 === 1) log(`viewpoint: build retry ${S.viewFails} (ground not ready)`);
          if (S.viewFails <= 120) { S.waitUntil = elapsed + 3; return; }
          log("viewpoint: build GIVEN UP after 120 retries; continuing without it");
          S.view = { x: null }; // marker: do not retry forever
        } else {
          S.view = v;
          runCmd(`setworldspawn 760 ${v.y} 50`);
          log(`world spawn set to viewpoint (760,${v.y},50)`);
        }
      }
      S.stage = "run";
      S.cycle = 0;
      startPhase(0);
      return;
    }
    // run stage
    if (elapsed >= S.phaseEndsAt) {
      if (S.phaseIdx + 1 < PHASES.length) { startPhase(S.phaseIdx + 1); return; }
      verdict();
      S.cycle++;
      // re-adopt anyone who went missing; reset anyone who left the lane
      // area entirely (that cycle's data is already recorded in the verdict)
      for (const lane of S.lanes) {
        if (!lane.sub || !getSubEntity(lane.sub)) { spawnOrAdopt(lane); continue; }
        const e = getSubEntity(lane.sub);
        const stray = Math.hypot(e.location.x - lane.spawn.x, e.location.z - lane.spawn.z);
        if (stray > 40) {
          try { e.teleport(lane.spawn); log(`RESET ${lane.name}: strayed ${stray.toFixed(1)} blocks from lane, returned to spawn pad`); }
          catch (err) { log(`RESET ${lane.name} failed: ${err}`); }
        }
      }
      startPhase(0);
      return;
    }
    const phase = PHASES[S.phaseIdx];
    const phaseT = elapsed - (S.phaseEndsAt - phase.dur);
    if (phaseT > 0 && phaseT % 10 === 0) sample();
  } catch (e) { log(`harness error: ${e}`); }
}, 20);

system.runInterval(() => {
  try { if (S.stage === "run") steerTick(); } catch (e) { /* steering retried */ }
}, 4);

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const p = ev.player;
  system.run(() => {
    try {
      p.sendMessage("§e[3案実験] 住民の「決まった場所へ行く生活」比較実験場です");
      p.sendMessage("§f案1 コウタ（現行の体）§7 … x=600 のレーン（白い柱）");
      p.sendMessage("§f案2 ソラ（スクリプト操舵）§7 … x=760 のレーン（橙の柱）");
      p.sendMessage("§f案3 ムラタ（村人本体）§7 … x=920 のレーン（緑の柱）");
      p.sendMessage("§7各レーンとも 西=家(ベッド+ドア) / 中央=仕事場(コンポスター) / 東=広場(鐘)。");
      p.sendMessage("§7フェーズは 昼→夕→夜 の順に自動で巡ります（1周 約11分）。時刻は固定式なので /time set でも切り替わりますが、次のフェーズで自動に戻ります。");
    } catch (e) { /* ignore */ }
  });
  // 観覧地点へご案内する。構築が済んでいない間は少し待って再試行する
  // (サーバー再起動直後はレーン構築に数十秒かかる)。
  let tries = 0;
  const tryTeleport = () => {
    tries++;
    const v = S.view;
    if (v && v.x !== null && v.x !== undefined) {
      try {
        p.teleport({ x: v.x, y: v.y, z: v.z }, { rotation: { x: 0, y: 180 } });
        try { p.setSpawnPoint({ dimension: dim(), x: Math.floor(v.x), y: v.y, z: Math.floor(v.z) }); } catch (e) { /* ignore */ }
        try { p.sendMessage("§e[3案実験] §f観覧地点にご案内しました。目の前（北）が案2レーン、左手（西）が案1、右手（東）が案3です。足元の看板もご覧ください。"); } catch (e) { /* ignore */ }
        log(`player ${p.name} guided to viewpoint`);
        return;
      } catch (e) { /* チャンク未読込など。次回再試行 */ }
    }
    if (tries < 20) system.runTimeout(tryTeleport, 40);
    else log(`player ${p.name}: viewpoint teleport gave up after ${tries} tries`);
  };
  system.runTimeout(tryTeleport, 40);
});

log("harness loaded");

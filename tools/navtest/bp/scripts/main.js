// ============================================================
// navtest: NPC 歩行 / POI ナビゲーションの根本原因を切り分ける測定ハーネス。
// 本番住民 (autocity:resident) と同等の被験体を変種ごとに平坦な更地へ置き、
// ベッド (sleep) / 仕事ブロック (work) / 鐘 (gather) への到達を実測する。
// 対照としてバニラ村人 (minecraft:villager_v2) のアリーナも並べる。
// フェーズはスクリプトが時刻とイベントで駆動し、10秒ごとに位置と
// POI までの距離を console.log へ出す (BDS の console.log が記録先)。
// ============================================================
import { world, system, BlockPermutation } from "@minecraft/server";

const ARENAS = [
  { key: "fix7close", subjects: ["navtest:fix7", "navtest:fix7"], pois: 2 },
  { key: "fix8close", subjects: ["navtest:fix8", "navtest:fix8"], pois: 2 },
  { key: "vanilla", subjects: ["minecraft:villager_v2", "minecraft:villager_v2"], pois: 2 },
];
const ARENA_DX = 140;

// ===== Round 3: フィールドモード (コンポーネント二分探索) =====
// true の間はアリーナ測定の代わりに、全被験体を1つの平地へ並べ、
// 「スポーン位置から 5 ブロック以上動いたか」だけを測る。
const FIELD_MODE = true;
const FIELD_SUBJECTS = [
  { key: "iso_move", type: "navtest:iso_move", poi: "composter" },
  { key: "iso_sleep", type: "navtest:iso_sleep", poi: "bed" },
  { key: "iso_work", type: "navtest:iso_work", poi: "composter" },
];
const field = { stage: 0, idx: 0, tickingAt: -1, observeUntil: -1, done: false, subs: [] };

function fieldSetupSubject(i) {
  const def = FIELD_SUBJECTS[i];
  const x = i * 44;
  const gy = findGroundY(x, 0);
  if (gy === null) { console.log(`[navtest][field] ${def.key}: ground not found`); return false; }
  runCmd(`fill ${x - 17} ${gy} -17 ${x + 17} ${gy} 17 minecraft:stone`);
  runCmd(`fill ${x - 17} ${gy + 1} -17 ${x + 17} ${gy + 3} 17 minecraft:air`);
  runCmd(`fill ${x - 17} ${gy + 4} -17 ${x + 17} ${gy + 6} 17 minecraft:air`);
  let poi = null;
  if (def.poi === "composter") {
    setBlock(x + 8, gy + 1, 0, "minecraft:composter");
    poi = { x: x + 8, y: gy + 1, z: 0 };
  } else if (def.poi === "bed") {
    placeBed(x + 8, gy + 1, 0);
    poi = { x: x + 8, y: gy + 1, z: 0 };
  }
  const e = spawnSubject(def.type, { x: x + 0.5, y: gy + 1, z: 0.5 });
  if (!e) { console.log(`[navtest][field] ${def.key}: spawn failed`); return false; }
  try { e.nameTag = def.key; } catch (err) { /* ignore */ }
  field.subs.push({ key: def.key, type: def.type, id: e.id, sx: x + 0.5, sz: 0.5, maxDist: 0, poi, dPoiMin: Infinity, slept: false });
  console.log(`[navtest][field] spawned ${def.key} (${def.type}) @ ${x},${gy + 1},0 poi=${def.poi || "none"}`);
  return true;
}

function fieldSample() {
  for (const s of field.subs) {
    const all = dim().getEntities({ type: s.type });
    const e = all.find((en) => en.id === s.id);
    if (!e) { console.log(`[navtest][field] ${s.key}: NOT FOUND`); continue; }
    const d = Math.hypot(e.location.x - s.sx, e.location.z - s.sz);
    s.maxDist = Math.max(s.maxDist, d);
    let poiStr = "";
    if (s.poi) {
      const dp = Math.hypot(e.location.x - s.poi.x, e.location.z - s.poi.z);
      s.dPoiMin = Math.min(s.dPoiMin, dp);
      let sleeping = false;
      try { sleeping = !!e.isSleeping; } catch (err) { /* ignore */ }
      if (sleeping) s.slept = true;
      poiStr = ` dPoi=${dp.toFixed(1)} dPoiMin=${s.dPoiMin === Infinity ? "-" : s.dPoiMin.toFixed(1)} sleeping=${sleeping}`;
    }
    console.log(`[navtest][field t=${elapsed}] ${s.key} pos=(${e.location.x.toFixed(1)},${e.location.z.toFixed(1)}) distFromSpawn=${d.toFixed(1)} max=${s.maxDist.toFixed(1)}${poiStr}`);
  }
}

function fieldVerdict() {
  for (const s of field.subs) {
    if (s.poi) {
      console.log(`[navtest][FIELD-VERDICT] ${s.key} (${s.type}): dPoiMin=${s.dPoiMin === Infinity ? "-" : s.dPoiMin.toFixed(1)} slept=${s.slept} ${s.dPoiMin <= 2.0 ? "ARRIVES" : "NO-ARRIVAL"}`);
    } else {
      console.log(`[navtest][FIELD-VERDICT] ${s.key} (${s.type}): maxDist=${s.maxDist.toFixed(1)} ${s.maxDist >= 5 ? "MOVES" : "FROZEN"}`);
    }
  }
  console.log("[navtest] field measurement complete.");
}

function fieldTick() {
  if (field.stage === 0) {
    if (field.tickingAt < 0) {
      runCmd("tickingarea add -30 -64 -30 190 96 30 fld0 false");
      runCmd("tickingarea add 190 -64 -30 430 96 30 fld1 false");
      try { world.setTimeOfDay(15000); } catch (e) { /* ignore */ }
      field.tickingAt = elapsed;
      return;
    }
    if (elapsed - field.tickingAt < 6) return;
    field.stage = 1;
    return;
  }
  if (field.stage === 1) {
    if (field.idx < FIELD_SUBJECTS.length) {
      if (fieldSetupSubject(field.idx)) field.idx++;
      return;
    }
    field.stage = 2;
    field.observeUntil = elapsed + 150;
    console.log("[navtest][field] observation started (150s)");
    return;
  }
  if (field.stage === 2) {
    if (elapsed % 10 === 0) fieldSample();
    if (elapsed >= field.observeUntil && !field.done) { field.done = true; fieldVerdict(); }
  }
}

const PHASES = [
  { name: "claim", dur: 120, tod: 6000, event: null },
  { name: "work", dur: 240, tod: 3000, event: "autocity:start_work" },
  { name: "gather", dur: 180, tod: 9500, event: "autocity:start_gather" },
  { name: "sleep", dur: 240, tod: 15000, event: "autocity:start_sleep" },
];

const state = {
  started: false,
  setupIdx: 0,
  tickingAddedAt: -1,
  setupDoneAt: -1,
  phaseIdx: -1,
  phaseEndsAt: -1,
  verdictDone: false,
  subjects: [], // {name, arena, type, custom, bedA, bedB, jobA, jobB, bell, mins:{phase:{bed,job,bell,partner,slept}}}
};
let elapsed = 0; // seconds since harness start (1s interval)

function dim() { return world.getDimension("overworld"); }

function findGroundY(x, z) {
  // 注意: @minecraft/server 1.16.0 では Block.isSolid が undefined を返す
  // (実測 2026-12-30)。地面判定は typeId が air でないことで行う。
  const d = dim();
  let sawBlock = false;
  for (let y = 120; y >= -63; y--) {
    try {
      const b = d.getBlock({ x, y, z });
      if (b) {
        sawBlock = true;
        if (b.typeId !== "minecraft:air") return y;
      }
    } catch (e) { /* not loaded yet */ }
  }
  if (!sawBlock) console.log(`[navtest] findGroundY(${x},${z}): no blocks readable at all (chunk unloaded?)`);
  return null;
}

function runCmd(cmd) {
  try { const r = dim().runCommand(cmd); return r.successCount; }
  catch (e) { console.log(`[navtest] cmd failed: ${cmd} -> ${e}`); return 0; }
}

function flattenArena(cx, gy) {
  // 中心列の地面高さに合わせて 56x48 を整地する (fill 上限 32768/回に収める)
  for (const [x1, x2] of [[cx - 28, cx - 1], [cx, cx + 27]]) {
    runCmd(`fill ${x1} ${gy} -24 ${x2} ${gy} 24 minecraft:stone`);
    runCmd(`fill ${x1} ${gy + 1} -24 ${x2} ${gy + 3} 24 minecraft:air`);
    runCmd(`fill ${x1} ${gy + 4} -24 ${x2} ${gy + 6} 24 minecraft:air`);
  }
}

function setBlock(x, y, z, type) {
  try { dim().getBlock({ x, y, z }).setType(type); return true; }
  catch (e) { console.log(`[navtest] setBlock ${type} @ ${x},${y},${z} failed: ${e}`); return false; }
}

function placeBed(x, y, z) {
  // setType("minecraft:bed") だけでは単独ブロックになり、バニラ村人すら
  // 寝なかった (round 1 実測)。foot + head の2ブロックを状態つきで置く。
  try {
    const foot = BlockPermutation.resolve("minecraft:bed", { direction: 0, head_piece: false, occupied: false });
    const head = BlockPermutation.resolve("minecraft:bed", { direction: 0, head_piece: true, occupied: false });
    dim().getBlock({ x, y, z }).setPermutation(foot);
    dim().getBlock({ x, y, z: z + 1 }).setPermutation(head);
    const fs = dim().getBlock({ x, y, z }).permutation.getAllStates();
    const hs = dim().getBlock({ x, y, z: z + 1 }).permutation.getAllStates();
    console.log(`[navtest] bed @ ${x},${z}: foot=${JSON.stringify(fs)} head=${JSON.stringify(hs)}`);
    return true;
  } catch (e) { console.log(`[navtest] placeBed @ ${x},${y},${z} failed: ${e}`); return false; }
}

function blockType(x, y, z) {
  try { const b = dim().getBlock({ x, y, z }); return b ? b.typeId : "none"; }
  catch (e) { return "unloaded"; }
}

function spawnSubject(type, loc) {
  try { return dim().spawnEntity(type, loc); }
  catch (e) {
    try {
      dim().runCommand(`summon ${type} ${loc.x} ${loc.y} ${loc.z}`);
      const near = dim().getEntities({ type, location: loc, maxDistance: 3 });
      return near[0] || null;
    } catch (e2) { console.log(`[navtest] spawn ${type} failed: ${e} / ${e2}`); return null; }
  }
}

let probed = false;
function probeColumn() {
  if (probed) return;
  probed = true;
  const ys = [100, 64, 32, 0, -30, -50, -58, -60, -61, -62, -63];
  const parts = ys.map((y) => `y${y}=${blockType(0, y, 0)}`);
  console.log(`[navtest][probe] column (0,0): ${parts.join(" ")}`);
  try {
    const b = dim().getBlock({ x: 0, y: -61, z: 0 });
    console.log(`[navtest][probe] block(0,-61,0): type=${b ? b.typeId : "null"} isSolid=${b ? b.isSolid : "-"}`);
  } catch (e) { console.log(`[navtest][probe] getBlock(0,-61,0) threw: ${e}`); }
}

function addTickingArea(i) {
  const cx = i * ARENA_DX;
  // チャンクを読ませるため、先に広めの tickingarea を張ってから数秒待つ
  try {
    const r = dim().runCommand(`tickingarea add ${cx - 36} -64 -34 ${cx + 36} 96 34 nav${i} false`);
    console.log(`[navtest] tickingarea add arena ${i}: successCount=${r.successCount}`);
  } catch (e) { console.log(`[navtest] tickingarea add failed for arena ${i}: ${e}`); }
}

function setupArena(i) {
  const a = ARENAS[i];
  const cx = i * ARENA_DX;
  const gy = findGroundY(cx, 0);
  if (gy === null) { console.log(`[navtest] arena ${a.key}: ground not found (chunk not loaded?)`); return false; }
  flattenArena(cx, gy);
  const top = gy + 1;
  const beds = [], jobs = [];
  for (let k = 0; k < a.pois; k++) {
    const bed = { x: cx - 8, y: top, z: -6 + k * 4 };
    const job = { x: cx + 8, y: top, z: -6 + k * 4 };
    placeBed(bed.x, bed.y, bed.z);
    setBlock(job.x, job.y, job.z, "minecraft:composter");
    beds.push(bed); jobs.push(job);
  }
  const bell = { x: cx, y: top, z: 12 };
  setBlock(bell.x, bell.y, bell.z, "minecraft:bell");
  console.log(`[navtest] arena ${a.key} @ cx=${cx} ground=${gy}: beds=${beds.length} jobs=${jobs.length} bell=${blockType(bell.x, bell.y, bell.z)}`);
  const counters = {};
  a.subjects.forEach((type, s) => {
    const loc = { x: cx + (s - (a.subjects.length - 1) / 2) * 2, y: top, z: 0.5 };
    const e = spawnSubject(type, loc);
    if (!e) { console.log(`[navtest] arena ${a.key}: subject ${type} spawn failed`); return; }
    counters[type] = (counters[type] || 0) + 1;
    const name = `${a.key}-${type.split(":")[1]}${counters[type]}`;
    try { e.nameTag = name; } catch (err) { /* ignore */ }
    state.subjects.push({
      name, arena: a.key, type, custom: type !== "minecraft:villager_v2", id: e.id,
      beds, jobs, bell, mins: {},
    });
    console.log(`[navtest] spawned ${name} (${type}) @ ${loc.x},${loc.y},${loc.z}`);
  });
  return true;
}

function getEntity(sub) {
  const all = dim().getEntities({ type: sub.type });
  for (const e of all) { if (e.id === sub.id) return e; }
  return null;
}

function hdist(loc, p) { return Math.hypot(loc.x - (p.x + 0.5), loc.z - (p.z + 0.5)); }

function sample(phaseName) {
  for (const sub of state.subjects) {
    const e = getEntity(sub);
    if (!e) { console.log(`[navtest][${phaseName}] ${sub.name}: NOT FOUND`); continue; }
    const loc = e.location;
    const dBed = Math.min(...sub.beds.map((b) => hdist(loc, b)));
    const dJob = Math.min(...sub.jobs.map((b) => hdist(loc, b)));
    const dBell = hdist(loc, sub.bell);
    let dPartner = -1;
    const other = state.subjects.find((o) => o.arena === sub.arena && o.name !== sub.name);
    if (other) {
      const oe = getEntity(other);
      if (oe) dPartner = Math.hypot(loc.x - oe.location.x, loc.z - oe.location.z);
    }
    let sleeping = false;
    try { sleeping = !!e.isSleeping; } catch (err) { /* ignore */ }
    let variant = "-";
    try { const vc = e.getComponent("minecraft:variant"); if (vc) variant = vc.value; } catch (err) { /* ignore */ }
    const m = sub.mins[phaseName] || (sub.mins[phaseName] = { bed: 1e9, job: 1e9, bell: 1e9, partner: 1e9, slept: false });
    m.bed = Math.min(m.bed, dBed); m.job = Math.min(m.job, dJob);
    m.bell = Math.min(m.bell, dBell); if (dPartner >= 0) m.partner = Math.min(m.partner, dPartner);
    if (sleeping) m.slept = true;
    console.log(`[navtest][${phaseName} t=${elapsed}] ${sub.name} pos=(${loc.x.toFixed(1)},${loc.y.toFixed(1)},${loc.z.toFixed(1)}) dBed=${dBed.toFixed(1)} dJob=${dJob.toFixed(1)} dBell=${dBell.toFixed(1)} dPartner=${dPartner >= 0 ? dPartner.toFixed(1) : "-"} sleeping=${sleeping} variant=${variant}`);
  }
}

function startPhase(idx) {
  const p = PHASES[idx];
  state.phaseIdx = idx;
  state.phaseEndsAt = elapsed + p.dur;
  try { world.setTimeOfDay(p.tod); } catch (e) { /* ignore */ }
  if (p.event) {
    for (const sub of state.subjects) {
      if (!sub.custom) continue;
      const e = getEntity(sub);
      if (e) { try { e.triggerEvent(p.event); } catch (err) { /* ignore */ } }
    }
  }
  console.log(`[navtest] PHASE ${p.name} started (tod=${p.tod}, event=${p.event || "none"})`);
}

function verdict() {
  for (const sub of state.subjects) {
    const w = sub.mins.work || {}, g = sub.mins.gather || {}, s = sub.mins.sleep || {};
    const f = (v) => (v === undefined || v >= 1e8 ? "n/a" : v.toFixed(1));
    const pass = (v) => (v !== undefined && v <= 3.0 ? "PASS" : "FAIL");
    console.log(`[navtest][VERDICT] ${sub.name} (${sub.type}): work dJobMin=${f(w.job)} ${pass(w.job)} | gather dBellMin=${f(g.bell)} ${pass(g.bell)} dPartnerMin=${f(g.partner)} ${pass(g.partner)} | sleep dBedMin=${f(s.bed)} ${pass(s.bed)} slept=${!!s.slept}`);
  }
  console.log("[navtest] measurement run complete. Idle logging continues every 60s.");
}

system.runInterval(() => {
  try {
    elapsed++;
    if (FIELD_MODE) { fieldTick(); return; }
    if (!state.started) {
      if (state.setupIdx < ARENAS.length) {
        if (state.tickingAddedAt < 0) { addTickingArea(state.setupIdx); state.tickingAddedAt = elapsed; return; }
        if (state.setupIdx === 0 && elapsed - state.tickingAddedAt === 3) probeColumn();
        if (elapsed - state.tickingAddedAt < 6) return; // チャンク読み込み待ち
        if (setupArena(state.setupIdx)) { state.setupIdx++; state.tickingAddedAt = -1; }
        return;
      }
      state.started = true;
      state.setupDoneAt = elapsed;
      startPhase(0);
      return;
    }
    const phase = PHASES[state.phaseIdx];
    const inPhase = elapsed - (state.phaseEndsAt - phase.dur);
    if (state.phaseIdx < PHASES.length - 1 || !state.verdictDone) {
      if (elapsed >= state.phaseEndsAt) {
        if (state.phaseIdx + 1 < PHASES.length) { startPhase(state.phaseIdx + 1); return; }
        if (!state.verdictDone) {
          state.verdictDone = true;
          verdict();
          // 元の生活に戻す: 昼にして work グループへ
          try { world.setTimeOfDay(6000); } catch (e) { /* ignore */ }
          for (const sub of state.subjects) {
            if (!sub.custom) continue;
            const e = getEntity(sub);
            if (e) { try { e.triggerEvent("autocity:start_work"); } catch (err) { /* ignore */ } }
          }
          return;
        }
      }
      // probe: claim フェーズ中に variant 切替イベントを打ち、読み戻しで
      // triggerEvent が実際にコンポーネントグループを変えるか検証する
      if (phase.name === "claim" && (inPhase === 10 || inPhase === 25)) {
        const ev = inPhase === 10 ? "navtest:set_a" : "navtest:set_b";
        for (const sub of state.subjects) {
          if (sub.type !== "navtest:probe" && sub.type !== "navtest:probe26") continue;
          const e = getEntity(sub);
          if (e) { try { e.triggerEvent(ev); } catch (err) { /* ignore */ } }
        }
        console.log(`[navtest] probe event ${ev} triggered`);
      }
      if (inPhase % 10 === 0) sample(phase.name);
    } else if (elapsed % 60 === 0) {
      sample("idle");
    }
  } catch (e) { console.log(`[navtest] harness error: ${e}`); }
}, 20);

console.log("[navtest] harness loaded");

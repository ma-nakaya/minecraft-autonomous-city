// Autocity resident render diagnosis rig.
// On first player spawn: builds a stone platform, summons 7 test entities in a
// row (A,B,C,D,E,G,H), name-tags them, sets day/clear. A respawn guard keeps
// the row complete. All markers logged with [diag] prefix.
// Exhibits beyond the row: the magical beast (hanazuno), a maintenance
// machine (hakari), a flying great bird (kiriwatari, script-steered orbit),
// and a giant river lord (okawanushi, script-steered swim in a built pond).
import { world, system, EntityDamageCause } from "@minecraft/server";

const TESTS = [
  { type: "autocity_diag:test_a", tag: "A_prod" },
  { type: "autocity_diag:test_b", tag: "B_direct" },
  { type: "autocity_diag:test_c", tag: "C_alpha" },
  { type: "autocity_diag:test_d", tag: "D_vanilla" },
  { type: "autocity_diag:test_e", tag: "E_variant" },
  { type: "autocity_diag:test_g", tag: "G_v3clone" },
  { type: "autocity_diag:test_h", tag: "H_bob" },
];

// Custom magical beast exhibit: fully original geometry (no vanilla base).
const BEAST = { type: "autocity_diag:hanazuno", tag: "花角シカ はなづの" };
let beastHome = null;

// Maintenance machine exhibit (STORY_BIBLE 5.10): walks the platform.
const MACHINE = { type: "autocity_diag:hakari", tag: "門番測量機 はかり" };
let machineHome = null;

// Flying exhibit: the wind pillar's great bird. Script-steered circular
// flight above the platform (flapping is client-side animation).
const FLYER = { type: "autocity_diag:kiriwatari", tag: "霧運び大鳥 きりわたり" };
let flyerCenter = null;
const FLYER_RADIUS = 12;
let flyerAngle = 0;

// Giant aquatic exhibit: the river lord. Script-steered circuit swim in a
// pond built west of the platform; dorsal fin breaks the surface.
const SWIMMER = { type: "autocity_diag:okawanushi", tag: "大河の主 おおかわぬし" };
let pond = null; // {x0,x1,z0,z1,baseY}
let swimWaypoints = null;
let swimIdx = 0;

// Hostile exhibit: the stagnation-fire beast "tamarihi" (a greater
// yodomi-gari). Lives on a scorched territory east of the platform, chases
// players (vanilla targeting + script pursuit assist for creative players),
// and breathes a jet of stagnation flame (custom particles + real ignition
// and damage) driven from the steering interval below.
const HOSTILE = { type: "autocity_diag:tamarihi", tag: "澱み火獣 たまりび" };
let hostileHome = null;
const hostileState = { cooldownUntil: 0, breathUntil: 0, breathing: false };

// Race NPC exhibits (STORY_BIBLE 1.5): caravan lizardman, record-keeper
// dark elf, smith dwarf. Resident-type: stroll a plaza south of the row,
// look at players, no hostility. Spawn is check-first so a re-run of
// setup() after a server restart does not duplicate them.
const RACES = [
  { type: "autocity_diag:lizardman", tag: "リザードマン ザハル", dx: 2.5 },
  { type: "autocity_diag:darkelf", tag: "ダークエルフ エルナ", dx: 6.5 },
  { type: "autocity_diag:dwarf", tag: "ドワーフ バルグ", dx: 10.5 },
];
let raceHomes = null;

// 3D-accessory residents (2026-12-30): production residents rebuilt on a
// cloned villager_v2 geometry (geometry.autocity_resident) with real
// geometry accessories (straw hat for Aoi, glasses for Shiori) and
// 128x256 textures. Staged here first: if faces/skins break, production
// is never touched. Spawn is check-first via ensureRace, same as races.
const RES3D = [
  { type: "autocity_diag:res3d_aoi", tag: "立体 アオイ", dx: 16.5 },
  { type: "autocity_diag:res3d_shiori", tag: "立体 シオリ", dx: 20.5 },
];
let res3dHomes = null;

// ==== HOMURABANE boss exhibit ====
// A MonHun-grammar wyvern boss: script-steered state machine (charge / tail
// spin / fireball / takeoff-dive / enrage roar). Part breaks are tracked
// from the attacker's position at hurt time (front = head pool, back =
// tail pool) with an HP-fraction polling fallback. Client visuals switch
// via client_sync entity properties: autocity_diag:anim (int 0..7),
// enraged, tail_cut, head_scar.
const BOSS = { type: "autocity_diag:homurabane", tag: "焔翼飛竜 ほむらばね" };
const FIREBALL_TYPE = "autocity_diag:homura_fireball";
const TAILTIP_TYPE = "autocity_diag:homura_tailtip";
const BOSS_MAX_HP = 320;
const BOSS_HEAD_BREAK = 70;
const BOSS_TAIL_BREAK = 70;
const ANIM_FOR_MODE = {
  idle: 0, chase: 1, return: 1, charge: 3, tailspin: 4,
  fireball: 5, bite: 5, takeoff: 2, fly: 2, dive: 6, roar: 7,
};
let bossHome = null;
let bossState = null;
const fireballs = [];

function newBossState() {
  return {
    mode: "idle", t: 0, cd: 80, attacks: 0,
    enraged: false, scarred: false, tailCut: false,
    headDmg: 0, tailDmg: 0,
    dirX: 0, dirZ: 1, spinYaw: 0, flyAngle: 0,
    diveTarget: null, hitDone: false, lastAnim: -1,
    wanderX: 0, wanderZ: 0, wanderT: 0, deadAt: -1, lastTry: 0,
  };
}

function setBossProp(e, name, value) {
  try {
    e.setProperty(name, value);
  } catch (err) {
    // property API guard: visuals degrade, logic continues
  }
}

function setBossAnim(e, n) {
  if (!bossState || bossState.lastAnim === n) return;
  bossState.lastAnim = n;
  setBossProp(e, "autocity_diag:anim", n);
}

function bossSay(text) {
  try {
    world.sendMessage(`§6【焔翼飛竜ほむらばね】§r ${text}`);
  } catch (err) {
    // ignore
  }
}

function bossSound(dim, loc, id, pitch) {
  try {
    dim.runCommand(
      `playsound ${id} @a ${loc.x.toFixed(1)} ${loc.y.toFixed(1)} ${loc.z.toFixed(1)} 1.0 ${pitch || 1.0}`
    );
  } catch (err) {
    // sound is decorative only
  }
}

function bossParticles(dim, loc, id, n, spread) {
  for (let i = 0; i < n; i++) {
    try {
      dim.spawnParticle(id, {
        x: loc.x + (Math.random() - 0.5) * spread,
        y: loc.y + Math.random() * 1.5,
        z: loc.z + (Math.random() - 0.5) * spread,
      });
    } catch (err) {
      return;
    }
  }
}

function bossForward(e) {
  const yaw = (e.getRotation().y * Math.PI) / 180;
  return { x: -Math.sin(yaw), z: Math.cos(yaw) };
}

function faceBoss(e, tx, tz) {
  const pos = e.location;
  const dx = tx - pos.x;
  const dz = tz - pos.z;
  if (Math.abs(dx) + Math.abs(dz) < 0.01) return;
  const yaw = (Math.atan2(-dx, dz) * 180) / Math.PI;
  try {
    e.setRotation({ x: 0, y: yaw });
  } catch (err) {
    // ignore
  }
}

function bossVel(e, tx, ty, tz, speed) {
  const pos = e.location;
  const dx = tx - pos.x;
  const dy = ty - pos.y;
  const dz = tz - pos.z;
  const d = Math.hypot(dx, dy, dz);
  if (d < 0.001) {
    setVel(e, { x: 0, y: 0, z: 0 });
    return 0;
  }
  setVel(e, { x: (dx / d) * speed, y: (dy / d) * speed, z: (dz / d) * speed });
  return d;
}

function bossGroundVy(e) {
  return clamp((bossHome.y - e.location.y) * 0.6, -0.55, 0.35);
}

function nearestPlayerTo(dim, loc, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of dim.getPlayers()) {
    const d = Math.hypot(p.location.x - loc.x, p.location.z - loc.z);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ? { player: best, dist: bestD } : null;
}

function bossHitPlayer(p, amount, e, kb) {
  try {
    p.applyDamage(amount, {
      cause: EntityDamageCause.entityAttack,
      damagingEntity: e,
    });
  } catch (err) {
    try {
      p.applyDamage(amount);
    } catch (err2) {
      // creative players shrug it off; the hit still reads
    }
  }
  if (kb) {
    const pos = e.location;
    const pp = p.location;
    const dx = pp.x - pos.x;
    const dz = pp.z - pos.z;
    const d = Math.hypot(dx, dz) || 1;
    try {
      p.applyImpulse({ x: (dx / d) * kb, y: 0.38, z: (dz / d) * kb });
    } catch (err) {
      // ignore
    }
  }
}

function findBoss(dim) {
  if (!bossHome) return null;
  let found;
  try {
    found = dim.getEntities({
      type: BOSS.type,
      location: bossHome,
      maxDistance: 90,
    });
  } catch (err) {
    // Arena chunk not loaded/ticking: treat as "not observable", not dead.
    return null;
  }
  return found.length ? found[0] : null;
}

function spawnBoss(dim) {
  try {
    const e = dim.spawnEntity(BOSS.type, bossHome);
    e.nameTag = BOSS.tag;
    bossState = newBossState();
    setBossProp(e, "autocity_diag:anim", 0);
    setBossProp(e, "autocity_diag:enraged", false);
    setBossProp(e, "autocity_diag:tail_cut", false);
    setBossProp(e, "autocity_diag:head_scar", false);
    log(`spawned boss ${BOSS.tag} at ${bossHome.x},${bossHome.y},${bossHome.z}`);
    return e;
  } catch (err) {
    log(`boss spawn failed: ${err}`);
    return null;
  }
}

function endBossAttack(st, next) {
  st.mode = next;
  st.t = 0;
  st.cd = st.enraged ? 13 : 20;
  st.attacks++;
}

function checkBossBreaks(dim, e) {
  const st = bossState;
  if (!st) return;
  const pos = e.location;
  if (!st.scarred && st.headDmg >= BOSS_HEAD_BREAK) {
    st.scarred = true;
    setBossProp(e, "autocity_diag:head_scar", true);
    bossParticles(dim, { x: pos.x, y: pos.y + 3, z: pos.z },
      "minecraft:basic_smoke_particle", 8, 2);
    bossSound(dim, pos, "random.break", 0.8);
    bossSay("頭部に傷が入った！（部位破壊：頭）");
  }
  if (!st.tailCut && st.tailDmg >= BOSS_TAIL_BREAK) {
    st.tailCut = true;
    setBossProp(e, "autocity_diag:tail_cut", true);
    const fwd = bossForward(e);
    try {
      const tip = dim.spawnEntity(TAILTIP_TYPE, {
        x: pos.x - fwd.x * 6.4,
        y: bossHome ? bossHome.y : pos.y,
        z: pos.z - fwd.z * 6.4,
      });
      tip.nameTag = "ほむらばねの尾";
      try {
        tip.setRotation({ x: 0, y: e.getRotation().y });
      } catch (err) {
        // ignore
      }
    } catch (err) {
      log(`tailtip spawn failed: ${err}`);
    }
    bossParticles(dim, pos, "minecraft:basic_smoke_particle", 10, 3);
    bossSound(dim, pos, "random.break", 0.7);
    bossSay("尻尾が切れた！（部位破壊：尻尾）落ちた尾が剥ぎ取りの証になる。");
  }
}

function spawnBossFireball(dim, e, target, spreadRad) {
  const pos = e.location;
  const fwd = bossForward(e);
  const sx = pos.x + fwd.x * 5.9;
  const sy = pos.y + 2.5;
  const sz = pos.z + fwd.z * 5.9;
  const tp = target.location;
  let dx = tp.x - sx;
  let dy = tp.y + 1.2 - sy;
  let dz = tp.z - sz;
  const d = Math.hypot(dx, dy, dz) || 1;
  dx /= d;
  dy /= d;
  dz /= d;
  const cs = Math.cos(spreadRad);
  const sn = Math.sin(spreadRad);
  const rx = dx * cs - dz * sn;
  const rz = dx * sn + dz * cs;
  let fe;
  try {
    fe = dim.spawnEntity(FIREBALL_TYPE, { x: sx, y: sy, z: sz });
  } catch (err) {
    log(`fireball spawn failed: ${err}`);
    return;
  }
  fireballs.push({ e: fe, vx: rx * 0.95, vy: dy * 0.95, vz: rz * 0.95, life: 0 });
}

function explodeFireball(dim, f) {
  let pos;
  try {
    pos = f.e.location;
  } catch (err) {
    return;
  }
  const enraged = bossState && bossState.enraged;
  for (const p of dim.getPlayers()) {
    const pl = p.location;
    const d = Math.hypot(pl.x - pos.x, pl.z - pos.z);
    if (d < 3.4) {
      const dmg = Math.max(
        3,
        Math.round(9 * (1 - d / 5) * (enraged ? 1.25 : 1))
      );
      try {
        p.applyDamage(dmg);
      } catch (err) {
        // creative: no damage, explosion still reads
      }
    }
  }
  bossParticles(dim, pos, "minecraft:basic_flame_particle", 10, 2.5);
  bossParticles(dim, pos, "minecraft:basic_smoke_particle", 6, 3);
  bossSound(dim, pos, "random.explode", 1.15);
  try {
    const bx = Math.floor(pos.x);
    const by = Math.floor(pos.y);
    const bz = Math.floor(pos.z);
    const at = dim.getBlock({ x: bx, y: by, z: bz });
    const below = dim.getBlock({ x: bx, y: by - 1, z: bz });
    if (at && at.isAir && below && !below.isAir) at.setType("minecraft:fire");
  } catch (err) {
    // scorch is decorative
  }
  try {
    f.e.remove();
  } catch (err) {
    // already gone
  }
}

function steerFireballs(dim) {
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const f = fireballs[i];
    let pos;
    try {
      pos = f.e.location;
    } catch (err) {
      fireballs.splice(i, 1);
      continue;
    }
    f.life++;
    setVel(f.e, { x: f.vx, y: f.vy, z: f.vz });
    try {
      dim.spawnParticle("minecraft:basic_flame_particle", pos);
    } catch (err) {
      // ignore
    }
    let boom = f.life > 80;
    if (!boom) {
      for (const p of dim.getPlayers()) {
        const pl = p.location;
        if (Math.hypot(pl.x - pos.x, pl.y + 1 - pos.y, pl.z - pos.z) < 1.8) {
          boom = true;
          break;
        }
      }
    }
    if (!boom) {
      try {
        const b = dim.getBlock({
          x: Math.floor(pos.x),
          y: Math.floor(pos.y),
          z: Math.floor(pos.z),
        });
        if (b && !b.isAir) boom = true;
      } catch (err) {
        // ignore
      }
    }
    if (boom) {
      explodeFireball(dim, f);
      fireballs.splice(i, 1);
    }
  }
}

function steerBoss(dim) {
  if (!bossHome) return;
  const e = findBoss(dim);
  if (!e) return;
  if (!bossState) bossState = newBossState();
  const st = bossState;
  const pos = e.location;
  const hpComp = e.getComponent("minecraft:health");
  const hp = hpComp ? hpComp.currentValue : BOSS_MAX_HP;
  const near = nearestPlayerTo(dim, pos, 48);
  const target = near ? near.player : null;
  const tDist = near ? near.dist : Infinity;
  const homeDist = Math.hypot(pos.x - bossHome.x, pos.z - bossHome.z);
  st.t++;
  if (st.cd > 0) st.cd--;
  let animWanted = ANIM_FOR_MODE[st.mode] ?? 0;

  // Enrage: at half HP the wyvern roars and turns faster / meaner.
  if (
    !st.enraged &&
    hp <= BOSS_MAX_HP * 0.5 &&
    st.mode !== "roar" &&
    st.mode !== "dive" &&
    st.mode !== "takeoff"
  ) {
    st.mode = "roar";
    st.t = 0;
    st.enraged = true;
    setBossProp(e, "autocity_diag:enraged", true);
    bossSound(dim, pos, "mob.enderdragon.growl", 0.8);
    bossSay("ほむらばねが怒った！ 目が赤く燃え、動きが速くなった。");
    animWanted = 7;
  }

  // Leash: never drag the fight away from the arena.
  if (
    homeDist > 30 &&
    st.mode !== "return" &&
    st.mode !== "fly" &&
    st.mode !== "dive" &&
    st.mode !== "takeoff"
  ) {
    st.mode = "return";
    st.t = 0;
  }

  const spdMul = st.enraged ? 1.35 : 1.0;

  switch (st.mode) {
    case "idle": {
      if (target && tDist <= 30) {
        st.mode = "chase";
        st.cd = Math.min(st.cd, 10);
        bossSound(dim, pos, "mob.enderdragon.growl", 1.1);
        break;
      }
      st.wanderT--;
      if (st.wanderT <= 0) {
        st.wanderT = 60 + Math.floor(Math.random() * 60);
        const a = Math.random() * Math.PI * 2;
        const r = 4 + Math.random() * 7;
        st.wanderX = bossHome.x + Math.cos(a) * r;
        st.wanderZ = bossHome.z + Math.sin(a) * r;
      }
      const wd = Math.hypot(st.wanderX - pos.x, st.wanderZ - pos.z);
      if (wd > 1.2) {
        bossVel(e, st.wanderX, bossHome.y, st.wanderZ, 0.1);
        faceBoss(e, st.wanderX, st.wanderZ);
        animWanted = 1;
      } else {
        setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
        animWanted = 0;
      }
      break;
    }
    case "chase": {
      if (!target || tDist > 40) {
        st.mode = "return";
        st.t = 0;
        break;
      }
      faceBoss(e, target.location.x, target.location.z);
      if (tDist > 3.2) {
        bossVel(e, target.location.x, bossHome.y, target.location.z, 0.26 * spdMul);
        animWanted = 1;
      } else {
        setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
        animWanted = 0;
      }
      if (st.cd <= 0) {
        const fwd = bossForward(e);
        const dx = (target.location.x - pos.x) / (tDist || 1);
        const dz = (target.location.z - pos.z) / (tDist || 1);
        const dot = dx * fwd.x + dz * fwd.z;
        if (st.attacks >= 3 && tDist >= 6) {
          st.mode = "takeoff";
          st.t = 0;
          st.attacks = 0;
        } else if (dot < -0.35 && tDist < 8.5) {
          st.mode = "tailspin";
          st.t = 0;
          st.hitDone = false;
          st.spinYaw = e.getRotation().y;
        } else if (dot > 0.3 && tDist >= 9 && tDist <= 23) {
          st.mode = "charge";
          st.t = 0;
          st.hitDone = false;
          st.dirX = dx;
          st.dirZ = dz;
        } else if (tDist >= 5.2 && tDist <= 17 && dot > -0.2) {
          st.mode = "fireball";
          st.t = 0;
          st.hitDone = false;
        } else if (tDist < 5.2) {
          st.mode = "bite";
          st.t = 0;
          st.hitDone = false;
        } else {
          st.cd = 6;
        }
      }
      break;
    }
    case "charge": {
      const sp = 0.85 * spdMul;
      setVel(e, { x: st.dirX * sp, y: bossGroundVy(e), z: st.dirZ * sp });
      faceBoss(e, pos.x + st.dirX * 4, pos.z + st.dirZ * 4);
      if (!st.hitDone && target && tDist < 4.4) {
        bossHitPlayer(target, st.enraged ? 12 : 9, e, 0.7);
        st.hitDone = true;
      }
      if (st.t >= 11 || homeDist > 24) endBossAttack(st, "chase");
      break;
    }
    case "bite": {
      setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
      if (target) faceBoss(e, target.location.x, target.location.z);
      if (st.t === 3 && target && tDist < 6.2) {
        bossHitPlayer(target, 7, e, 0.4);
      }
      if (st.t >= 6) endBossAttack(st, "chase");
      break;
    }
    case "tailspin": {
      try {
        e.setRotation({ x: 0, y: st.spinYaw + st.t * 40 });
      } catch (err) {
        // ignore
      }
      setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
      if (st.t === 4) {
        const range = st.tailCut ? 4.6 : 6.6;
        for (const p of dim.getPlayers()) {
          const d = Math.hypot(p.location.x - pos.x, p.location.z - pos.z);
          if (d < range) bossHitPlayer(p, st.tailCut ? 5 : 8, e, 0.55);
        }
        bossParticles(dim, pos, "minecraft:basic_smoke_particle", 6, 4);
      }
      if (st.t >= 9) endBossAttack(st, "chase");
      break;
    }
    case "fireball": {
      setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
      if (target) faceBoss(e, target.location.x, target.location.z);
      if (st.t === 4 && target) {
        const count = st.enraged ? 3 : 1;
        for (let i = 0; i < count; i++) {
          spawnBossFireball(dim, e, target, (i - (count - 1) / 2) * 0.18);
        }
        bossSound(dim, pos, "mob.blaze.shoot", 0.7);
      }
      if (st.t >= 9) endBossAttack(st, "chase");
      break;
    }
    case "takeoff": {
      setVel(e, {
        x: clamp((bossHome.x - pos.x) * 0.05, -0.15, 0.15),
        y: 0.55,
        z: clamp((bossHome.z - pos.z) * 0.05, -0.15, 0.15),
      });
      if (st.t >= 10) {
        st.mode = "fly";
        st.t = 0;
        st.flyAngle = Math.atan2(pos.z - bossHome.z, pos.x - bossHome.x);
      }
      break;
    }
    case "fly": {
      st.flyAngle += st.enraged ? 0.055 : 0.042;
      const R = 11;
      const altY = bossHome.y + 11;
      const tx = bossHome.x + Math.cos(st.flyAngle) * R;
      const tz = bossHome.z + Math.sin(st.flyAngle) * R;
      bossVel(e, tx, altY, tz, 0.62 * spdMul);
      faceBoss(
        e,
        bossHome.x + Math.cos(st.flyAngle + 0.5) * R,
        bossHome.z + Math.sin(st.flyAngle + 0.5) * R
      );
      if (st.t >= 30) {
        st.mode = "dive";
        st.t = 0;
        const tp = target ? target.location : bossHome;
        st.diveTarget = { x: tp.x, y: bossHome.y, z: tp.z };
      }
      break;
    }
    case "dive": {
      const dt = st.diveTarget || bossHome;
      const dNow = bossVel(e, dt.x, dt.y + 0.6, dt.z, 1.5 * spdMul);
      const dh = Math.hypot(dt.x - pos.x, dt.z - pos.z);
      const dy = dt.y + 0.6 - pos.y;
      const pitch = clamp((Math.atan2(-dy, dh) * 180) / Math.PI, -40, 40);
      const yaw = (Math.atan2(-(dt.x - pos.x), dt.z - pos.z) * 180) / Math.PI;
      try {
        e.setRotation({ x: pitch, y: yaw });
      } catch (err) {
        // ignore
      }
      if (pos.y <= bossHome.y + 1.3 || dNow < 2.0) {
        for (const p of dim.getPlayers()) {
          const d = Math.hypot(p.location.x - pos.x, p.location.z - pos.z);
          if (d < 4.6) bossHitPlayer(p, st.enraged ? 13 : 10, e, 0.8);
        }
        bossParticles(dim, pos, "minecraft:basic_flame_particle", 10, 4);
        bossParticles(dim, pos, "minecraft:basic_smoke_particle", 8, 5);
        bossSound(dim, pos, "random.explode", 0.9);
        try {
          e.setRotation({ x: 0, y: e.getRotation().y });
        } catch (err) {
          // ignore
        }
        endBossAttack(st, "chase");
        st.attacks = 0;
      } else if (st.t > 40) {
        endBossAttack(st, "chase");
        st.attacks = 0;
      }
      break;
    }
    case "roar": {
      setVel(e, { x: 0, y: bossGroundVy(e), z: 0 });
      if (target) faceBoss(e, target.location.x, target.location.z);
      if (st.t === 3) {
        bossParticles(
          dim,
          { x: pos.x, y: pos.y + 2, z: pos.z },
          "minecraft:basic_flame_particle",
          12,
          3
        );
      }
      if (st.t >= 12) {
        st.mode = "chase";
        st.t = 0;
        st.cd = 8;
      }
      break;
    }
    case "return": {
      const d = bossVel(e, bossHome.x, bossHome.y, bossHome.z, 0.3);
      faceBoss(e, bossHome.x, bossHome.z);
      animWanted = 1;
      if (target && tDist <= 26) {
        st.mode = "chase";
        st.t = 0;
      } else if (d < 2.5) {
        st.mode = "idle";
        st.t = 0;
      }
      break;
    }
    default: {
      st.mode = "idle";
      st.t = 0;
    }
  }
  setBossAnim(e, animWanted);
}

let slots = null; // [{type, tag, loc}]
let setupDone = false;

function log(msg) {
  console.log(`[diag] ${msg}`);
}

function spawnOne(dim, t, loc) {
  const e = dim.spawnEntity(t.type, loc);
  e.nameTag = t.tag;
  try {
    e.setRotation({ x: 0, y: 180 });
  } catch (err) {
    log(`setRotation failed for ${t.tag}: ${err}`);
  }
  return e;
}

function buildPond(dim, startX, baseY, rowZ) {
  pond = {
    x0: startX - 36,
    x1: startX - 8,
    z0: rowZ - 4,
    z1: rowZ + 16,
    baseY,
  };
  const { x0, x1, z0, z1 } = pond;
  const cmds = [
    // stone-brick shell
    `fill ${x0} ${baseY - 6} ${z0} ${x1} ${baseY} ${z1} minecraft:stone_bricks`,
    // carve the basin
    `fill ${x0 + 1} ${baseY - 4} ${z0 + 1} ${x1 - 1} ${baseY} ${z1 - 1} minecraft:air`,
    // water (4 deep, surface at baseY)
    `fill ${x0 + 1} ${baseY - 4} ${z0 + 1} ${x1 - 1} ${baseY - 1} ${z1 - 1} minecraft:water`,
  ];
  for (const c of cmds) {
    try {
      dim.runCommand(c);
    } catch (err) {
      log(`pond fill failed (${c}): ${err}`);
    }
  }
  const swimY = baseY - 1.4;
  swimWaypoints = [
    { x: x0 + 6, y: swimY, z: z0 + 5 },
    { x: x1 - 6, y: swimY, z: z0 + 5 },
    { x: x1 - 6, y: swimY, z: z1 - 5 },
    { x: x0 + 6, y: swimY, z: z1 - 5 },
  ];
  log(`pond built x${x0}..${x1} z${z0}..${z1} baseY=${baseY}`);
}

function buildTerritory(dim, cx, baseY, cz) {
  const r = 8;
  const x0 = cx - r, x1 = cx + r, z0 = cz - r, z1 = cz + r;
  const cmds = [
    // clear the airspace, then lay a basalt slab (top at baseY)
    `fill ${x0} ${baseY + 1} ${z0} ${x1} ${baseY + 5} ${z1} minecraft:air`,
    `fill ${x0} ${baseY - 3} ${z0} ${x1} ${baseY} ${z1} minecraft:basalt`,
  ];
  // deterministic scatter of magma veins and blackstone patches
  for (let dx = -r; dx <= r; dx++) {
    for (let dz = -r; dz <= r; dz++) {
      const h = Math.abs(Math.sin(dx * 12.9898 + dz * 78.233) * 43758.5453) % 1;
      if (h < 0.07) {
        cmds.push(`setblock ${cx + dx} ${baseY} ${cz + dz} minecraft:magma`);
      } else if (h < 0.13) {
        cmds.push(`setblock ${cx + dx} ${baseY} ${cz + dz} minecraft:blackstone`);
      }
    }
  }
  // ever-burning spots: netherrack with fire on top
  for (const [dx, dz] of [[-5, -4], [4, -6], [6, 3], [-6, 5], [0, 7]]) {
    cmds.push(`setblock ${cx + dx} ${baseY} ${cz + dz} minecraft:netherrack`);
    cmds.push(`setblock ${cx + dx} ${baseY + 1} ${cz + dz} minecraft:fire`);
  }
  // obsidian spikes at three corners
  for (const [dx, dz] of [[-7, -7], [7, -7], [-7, 7]]) {
    cmds.push(`fill ${cx + dx} ${baseY + 1} ${cz + dz} ${cx + dx} ${baseY + 3} ${cz + dz} minecraft:obsidian`);
  }
  for (const c of cmds) {
    try {
      dim.runCommand(c);
    } catch (err) {
      log(`territory failed (${c}): ${err}`);
    }
  }
  log(`territory built x${x0}..${x1} z${z0}..${z1} baseY=${baseY}`);
}

function setup(player) {
  const dim = player.dimension;
  const p = player.location;
  const baseY = Math.floor(p.y) - 1;
  const rowZ = Math.floor(p.z) - 6;
  const startX = Math.floor(p.x) - (TESTS.length - 1);
  try {
    dim.runCommand(
      `fill ${startX - 2} ${baseY} ${rowZ - 2} ${startX + (TESTS.length - 1) * 2 + 2} ${baseY} ${rowZ + 9} minecraft:stone`
    );
  } catch (err) {
    log(`platform fill failed: ${err}`);
  }
  try {
    dim.runCommand("time set day");
    dim.runCommand("weather clear");
  } catch (err) {
    log(`time/weather failed: ${err}`);
  }
  slots = TESTS.map((t, i) => ({
    ...t,
    loc: { x: startX + i * 2 + 0.5, y: baseY + 1, z: rowZ + 0.5 },
  }));
  for (const s of slots) {
    try {
      spawnOne(dim, s, s.loc);
      log(`spawned ${s.tag} (${s.type}) at ${s.loc.x},${s.loc.y},${s.loc.z}`);
    } catch (err) {
      log(`spawn failed ${s.tag}: ${err}`);
    }
  }
  // Beast stands in front of the row (extended platform), free to stroll.
  beastHome = {
    x: startX + (TESTS.length - 1) + 0.5,
    y: baseY + 1,
    z: rowZ + 6.5,
  };
  try {
    spawnOne(dim, BEAST, beastHome);
    log(`spawned beast ${BEAST.tag} at ${beastHome.x},${beastHome.y},${beastHome.z}`);
  } catch (err) {
    log(`beast spawn failed: ${err}`);
  }
  // Machine walks the east end of the platform.
  machineHome = { x: startX + 12.5, y: baseY + 1, z: rowZ + 7.5 };
  try {
    spawnOne(dim, MACHINE, machineHome);
    log(`spawned machine ${MACHINE.tag} at ${machineHome.x},${machineHome.y},${machineHome.z}`);
  } catch (err) {
    log(`machine spawn failed: ${err}`);
  }
  // Flyer circles above the platform.
  flyerCenter = { x: startX + 6.5, y: baseY + 14, z: rowZ + 4.5 };
  flyerAngle = 0;
  try {
    spawnOne(dim, FLYER, {
      x: flyerCenter.x + FLYER_RADIUS,
      y: flyerCenter.y,
      z: flyerCenter.z,
    });
    log(`spawned flyer ${FLYER.tag} over ${flyerCenter.x},${flyerCenter.y},${flyerCenter.z}`);
  } catch (err) {
    log(`flyer spawn failed: ${err}`);
  }
  // Pond + giant aquatic to the west.
  buildPond(dim, startX, baseY, rowZ);
  swimIdx = 0;
  try {
    spawnOne(dim, SWIMMER, swimWaypoints[1]);
    log(`spawned swimmer ${SWIMMER.tag} in pond`);
  } catch (err) {
    log(`swimmer spawn failed: ${err}`);
  }
  // Race NPC plaza: stone extension south of the platform.
  try {
    dim.runCommand(
      `fill ${startX - 2} ${baseY} ${rowZ + 10} ${startX + 24} ${baseY} ${rowZ + 15} minecraft:stone`
    );
  } catch (err) {
    log(`race plaza fill failed: ${err}`);
  }
  raceHomes = RACES.map((r) => ({
    ...r,
    loc: { x: startX + r.dx, y: baseY + 1, z: rowZ + 12.5 },
  }));
  for (const r of raceHomes) {
    try {
      ensureRace(dim, r);
    } catch (err) {
      log(`race spawn failed ${r.tag}: ${err}`);
    }
  }
  // 3D-accessory residents stand east of the races on the same plaza.
  res3dHomes = RES3D.map((r) => ({
    ...r,
    loc: { x: startX + r.dx, y: baseY + 1, z: rowZ + 12.5 },
  }));
  for (const r of res3dHomes) {
    try {
      ensureRace(dim, r);
    } catch (err) {
      log(`res3d spawn failed ${r.tag}: ${err}`);
    }
  }
  // Scorched territory + hostile beast to the east, clear of all exhibits.
  const terrCX = startX + 30;
  const terrCZ = rowZ + 6;
  buildTerritory(dim, terrCX, baseY, terrCZ);
  hostileHome = { x: terrCX + 0.5, y: baseY + 1, z: terrCZ + 0.5 };
  try {
    let existing = [];
    try {
      existing = dim.getEntities({
        type: HOSTILE.type,
        location: hostileHome,
        maxDistance: 40,
      });
    } catch (err) {
      existing = [];
    }
    if (existing.length === 0) {
      spawnOne(dim, HOSTILE, hostileHome);
      log(`spawned hostile ${HOSTILE.tag} at ${hostileHome.x},${hostileHome.y},${hostileHome.z}`);
    } else {
      log(`hostile already present (${existing.length})`);
    }
  } catch (err) {
    log(`hostile spawn failed: ${err}`);
  }
  // Boss arena north of the platform (clear of pond / races / territory).
  const ax = startX + 6;
  const az = rowZ - 42;
  const arenaCmds = [
    `fill ${ax - 18} ${baseY} ${az - 16} ${ax + 18} ${baseY} ${az + 16} minecraft:stone_bricks`,
    `fill ${ax - 18} ${baseY + 1} ${az - 16} ${ax + 18} ${baseY + 2} ${az - 16} minecraft:obsidian`,
    `fill ${ax - 18} ${baseY + 1} ${az + 16} ${ax + 18} ${baseY + 2} ${az + 16} minecraft:obsidian`,
    `fill ${ax - 18} ${baseY + 1} ${az - 16} ${ax - 18} ${baseY + 2} ${az + 16} minecraft:obsidian`,
    `fill ${ax + 18} ${baseY + 1} ${az - 16} ${ax + 18} ${baseY + 2} ${az + 16} minecraft:obsidian`,
  ];
  for (const [cx, cz] of [
    [ax - 18, az - 16],
    [ax + 18, az - 16],
    [ax - 18, az + 16],
    [ax + 18, az + 16],
  ]) {
    arenaCmds.push(
      `fill ${cx} ${baseY + 3} ${cz} ${cx} ${baseY + 5} ${cz} minecraft:obsidian`
    );
    arenaCmds.push(`setblock ${cx} ${baseY + 6} ${cz} minecraft:magma`);
  }
  for (const [mx, mz] of [
    [ax - 9, az - 7],
    [ax + 7, az + 9],
    [ax - 3, az - 12],
  ]) {
    arenaCmds.push(
      `fill ${mx} ${baseY} ${mz} ${mx + 1} ${baseY} ${mz + 1} minecraft:magma`
    );
  }
  for (const c of arenaCmds) {
    try {
      dim.runCommand(c);
    } catch (err) {
      log(`arena build failed (${c}): ${err}`);
    }
  }
  bossHome = { x: ax + 0.5, y: baseY + 1, z: az + 0.5 };
  if (findBoss(dim)) {
    if (!bossState) bossState = newBossState();
    log("boss already present, adopted");
  } else {
    spawnBoss(dim);
  }
  setupDone = true;
  log("setup complete");
}

function ensureRace(dim, r) {
  const found = dim.getEntities({
    type: r.type,
    location: r.loc,
    maxDistance: 24,
  });
  if (found.length === 0) {
    spawnOne(dim, r, r.loc);
    log(`spawned race ${r.tag} at ${r.loc.x},${r.loc.y},${r.loc.z}`);
  }
}

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn || setupDone) return;
  system.run(() => {
    try {
      setup(ev.player);
    } catch (err) {
      log(`setup failed: ${err}`);
    }
  });
});

function setVel(e, v) {
  try {
    e.setVelocity(v);
    return;
  } catch (err) {
    // fall through to impulse approximation
  }
  try {
    const c = e.getVelocity();
    e.applyImpulse({ x: v.x - c.x, y: v.y - c.y, z: v.z - c.z });
  } catch (err) {
    // entity may be in an unloaded chunk; steering retries next interval
  }
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function steerFlyer(dim) {
  const found = dim.getEntities({
    type: FLYER.type,
    location: flyerCenter,
    maxDistance: 70,
  });
  if (found.length === 0) return;
  const e = found[0];
  flyerAngle += 0.03;
  const ahead = flyerAngle + 0.55;
  const tx = flyerCenter.x + Math.cos(ahead) * FLYER_RADIUS;
  const tz = flyerCenter.z + Math.sin(ahead) * FLYER_RADIUS;
  const ty = flyerCenter.y + Math.sin(system.currentTick * 0.03) * 1.0;
  const pos = e.location;
  const vx = clamp((tx - pos.x) * 0.25, -0.35, 0.35);
  const vy = clamp((ty - pos.y) * 0.25, -0.2, 0.2);
  const vz = clamp((tz - pos.z) * 0.25, -0.35, 0.35);
  setVel(e, { x: vx, y: vy, z: vz });
  const hs = Math.hypot(vx, vz);
  if (hs > 0.02) {
    const yaw = (Math.atan2(-vx, vz) * 180) / Math.PI;
    const pitch = clamp((Math.atan2(-vy, hs) * 180) / Math.PI, -20, 20);
    try {
      e.setRotation({ x: pitch, y: yaw });
    } catch (err) {
      // ignore: retried next interval
    }
  }
}

function steerSwimmer(dim) {
  if (!pond || !swimWaypoints) return;
  const center = {
    x: (pond.x0 + pond.x1) / 2,
    y: pond.baseY,
    z: (pond.z0 + pond.z1) / 2,
  };
  const found = dim.getEntities({
    type: SWIMMER.type,
    location: center,
    maxDistance: 48,
  });
  if (found.length === 0) return;
  const e = found[0];
  const target = swimWaypoints[swimIdx];
  const pos = e.location;
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  if (Math.hypot(dx, dz) < 3.0) {
    swimIdx = (swimIdx + 1) % swimWaypoints.length;
    return;
  }
  const vx = clamp(dx * 0.06, -0.3, 0.3);
  const vy = clamp((target.y - pos.y) * 0.3, -0.15, 0.15);
  const vz = clamp(dz * 0.06, -0.3, 0.3);
  setVel(e, { x: vx, y: vy, z: vz });
  const hs = Math.hypot(vx, vz);
  if (hs > 0.02) {
    const yaw = (Math.atan2(-vx, vz) * 180) / Math.PI;
    try {
      e.setRotation({ x: 0, y: yaw });
    } catch (err) {
      // ignore: retried next interval
    }
  }
}

function faceEntity(e, loc) {
  const dx = loc.x - e.location.x;
  const dz = loc.z - e.location.z;
  const yaw = (Math.atan2(-dx, dz) * 180) / Math.PI;
  try {
    e.setRotation({ x: 0, y: yaw });
  } catch (err) {
    // ignore: retried next interval
  }
}

function emitBreath(e) {
  const dim = e.dimension;
  let head, dir;
  try {
    head = e.getHeadLocation();
    dir = e.getViewDirection();
  } catch (err) {
    return;
  }
  const dl = Math.hypot(dir.x, dir.y, dir.z) || 1;
  dir = { x: dir.x / dl, y: dir.y / dl, z: dir.z / dl };
  const mouth = {
    x: head.x + dir.x * 1.1,
    y: head.y - 0.3 + dir.y * 1.1,
    z: head.z + dir.z * 1.1,
  };
  // Particle jet: bursts stepped along the breath cone.
  for (let s = 0; s < 7; s++) {
    const t = 0.7 + s * 1.05;
    const spread = 0.15 + s * 0.22;
    const pos = {
      x: mouth.x + dir.x * t + (Math.random() - 0.5) * spread * 2,
      y: mouth.y + dir.y * t + (Math.random() - 0.5) * spread - s * 0.05,
      z: mouth.z + dir.z * t + (Math.random() - 0.5) * spread * 2,
    };
    try {
      dim.spawnParticle("autocity_diag:yodomi_flame", pos);
      if (s % 2 === 0) dim.spawnParticle("autocity_diag:yodomi_ember", pos);
      if (s >= 4 && s % 2 === 0) dim.spawnParticle("autocity_diag:yodomi_smoke", pos);
    } catch (err) {
      // particle may fail in unloaded chunks; the jet continues
    }
  }
  // Damage / ignition in pulses (every ~10 ticks while breathing).
  if (system.currentTick % 10 >= 2) return;
  for (const p of world.getAllPlayers()) {
    if (p.dimension.id !== dim.id) continue;
    const chest = { x: p.location.x, y: p.location.y + 1.0, z: p.location.z };
    const vx = chest.x - mouth.x, vy = chest.y - mouth.y, vz = chest.z - mouth.z;
    const dist = Math.hypot(vx, vy, vz);
    if (dist > 9 || dist < 0.001) continue;
    const dot = (vx * dir.x + vy * dir.y + vz * dir.z) / dist;
    if (dot > 0.82) {
      try {
        p.applyDamage(3, { cause: "entityAttack", damagingEntity: e });
      } catch (err) {
        // creative players take no damage; the fire still shows
      }
      try {
        p.setOnFire(3, true);
      } catch (err) {
        // ignore
      }
    }
  }
  // Ignite the ground where the jet lands.
  for (const dy of [0, 1]) {
    const endPos = {
      x: Math.floor(mouth.x + dir.x * 6.5),
      y: Math.floor(mouth.y + dir.y * 6.5) + dy,
      z: Math.floor(mouth.z + dir.z * 6.5),
    };
    try {
      const b = dim.getBlock(endPos);
      const below = dim.getBlock({ x: endPos.x, y: endPos.y - 1, z: endPos.z });
      if (b && below && b.typeId === "minecraft:air" && !below.isAir && !below.isLiquid) {
        b.setType("minecraft:fire");
        break;
      }
    } catch (err) {
      // ignore: retried next pulse
    }
  }
}

function steerHostile(dim) {
  if (!hostileHome) return;
  let beasts;
  try {
    beasts = dim.getEntities({
      type: HOSTILE.type,
      location: hostileHome,
      maxDistance: 64,
    });
  } catch (err) {
    return;
  }
  if (beasts.length === 0) return;
  const e = beasts[0];
  const now = system.currentTick;
  let target = null, best = Infinity;
  for (const p of world.getAllPlayers()) {
    if (p.dimension.id !== dim.id) continue;
    const d = Math.hypot(p.location.x - e.location.x, p.location.z - e.location.z);
    if (d < best) {
      best = d;
      target = p;
    }
  }
  if (now < hostileState.breathUntil) {
    if (target) faceEntity(e, target.location);
    emitBreath(e);
    return;
  }
  if (hostileState.breathing) {
    hostileState.breathing = false;
    try {
      e.setProperty("autocity_diag:breathing", false);
    } catch (err) {
      // ignore
    }
    try {
      e.triggerEvent("autocity_diag:end_breath");
    } catch (err) {
      // ignore
    }
  }
  if (!target) return;
  if (best <= 9.5 && now >= hostileState.cooldownUntil) {
    hostileState.breathUntil = now + 34;
    hostileState.cooldownUntil = now + 130;
    hostileState.breathing = true;
    faceEntity(e, target.location);
    try {
      e.setProperty("autocity_diag:breathing", true);
    } catch (err) {
      log(`breath property failed: ${err}`);
    }
    try {
      e.triggerEvent("autocity_diag:start_breath");
    } catch (err) {
      // ignore
    }
    log(`tamarihi breath at ${target.name}`);
    return;
  }
  // Pursuit assist: vanilla targeting ignores creative players, so close
  // the gap by script when the beast has no vanilla target.
  let hasTarget = false;
  try {
    hasTarget = !!e.target;
  } catch (err) {
    hasTarget = false;
  }
  if (!hasTarget && best > 3.4 && best <= 18) {
    const dx = target.location.x - e.location.x;
    const dz = target.location.z - e.location.z;
    const len = Math.hypot(dx, dz) || 1;
    let vy = 0;
    try {
      vy = e.getVelocity().y;
    } catch (err) {
      // ignore
    }
    setVel(e, { x: (dx / len) * 0.2, y: vy, z: (dz / len) * 0.2 });
    faceEntity(e, target.location);
  }
  // Leash: never let it wander into the exhibit area.
  const dh = Math.hypot(e.location.x - hostileHome.x, e.location.z - hostileHome.z);
  if (dh > 26) {
    try {
      e.teleport(hostileHome);
      log("tamarihi leashed home");
    } catch (err) {
      // ignore
    }
  }
}

function ambientHostile(dim) {
  if (!hostileHome) return;
  let beasts;
  try {
    beasts = dim.getEntities({
      type: HOSTILE.type,
      location: hostileHome,
      maxDistance: 64,
    });
  } catch (err) {
    return;
  }
  for (const e of beasts) {
    for (let i = 0; i < 3; i++) {
      const pos = {
        x: e.location.x + (Math.random() - 0.5) * 2.4,
        y: e.location.y + 0.6 + Math.random() * 1.8,
        z: e.location.z + (Math.random() - 0.5) * 2.4,
      };
      try {
        dim.spawnParticle("autocity_diag:yodomi_ash", pos);
      } catch (err) {
        // ignore
      }
    }
    if (Math.random() < 0.5) {
      const back = {
        x: e.location.x + (Math.random() - 0.5) * 1.6,
        y: e.location.y + 2.3,
        z: e.location.z + (Math.random() - 0.5) * 1.6,
      };
      try {
        dim.spawnParticle("autocity_diag:yodomi_ember", back);
      } catch (err) {
        // ignore
      }
    }
  }
}

// Steering for the script-flown / script-swum exhibits.
system.runInterval(() => {
  if (!setupDone) return;
  if (world.getAllPlayers().length === 0) return;
  try {
    const dim = world.getDimension("overworld");
    // Boss first: the pond/flyer queries can throw on unloaded chunks,
    // which must not starve the boss steering while a player is at the arena.
    steerBoss(dim);
    steerFireballs(dim);
    if (flyerCenter) steerFlyer(dim);
    steerSwimmer(dim);
    steerHostile(dim);
    if (system.currentTick % 20 < 2) ambientHostile(dim);
  } catch (err) {
    log(`steer failed: ${err}`);
  }
}, 2);

system.runInterval(() => {
  if (!setupDone || !slots) return;
  try {
    const dim = world.getDimension("overworld");
    for (const s of slots) {
      const found = dim.getEntities({
        type: s.type,
        location: s.loc,
        maxDistance: 6,
      });
      if (found.length === 0) {
        spawnOne(dim, s, s.loc);
        log(`respawned ${s.tag}`);
      }
    }
    if (beastHome) {
      const beasts = dim.getEntities({
        type: BEAST.type,
        location: beastHome,
        maxDistance: 48,
      });
      if (beasts.length === 0) {
        spawnOne(dim, BEAST, beastHome);
        log(`respawned beast ${BEAST.tag}`);
      }
    }
    if (machineHome) {
      const machines = dim.getEntities({
        type: MACHINE.type,
        location: machineHome,
        maxDistance: 48,
      });
      if (machines.length === 0) {
        spawnOne(dim, MACHINE, machineHome);
        log(`respawned machine ${MACHINE.tag}`);
      }
    }
    if (flyerCenter) {
      const flyers = dim.getEntities({
        type: FLYER.type,
        location: flyerCenter,
        maxDistance: 70,
      });
      if (flyers.length === 0) {
        spawnOne(dim, FLYER, {
          x: flyerCenter.x + FLYER_RADIUS,
          y: flyerCenter.y,
          z: flyerCenter.z,
        });
        log(`respawned flyer ${FLYER.tag}`);
      }
    }
    if (pond && swimWaypoints) {
      const center = {
        x: (pond.x0 + pond.x1) / 2,
        y: pond.baseY,
        z: (pond.z0 + pond.z1) / 2,
      };
      const swimmers = dim.getEntities({
        type: SWIMMER.type,
        location: center,
        maxDistance: 48,
      });
      if (swimmers.length === 0) {
        spawnOne(dim, SWIMMER, swimWaypoints[0]);
        log(`respawned swimmer ${SWIMMER.tag}`);
      }
    }
    if (raceHomes) {
      for (const r of raceHomes) {
        const before = dim.getEntities({
          type: r.type,
          location: r.loc,
          maxDistance: 24,
        }).length;
        ensureRace(dim, r);
        if (before === 0) log(`respawned race ${r.tag}`);
      }
    }
    if (res3dHomes) {
      for (const r of res3dHomes) {
        const before = dim.getEntities({
          type: r.type,
          location: r.loc,
          maxDistance: 24,
        }).length;
        ensureRace(dim, r);
        if (before === 0) log(`respawned res3d ${r.tag}`);
      }
    }
    if (hostileHome) {
      const hostiles = dim.getEntities({
        type: HOSTILE.type,
        location: hostileHome,
        maxDistance: 64,
      });
      if (hostiles.length === 0) {
        spawnOne(dim, HOSTILE, hostileHome);
        log(`respawned hostile ${HOSTILE.tag}`);
      }
    }
    if (bossHome) {
      const bossEnt = findBoss(dim);
      if (!bossEnt) {
        if (!bossState) {
          bossState = newBossState();
          bossState.deadAt = system.currentTick;
        }
        if (bossState.deadAt < 0) bossState.deadAt = system.currentTick;
        if (
          system.currentTick - bossState.deadAt > 600 &&
          system.currentTick - bossState.lastTry > 200
        ) {
          bossState.lastTry = system.currentTick;
          try {
            for (const tip of dim.getEntities({
              type: TAILTIP_TYPE,
              location: bossHome,
              maxDistance: 60,
            })) {
              try {
                tip.remove();
              } catch (err) {
                // ignore
              }
            }
          } catch (err) {
            // arena chunk unloaded; retry later
          }
          spawnBoss(dim);
        }
      } else {
        if (!bossState) bossState = newBossState();
        // Polling fallback for part breaks (in case hurt events are
        // unavailable): breaks still land, just position-agnostic.
        const hpC = bossEnt.getComponent("minecraft:health");
        if (hpC) {
          if (!bossState.scarred && hpC.currentValue <= BOSS_MAX_HP * 0.7) {
            bossState.headDmg = BOSS_HEAD_BREAK;
            checkBossBreaks(dim, bossEnt);
          }
          if (!bossState.tailCut && hpC.currentValue <= BOSS_MAX_HP * 0.42) {
            bossState.tailDmg = BOSS_TAIL_BREAK;
            checkBossBreaks(dim, bossEnt);
          }
        }
      }
    }
  } catch (err) {
    log(`guard failed: ${err}`);
  }
}, 100);

// Boss part-break accounting: where the attacker stood when the hit landed
// decides which part pool takes the damage (front = head, back = tail).
try {
  world.afterEvents.entityHurt.subscribe((ev) => {
    try {
      const hurt = ev.hurtEntity;
      if (!hurt || hurt.typeId !== BOSS.type) return;
      if (!bossState) bossState = newBossState();
      const src = ev.damageSource ? ev.damageSource.damagingEntity : null;
      if (src && src.typeId === "minecraft:player") {
        const bp = hurt.location;
        const pp = src.location;
        const fwd = bossForward(hurt);
        const dx = pp.x - bp.x;
        const dz = pp.z - bp.z;
        const d = Math.hypot(dx, dz) || 1;
        const dot = (dx / d) * fwd.x + (dz / d) * fwd.z;
        if (dot > 0.25) bossState.headDmg += ev.damage;
        else if (dot < -0.25) bossState.tailDmg += ev.damage;
        else {
          bossState.headDmg += ev.damage / 2;
          bossState.tailDmg += ev.damage / 2;
        }
        if (bossState.mode === "idle") {
          bossState.mode = "chase";
          bossState.cd = Math.min(bossState.cd, 8);
        }
        checkBossBreaks(world.getDimension("overworld"), hurt);
      }
    } catch (err) {
      log(`boss hurt handler failed: ${err}`);
    }
  });
  log("boss hurt hook ok");
} catch (err) {
  log(`boss hurt hook unavailable (polling fallback active): ${err}`);
}

try {
  world.afterEvents.entityDie.subscribe((ev) => {
    try {
      if (ev.deadEntity && ev.deadEntity.typeId === BOSS.type) {
        bossSay("焔翼飛竜ほむらばねを討伐した！ しばらくすると巣に戻ってくる。");
        bossSound(
          world.getDimension("overworld"),
          ev.deadEntity.location,
          "mob.enderdragon.death",
          0.9
        );
        const keep = newBossState();
        keep.deadAt = system.currentTick;
        bossState = keep;
      }
    } catch (err) {
      log(`boss die handler failed: ${err}`);
    }
  });
  log("boss die hook ok");
} catch (err) {
  log(`boss die hook unavailable: ${err}`);
}

log("diag script loaded");

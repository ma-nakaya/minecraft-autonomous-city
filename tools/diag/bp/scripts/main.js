// Autocity resident render diagnosis rig.
// On first player spawn: builds a stone platform, summons 7 test entities in a
// row (A,B,C,D,E,G,H), name-tags them, sets day/clear. A respawn guard keeps
// the row complete. All markers logged with [diag] prefix.
// Exhibits beyond the row: the magical beast (hanazuno), a maintenance
// machine (hakari), a flying great bird (kiriwatari, script-steered orbit),
// and a giant river lord (okawanushi, script-steered swim in a built pond).
import { world, system } from "@minecraft/server";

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
      `fill ${startX - 2} ${baseY} ${rowZ + 10} ${startX + 14} ${baseY} ${rowZ + 15} minecraft:stone`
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
  } catch (err) {
    log(`guard failed: ${err}`);
  }
}, 100);

log("diag script loaded");

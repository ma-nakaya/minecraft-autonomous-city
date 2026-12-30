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
  setupDone = true;
  log("setup complete");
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

// Steering for the script-flown / script-swum exhibits.
system.runInterval(() => {
  if (!setupDone) return;
  if (world.getAllPlayers().length === 0) return;
  try {
    const dim = world.getDimension("overworld");
    if (flyerCenter) steerFlyer(dim);
    steerSwimmer(dim);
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
  } catch (err) {
    log(`guard failed: ${err}`);
  }
}, 100);

log("diag script loaded");

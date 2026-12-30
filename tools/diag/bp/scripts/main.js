// Autocity resident render diagnosis rig.
// On first player spawn: builds a stone platform, summons 7 test entities in a
// row (A,B,C,D,E,G,H), name-tags them, sets day/clear. A respawn guard keeps
// the row complete. All markers logged with [diag] prefix.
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
  } catch (err) {
    log(`guard failed: ${err}`);
  }
}, 100);

log("diag script loaded");

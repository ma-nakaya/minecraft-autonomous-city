// ============================================================
// 就寝姿勢 切り分けリグ (sleepdiag) — navtest 専用
// ------------------------------------------------------------
// 本番 1.0.13 の「住民がベッド上空に直立で浮く」不具合の切り分け。
// 変数を1つ変えた4変種 (A現行/B形式/C競合除去/Dジオメトリ切替) と
// 対照 E (プロパティを立てない) をベッドの上に並べ、本人の目視
// (スクリーンショット) で「どの方式なら横臥するか」を判定する。
// 位置と向きは本番 tryEnterSleep と同一条件:
//   原点 = 足側セル中心 + 頭方向 0.15, y = 足セル + 0.78, yaw = 180°
//   (ベッドは頭側セルが +z)
// 配置: exp3 観覧地点 (760,82,50) の南、z=57 のベッド列。
// ============================================================
import { world, system, BlockPermutation } from "@minecraft/server";

const FLOOR_Y = 80;          // プラットフォーム床ブロックの y (上面 = 81)
const BED_Y = FLOOR_Y + 1;   // ベッドの足側セルの y
const SLEEP_Y_OFFSET = 0.78; // 本番 main.js と同一
const BED_FOOT_Z = 57;
const BED_HEAD_Z = 58;

const STATIONS = [
  { key: "A", type: "sleepdiag:a", x: 746, label: "A 現行方式", lie: true },
  { key: "B", type: "sleepdiag:b", x: 753, label: "B 形式1.10+animate", lie: true },
  { key: "C", type: "sleepdiag:c", x: 760, label: "C コントローラ単独", lie: true },
  { key: "D", type: "sleepdiag:d", x: 767, label: "D ジオメトリ切替", lie: true },
  { key: "E", type: "sleepdiag:e", x: 774, label: "E 対照(寝ない)", lie: false },
];

function bedPos(st) {
  return { x: st.x + 0.5, y: BED_Y + SLEEP_Y_OFFSET, z: BED_FOOT_Z + 0.5 + 0.15 };
}
function standPos(st) {
  return { x: st.x + 0.5, y: BED_Y, z: BED_FOOT_Z - 1.5 };
}

let areaRequested = false;
let platformBuilt = false;
function buildPlatform(dim) {
  if (platformBuilt) return;
  try {
    const probe = dim.getBlock({ x: 760, y: FLOOR_Y, z: BED_FOOT_Z });
    if (!probe) return; // チャンク未読込。tickingarea の反映待ち
    if (probe.typeId === "minecraft:stone_bricks") { platformBuilt = true; return; }
    for (let x = 742; x <= 778; x++)
      for (let z = 53; z <= 62; z++) {
        const b = dim.getBlock({ x, y: FLOOR_Y, z });
        if (b) b.setType("minecraft:stone_bricks");
      }
    for (const st of STATIONS) {
      const foot = dim.getBlock({ x: st.x, y: BED_Y, z: BED_FOOT_Z });
      const head = dim.getBlock({ x: st.x, y: BED_Y, z: BED_HEAD_Z });
      if (!foot || !head) return;
      foot.setPermutation(BlockPermutation.resolve("minecraft:bed", {
        direction: 0, head_piece_bit: false, occupied_bit: false,
      }));
      head.setPermutation(BlockPermutation.resolve("minecraft:bed", {
        direction: 0, head_piece_bit: true, occupied_bit: false,
      }));
    }
    platformBuilt = true;
    console.log("[sleepdiag] platform+beds built at z=57");
  } catch (err) {
    console.log(`[sleepdiag] platform build failed: ${err}`);
  }
}

function ensureStation(dim, st) {
  const center = st.lie ? bedPos(st) : standPos(st);
  const found = dim.getEntities({ type: st.type, location: center, maxDistance: 5 });
  let e = found && found.length ? found[0] : null;
  if (!e) {
    e = dim.spawnEntity(st.type, center);
    try { e.nameTag = st.label; } catch (err) { /* ignore */ }
    if (st.lie) {
      try { e.triggerEvent("sleepdiag:pose_on"); } catch (err) { /* ignore */ }
      try { e.setProperty("autocity:lying", true); } catch (err) {
        console.log(`[sleepdiag] ${st.key} setProperty failed: ${err}`);
      }
      try { e.teleport(bedPos(st), { rotation: { x: 0, y: 180 } }); } catch (err) { /* ignore */ }
    }
    console.log(`[sleepdiag] spawned ${st.key} (${st.type}) at ${center.x},${center.y},${center.z}`);
    return;
  }
  if (st.lie) {
    const p = e.location;
    if (Math.hypot(p.x - center.x, p.z - center.z) > 0.35 || Math.abs(p.y - center.y) > 0.4) {
      try { e.teleport(center, { rotation: { x: 0, y: 180 } }); } catch (err) { /* ignore */ }
    }
    try { e.setProperty("autocity:lying", true); } catch (err) { /* ignore */ }
  }
}

let cycle = 0;
system.runInterval(() => {
  try {
    const dim = world.getDimension("overworld");
    if (!areaRequested) {
      areaRequested = true;
      // リグのチャンクを常時読み込み・tick させる (検証サーバー専用)
      dim.runCommandAsync("tickingarea add 738 0 50 782 255 66 sleepdiag_area true")
        .then(() => console.log("[sleepdiag] tickingarea added"))
        .catch((err) => console.log(`[sleepdiag] tickingarea add: ${err}`));
    }
    buildPlatform(dim);
    if (!platformBuilt) return;
    for (const st of STATIONS) ensureStation(dim, st);
    cycle++;
    if (cycle % 6 === 0) {
      for (const st of STATIONS) {
        const center = st.lie ? bedPos(st) : standPos(st);
        const found = dim.getEntities({ type: st.type, location: center, maxDistance: 5 });
        if (found && found.length) {
          const e = found[0];
          let v = "?";
          try { v = String(e.getProperty("autocity:lying")); } catch (err) { v = `err:${err}`; }
          const p = e.location;
          console.log(`[sleepdiag] ${st.key} lying=${v} pos=${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`);
        } else {
          console.log(`[sleepdiag] ${st.key} MISSING`);
        }
      }
    }
  } catch (err) {
    console.log(`[sleepdiag] ensure failed: ${err}`);
  }
}, 100); // 5秒ごと

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const player = ev.player;
  system.runTimeout(() => {
    try {
      player.sendMessage("【就寝検証リグ】座標 (760, 81, 57) 付近のベッドの上に、A〜Eの検証フィギュアが並んでいます。全員「寝た」状態のはずです。");
    } catch (err) { /* ignore */ }
  }, 80);
});

console.log("[sleepdiag] rig script loaded");

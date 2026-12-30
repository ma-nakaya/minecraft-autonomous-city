// ============================================================
// 配置安全 (壁際セルの保存位置) の検証ハーネス (navtest 専用・本番禁止)
// ------------------------------------------------------------
// setup 検証ラウンド3で実測された既存リスク「住民が壁際のセルに
// 立ったまま保存されると、起動後の生活グループ適用で壁へ押し込まれ
// 窒息しうる」への恒久対策 (BP 1.0.20) を実測する。
// 本ハーネスから本体 BP の Dynamic Property (頭脳) は読めないため、
// 判定材料は名前・位置・HP・死亡 (entityDie) と本体側のコンソール
// ログ ([autocity][safety] / [resident-death] / [census]) に限る。
//
// モードは定数で切り替える (ファイルを差し替えて再起動):
//  SURVEY: 起動直後に家6正面壁まわりのブロックを実測してログへ出す
//  PLACE: ソウタを指定座標へ繰り返し置き直し、保存位置を作る
//  SLEEP_TEST: 全員に sleep_now → wake_now をかけ、操舵と就寝の
//              回帰を確認する
// ============================================================
import { world, system } from "@minecraft/server";

const TAG = "[wallsafe]";
const SURVEY = true;
const PLACE = false;
const PLACE_POS = { x: -2.2, y: 64, z: 19.85 }; // 家6正面壁: AABB の角が壁セル (-2,20) に食い込む押し付け位置 (survey 実測で確定)
const PLACE_NAME = "ソウタ";
const SLEEP_TEST = false;

let deaths = 0;
let ticks = 0;
let sleepFired = false;
let wakeFired = false;
let placeCount = 0;

function snap(label) {
  const dim = world.getDimension("overworld");
  const es = dim.getEntities({ type: "autocity:resident" });
  const parts = [];
  for (const e of es) {
    let hp = "?";
    try { const c = e.getComponent("minecraft:health"); if (c) hp = String(Math.round(c.currentValue)); } catch (err) { /* ignore */ }
    const p = e.location;
    parts.push(`${e.nameTag || "?"}@(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})/HP${hp}`);
  }
  parts.sort();
  console.log(`${TAG}[snap:${label}] residents=${es.length} deaths=${deaths} | ${parts.join(" ")}`);
}

function findByName(name) {
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: "autocity:resident" })) {
    if (e.nameTag === name) return e;
  }
  return null;
}

function survey() {
  const dim = world.getDimension("overworld");
  // 家6 (ソウタ) の正面壁まわり: x -4..2 / z 19..21 / y 63..67 を実測する。
  // 凡例: .=air D=door #=その他の固体 (頭文字)
  for (let y = 67; y >= 63; y--) {
    for (let z = 19; z <= 21; z++) {
      let row = "";
      for (let x = -4; x <= 2; x++) {
        let t = null;
        try { const b = dim.getBlock({ x, y, z }); t = b ? b.typeId : null; } catch (e) { t = null; }
        if (t === null) row += "?";
        else if (t === "minecraft:air") row += ".";
        else if (t.indexOf("door") >= 0) row += "D";
        else row += t.replace("minecraft:", "").charAt(0).toUpperCase();
      }
      console.log(`${TAG}[survey] y=${y} z=${z} x[-4..2]=${row}`);
    }
  }
  // 壁セルの型名を個別にも残す
  for (const [x, y, z] of [[-2, 64, 20], [-2, 65, 20], [-2, 66, 20], [-1, 64, 20], [-1, 65, 20], [-1, 66, 20], [-2, 63, 20], [-1, 63, 20]]) {
    let t = null;
    try { const b = dim.getBlock({ x, y, z }); t = b ? b.typeId : null; } catch (e) { /* ignore */ }
    console.log(`${TAG}[survey] (${x},${y},${z}) = ${t}`);
  }
  // 家5 (ヒナタ) のポーチまわり: 2026-12-31 の pre-fix 実測で、壁際に
  // 保存されていたヒナタが朝の動き出しで窒息死したため、形状を実測する
  for (let y = 66; y >= 63; y--) {
    for (let z = -10; z <= -6; z++) {
      let row = "";
      for (let x = -5; x <= 1; x++) {
        let t = null;
        try { const b = dim.getBlock({ x, y, z }); t = b ? b.typeId : null; } catch (e) { t = null; }
        if (t === null) row += "?";
        else if (t === "minecraft:air") row += ".";
        else if (t.indexOf("door") >= 0) row += "D";
        else if (t.indexOf("fence") >= 0) row += "F";
        else row += t.replace("minecraft:", "").charAt(0).toUpperCase();
      }
      console.log(`${TAG}[survey-h5] y=${y} z=${z} x[-5..1]=${row}`);
    }
  }
  for (const [x, y, z] of [[-2, 64, -8], [-2, 65, -8], [-3, 64, -8], [-3, 65, -8], [-2, 64, -7], [-1, 64, -8], [-2, 63, -8]]) {
    let t = null;
    try { const b = dim.getBlock({ x, y, z }); t = b ? b.typeId : null; } catch (e) { /* ignore */ }
    console.log(`${TAG}[survey-h5] (${x},${y},${z}) = ${t}`);
  }
}

try {
  world.afterEvents.entityDie.subscribe((ev) => {
    try {
      if (ev.deadEntity && ev.deadEntity.typeId === "autocity:resident") {
        deaths++;
        const cause = ev.damageSource && ev.damageSource.cause ? ev.damageSource.cause : "?";
        console.log(`${TAG}[death] 住民 ${ev.deadEntity.nameTag || "?"} が死亡しました (累計 ${deaths} / 死因 ${cause})`);
      }
    } catch (err) { /* ignore */ }
  });
} catch (err) { console.log(`${TAG} entityDie の購読に失敗: ${err}`); }

system.runInterval(() => {
  ticks += 20;
  const dim = world.getDimension("overworld");
  if (SURVEY && ticks === 100) { try { survey(); } catch (e) { console.log(`${TAG} survey 失敗: ${e}`); } }
  if (ticks === 400) snap("boot+20s");
  if (PLACE && ticks >= 1800) {
    // 90秒以降、1秒ごとに置き直す (歩き出す隙間をなくし、ワールドの
    // 定期保存がいつ走っても壁ラインの位置で保存されるようにする。
    // 20秒間隔では保存が散歩中の位置を拾ってしまうのを実測したため)
    (async () => {
      const e = findByName(PLACE_NAME);
      if (!e) { console.log(`${TAG}[place] ${PLACE_NAME} が見つかりません`); return; }
      try { await dim.runCommandAsync(`scriptevent autocity:wake_now ${PLACE_NAME}`); } catch (err) { /* ignore */ }
      try {
        await dim.runCommandAsync(`teleport @e[type=autocity:resident,name="${PLACE_NAME}"] ${PLACE_POS.x} ${PLACE_POS.y} ${PLACE_POS.z}`);
        placeCount++;
        if (placeCount % 20 === 1) {
          const p = e.location;
          console.log(`${TAG}[place] ${PLACE_NAME} を (${PLACE_POS.x},${PLACE_POS.y},${PLACE_POS.z}) へ配置 (${placeCount} 回目) / 読み戻し (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`);
        }
      } catch (err) { console.log(`${TAG}[place] 配置失敗: ${err}`); }
    })();
  }
  if (ticks === 2400) snap("boot+120s");
  if (SLEEP_TEST && !sleepFired && ticks >= 4800) {
    sleepFired = true;
    dim.runCommandAsync("scriptevent autocity:sleep_now").catch((e) => console.log(`${TAG} sleep_now 失敗: ${e}`));
    console.log(`${TAG} sleep_now を発火しました (操舵で帰宅→就寝の回帰確認)`);
  }
  if (ticks === 4800 && !SLEEP_TEST) snap("boot+240s");
  if (SLEEP_TEST && ticks === 6600) snap("sleep+90s");
  if (SLEEP_TEST && !wakeFired && ticks >= 8400) {
    wakeFired = true;
    dim.runCommandAsync("scriptevent autocity:wake_now").catch((e) => console.log(`${TAG} wake_now 失敗: ${e}`));
    console.log(`${TAG} wake_now を発火しました`);
  }
  if (ticks === 9600) snap("boot+480s");
}, 20);

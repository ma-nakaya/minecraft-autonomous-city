// ============================================================
// setup 再実行の事故対策の検証ハーネス v2 (navtest 専用・本番禁止)
// ------------------------------------------------------------
// 2026-12-31 06:31 の事故 (setup 再実行で住民の二重化 + 扉に詰まった
// 住民の窒息死→頭脳初期化) への恒久対策 (BP 1.0.16) を実測する。
//
// 【v1 で判明した制約】エンティティの Dynamic Property は、設定した
// パック以外のスクリプトからは読み戻せない (本ハーネスから
// autocity:brain を読むと常に空。本体 census は8人分読めている)。
// そのため頭脳の指紋は本体の autocity:dump_state (全頭脳を1行で
// ログへ出す管理経路) を叩いてコンソールログ側で比較する。
// 住民の特定は nameTag (通常プロパティ) とコマンドセレクタで行う。
//
// 流れ (起動後、タイマーで自動実行):
//  1. 45秒後: 実数・HP・位置を記録 + dump_state を発火
//  2. 経路2' (直接実行 + 事故の再現配置): ソウタとテツヤを起こし、
//     それぞれ自宅の壁ラインセル (頭が fill で埋まる位置) へ置いてから
//     /function setup を直接実行する
//  3. 75秒後: 再記録 + dump_state。再現配置した2人の生死と位置も記録
// 判定: 死亡 0 件、住民 8 体のまま、dump_state の頭脳 (信念まわり) が
// 前後で一致すること。
// ============================================================
import { world, system } from "@minecraft/server";

const TAG = "[setuptest]";
let deaths = 0;
let phase = 0;
let ticks = 0;

function snap(label) {
  const dim = world.getDimension("overworld");
  const es = dim.getEntities({ type: "autocity:resident" });
  const parts = [];
  for (const e of es) {
    let hp = "?";
    try { const c = e.getComponent("minecraft:health"); if (c) hp = String(Math.round(c.currentValue)); } catch (err) { /* ignore */ }
    const p = e.location;
    parts.push(`${e.nameTag || "?"}@(${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)})/HP${hp}`);
  }
  parts.sort();
  console.log(`${TAG}[snap:${label}] residents=${es.length} deaths=${deaths} | ${parts.join(" ")}`);
}
function dumpState(label) {
  const dim = world.getDimension("overworld");
  dim.runCommandAsync("scriptevent autocity:dump_state").catch((e) => console.log(`${TAG} dump_state (${label}) 失敗: ${e}`));
  console.log(`${TAG} dump_state を発火しました (${label})`);
}
function findByName(name) {
  const dim = world.getDimension("overworld");
  for (const e of dim.getEntities({ type: "autocity:resident" })) {
    if (e.nameTag === name) return e;
  }
  return null;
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
  if (phase === 0 && ticks >= 900) { // 起動45秒後
    phase = 1;
    // テスト衛生 (v3で追加): 本番コピーの保存状態ではソウタが家6の壁際
    // (-2,64,20) に立っており、起動後の生活グループ適用で壁へ押し込まれ
    // 窒息する (setup とは無関係の、保存位置に起因する事故。ラウンド3で
    // 実測)。検証対象は setup 再実行なので、壁ライン帯にいる住民だけを
    // 扉前へ寄せてから開始する (本番のソウタは野外にいて該当しない)。
    const souta = findByName("ソウタ");
    if (souta) {
      const p = souta.location;
      if (p.z >= 19.4 && p.z <= 20.6 && p.x >= -4.6 && p.x <= 2.6 && p.y < 66) {
        try {
          souta.teleport({ x: -0.5, y: 65, z: 18.5 });
          console.log(`${TAG} テスト衛生: 壁ライン帯にいたソウタを扉前 (-1,65,18) へ寄せました`);
        } catch (e) { console.log(`${TAG} テスト衛生のテレポート失敗: ${e}`); }
      }
    }
    snap("before");
    dumpState("before");
  } else if (phase === 1 && ticks >= 900 + 200) { // dump の10秒後
    phase = 2;
    // 再現配置の前に就寝を解く (就寝保持にベッドへ引き戻されると配置が消えるため)
    dim.runCommandAsync("scriptevent autocity:wake_now ソウタ").catch(() => {});
    dim.runCommandAsync("scriptevent autocity:wake_now テツヤ").catch(() => {});
    console.log(`${TAG} 経路2': ソウタとテツヤを起こしました。3秒後に壁ラインへ配置します`);
  } else if (phase === 2 && ticks >= 900 + 200 + 60) { // 起床の3秒後
    phase = 3;
    (async () => {
      // 事故の再現配置: 壁ラインセル (生成時に頭の位置まで fill されるセル)
      // ソウタ: 家6の正面壁 (-2,65,20) / テツヤ: 家2の正面壁 (0,65,-9)
      try {
        const r1 = await dim.runCommandAsync('teleport @e[type=autocity:resident,name="ソウタ"] -1.5 65 20.5');
        console.log(`${TAG} 再現配置 ソウタ: successCount=${r1 ? r1.successCount : "?"}`);
      } catch (e) { console.log(`${TAG} 再現配置 ソウタ 失敗: ${e}`); }
      try {
        const r2 = await dim.runCommandAsync('teleport @e[type=autocity:resident,name="テツヤ"] 0.5 65 -8.5');
        console.log(`${TAG} 再現配置 テツヤ: successCount=${r2 ? r2.successCount : "?"}`);
      } catch (e) { console.log(`${TAG} 再現配置 テツヤ 失敗: ${e}`); }
      for (const nm of ["ソウタ", "テツヤ"]) {
        const e = findByName(nm);
        if (e) { const p = e.location; console.log(`${TAG} 配置直後 ${nm}@(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})`); }
        else console.log(`${TAG} 配置直後 ${nm} が見つかりません`);
      }
      console.log(`${TAG} 経路2': function setup を直接実行します`);
      try { await dim.runCommandAsync("function setup"); console.log(`${TAG} 経路2': function setup 完了`); }
      catch (e) { console.log(`${TAG} 経路2' 失敗: ${e}`); }
    })();
  } else if (phase === 3 && ticks >= 900 + 200 + 60 + 2400) { // 経路2' の120秒後 (遅れて出る窒息も拾う)
    phase = 4;
    snap("after_function");
    dumpState("after");
    for (const nm of ["ソウタ", "テツヤ"]) {
      const e = findByName(nm);
      if (e) { const p = e.location; console.log(`${TAG} 最終確認 ${nm} は生存 @(${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)})`); }
      else console.log(`${TAG} 最終確認 ${nm} が見つかりません (死亡・消失の疑い)`);
    }
    console.log(`${TAG}[done] 検証シーケンス終了 (住民死亡 累計 ${deaths})`);
  }
}, 20);

// Single immutable catalog for playable summons. IDs are durable ledger keys;
// never rename or remove one during a normal upgrade. Wild/scenic populations
// keep their own actual spawn records, linked here only by species metadata.
const row=(name,capture,role,manifest,radius,headroom,attack,habitat,disposition,work,contract,guard,life,sluice)=>Object.freeze({name,capture,role,manifest:'lanternmap:'+manifest,radius,headroom,attack,habitat,disposition,work,contract,guard,life,sluice});
export const SUMMON_CATALOG=Object.freeze({
 mete:row('メテ','craft','探索・採食','mete',.32,2,2,'天空の草地','草食・警戒','採食探索・収穫',0,false,true,true),
 kokuashi:row('コクアシ','mission','振動を感じる探索支援','bond_kokuashi',.78,3,4,'天空の旧設備','頑丈・守護','重量仕掛け',0,true,false,true),
 rekkyu:row('レッキュウ','boss','大型異形・防衛','rekkyu',.68,3,5,'天空の草地・高原','捕食・敵対','防衛・重量仕掛け',1,true,false,true),
 veilback:row('カスミ','craft','薄霞花の探索・重り','veilback',.36,2,2,'地上のかすみ野','草食・警戒','花の探索',0,false,true,false),
 cinderling:row('トウビムシ','defeat','設備探索・共闘','cinderling',.42,1,3,'地上のかすみ野','夜行・捕食','暗がりの灯',2,false,false,false),
 mine_claw:row('カゲヅメ','defeat','狭い坑道での共闘','bond_mine_claw',.48,1,3,'天空の北の坑道','暗がり・敵対','狭い通路での共闘・岩くだき',2,true,false,true),
 namine:row('ナミネ','mission','水中探索・共闘','bond_namine',.36,1,3,'北の海・沈んだ船','水中・警戒','水中で泳いで同行する',0,false,false,false)
});
const rows=Object.entries(SUMMON_CATALOG),projection=k=>Object.freeze(Object.fromEntries(rows.map(([id,c])=>[id,c[k]])));
export const SUMMON_ENTITY_TYPES=projection('manifest'),SUMMON_RADIUS=projection('radius'),SUMMON_HEADROOM=projection('headroom'),SUMMON_ATTACK=projection('attack');
export const SUMMON_SPECIES=Object.freeze(Object.fromEntries(rows.map(([id,c])=>[id,Object.freeze({name:c.name,capture:c.capture,role:c.role})])));
export const DEFEAT_CONTRACTS=Object.freeze(Object.fromEntries(rows.filter(([,c])=>c.contract>0).map(([id,c])=>[id,c.contract])));
export const allSummonSpecies=Object.freeze(rows.map(([id])=>id));
export const guardSummonSpecies=Object.freeze(rows.filter(([,c])=>c.guard).map(([id])=>id));
export const lifeSummonSpecies=Object.freeze(rows.filter(([,c])=>c.life).map(([id])=>id));
export const sluiceSummonTypes=Object.freeze(rows.filter(([,c])=>c.sluice).map(([,c])=>c.manifest));

export function catalogDescription(species){const c=Object.hasOwn(SUMMON_CATALOG,species)?SUMMON_CATALOG[species]:null;return c?'生息地：'+c.habitat+' / 習性：'+c.disposition+'\n得意：'+c.work:''}

// Starter wild capture must not inflate the roster from repeated incidental taps.
// Explicit ledgers, prior owned duplicates, and trades retain their original identity.
export const starterMeteCaptureAllowed=ledger=>ledger?.ok===true&&Array.isArray(ledger.creatures)&&!ledger.creatures.some(c=>c.species==='mete');

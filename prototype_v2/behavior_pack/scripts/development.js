import {sendReadable} from './display_ja.js';
import {world,system} from "@minecraft/server";
import {bodyClear,typeAt} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
import {ALL_CELLS,ALL_SUPPORT,BOARD,CITY_DUTIES,DONE,JOBS,newCity,validateCity,beginCity,reserveInstall,commitCity,changes,cityStatus,cellsFor,matches,stageLabel,workerAllowed,expectedBuild,cargoKind} from "./development_rules.js";
export const CITY_KEY="lanternmap:development.v1", CITY_DUTIES_MAP=CITY_DUTIES;
const NS="lanternmap:",INIT=NS+"initialized_v2",over=d=>["overworld","minecraft:overworld"].includes(d?.id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z), coord=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
const dim=()=>world.getDimension("overworld"), get=d=>p=>typeAt(d,p);
export function readCity(){const raw=world.getDynamicProperty(CITY_KEY);if(raw===undefined)return newCity();try{const s=JSON.parse(raw);return validateCity(s)?s:null}catch{return null}}
const save=s=>{world.setDynamicProperty(CITY_KEY,JSON.stringify(s));return world.getDynamicProperty(CITY_KEY)===JSON.stringify(s)};
function emptyOfActors(d,cells){
 // All edits are above-ground and all occupied placements are deferred.
 // Players, residents and wild entities near any edited cell must move away first.
 return cells.every(c=>{const at={x:c.x+.5,y:c.y+.5,z:c.z+.5},occupied=e=>Math.abs(e.location.x-at.x)<.85&&Math.abs(e.location.z-at.z)<.85&&e.location.y<at.y+.8&&e.location.y+2>at.y-.65;return !world.getAllPlayers().some(e=>e.dimension.id===d.id&&occupied(e))&&!d.getEntities({location:at,maxDistance:3}).some(occupied)})
}
export function applyReserved(d,s){
 if(!validateCity(s)||!s.pending)return {status:"invalid"};
 const delta=changes(s.stage,s.pending.stage);
 if(!matches(ALL_SUPPORT,get(d))||!matches(cellsFor(s.stage),get(d))||!emptyOfActors(d,delta))return {status:"blocked"};
 if(!save(s))return {status:"blocked"};
 try{
  // synchronous, narrowly scoped compare-before-write; a partial failure freezes the order.
  for(const c of delta){const b=d.getBlock(c);if(!b||b.typeId!==c.old)throw Error("conflict");b.setType(c.type);if(typeAt(d,c)!==c.type)throw Error("write not verified")}
  if(!matches(cellsFor(s.pending.stage),get(d))||!matches(ALL_SUPPORT,get(d)))throw Error("postcondition");
  const next=commitCity(s);if(!save(next))throw Error("commit");console.log("[lanternmap] development committed "+next.stage+" "+s.pending.resident);return {status:"complete",stage:next.stage}
 }catch(e){console.log("[lanternmap] development suspended: "+e);return {status:"blocked"}}
}
function recover(d,s){if(s?.pending&&cityStatus(s,get(d))==="recoverable"){const next=commitCity(s);if(save(next)){console.log("[lanternmap] development recovered "+next.stage);return next}}return s}
export function developmentStatus(d=dim()){const s=readCity();return {stage:s?.stage??null,status:cityStatus(s,get(d)),events:s?.events??[],pending:s?.pending??null,label:stageLabel(s?.stage)}}
export function carriedMaterial(resident){return cargoKind(readCity(),resident)}
export function availableDevelopment(id,jobId,{available=true}={}){
 const job=CITY_DUTIES[jobId];if(!job||id!==job.resident&&id!==job.alternate)return null;
 try{const d=dim(),s=readCity();if(!s||s.pending&&!(s.pending.stage===DONE&&jobId===JOBS[DONE-1].id&&cityStatus(s,get(d))==="building"))return null;
  if(available&&(s.stage<0||s.stage>=DONE||JOBS[s.stage].id!==jobId||!workerAllowed(job,id,s.events.at(-1))))return null;
  if(!bodyClear(d,job.pos))return null;
  if(available&&job.alternate===id&&!job.carry&&d.getEntities({type:NS+"resident",tags:[NS+"npc."+job.resident]}).some(x=>x.location.x<=28&&x.location.y>=70.8&&x.location.y<=72))return null;
  if(available&&!["ready","building"].includes(cityStatus(s,get(d))))return null;
  return job.pos
 }catch{return null}
}
// A construction reservation is advanced only by the worker at the real site.
// Place a few verified blocks per step; journal prefix is rechecked before each batch.
function advanceConstruction(d,s,actionId){
 const expected=expectedBuild(s),delta=changes(s.stage,DONE),cursor=s.pending.progress??0;
 if(!expected||!matches(expected,get(d))||!matches(ALL_SUPPORT,get(d))||!emptyOfActors(d,delta))return {status:"blocked"};
 if(s.pending.actionId!==actionId||s.pending.progress===undefined){s={...s,pending:{...s.pending,actionId,progress:cursor}}}
 if(!save(s))return {status:"blocked"};
 try{
  const next=Math.min(cursor+2,delta.length);
  for(const c of delta.slice(cursor,next)){const b=d.getBlock(c);if(!b||b.typeId!==c.old)throw Error("construction conflict");b.setType(c.type);if(typeAt(d,c)!==c.type)throw Error("construction write");try{d.spawnParticle(NS+"work_fitting_chip",{x:c.x+.5,y:c.y+.7,z:c.z+.5})}catch{}}
  s={...s,pending:{...s.pending,progress:next}};
  if(!matches(expectedBuild(s),get(d)))throw Error("construction prefix");
  if(next===delta.length){if(!matches(cellsFor(DONE),get(d)))throw Error("construction finish");const after=commitCity(s);if(!save(after))throw Error("construction commit");console.log("[lanternmap] development committed "+DONE+" "+after.events.at(-1).resident);return {status:"complete",stage:DONE}}
  if(!save(s))throw Error("construction checkpoint");return {status:"running",progress:next,total:delta.length};
 }catch(e){console.log("[lanternmap] construction suspended: "+e);return {status:"blocked"}}
}

export function performDevelopment(id,e,actionId,tick){
 try{
  const job=CITY_DUTIES[id],d=dim(),s=recover(d,readCity()),resident=e.getTags().find(t=>t.startsWith(NS+"npc."))?.slice((NS+"npc.").length);
  if(!job||!s||!over(e.dimension)||e.typeId!==NS+"resident"||!resident||resident!==job.resident&&resident!==job.alternate||dist(e.location,job.pos)>.85||!bodyClear(d,job.pos))return {status:"unavailable"};
  const recorded=s.events.find(x=>x.actionId===actionId&&x.resident===resident&&JOBS[x.stage-1]?.id===id);
  if(recorded)return {status:"complete",stage:recorded.stage};
  if(id===JOBS[DONE-1].id){const reserved=s.pending?.stage===DONE?s:beginCity(s,resident,id,actionId,tick);if(!reserved)return {status:"unavailable"};return advanceConstruction(d,reserved,actionId)}
  const reserved=beginCity(s,resident,id,actionId,tick);if(!reserved)return {status:"unavailable"};
  return applyReserved(d,reserved)
 }catch{return {status:"unavailable"}}
}
export function developmentBoard(b){return b?.typeId===BOARD.type&&coord(b.location,BOARD)}
export function developmentCue(p){try{if(!over(p.dimension)||!developmentBoard(p.dimension.getBlock(BOARD))||!visibleBlock(p,BOARD,.35,4))return null;return "街道の休憩所：青い掲示札をタップ"}catch{return null}}
export function developmentTap(p,b){if(!developmentBoard(b)||!over(p.dimension)||!visibleBlock(p,BOARD,.35))return false;
 const s=developmentStatus(p.dimension);
 sendReadable(p,"【街道の休憩所】"+(s.status==="complete"?"完成。谷へ出る前に身支度を整えよう。旧荷車路の青い調査札にも記録がある。":s.status==="building"?"施工中。部材を一つずつ組み上げている。":s.status==="ready"?s.label+"。住民たちが材料を運び、工房と資材置き場を経由して建設する。":"資材・現場の確認待ち。既存の建物や持ち物には手を加えません。"));return true}
export function developmentSummary(){try{const s=readCity();if(!s||s.stage<0)return "";const status=developmentStatus();return "\n街道の休憩所："+(status.status==="complete"?"実際に完成":status.status==="building"?"施工中 "+(status.pending?.progress??0)+"部位完了":status.status==="ready"?status.label:"現場確認待ち")}catch{return ""}}
export function developmentFacts(e){try{const s=readCity(),d=e.dimension;if(!s||s.stage<0||!over(d)||dist(e.location,{x:4.5,y:71,z:16.5})>26)return [];const result=developmentStatus(d);if(!["ready","building","complete"].includes(result.status))return [];return [{id:"development-"+s.stage,site:"streetShelter",text:"街道の休憩所："+result.label}]}catch{return []}}
let lastInstall="";
system.runInterval(()=>{if(world.getDynamicProperty(INIT)!==true)return;try{
 const d=dim(),p=world.getAllPlayers();if(!p.some(x=>over(x.dimension)&&dist(x.location,{x:4.5,y:71,z:16.5})<42))return;
 const s=recover(d,readCity());if(!s||s.stage!==-1||s.pending)return;
 const state=cityStatus(s,get(d));if(state!=="not_installed"){if(lastInstall!==state)console.log("[lanternmap] development install waiting "+state);lastInstall=state;return}
 applyReserved(d,reserveInstall(s,Math.max(0,world.getAbsoluteTime())))
}catch(e){if(lastInstall!=="error")console.log("[lanternmap] development check unavailable "+e);lastInstall="error"}},100);

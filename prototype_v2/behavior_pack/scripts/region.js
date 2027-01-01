import {sendReadable} from './display_ja.js';
// Server-initiated, air-only continental generation. No automatic live terraforming.
import {world,system,BlockVolume} from "@minecraft/server";
import {REGION_PLAN,REGION_PLAN_SHA} from "./region_plan.js";
import {typeAt,bodyClear} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
const NS="lanternmap:",KEY=NS+"region.wind_highland.v1",FOUND=NS+"region.wind_discoveries.v1",over=d=>["overworld","minecraft:overworld"].includes(d?.id),AIR=["minecraft:air"];
const dim=()=>world.getDimension("overworld"),count=REGION_PLAN.volumes.length;
let task=null,last="idle";
const read=()=>{const raw=world.getDynamicProperty(KEY);if(raw===undefined)return null;try{const s=JSON.parse(raw);return s.v===1&&s.digest===REGION_PLAN_SHA&&["installing","complete"].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=count&&(s.phase!=="complete"||s.cursor===count)?s:undefined}catch{return undefined}};
function save(s){const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw}
function volume(a){return new BlockVolume({x:a[0],y:a[1],z:a[2]},{x:a[3],y:a[4],z:a[5]})}
function only(d,a,types){return !d.containsBlock(volume(a),{excludeTypes:types},false)}
function report(code,detail=""){if(last!==code||code==="complete"){last=code;console.log("[lanternmap] region wind_highland "+code+" "+detail)}}
export function regionStatus(){const s=read();return {phase:s===undefined?"corrupt":s?.phase??"absent",cursor:s?.cursor??0,total:count,columns:REGION_PLAN.columns,blocks:REGION_PLAN.blocks,task:task?.phase??null,checked:task?.check??null,digest:REGION_PLAN_SHA,health:last}}
export function regionReady(){return read()?.phase==="complete"}
export function beginRegionInstall(){
 if(world.getAllPlayers().length){report("occupied","No region generation with players present");return false}
 if(task)return false;const s=read();if(s===undefined){report("corrupt");return false}
 if(s?.phase==="complete"){report("complete","already installed");return true}
 task={phase:"preflight",check:0,resume:s?.cursor??0,record:s};report("preflight","air and exact prefix verification");return true
}
function tickInstall(){
 if(!task)return;
 if(world.getAllPlayers().length){task=null;report("occupied","paused, no further writes");return}
 const d=dim(),start=Date.now();let n=0;
 try{while(task&&n++<12&&Date.now()-start<8){
  if(task.phase==="preflight"){
   const i=task.check,a=REGION_PLAN.volumes[i];
   if(!a){if(!task.record){const s={v:1,digest:REGION_PLAN_SHA,phase:"installing",cursor:0};if(!save(s))throw Error("reservation readback");task.record=s}
    task.phase="install";report("install","preflight passed");continue}
   const expected=i<task.resume?[a[6]]:i===task.resume&&task.record?[...AIR,a[6]]:AIR;
   if(!only(d,a,expected)){task=null;report("conflict","preflight volume "+i);return}
   task.check++;continue
  }
  if(task.phase==="install"){
   const s=read();if(!s||s.phase!=="installing"||s.digest!==REGION_PLAN_SHA)throw Error("region journal unavailable");
   const a=REGION_PLAN.volumes[s.cursor];
   if(!a){task.phase="verify";task.check=0;report("verify","all writes recorded");continue}
   if(!only(d,a,[...AIR,a[6]])){task=null;report("conflict","write volume "+s.cursor);return}
   d.fillBlocks(volume(a),a[6]);
   if(!only(d,a,[a[6]]))throw Error("fill readback volume "+s.cursor);
   const next={...s,cursor:s.cursor+1};if(!save(next))throw Error("cursor readback");
   if(next.cursor%500===0)console.log("[lanternmap] region progress "+next.cursor+"/"+count);continue
  }
  if(task.phase==="verify"){
   const a=REGION_PLAN.volumes[task.check];
   if(!a){const s=read(),next={...s,phase:"complete"};if(!save(next))throw Error("complete readback");task=null;report("complete",count+" volumes");return}
   if(!only(d,a,[a[6]])){task=null;report("conflict","verify volume "+task.check);return}task.check++;
  }
 }}catch(e){task=null;report("blocked",String(e).slice(0,160))}
}
system.runInterval(tickInstall,1);
const texts={grove:"風に削られた古い道標。先の土地に住む者が、自分たちの道を隠したと刻まれている。",camp:"旅人の手記。旧い観測塔には消された街道の記録が残っている。暗い文字には調査灯が必要だ。",ruin:"調査灯が石板を照らした。街道は崩れたのではなく、住民が通行を閉じた場所がある。次の旅では、その理由を確かめられそうだ。",lookout:"見晴らし台。さらに東へ続く山の輪郭が見える。街道の先は、まだ地図に載っていない。風見台を直すには、観測塔の石板を読み、休み場の作業台で風見のレンズを作る必要がある。"};
const names={grove:"風標の森",camp:"街道の休み場",ruin:"記憶の観測塔",lookout:"東の見晴らし台"};
function marker(b){return b?.typeId===NS+"survey_tag"&&REGION_PLAN.markers.find(m=>m.x===b.location.x&&m.y===b.location.y&&m.z===b.location.z)}
function found(p){const raw=p.getDynamicProperty(FOUND);if(raw===undefined)return [];try{const a=JSON.parse(raw);return Array.isArray(a)&&a.every(x=>Object.hasOwn(names,x))&&new Set(a).size===a.length?a:null}catch{return null}}
export function regionBlock(b){return !!marker(b)}
export function regionTap(p,b){
 const m=marker(b);if(!m||!regionReady()||!over(p.dimension)||!visibleBlock(p,b.location,.35,4))return false;
 const seen=found(p);if(!seen){sendReadable(p,"旅の記録を確認できません。");return true}
 if(m.id==="ruin"&&!seen.includes(m.id)&&p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId!==NS+"field_lantern"){sendReadable(p,"石板の文字が薄い。調査灯を手に持って調べよう。");return true}
 if(!seen.includes(m.id)){const next=JSON.stringify([...seen,m.id]);p.setDynamicProperty(FOUND,next);if(p.getDynamicProperty(FOUND)!==next)return false;try{p.spawnParticle(NS+"opening_glint",{x:m.x+.5,y:m.y+.7,z:m.z+.5})}catch{};console.log("[lanternmap] region discovered "+m.id)}
 sendReadable(p,"【"+names[m.id]+"】"+texts[m.id]);return true
}
export function regionCue(p){if(!regionReady()||!over(p.dimension))return null;for(const m of REGION_PLAN.markers){if(Math.hypot(p.location.x-m.x-.5,p.location.y-m.y,p.location.z-m.z-.5)>4)continue;if(visibleBlock(p,m,.35,4))return names[m.id]+"：タップで調べる"}if(p.location.x>=94&&p.location.x<=121&&Math.abs(p.location.z)<=4&&p.getDynamicProperty(NS+"region_entered")!==true)return "東の斜面の先に新しい街道が続いている";return null}
export function regionSummary(p){if(!regionReady())return "東の高原への道は未整備です。";const a=found(p);if(!a)return "探索記録を確認できません。";return "旧宿場の東の斜面から風鳴り高原へ。地形に沿って道をたどり、遠くの観測塔や森を探そう。\n発見 "+a.length+"/"+REGION_PLAN.markers.length+"\n"+(a.map(id=>names[id]).join("・")||"未発見")+"\n観測塔の古い石板には調査灯を使えます。"}
const rescueAt=new Map();
system.runInterval(()=>{if(!regionReady())return;for(const p of world.getAllPlayers()){
 if(!over(p.dimension)||!["survival","adventure"].includes(String(p.getGameMode()).toLowerCase()))continue;
 const q=p.location;if(q.x>=121&&q.x<=224&&Math.abs(q.z)<=44&&q.y>=49&&q.y<=100&&p.getDynamicProperty(NS+"region_entered")!==true)p.setDynamicProperty(NS+"region_entered",true);
 if(p.getDynamicProperty(NS+"region_entered")===true&&q.x>=115&&q.x<=230&&Math.abs(q.z)<=50&&q.y<45&&(rescueAt.get(p.id)??0)<system.currentTick){
  const target={x:121.5,y:49,z:.5};if(bodyClear(dim(),target)){p.teleport(target,{keepVelocity:false});rescueAt.set(p.id,system.currentTick+100);sendReadable(p,"崖から落ちたため、高原の入口へ戻りました。")}
 }
 }},10);

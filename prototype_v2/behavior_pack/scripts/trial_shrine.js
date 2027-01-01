import {world,system} from "@minecraft/server";
import {readTrial} from "./trial_rules.js";
import {typeAt} from "./navigation.js";
import {SHRINE_KEY,SHRINE_PLAN,SHRINE_EDITS,SHRINE_ROOM,SHRINE_EXIT,SHRINE_ALTAR,SHRINE_SPAWN,shrineRecord,freshShrine,expectedShrineCell,shrineFloorType} from "./shrine_plan.js";
const d=()=>world.getDimension("overworld"),INIT="lanternmap:initialized_v2";
let requested=false,health="idle",writes=0,maxMs=0;
const state=()=>shrineRecord(world.getDynamicProperty(SHRINE_KEY));
function save(s){const raw=JSON.stringify(s);world.setDynamicProperty(SHRINE_KEY,raw);return world.getDynamicProperty(SHRINE_KEY)===raw}
const inRoom=p=>p.x>=SHRINE_ROOM.x0-.8&&p.x<=SHRINE_ROOM.x1+1.8&&p.y>=SHRINE_ROOM.y0-1&&p.y<=SHRINE_ROOM.y1+1&&p.z>=SHRINE_ROOM.z0-.8&&p.z<=SHRINE_ROOM.z1+1.8;
function inArch(p){return p.x>=11.5&&p.x<=17.5&&p.z>=22.2&&p.z<=24.8&&p.y>=70.5&&p.y<=75}
function occupied(dim){try{return world.getAllPlayers().some(p=>p.dimension.id===dim.id&&(inRoom(p.location)||inArch(p.location)))||dim.getEntities({location:{x:15.5,y:60,z:21.5},maxDistance:23}).some(e=>inRoom(e.location)||inArch(e.location))}catch{return true}}
function setHealth(s){if(s!==health){health=s;console.log("[lanternmap] shrine "+s)}}
export function shrinePhysicalReady(dim=d()){try{
 return state()?.phase==="ready"&&shrineFloorType(typeAt(dim,{...SHRINE_SPAWN,y:SHRINE_SPAWN.y-1}))&&typeAt(dim,SHRINE_EXIT)===SHRINE_EXIT.type&&typeAt(dim,SHRINE_ALTAR)===SHRINE_ALTAR.type&&typeAt(dim,{x:14,y:74,z:23})==="lanternmap:trial_shrine_inlay";
}catch{return false}}
export function shrineStatus(){const q=state();return {state:q===undefined?{corrupt:true}:q,health,requested,edits:SHRINE_EDITS.length,cells:SHRINE_PLAN.length,writes,maxBatchMs:maxMs,physical:shrinePhysicalReady()}}
export function shrineInstallKick(){
 if(world.getDynamicProperty(INIT)!==true)return "uninitialized";
 if(state()?.phase==="ready")return shrinePhysicalReady()?"ready":"unloaded_or_changed";
 const l=readTrial(world);if(!l||state()===undefined)return "corrupt";
 if(l.encounter)return "encounter_active";
 requested=true;return "requested";
}
function work(){
 if(!requested)return;
 const started=Date.now();try{
  const l=readTrial(world);if(!l||l.encounter){requested=false;setHealth("encounter_active");return}
  let s=state();if(s===undefined){requested=false;setHealth("corrupt");return}
  if(s===null){s=freshShrine();if(!save(s)){setHealth("uncertain");requested=false;return}}
  const dim=d();if(occupied(dim)){setHealth("occupied");return}
  if(s.phase==="ready"){requested=false;setHealth("ready");return}
  if(s.phase==="survey"||s.phase==="verify"){
   const end=Math.min(SHRINE_PLAN.length,s.cursor+96);
   for(let i=s.cursor;i<end;i++){const c=SHRINE_PLAN[i],v=expectedShrineCell(s,c,typeAt(dim,c));if(v!=="ok"){setHealth(v+" "+s.phase+" "+i);requested=false;return}}
   if(end===SHRINE_PLAN.length){
    const next=s.phase==="survey"?{...s,phase:"build",cursor:0,pending:false}:{...s,phase:"ready",cursor:SHRINE_PLAN.length,pending:false};
    if(!save(next)){setHealth("uncertain");requested=false;return}
    setHealth(next.phase);if(next.phase==="ready")requested=false;
   }else if(!save({...s,cursor:end})){setHealth("uncertain");requested=false}
   return
  }
  const budget=world.getAllPlayers().length?8:24;
  for(let k=0;k<budget;k++){
   if(s.cursor===SHRINE_EDITS.length){if(!save({...s,phase:"verify",cursor:0,pending:false})){setHealth("uncertain");requested=false}else setHealth("verify");return}
   const c=SHRINE_EDITS[s.cursor],t=typeAt(dim,c),ok=expectedShrineCell(s,c,t);
   if(ok!=="ok"){setHealth(ok+" build "+s.cursor);requested=false;return}
   if(!s.pending){s={...s,pending:true};if(!save(s)){setHealth("uncertain");requested=false;return}}
   if(t!==c.after){const b=dim.getBlock(c);if(!b||b.typeId!==c.before){setHealth("conflict build "+s.cursor);requested=false;return}b.setType(c.after);writes++}
   if(typeAt(dim,c)!==c.after){setHealth("uncertain readback "+s.cursor);requested=false;return}
   s={...s,cursor:s.cursor+1,pending:false};if(!save(s)){setHealth("uncertain");requested=false;return}
  }
 }catch(e){setHealth("fault "+String(e).slice(0,80));requested=false}finally{maxMs=Math.max(maxMs,Date.now()-started)}
}
system.runInterval(work,4);

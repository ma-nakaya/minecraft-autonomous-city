import {world,system} from '@minecraft/server';
import {MACHINES,initialMachine,validMachine,startMachine,finishMachine,siteValid,machineDiscovery} from './machine_rules.js';
import {typeAt,canSee,bodyClear} from './navigation.js';
import {DUTIES,dueDuty,startResidentCycle,completeResidentCycle,machineOutcome} from './civic_rules.js';
const NS='lanternmap:',INIT=NS+'initialized_v2',runs=new Map(),nextInstall=new Map();
const dim=()=>world.getDimension('overworld');const key=d=>NS+'machine.'+d.id;
const close=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
const state=d=>{const raw=world.getDynamicProperty(key(d));if(raw===undefined)return null;const s=JSON.parse(raw);if(!validMachine(s))throw Error('invalid machine state '+d.id);return s;};
function save(d,s){world.setDynamicProperty(key(d),JSON.stringify(s));}
function entities(d){const c=dim().getEntities({type:NS+d.control}),p=dim().getEntities({type:NS+d.part});return {c,p};}
function checked(d){const es=entities(d);if(es.c.length!==1||es.p.length!==1||!close(es.c[0].location,d.controlPos,.6))return null;const p=es.p[0].location,a=d.ends[0],b=d.ends[1];if(!['x','y','z'].every(axis=>p[axis]>=Math.min(a[axis],b[axis])-.2&&p[axis]<=Math.max(a[axis],b[axis])+.2))return null;return {control:es.c[0],part:es.p[0]};}
function validSite(d){return siteValid(d,p=>typeAt(dim(),p));}
function install(d){if(!validSite(d))return false;const existing=entities(d);if(existing.c.length||existing.p.length)return false;
 // Reserve before any spawn. A partial install is not retried or duplicated automatically.
 save(d,initialMachine());const a=dim().spawnEntity(NS+d.control,d.controlPos);const b=dim().spawnEntity(NS+d.part,d.ends[0]);a.nameTag=d.title;b.nameTag='';return true;}
function announce(d,text){for(const p of world.getAllPlayers())if(['minecraft:overworld','overworld'].includes(p.dimension.id)&&close(p.location,d.controlPos,18))p.sendMessage(`[${d.title}] ${text}`);}
function press(d,player,target){if(!world.getDynamicProperty(INIT)||!close(player.location,target.location,5))return;
 const pair=checked(d),s=state(d);if(!pair||!s||pair.control.id!==target.id||!validSite(d)){player.sendMessage('装置の状態が確認できない。');return;}
 if(s.to!==null){player.sendMessage('装置は作動中。動きを観察しよう。');return;}
 const next=startMachine(s);if(!next)return;save(d,{...next,operator:null});runs.set(d.id,{started:system.currentTick,from:pair.part.location});announce(d,'機構が動き始めた。');}
function tick(d){let s=state(d);if(!s){
  if(system.currentTick>=(nextInstall.get(d.id)||0)){
   nextInstall.set(d.id,system.currentTick+100);
   if(install(d))console.log("[lanternmap] machine installed "+d.id);
   else console.log("[lanternmap] machine waiting for verified location "+d.id);
  }
  return;
 }if(s.to===null)return;if(!validSite(d))return;const pair=checked(d);if(!pair)return;
 let run=runs.get(d.id);if(!run){run={started:system.currentTick,from:pair.part.location};runs.set(d.id,run);}
 const goal=d.ends[s.to];const t=Math.min(1,(system.currentTick-run.started)/d.duration),a=run.from;
 const next={x:a.x+(goal.x-a.x)*t,y:a.y+(goal.y-a.y)*t,z:a.z+(goal.z-a.z)*t};
 // No block edits and no player/NPC damage; pause if any player or resident is in the moving part's immediate space.
 const occupied=world.getAllPlayers().some(p=>['minecraft:overworld','overworld'].includes(p.dimension.id)&&close(p.location,next,.85))||dim().getEntities({type:NS+'resident'}).some(e=>close(e.location,next,.85));
 if(occupied){run.started+=4;return;}
 pair.part.teleport(next,{keepVelocity:false});
 if(t>=1&&close(pair.part.location,goal,.15)){const basic=finishMachine(s);if(!basic)return;const after=completeResidentCycle(s,basic);save(d,after);runs.delete(d.id);if(s.operator)console.log("[lanternmap] civic machine completed "+d.id+" by "+s.operator.resident+" cycle "+after.cycle);announce(d,`端点${after.endpoint+1}に到着。${d.hint}`);announce(d,machineDiscovery(d,after).text);}
}
export function machineFactsFor(entity){return MACHINES.filter(d=>close(entity.location,d.controlPos,18)).flatMap(d=>{try{const s=state(d);return s&&s.cycle>0?[{id:'machine-'+d.id+'-'+s.cycle,site:d.id,text:`${d.title}が端点${s.endpoint+1}まで動いた記録が残っている。`},machineDiscovery(d,s)]:[]}catch{return []}});}
function nativePress(ev,before){
 const d=MACHINES.find(m=>ev.target.typeId===NS+m.control);if(!d)return;
 if(before)ev.cancel=true;
 const player=ev.player,target=ev.target;system.run(()=>{try{press(d,player,target)}catch(e){console.log('[lanternmap] machine press failed '+e)}})
}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>nativePress(ev,true));}
catch{try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>nativePress(ev,false));}catch(e){console.log('[lanternmap] machine interaction unavailable '+e)}}

system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;for(const d of MACHINES)try{tick(d)}catch(e){console.log('[lanternmap] machine unavailable '+d.id+' '+e)}},4);

export function machineChatCommand(message){const m=String(message??"").trim().replace("：",":");return m==="装置:作動"?"operate":m==="装置:調べる"?"inspect":null}
export function inspectMachineTarget(player,target){
 try{
  if(!world.getDynamicProperty(INIT)||player.typeId!=="minecraft:player"||player.dimension.id!==target.dimension.id||!["overworld","minecraft:overworld"].includes(player.dimension.id))return false;
  const d=MACHINES.find(m=>target.typeId===NS+m.control),pair=d&&checked(d),s=d&&state(d);
  if(!d||!pair||!s||pair.control.id!==target.id||!validSite(d)||!close(player.location,target.location,3.5)||!canSee(dim(),player.location,d.controlPos))return false;
  player.sendMessage("["+d.title+"] "+(s.to!==null?"作動中。":s.cycle>0?d.hint:"まだ記録板は見えない。装置を作動させると調べられそうだ。"));return true;
 }catch{return false}
}
const machineTapAt=new Map();
try{world.afterEvents.entityHitEntity.subscribe(ev=>{
 if(ev.damagingEntity?.typeId!=="minecraft:player"||!MACHINES.some(m=>ev.hitEntity?.typeId===NS+m.control))return;
 const p=ev.damagingEntity,target=ev.hitEntity,t=system.currentTick;
 for(const [id,at] of machineTapAt)if(t-at>200)machineTapAt.delete(id);
 if(t-(machineTapAt.get(p.id)??-100)<10)return;machineTapAt.set(p.id,t);
 system.run(()=>inspectMachineTarget(p,target));
})}catch{console.log("[lanternmap] machine inspection tap unavailable")}
export function handleMachineChat(player,message){
 const cmd=machineChatCommand(message);if(!cmd)return false;
 if(!world.getDynamicProperty(INIT)||!["overworld","minecraft:overworld"].includes(player.dimension.id))return false;
 const nearby=MACHINES.filter(d=>close(player.location,d.controlPos,3.5)&&canSee(dim(),player.location,d.controlPos)).sort((a,b)=>Math.hypot(player.location.x-a.controlPos.x,player.location.z-a.controlPos.z)-Math.hypot(player.location.x-b.controlPos.x,player.location.z-b.controlPos.z));
 const d=nearby[0];if(!d){player.sendMessage("装置の近くで調べてください。");return true}
 const pair=checked(d),s=state(d);if(!pair||!s){player.sendMessage("装置の状態が確認できません。");return true}
 if(cmd==="operate")press(d,player,pair.control);
 else if(!inspectMachineTarget(player,pair.control))player.sendMessage("装置の状態を確認できません。");
 return true
}

export function machineDutyAvailable(id,tick){
 const job=DUTIES[id],def=job&&MACHINES.find(x=>x.id===job.machine);
 if(!def)return false;
 try{const s=state(def);return !!(dueDuty(s,tick)&&bodyClear(dim(),job.pos)&&checked(def)&&validSite(def)&&canSee(dim(),job.pos,def.controlPos))}catch{return false}
}
export function operateResidentMachine(id,e,actionId,tick){
 const job=DUTIES[id],def=job&&MACHINES.find(x=>x.id===job.machine);
 try{
  if(!def||e.typeId!==NS+"resident"||!e.hasTag(NS+"npc."+job.resident)||e.dimension.id!==dim().id||!close(e.location,job.pos,.85)||!canSee(dim(),e.location,def.controlPos))return {status:"unavailable"};
  const s=state(def),pair=checked(def);if(!s||!pair||!validSite(def))return {status:"unavailable"};
  const existing=machineOutcome(s,job.resident,actionId);if(existing.status!=="unclaimed")return existing;
  const next=startResidentCycle(s,job,job.resident,actionId,tick);if(!next)return {status:"busy"};
  save(def,next);runs.set(def.id,{started:system.currentTick,from:pair.part.location});
  announce(def,job.resident==="mitsu"?"ミツが保守運転を開始した。":"ユノが灯油設備の保守運転を開始した。");
  console.log("[lanternmap] civic machine started "+def.id+" by "+job.resident);
  return {status:"running"};
 }catch{return {status:"unavailable"}}
}

export function civicWorkSummary(){
 const out=[];
 for(const def of MACHINES)try{
  const s=state(def),job=Object.values(DUTIES).find(x=>x.machine===def.id);
  if(s?.to!==null&&s?.operator)out.push(job.label+"：保守運転中");
  else if(s?.lastResident)out.push(job.label+"："+(s.lastResident.resident==="mitsu"?"ミツ":"ユノ")+"が実地運転を確認");
 }catch{}
 try{const raw=world.getDynamicProperty(NS+"brain.mitsu"),v=raw&&JSON.parse(raw),r=v?.cognition?.places?.find(x=>x.key==="civicDrain");
  if(Number.isSafeInteger(r?.success)&&r.success>0)out.push("地下水路：ミツが点検室まで到達し、現地を確認した記録");
 }catch{}
 return out.length?"\n街の作業記録：\n"+out.join("\n"):"";
}

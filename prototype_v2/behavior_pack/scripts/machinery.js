import {readableText} from './display_ja.js';
import {sendReadable} from './display_ja.js';
import {world,system} from '@minecraft/server';
import {MACHINES,initialMachine,validMachine,startMachine,finishMachine,siteValid,siteCheck,pauseMachine,resumeMachine,machineDiscovery} from './machine_rules.js';
import {typeAt,canSee,bodyClear} from './navigation.js';
import {DUTIES,dueDuty,startResidentCycle,completeResidentCycle,machineOutcome} from './civic_rules.js';
const NS='lanternmap:',INIT=NS+'initialized_v2',runs=new Map(),nextInstall=new Map(),health=new Map();
const dim=()=>world.getDimension('overworld');const key=d=>NS+'machine.'+d.id;
const close=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
const state=d=>{const raw=world.getDynamicProperty(key(d));if(raw===undefined)return null;const s=JSON.parse(raw);if(!validMachine(s))throw Error('invalid machine state '+d.id);return s;};
function save(d,s){if(!validMachine(s))throw Error('invalid machine write');const raw=JSON.stringify(s);world.setDynamicProperty(key(d),raw);if(world.getDynamicProperty(key(d))!==raw)throw Error('unconfirmed machine write');}
function entities(d){const c=dim().getEntities({type:NS+d.control}),p=dim().getEntities({type:NS+d.part});return {c,p};}
function checked(d){const es=entities(d);if(es.c.length!==1||es.p.length!==1||!close(es.c[0].location,d.controlPos,.6))return null;const p=es.p[0].location,a=d.ends[0],b=d.ends[1];if(!['x','y','z'].every(axis=>p[axis]>=Math.min(a[axis],b[axis])-.2&&p[axis]<=Math.max(a[axis],b[axis])+.2))return null;return {control:es.c[0],part:es.p[0]};}
function validSite(d){return siteValid(d,p=>typeAt(dim(),p));}
const healthText={ready:"使用できます",running:"作動中",occupied:"進路に人がいるため待機中",paused:"進路占有で停止。安全を確認後タップして再開",unloaded:"未読み込み",changed:"現場のブロックが変更されています",missing:"装置実体が確認できません。要点検",corrupt:"設備台帳が破損。隔離中",install:"設置確認待ち",partial:"設置が途中で止まりました。要点検"};
function report(d,code){if(health.get(d.id)!==code){health.set(d.id,code);console.log("[lanternmap] machine health "+d.id+" "+code)}}
const reason=d=>healthText[health.get(d.id)]??"設備状態を確認中";
function install(d,s=null){
 const checkedSite=siteCheck(d,p=>typeAt(dim(),p));if(checkedSite!=="ready"){report(d,checkedSite);return false}
 const es=entities(d),tag=NS+"machine.install."+d.id;
 if(!s){if(es.c.length||es.p.length){report(d,"partial");return false}
  s={...initialMachine(),installing:"control_pending"};save(d,s);
  const a=dim().spawnEntity(NS+d.control,d.controlPos);a.addTag(tag);a.nameTag=readableText(d.title);s={...s,installing:"part_unattempted"};save(d,s);return false
 }
 if(s.installing==='control_pending'&&es.c.length===1&&es.c[0].hasTag(tag)&&close(es.c[0].location,d.controlPos,.2)&&es.p.length===0){save(d,{...s,installing:'part_unattempted'});return false}
 if(s.installing==="part_unattempted"&&es.c.length===1&&es.c[0].hasTag(tag)&&close(es.c[0].location,d.controlPos,.2)&&es.p.length===0){
  s={...s,installing:"part_pending"};save(d,s);
  const b=dim().spawnEntity(NS+d.part,d.ends[0]);b.addTag(tag);b.nameTag="";
  if(!checked(d))throw Error("machine installation unconfirmed");
  const {installing,...after}=s;save(d,after);report(d,"ready");return true
 }
 if(s.installing==="part_pending"&&es.c.length===1&&es.p.length===1&&es.c[0].hasTag(tag)&&es.p[0].hasTag(tag)&&checked(d)){
  const {installing,...after}=s;save(d,after);report(d,"ready");return true
 }
 report(d,"partial");return false
}
function announce(d,text){for(const p of world.getAllPlayers())if(['minecraft:overworld','overworld'].includes(p.dimension.id)&&close(p.location,d.controlPos,18))sendReadable(p,`[${d.title}] ${text}`);}
function press(d,player,target){if(!world.getDynamicProperty(INIT)||!close(player.location,target.location,5))return;
 const pair=checked(d),s=state(d);if(!pair||!s||pair.control.id!==target.id||!validSite(d)||s.installing){sendReadable(player,reason(d));return;}
 if(s.pause){const next=resumeMachine(s);if(!next)return;save(d,next);runs.set(d.id,{started:system.currentTick,from:pair.part.location});nextInstall.delete(d.id);report(d,'running');announce(d,'保留中の機構を再開した。');return;}
 if(s.to!==null){sendReadable(player,'装置は作動中。動きを観察しよう。');return;}
 const next=startMachine(s);if(!next)return;save(d,{...next,operator:null});runs.set(d.id,{started:system.currentTick,from:pair.part.location});nextInstall.delete(d.id);announce(d,'機構が動き始めた。');}
function tick(d){if(system.currentTick<(nextInstall.get(d.id)||0))return;let s=state(d);if(!s||s.installing){
  if(system.currentTick>=(nextInstall.get(d.id)||0)){
   nextInstall.set(d.id,system.currentTick+100);
   if(install(d,s))console.log("[lanternmap] machine installed "+d.id);
  }
  return;
 }const site=siteCheck(d,p=>typeAt(dim(),p));if(site!=="ready"){report(d,site);runs.delete(d.id);if(site==="changed"&&s.to!==null&&!s.pause){const paused=pauseMachine(s,system.currentTick,"changed");if(paused)save(d,paused)}nextInstall.set(d.id,system.currentTick+100);return}const pair=checked(d);if(!pair){report(d,"missing");runs.delete(d.id);if(s.to!==null&&!s.pause){const paused=pauseMachine(s,system.currentTick,"missing");if(paused)save(d,paused)}nextInstall.set(d.id,system.currentTick+100);return}
 if(s.pause){report(d,s.pause.reason==="occupied"?"paused":s.pause.reason);nextInstall.set(d.id,system.currentTick+100);return}
 if(s.to===null){report(d,"ready");nextInstall.set(d.id,system.currentTick+100);return}
 let run=runs.get(d.id);if(!run){run={started:system.currentTick,from:pair.part.location};runs.set(d.id,run);}
 const goal=d.ends[s.to];const t=Math.min(1,(system.currentTick-run.started)/d.duration),a=run.from;
 const next={x:a.x+(goal.x-a.x)*t,y:a.y+(goal.y-a.y)*t,z:a.z+(goal.z-a.z)*t};
 // No block edits and no player/NPC damage; pause if any player or resident is in the moving part's immediate space.
 const occupies=e=>Math.hypot(e.location.x-next.x,e.location.z-next.z)<.85&&e.location.y<next.y+.85&&e.location.y+1.8>next.y-.85;
 const occupied=world.getAllPlayers().some(p=>['minecraft:overworld','overworld'].includes(p.dimension.id)&&occupies(p))||dim().getEntities({type:NS+'resident'}).some(occupies);
 if(occupied){run.started+=4;run.occupiedSince??=system.currentTick;report(d,"occupied");if(system.currentTick-run.occupiedSince>=200){const paused=pauseMachine(s,system.currentTick);if(paused){save(d,paused);runs.delete(d.id);report(d,"paused");announce(d,healthText.paused)}}return;}
 run.occupiedSince=null;report(d,"running");
 pair.part.teleport(next,{keepVelocity:false});
 if(t>=1&&close(pair.part.location,goal,.15)){const basic=finishMachine(s);if(!basic)return;const after=completeResidentCycle(s,basic);save(d,after);runs.delete(d.id);report(d,"ready");if(s.operator)console.log("[lanternmap] civic machine completed "+d.id+" by "+s.operator.resident+" cycle "+after.cycle);announce(d,`端点${after.endpoint+1}に到着。${d.hint}`);announce(d,machineDiscovery(d,after).text);}
}
export function machineFactsFor(entity){return MACHINES.filter(d=>close(entity.location,d.controlPos,18)).flatMap(d=>{const code=health.get(d.id);if(code&&code!=='ready'&&code!=='running')return [{id:'machine-health-'+d.id,site:d.id,text:d.title+'：'+reason(d)}];try{const s=state(d);return s&&s.cycle>0?[{id:'machine-'+d.id+'-'+s.cycle,site:d.id,text:`${d.title}が端点${s.endpoint+1}まで動いた記録が残っている。`},machineDiscovery(d,s)]:[]}catch{return [{id:'machine-health-'+d.id,site:d.id,text:d.title+'：設備台帳が破損。隔離中'}]}});}
function nativePress(ev,before){
 const d=MACHINES.find(m=>ev.target.typeId===NS+m.control);if(!d)return;
 if(before)ev.cancel=true;
 const player=ev.player,target=ev.target;system.run(()=>{try{press(d,player,target)}catch(e){report(d,'corrupt');try{sendReadable(player,reason(d))}catch{}}})
}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>nativePress(ev,true));}
catch{try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>nativePress(ev,false));}catch(e){console.log('[lanternmap] machine interaction unavailable '+e)}}

system.runInterval(()=>{if(!world.getDynamicProperty(INIT))return;for(const d of MACHINES)try{tick(d)}catch(e){report(d,"corrupt");nextInstall.set(d.id,system.currentTick+100)}},4);

export function machineChatCommand(message){const m=String(message??"").trim().replace("：",":");return m==="装置:作動"?"operate":m==="装置:調べる"?"inspect":null}
export function inspectMachineTarget(player,target){
 try{
  if(!world.getDynamicProperty(INIT)||player.typeId!=="minecraft:player"||player.dimension.id!==target.dimension.id||!["overworld","minecraft:overworld"].includes(player.dimension.id))return false;
  const d=MACHINES.find(m=>target.typeId===NS+m.control);let pair,s;try{pair=d&&checked(d);s=d&&state(d)}catch{if(d)report(d,"corrupt")}
  if(!d||!close(player.location,target.location,3.5)||!canSee(dim(),player.location,d.controlPos))return false;
  sendReadable(player,"["+d.title+"] "+(!pair||!s||!validSite(d)||s.pause||s.installing?reason(d):s.to!==null?"作動中。":s.cycle>0?d.hint:"まだ記録板は見えない。装置を作動させると調べられそうだ。"));return true;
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
 const d=nearby[0];if(!d){sendReadable(player,"装置の近くで調べてください。");return true}
 let pair,s;try{pair=checked(d);s=state(d)}catch{report(d,"corrupt")}if(!pair||!s){sendReadable(player,reason(d));return true}
 if(cmd==="operate")press(d,player,pair.control);
 else if(!inspectMachineTarget(player,pair.control))sendReadable(player,"装置の状態を確認できません。");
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
  save(def,next);runs.set(def.id,{started:system.currentTick,from:pair.part.location});nextInstall.delete(def.id);
  announce(def,job.resident==="mitsu"?"ミツが保守運転を開始した。":"ユノが灯油設備の保守運転を開始した。");
  console.log("[lanternmap] civic machine started "+def.id+" by "+job.resident);
  return {status:"running"};
 }catch{return {status:"unavailable"}}
}

export function civicWorkSummary(){
 const out=[];
 for(const def of MACHINES)try{
  const s=state(def),job=Object.values(DUTIES).find(x=>x.machine===def.id);
  if(health.has(def.id)&&!["ready","running"].includes(health.get(def.id)))out.push(job.label+"："+reason(def));
  else if(s?.to!==null&&s?.operator)out.push(job.label+"：保守運転中");
  else if(s?.lastResident)out.push(job.label+"："+(s.lastResident.resident==="mitsu"?"ミツ":"ユノ")+"が実地運転を確認");
 }catch{report(def,"corrupt");out.push(def.title+"："+reason(def))}
 try{const raw=world.getDynamicProperty(NS+"brain.mitsu"),v=raw&&JSON.parse(raw),r=v?.cognition?.places?.find(x=>x.key==="civicDrain");
  if(Number.isSafeInteger(r?.success)&&r.success>0)out.push("地下水路：ミツが点検室まで到達し、現地を確認した記録");
 }catch{}
 return out.length?"\n街の作業記録：\n"+out.join("\n"):"";
}

export function machineHealthStatus(){return MACHINES.map(d=>{try{const s=state(d);return {id:d.id,health:health.get(d.id)??"unobserved",cycle:s?.cycle??null,pause:s?.pause??null,to:s?.to??null,operator:s?.operator??null}}catch{return {id:d.id,health:"corrupt"}}})}

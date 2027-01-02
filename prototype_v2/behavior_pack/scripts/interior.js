import {sendReadable} from './display_ja.js';
import {INTERIOR_PLAN as plan} from "./interior_plan.js";
import {visibleBlock} from "./investigation.js";

export const INTERIOR_KEY="lanternmap:interior.v1.store";
const AIR="minecraft:air", GATE="lanternmap:warehouse_gate";
const GATE_KEY="lanternmap:interior.v1.gate";
const DISCOVERY_KEY="lanternmap:interior.v1.discovery";
const BATCH=16, CHECK_BATCH=32;
const states=new Set(["checking","applying","rollback","complete","rejected","rolled_back","review"]);
const eq=(p,q)=>p.x===q.x&&p.y===q.y&&p.z===q.z;
const all=[...plan.edits,...plan.guards];
function read(world){
 const raw=world.getDynamicProperty(INTERIOR_KEY);
 if(raw===undefined)return null;
 let s;
 try{s=JSON.parse(raw)}catch{throw Error("invalid interior journal")}
 if(s?.v!==1||s.id!==plan.id||!states.has(s.status)||!Number.isSafeInteger(s.next)||s.next<0||s.next>plan.edits.length||!Number.isSafeInteger(s.checked)||s.checked<0||s.checked>all.length||!(s.pending===null||(Number.isSafeInteger(s.pending)&&s.pending>=0&&s.pending<plan.edits.length)))throw Error("invalid interior journal");
 if(s.pending!==null&&((s.status==="applying"&&s.pending!==s.next)||(s.status==="rollback"&&s.pending!==s.next-1)||!["applying","rollback"].includes(s.status)))throw Error("unexpected pending cell");
 if(s.status==="complete"&&(s.next!==plan.edits.length||s.checked!==all.length||s.pending!==null))throw Error("incomplete journal");
 return s;
}
function save(world,s){world.setDynamicProperty(INTERIOR_KEY,JSON.stringify(s))}
function blockAt(d,p){try{return d.getBlock(p)??null}catch{return null}}
function typeAt(d,p){try{return blockAt(d,p)?.typeId??null}catch{return null}}
function setExact(d,p,old,next){
 const b=blockAt(d,p);
 if(!b||b.typeId!==old)return false;
 try{b.setType(next)}catch{return false}
 return typeAt(d,p)===next;
}
// An unloaded/uncertain entity query never authorizes a mutation. A living
// entity anywhere in or immediately around the room pauses construction.
function occupied(d,bounds=plan.bounds,margin=2){
 try{
  const lo=bounds.min,hi=bounds.max;
  const center={x:(lo.x+hi.x+1)/2,y:(lo.y+hi.y+1)/2,z:(lo.z+hi.z+1)/2};
  const maxDistance=Math.hypot((hi.x-lo.x+1)/2,(hi.y-lo.y+1)/2,(hi.z-lo.z+1)/2)+margin*2;
  if(typeof d.getEntities!=="function"||typeof d.getPlayers!=="function")return true;
  const actors=[...d.getEntities({location:center,maxDistance}),...d.getPlayers({location:center,maxDistance})];
  return actors.some(e=>{
   const p=e.location;if(!p||![p.x,p.y,p.z].every(Number.isFinite))return true;
   return p.x>=lo.x-margin&&p.x<=hi.x+1+margin&&p.y>=lo.y-margin&&p.y<=hi.y+1+margin&&p.z>=lo.z-margin&&p.z<=hi.z+1+margin;
  });
 }catch{return true}
}
function outcome(s){return s?{status:s.status,progress:s.next,total:plan.edits.length,reason:s.reason??null}: {status:"not_started",progress:0,total:plan.edits.length}}
function reject(world,s,reason,status="review"){s.status=status;s.reason=reason;s.pending=null;save(world,s);return outcome(s)}
export function interiorStatus(world){
 try{return outcome(read(world))}catch{return {status:"review",reason:"invalid_journal",progress:0,total:plan.edits.length}}
}
// Only call from an explicit authenticated server-owned install command on a
// backed-up, stopped-and-copied world. Never invoked by player chat or startup.
export function beginInteriorInstall(world,dim){
 try{
  const old=read(world);
  if(old)return outcome(old); // one-shot; including rejected/rolled-back builds
  if(occupied(dim))return {status:"not_started",reason:"entities_nearby",progress:0,total:plan.edits.length};
  const s={v:1,id:plan.id,status:"checking",next:0,checked:0,pending:null};
  save(world,s);return outcome(s);
 }catch{return {status:"review",reason:"journal_or_world_unavailable",progress:0,total:plan.edits.length}}
}
function beginRollback(world,s,reason){
 s.status="rollback";s.reason=reason;s.pending=null;save(world,s);
}
function guardCheck(dim){for(const e of plan.guards){const t=typeAt(dim,e.p);if(t===null)return null;if(t!==e.old)return false;}return true;}
// A bounded tick: no more than 16 writes; persist intention before each write.
// If an interrupted write is still exactly old/new, safely resume that one
// intention. Any third state is review-only. Rollback touches ONLY confirmed
// plan-written blocks still exactly target, never an unrelated/new user edit.
export function tickInteriorInstall(world,dim){
 try{
  let s=read(world);if(!s||!["checking","applying","rollback"].includes(s.status))return outcome(s);
  if(occupied(dim))return {...outcome(s),paused:"entities_nearby"};
  if(s.status==="checking"){
   for(let i=0;i<CHECK_BATCH&&s.checked<all.length;i++){
    const e=all[s.checked],t=typeAt(dim,e.p);
    if(t===null){save(world,s);return {...outcome(s),paused:"unloaded"}}
    if(t!==e.old)return reject(world,s,"baseline_mismatch","rejected");
    s.checked++;
   }
   if(s.checked===all.length)s.status="applying";
   save(world,s);return outcome(s);
  }
  // Pending write journal survives restart or an exception in setType.
  if(s.pending!==null){
   const e=plan.edits[s.pending],t=typeAt(dim,e.p);
   if(t===null)return {...outcome(s),paused:"unloaded"};
   const from=s.status==="applying"?e.old:e.new,to=s.status==="applying"?e.new:e.old;
   if(t===to){s.next+=s.status==="applying"?1:-1;s.pending=null;save(world,s)}
   else if(t===from){s.pending=null;if(s.status==="applying"){beginRollback(world,s,"interrupted_write_not_applied");return outcome(s)}return reject(world,s,"rollback_write_not_applied")}
   else return reject(world,s,"pending_cell_conflict");
  }
  if(s.status==="applying"){
   const guards=guardCheck(dim);if(guards===null)return {...outcome(s),paused:"unloaded"};
   if(!guards){beginRollback(world,s,"guard_conflict");return outcome(s)}
   for(let i=0;i<BATCH&&s.next<plan.edits.length;i++){
    const e=plan.edits[s.next],t=typeAt(dim,e.p);
    if(t===null)return {...outcome(s),paused:"unloaded"};
    if(t!==e.old){beginRollback(world,s,"edit_conflict");return outcome(s)}
    s.pending=s.next;save(world,s);
    if(!setExact(dim,e.p,e.old,e.new))return {...outcome(s),paused:"write_not_verified"};
    s.next++;s.pending=null;save(world,s);
   }
   if(s.next===plan.edits.length){
    // Do not expose gate automation until the entirety is verified.
    for(const e of plan.edits){
     const t=typeAt(dim,e.p);if(t===null)return {...outcome(s),paused:"unloaded"};
     if(t!==e.new){beginRollback(world,s,"final_conflict");return outcome(s)}
    }
    s.status="complete";save(world,s);
   }
   return outcome(s);
  }
  // Reverse order restores surface openings before sub-surface cavities.
  for(let i=0;i<BATCH&&s.next>0;i++){
   const e=plan.edits[s.next-1],t=typeAt(dim,e.p);
   if(t===null)return {...outcome(s),paused:"unloaded"};
   if(t===e.old){s.next--;save(world,s);continue}
   if(t!==e.new)return reject(world,s,"rollback_conflict");
   s.pending=s.next-1;save(world,s);
   if(!setExact(dim,e.p,e.new,e.old))return {...outcome(s),paused:"rollback_write_not_verified"};
   s.next--;s.pending=null;save(world,s);
  }
  if(s.next===0){s.status="rolled_back";save(world,s)}
  return outcome(s);
 }catch{return {status:"review",reason:"journal_or_world_unavailable",progress:0,total:plan.edits.length}}
}
// 3x2 shutter. Open is genuine minecraft:air; navigation.js therefore sees a
// traversable portal. Auto-opens for nearby players AND NPCs; no close on a
// missing/uncertain entity query or a foreign edit in any panel. No teleport.
const gateBounds={min:{x:-14,y:71,z:15},max:{x:-12,y:72,z:15}};
export function tickWarehouseGate(world,dim){
 try{
  if(read(world)?.status!=="complete")return {status:"inactive"};
  const observed=plan.gate.map(p=>typeAt(dim,p));
  if(observed.some(t=>t!==AIR&&t!==GATE))return {status:"blocked"};
  let state=world.getDynamicProperty(GATE_KEY);
  if(state===undefined){
   if(!observed.every(t=>t===GATE))return {status:"blocked"};
   state="closed";world.setDynamicProperty(GATE_KEY,state);
  }
  if(!["closed","open","opening","closing"].includes(state))return {status:"blocked"};
  if(state==="closed"&&!observed.every(t=>t===GATE))return {status:"blocked"};
  if(state==="open"&&!observed.every(t=>t===AIR))return {status:"blocked"};
  const open=occupied(dim,gateBounds,4),target=open?AIR:GATE,done=open?"open":"closed";
  if(observed.every(t=>t===target)){if(state!==done)world.setDynamicProperty(GATE_KEY,done);return {status:done}}
  // Only transitional journals may reconcile mixed known blocks after restart.
  // An unknown edit in a steady-state gate is never silently repaired.
  world.setDynamicProperty(GATE_KEY,open?"opening":"closing");
  for(let i=0;i<plan.gate.length;i++){
   if(observed[i]===target)continue;
   if(!open&&occupied(dim,gateBounds,4))return {status:"paused"};
   if(!setExact(dim,plan.gate[i],observed[i],target))return {status:"paused"};
  }
  world.setDynamicProperty(GATE_KEY,done);return {status:done};
 }catch{return {status:"inactive"}}
}
export function interiorChatCommand(message){
 if(typeof message!=="string")return null;
 const m=/^施設\s*[:：]\s*(倉庫|排水室|点検弁|書庫)\s*$/.exec(message.trim());
 return m?m[1]:null;
}
export function interiorDiscoveries(player){
 try{
  const raw=player.getDynamicProperty(DISCOVERY_KEY);
  if(raw===undefined)return {valve:false,archive:false};
  const s=JSON.parse(raw);
  if(s.v!==1||typeof s.valve!=="boolean"||typeof s.archive!=="boolean")return null;
  return {valve:s.valve,archive:s.archive}
 }catch{return null}
}
function examine(player,kind){
 const p=player.location,d=player.dimension;
 const valve=kind==="valve",site=valve?{x:-10.5,y:66.5,z:13.5}:{x:-12.5,y:74.5,z:7.5};
 const evidence=valve?{x:-10,y:66,z:13}:{x:-12,y:74,z:7};
 const target=valve?"lanternmap:utility_valve":"lanternmap:beam";
 if(Math.hypot(p.x-site.x,p.y-site.y,p.z-site.z)>3||Math.abs(p.y-site.y)>1.2||typeAt(d,evidence)!==target){
  sendReadable(player,valve?"地下の水道の点検室の奥にある弁のそばで調べてください。":"二階の書庫の棚のそばで調べてください。");return true
 }
 const found=interiorDiscoveries(player);if(!found){sendReadable(player,"発見記録を確認できません。");return true}
 if(!found[kind]){found[kind]=true;player.setDynamicProperty(DISCOVERY_KEY,JSON.stringify({v:1,...found}));}
 sendReadable(player,valve?"点検記録：暮らしの水の水タンクと下流への水を出すバルブ。水道の点検室を発見した。":"発見記録：倉庫の上階は荷物や配送台帳を保管する書庫だった。");
 return true
}
const INTERIOR_TARGETS=[{p:{x:-10,y:66,z:13},type:'lanternmap:utility_valve',cmd:'施設:点検弁'},{p:{x:-12,y:74,z:7},type:'lanternmap:beam',cmd:'施設:書庫'}];
export function interiorInspectTarget(b){return INTERIOR_TARGETS.find(x=>b?.typeId===x.type&&b.location?.x===x.p.x&&b.location?.y===x.p.y&&b.location?.z===x.p.z)??null}
export function interiorTapHint(world,player){
 try{
  if(read(world)?.status!=="complete"||!String(player.dimension.id).endsWith("overworld"))return null;
  const found=interiorDiscoveries(player);if(!found)return null;
  for(const x of INTERIOR_TARGETS){
   const kind=x.cmd.endsWith("点検弁")?"valve":"archive";
   if(found[kind]||typeAt(player.dimension,x.p)!==x.type||!visibleBlock(player,x.p,.45,3.5))continue;
   try{player.spawnParticle("lanternmap:opening_glint",{x:x.p.x+.5,y:x.p.y+1.15,z:x.p.z+.5})}catch{}
   return (kind==="valve"?"点検弁":"書庫の棚")+"をタップして調べる";
  }
 }catch{}
 return null
}
export function inspectInteriorTarget(world,player,b){try{const x=interiorInspectTarget(b);if(!x||typeAt(player.dimension,x.p)!==x.type||!visibleBlock(player,x.p,.45,3.5))return false;return handleInteriorChat(world,player,x.cmd)}catch{return false}}
export function handleInteriorChat(world,player,message){
 const cmd=interiorChatCommand(message);if(!cmd)return false;
 try{
  if(read(world)?.status!=="complete"){sendReadable(player,"倉庫の改装はまだ完了していません。");return true}
  if(!player.dimension||!String(player.dimension.id).endsWith("overworld")){sendReadable(player,"この生活設備は街の倉庫にあります。");return true}
  const p=player.location;
  if(!p||Math.hypot(p.x+13,p.z-13)>18){sendReadable(player,"街の南西の倉庫（市場の北西）を訪れてください。");return true}
  if(cmd==="点検弁"||cmd==="書庫")return examine(player,cmd==="点検弁"?"valve":"archive");
  if(cmd==="倉庫")sendReadable(player,"倉庫：南の自動扉から入れます。右奥の階段は書庫、中央奥の下り階段は水道の点検室です。");
  else sendReadable(player,"水道の点検室：貯水設備と排水管の点検場所です。奥の点検弁を直接タップして調べる。来た階段で戻れます。");
  return true;
 }catch{try{sendReadable(player,"設備の確認に失敗しました。")}catch{}return true}
}


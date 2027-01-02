import {sendReadable} from './display_ja.js';
import {DRAIN_PLAN as plan} from "./drain_plan.js";
import {visibleBlock} from "./investigation.js";

export const DRAIN_KEY="lanternmap:drain.v1.store";
const BATCH=16, CHECK_BATCH=32;
const states=new Set(["checking","applying","rollback","complete","rejected","rolled_back","review"]);
const eq=(p,q)=>p.x===q.x&&p.y===q.y&&p.z===q.z;
const all=[...plan.edits,...plan.guards];
function read(world){
 const raw=world.getDynamicProperty(DRAIN_KEY);
 if(raw===undefined)return null;
 let s;
 try{s=JSON.parse(raw)}catch{throw Error("invalid interior journal")}
 if(s?.v!==1||s.id!==plan.id||!states.has(s.status)||!Number.isSafeInteger(s.next)||s.next<0||s.next>plan.edits.length||!Number.isSafeInteger(s.checked)||s.checked<0||s.checked>all.length||!(s.pending===null||(Number.isSafeInteger(s.pending)&&s.pending>=0&&s.pending<plan.edits.length)))throw Error("invalid interior journal");
 if(s.pending!==null&&((s.status==="applying"&&s.pending!==s.next)||(s.status==="rollback"&&s.pending!==s.next-1)||!["applying","rollback"].includes(s.status)))throw Error("unexpected pending cell");
 if(s.status==="complete"&&(s.next!==plan.edits.length||s.checked!==all.length||s.pending!==null))throw Error("incomplete journal");
 return s;
}
function save(world,s){world.setDynamicProperty(DRAIN_KEY,JSON.stringify(s))}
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
  const maxDistance=Math.hypot((hi.x-lo.x+1)/2,(hi.y-lo.y+1)/2,(hi.z-lo.z+1)/2)+4;
  if(typeof d.getEntities!=="function"||typeof d.getPlayers!=="function")return true;
  const actors=[...d.getEntities({location:center,maxDistance}),...d.getPlayers({location:center,maxDistance})];
  // Underground excavation is safely separated from people standing on an untouched roof.
  // Only edit/floor/clearance proximity matters; stairs and surface cuts still receive a buffer.
  return actors.some(e=>{
   const p=e.location;if(!p||![p.x,p.y,p.z].every(Number.isFinite))return true;
   const radius=e.typeId==="lanternmap:mete"?.95:1.2; // .62-wide Mete plus block half-width and .14m buffer
   return plan.edits.some(({p:q})=>Math.abs(p.x-(q.x+.5))<radius&&Math.abs(p.z-(q.z+.5))<radius&&q.y+1>p.y-.2&&q.y<p.y+2.2);
  });
 }catch{return true}
}
function outcome(s){return s?{status:s.status,progress:s.next,total:plan.edits.length,reason:s.reason??null}: {status:"not_started",progress:0,total:plan.edits.length}}
function reject(world,s,reason,status="review"){s.status=status;s.reason=reason;s.pending=null;save(world,s);return outcome(s)}
export function drainStatus(world){
 try{return outcome(read(world))}catch{return {status:"review",reason:"invalid_journal",progress:0,total:plan.edits.length}}
}
// Only call from an explicit authenticated server-owned install command on a
// backed-up, stopped-and-copied world. Never invoked by player chat or startup.
export function beginDrainInstall(world,dim){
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
export function tickDrainInstall(world,dim){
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

// A player's own inspection record is durable, without turning other players' cabinets into shared loot.
const DISCOVERY="lanternmap:drain.v1.discovery",BY_NAME="lanternmap:drain.discovery.v2.";
const fresh=()=>({v:1,intake:false,outlet:false,cabinet:false});
function principal(p){const n=p?.name;if(typeof n!=='string'||!n.length||n.length>128||/[\u0000-\u001f\u007f]/.test(n))return null;return n.normalize('NFC').toLowerCase()}
function validated(r){return r?.v===1&&['intake','outlet','cabinet'].every(k=>typeof r[k]==='boolean')&&(!r.cabinet||r.outlet)&&(!r.outlet||r.intake)?{v:1,intake:r.intake,outlet:r.outlet,cabinet:r.cabinet}:null}
function discoveryKey(p){const n=principal(p);return n===null?null:BY_NAME+encodeURIComponent(n)}
export function drainDiscovery(world,player){
 try{
  const key=discoveryKey(player);if(!key)return null;
  const raw=world.getDynamicProperty(key);
  if(raw!==undefined){const v=JSON.parse(raw);return v?.who===principal(player)?validated(v):null}
  // Preserve legacy real-player records, including already completed exploration.
  const old=player.getDynamicProperty(DISCOVERY);return old===undefined?fresh():validated(JSON.parse(old));
 }catch{return null}
}
function saveDiscovery(world,p,s){
 try{const key=discoveryKey(p);if(!key||!validated(s))return false;const raw=JSON.stringify({...s,who:principal(p)});world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}catch{return false}
}
export function migrateDrainDiscovery(world,p){
 try{const key=discoveryKey(p);if(!key)return false;
  if(world.getDynamicProperty(key)!==undefined)return drainDiscovery(world,p)!==null;
  if(p.getDynamicProperty(DISCOVERY)===undefined)return true;
  const old=drainDiscovery(world,p);return old!==null&&saveDiscovery(world,p,old);
 }catch{return false}
}
export function drainTarget(b){return plan.sites.find(s=>b?.typeId===s.type&&eq(b.location??{},s.p))??null}
function overworld(d){return ["overworld","minecraft:overworld"].includes(d?.id)}
export function drainTransition(state,id){
 if(id==="entry")return {state,message:"西街の地下水路。水タンク側の弁から順に水の流れをたどろう。階段は倉庫にもつながっている。"};
 if(id==="intake"){
  if(state.intake)return {state,message:"水を入れるバルブは確認済み。青い導水路をたどって水を出すバルブへ。"};
  return {state:{...state,intake:true},message:"水を入れるバルブを確認。水は青い樋から奥の水を出すバルブへ送られる。"};
 }
 if(id==="outlet"){
  if(!state.intake)return {state,message:"排水側だ。先に水タンクそばの水を入れるバルブで流れを確認しよう。"};
  if(state.outlet)return {state,message:"水を出すバルブは確認済み。これで奥の記録箱を調べられる。"};
  return {state:{...state,outlet:true},message:"水を出すバルブを確認。記録箱の封印を解く順番がわかった。"};
 }
 if(id==="cabinet"){
  if(!state.outlet)return {state,message:"封印された記録箱。水を入れるバルブ、水を出すバルブの順に調査すると開けられる。"};
  if(state.cabinet)return {state,message:"調査済み。整備記録には、旧宿場の灯塔が目印として描かれている。"};
  return {state:{...state,cabinet:true},message:"調査手帳に「旧水路の整備記録」を追加。橋の事故以前の搬送先として、旧宿場の灯塔が描かれている。谷を越えたら灯塔の青い調査札を探そう。（持ち物の追加ではありません）"};
 }
 return null;
}
export function drainTap(world,player,b){
 try{
  if(read(world)?.status!=="complete"||!overworld(player.dimension))return false;
  const s=drainTarget(b);if(!s||typeAt(player.dimension,s.p)!==s.type||!visibleBlock(player,s.p,.55,3.8))return false;
  const found=drainDiscovery(world,player);if(!found)return false;
  const next=drainTransition(found,s.id);if(!next)return false;
  if(next.state!==found&&!saveDiscovery(world,player,next.state))return false;
  if(next.state===found&&!migrateDrainDiscovery(world,player))return false
  sendReadable(player,next.message);
  try{player.spawnParticle("lanternmap:opening_glint",{x:s.p.x+.5,y:s.p.y+1,z:s.p.z+.5})}catch{}
  return true;
 }catch{return false}
}
export function drainCue(world,p){
 try{
  if(read(world)?.status!=="complete"||!overworld(p.dimension))return null;
  const state=drainDiscovery(world,p);if(!state)return null;
  for(const s of plan.sites){
   if(s.id!=="entry"&&state[s.id])continue;
   if(s.id==="entry"&&state.cabinet)continue;
   if(Math.hypot(p.location.x-s.p.x,p.location.y-s.p.y,p.location.z-s.p.z)>4.5||typeAt(p.dimension,s.p)!==s.type||!visibleBlock(p,s.p,.55,3.8))continue;
   return ({entry:"地下水路の入口",intake:"水を入れるバルブ",outlet:"水を出すバルブ",cabinet:"封印された記録箱"})[s.id]+"：タップして調べる";
  }
 }catch{}
 return null;
}

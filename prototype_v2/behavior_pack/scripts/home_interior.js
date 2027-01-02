import {sendReadable} from './display_ja.js';
import {HOME_INTERIOR_PLAN as plan} from "./home_interior_plan.js";
export const HOME_INTERIOR_KEY="lanternmap:home_interior.v1";
const FOUND_KEY="lanternmap:home_interior.discoveries.v1";
const BATCH=8,CHECK=32,AIR="minecraft:air";
const all=[...plan.edits,...plan.guards],active=new Set(["checking","applying","verifying","rollback"]),statuses=new Set([...active,"complete","rejected","rolled_back","review"]);
const key=p=>[p.x,p.y,p.z].join(",");
const guardMap=new Map(plan.guards.map(e=>[key(e.p),e.old]));
const furniture=new Map(plan.rooms.flatMap(room=>room.objects.map(o=>[key(o.p),{...o,room:room.label,roomId:room.id,type:"lanternmap:home_"+o.name}])));
const messages={
 cupboard:["収納棚","衣類や仕事道具を保管するための棚。"],
 bookshelf:["書棚","地図、手紙、仕事の覚え書きが整理されている。"],
 dining_table:["食卓","住民が食事をとるための場所。"],
 stool:["腰掛け","食卓や作業台で休むための腰掛け。"],
 map_desk:["地図机","旅の記録や街道の図面を広げるための机。"],
 blueprint_desk:["製図机","機械や道路の図面を確認するための作業机。"],
 artisan_bench:["工作台","部品を調整する工房の作業台。落ち枝や建材を持ってタップすれば道具を作れる。手ぶらなら普通のクラフトもできる。"],
 tool_rack:["工具掛け","修理や組立に使う工具を収納している。"],
 parts_cabinet:["部品棚","共鳴機械の小さな部品が分類されている。"],
 forge_hearth:["炉","金属加工に使う作業炉。火はまだ入っていない。"],
 wash_basin:["手洗い台","暮らしの水を受けて使うための洗面設備。"],
 cargo_shelf:["荷物棚","街道を運ぶ荷物を行き先別に置く場所。"],
 herb_planter:["薬草の鉢","薬草を育てるための鉢。"],
 herbal_bench:["薬草作業台","薬草を選別し調べるための作業台。"],
 herb_rack:["薬草棚","乾燥させた薬草が種類別に並べられている。"]
};
function read(world){
 const raw=world.getDynamicProperty(HOME_INTERIOR_KEY);
 if(raw===undefined)return null;
 const s=JSON.parse(raw);
 const index=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
 if(s?.v!==1||s.id!==plan.id||!statuses.has(s.status)||!index(s.next,plan.edits.length)||!index(s.checked,all.length)||!index(s.verified,all.length)||!(s.pending===null||index(s.pending,plan.edits.length-1)))throw Error("invalid home journal");
 if(s.pending!==null&&((s.status==="applying"&&s.pending!==s.next)||(s.status==="rollback"&&s.pending!==s.next-1)||!["applying","rollback"].includes(s.status)))throw Error("invalid pending");
 if(s.status==="checking"&&(s.next||s.verified))throw Error("invalid checking");
 if(["applying","verifying","complete"].includes(s.status)&&s.checked!==all.length)throw Error("missing baseline");
 if(["verifying","complete"].includes(s.status)&&s.next!==plan.edits.length)throw Error("incomplete writes");
 if(s.status==="complete"&&s.verified!==all.length)throw Error("missing verification");
 return s;
}
function save(world,s){world.setDynamicProperty(HOME_INTERIOR_KEY,JSON.stringify(s))}
function blockAt(d,p){try{return d.getBlock(p)??null}catch{return null}}
function typeAt(d,p){return blockAt(d,p)?.typeId??null}
function write(d,p,old,next){
 const b=blockAt(d,p);if(!b||b.typeId!==old)return false;
 try{b.setType(next)}catch{return false}
 return typeAt(d,p)===next;
}
function outcome(s){
 return s?{status:s.status,progress:s.next,total:plan.edits.length,checked:s.checked,verified:s.verified,checks:all.length,reason:s.reason??null}:{status:"not_started",progress:0,total:plan.edits.length,checks:all.length};
}
export function homeInteriorStatus(world){try{return outcome(read(world))}catch{return {status:"review",reason:"invalid_journal",total:plan.edits.length}}}
function pause(s,reason){return {...outcome(s),paused:reason}}
function review(world,s,reason,status="review"){s.status=status;s.reason=reason;s.pending=null;save(world,s);return outcome(s)}
function rollback(world,s,reason){s.status="rollback";s.reason=reason;s.pending=null;save(world,s);return outcome(s)}
// Fail closed if players are present anywhere on the world: this one-shot command
// is only for the isolated, copied staging world. Do not automate it on production.
function playersAbsent(world){
 try{return typeof world.getAllPlayers==="function"&&world.getAllPlayers().length===0}catch{return false}
}
// The existing residents may remain loaded. Check each cell precisely, without
// refusing a room just because its resident is sleeping safely across the room.
function occupied(d,p){
 try{
  if(typeof d.getEntities!=="function"||typeof d.getPlayers!=="function")return true;
  const location={x:p.x+.5,y:p.y+.75,z:p.z+.5};
  const actors=[...d.getEntities({location,maxDistance:2.7}),...d.getPlayers({location,maxDistance:2.7})];
  return actors.some(e=>{const a=e.location;return !a||![a.x,a.y,a.z].every(Number.isFinite)||Math.abs(a.x-location.x)<.95&&Math.abs(a.z-location.z)<.95&&a.y>p.y-1.9&&a.y<p.y+1.25});
 }catch{return true}
}
function support(d,p){
 const a={...p,y:p.y-1},b={...p,y:p.y+1};
 const at=typeAt(d,a),bt=typeAt(d,b);
 if(at===null||bt===null)return null;
 return at===guardMap.get(key(a))&&bt===guardMap.get(key(b))&&bt===AIR;
}
export function beginHomeInterior(world,dim){
 try{
  const old=read(world);if(old)return outcome(old);
  if(!playersAbsent(world))return {...outcome(null),reason:"players_present"};
  const s={v:1,id:plan.id,status:"checking",next:0,checked:0,verified:0,pending:null};save(world,s);return outcome(s);
 }catch{return {status:"review",reason:"journal_or_world_unavailable",total:plan.edits.length}}
}
export function tickHomeInterior(world,dim){
 try{
  const s=read(world);if(!s||!active.has(s.status))return outcome(s);
  if(!playersAbsent(world))return pause(s,"players_present");
  if(s.status==="checking"){
   for(let i=0;i<CHECK&&s.checked<all.length;i++){
    const e=all[s.checked],t=typeAt(dim,e.p);
    if(t===null){save(world,s);return pause(s,"unloaded")}
    if(t!==e.old)return review(world,s,"baseline_mismatch:"+key(e.p),"rejected");
    if(s.checked<plan.edits.length&&occupied(dim,e.p)){save(world,s);return pause(s,"entities_near_cell")}
    s.checked++;
   }
   if(s.checked===all.length)s.status="applying";
   save(world,s);return outcome(s);
  }
  if(s.pending!==null){
   const e=plan.edits[s.pending],t=typeAt(dim,e.p);
   if(t===null)return pause(s,"unloaded");
   const forward=s.status==="applying",from=forward?e.old:e.new,to=forward?e.new:e.old;
   if(t===to){s.next+=forward?1:-1;s.pending=null;save(world,s)}
   else if(t===from){s.pending=null;if(forward)return rollback(world,s,"interrupted_write_not_applied");return review(world,s,"rollback_write_not_applied")}
   else return review(world,s,"pending_cell_conflict:"+key(e.p));
  }
  if(s.status==="applying"){
   for(let i=0;i<BATCH&&s.next<plan.edits.length;i++){
    const e=plan.edits[s.next],t=typeAt(dim,e.p),sup=support(dim,e.p);
    if(t===null||sup===null)return pause(s,"unloaded");
    if(t!==e.old||!sup)return rollback(world,s,"edit_or_support_conflict:"+key(e.p));
    if(occupied(dim,e.p))return pause(s,"entities_near_cell");
    s.pending=s.next;save(world,s);
    if(!write(dim,e.p,e.old,e.new))return pause(s,"write_not_verified");
    s.next++;s.pending=null;save(world,s);
   }
   if(s.next===plan.edits.length){s.status="verifying";save(world,s)}
   return outcome(s);
  }
  if(s.status==="verifying"){
   for(let i=0;i<CHECK&&s.verified<all.length;i++){
    const e=all[s.verified],t=typeAt(dim,e.p);
    if(t===null){save(world,s);return pause(s,"unloaded")}
    if(t!==(s.verified<plan.edits.length?e.new:e.old))return rollback(world,s,"final_conflict:"+key(e.p));
    s.verified++;
   }
   if(s.verified===all.length)s.status="complete";
   save(world,s);return outcome(s);
  }
  // Rollback only our confirmed writes still equal to the installed block.
  for(let i=0;i<BATCH&&s.next>0;i++){
   const e=plan.edits[s.next-1],t=typeAt(dim,e.p);
   if(t===null)return pause(s,"unloaded");
   if(t===e.old){s.next--;save(world,s);continue}
   if(t!==e.new)return review(world,s,"rollback_conflict:"+key(e.p));
   if(occupied(dim,e.p))return pause(s,"entities_near_cell");
   s.pending=s.next-1;save(world,s);
   if(!write(dim,e.p,e.new,e.old))return pause(s,"rollback_write_not_verified");
   s.next--;s.pending=null;save(world,s);
  }
  if(s.next===0){s.status="rolled_back";save(world,s)}
  return outcome(s);
 }catch{return {status:"review",reason:"journal_or_world_unavailable",total:plan.edits.length}}
}
function found(player){
 const raw=player.getDynamicProperty(FOUND_KEY);if(raw===undefined)return {v:1,seen:[]};
 const s=JSON.parse(raw);
 if(s?.v!==1||!Array.isArray(s.seen)||s.seen.length>plan.edits.length||s.seen.some(x=>typeof x!=="string"||!furniture.has(x))||new Set(s.seen).size!==s.seen.length)throw Error("invalid discovery record");
 return s;
}
export function homeInteriorDiscoveries(player){
 try{const s=found(player);return {seen:s.seen.length,total:plan.edits.length,rooms:plan.rooms.map(r=>({name:r.label,seen:r.objects.filter(o=>s.seen.includes(key(o.p))).length,total:r.objects.length}))}}catch{return null}
}
function canSeeFurniture(dim,player,p){
 const a={...player.location,y:player.location.y+1.45},b={x:p.x+.5,y:p.y+.7,z:p.z+.5},n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*4));
 const target=key(p);
 for(let i=1;i<n;i++){
  const t=i/n,q={x:Math.floor(a.x+(b.x-a.x)*t),y:Math.floor(a.y+(b.y-a.y)*t),z:Math.floor(a.z+(b.z-a.z)*t)};
  if(key(q)!==target&&typeAt(dim,q)!==AIR)return false;
 }
 return true;
}
// Call only from the custom block's onPlayerInteract handler, deferred to next tick.
// Never mint items, mutate shared NPC history, or trust a supplied block type.
export function homeFurnitureTarget(b){try{const o=furniture.get(key(b?.location));return !!o&&b.typeId===o.type}catch{return false}}
export function inspectHomeFurniture(world,player,p){
 try{
  if(homeInteriorStatus(world).status!=="complete"||!player||!p||!String(player.dimension.id).endsWith("overworld"))return false;
  const k=key(p),o=furniture.get(k);if(!o||typeAt(player.dimension,p)!==o.type)return false;
  const loc=player.location;
  if(!loc||Math.hypot(loc.x-p.x-.5,loc.y-p.y,loc.z-p.z-.5)>3.5||!canSeeFurniture(player.dimension,player,p))return false;
  const s=found(player),fresh=!s.seen.includes(k);
  if(fresh){s.seen.push(k);player.setDynamicProperty(FOUND_KEY,JSON.stringify(s))}
  const m=messages[o.name];
  sendReadable(player,"["+o.room+"] "+m[0]+"： "+m[1]+(fresh?" （発見記録に追加）":""));
  return true;
 }catch{return false}
}
// Avoid repeated events from mobile long-press. In-memory only, bounded to players.
const last=new Map();
export function handleHomeFurnitureInteract(world,system,event){
 const player=event.player,p=event.block?.location;
 if(!player||!p)return;
 const id=player.id;
 if(typeof id!=="string")return;
 const now=system.currentTick;for(const [k,v] of last)if(now-v>200)last.delete(k);
 if(last.has(id)&&now-last.get(id)<20)return;
 last.set(id,now);
 system.run(()=>inspectHomeFurniture(world,player,{x:p.x,y:p.y,z:p.z}));
}

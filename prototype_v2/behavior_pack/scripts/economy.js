import {world,system} from "@minecraft/server";
import {ZONES,ECONOMY_JOBS,fresh,validate,allowed,reserve,commit,physical,compare,receipt,settleMealReceipt} from "./economy_rules.js";
import {typeAt,bodyClear} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
const NS="lanternmap:",INIT=NS+"initialized_v2",KEY=NS+"economy.v1.",over=d=>["minecraft:overworld","overworld"].includes(d?.id),dim=()=>world.getDimension("overworld"),now=()=>world.getDynamicProperty(NS+"sim_clock");
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),health=new Map();
const read=z=>{try{const raw=world.getDynamicProperty(KEY+z.id);if(raw===undefined)return fresh();const s=JSON.parse(raw);return validate(s,z)?s:null}catch{return null}};
function save(z,s){if(!validate(s,z))return false;const v=JSON.stringify(s);world.setDynamicProperty(KEY+z.id,v);return world.getDynamicProperty(KEY+z.id)===v}
const get=d=>p=>typeAt(d,p);
function report(z,code){if(health.get(z.id)!==code){health.set(z.id,code);console.log("[lanternmap] economy "+z.id+" "+code)}}
function site(z,d){const cells=physical(z,fresh().stock);for(const c of cells){const t=typeAt(d,{...c.pos,y:c.pos.y-1});if(!t)return "unloaded";if(!["lanternmap:ground","lanternmap:path","lanternmap:stone","lanternmap:moss"].includes(t))return "changed"}return "ready"}
function occupied(d,p){const at={x:p.x+.5,y:p.y+.5,z:p.z+.5},occ=e=>Math.abs(e.location.x-at.x)<.8&&Math.abs(e.location.z-at.z)<.8&&e.location.y<at.y+1&&e.location.y+1.8>at.y-.6;return world.getAllPlayers().some(e=>over(e.dimension)&&occ(e))||d.getEntities({location:at,maxDistance:3}).some(occ)}
function examine(z,s,d){if(!s)return "corrupt";const floor=site(z,d);return floor==="ready"?compare(z,s,get(d)):floor}
function finish(z,s,d){
 const status=examine(z,s,d);
 if(status==="committable"){const next=commit(s,z);if(next&&save(z,next)){report(z,"ready");console.log("[lanternmap] economy committed "+z.id+" "+s.pending.op+" "+s.pending.resident+" "+next.seq);return next}report(z,"corrupt");return null}
 if(status!=="reserved"){report(z,status);return null}
 const before=physical(z,s.stock),after=physical(z,s.pending.next),delta=after.filter((c,i)=>c.type!==before[i].type);
 if(delta.some(c=>occupied(d,c.pos))){report(z,"occupied");return null}
 try{for(const c of delta){const b=d.getBlock(c.pos),old=before.find(b=>b.pos===c.pos)?.type;if(!b||b.typeId!==old)throw Error("compare failed");b.setType(c.type);if(typeAt(d,c.pos)!==c.type)throw Error("write failed");try{d.spawnParticle(NS+"opening_glint",{x:c.pos.x+.5,y:c.pos.y+.7,z:c.pos.z+.5})}catch{}}
  if(examine(z,s,d)!=="committable")throw Error("postcondition");return finish(z,s,d)
 }catch{report(z,"changed");return null}
}
function activity(z,s,op,resident,id,tick,d){
 if(receipt(s,z,op,resident,id))return true;
 if(s?.pending){if(s.pending.id!==id||s.pending.op!==op||s.pending.resident!==resident)return false;return !!finish(z,s,d)}
 if(examine(z,s,d)!=="ready"){report(z,examine(z,s,d));return false}
 const next=reserve(s,z,op,resident,id,tick);if(!next||!save(z,next))return false;return !!finish(z,next,d)
}
system.runInterval(()=>{if(world.getDynamicProperty(INIT)!==true)return;
 try{const d=dim(),tick=now(),ps=world.getAllPlayers();if(!Number.isSafeInteger(tick)||!ps.length)return;
  for(const z of ZONES){if(!ps.some(p=>over(p.dimension)&&distance(p.location,z.harvest)<48))continue;let s=read(z);const status=examine(z,s,d);
   if(s?.pending){if(status==="committable"){finish(z,s,d);continue}if(s.pending.resident==="system"){finish(z,s,d);continue}
    // If the responsible actor was interrupted before any block changed, leave the reservation to that actor; do not invent a completed job.
    report(z,status);continue}
   report(z,status);if(status!=="ready")continue;
   const op=!s.stock.installed?"install":allowed(s,z,"regrow","system",tick)?"regrow":null;
   if(op)activity(z,s,op,"system",op+"-"+(s.seq+1),tick,d);
  }
 }catch{}
},100)
export function economySite(id,jobId,personal,{available=true}={}){
 const j=ECONOMY_JOBS[jobId],z=j&&ZONES.find(x=>x.id===j.zone);if(!j||id!==j.resident)return null;
 try{const s=read(z),d=dim(),tick=now();if(!s||!s.stock.installed||!bodyClear(d,j.pos)||site(z,d)!=="ready")return null;
  if(!available)return j.pos;
  if(j.op==="collect"&&(personal?.stock?.meal??0)>=2)return null;
  if(s.pending)return s.pending.op===j.op&&s.pending.resident===id?j.pos:null;
  return examine(z,s,d)==="ready"&&allowed(s,z,j.op,id,tick)?j.pos:null
 }catch{return null}
}
export function performEconomy(jobId,e,actionId,tick,personal){
 const j=ECONOMY_JOBS[jobId],z=j&&ZONES.find(x=>x.id===j.zone);if(!j||personal?.id!==j.resident)return {status:"unavailable"};
 try{const d=dim(),s=read(z);if(!s||!over(e.dimension)||e.typeId!==NS+"resident"||!e.hasTag(NS+"npc."+j.resident)||distance(e.location,j.pos)>.85||!bodyClear(d,j.pos))return {status:"unavailable"};
  // Exact action receipt enables recovery after the shared ledger is committed but the resident state was not saved.
  if(receipt(s,z,j.op,j.resident,actionId))return {status:"complete"};
  if(j.op==="collect"&&(personal.stock.meal??0)>=2)return {status:"unavailable"};
  // An earlier actor reservation with no physical change can be safely released and replaced only by the same resident and same job.
  let current=s;
  if(s.pending&&s.pending.id!==actionId&&s.pending.op===j.op&&s.pending.resident===j.resident){
   const status=examine(z,s,d);if(status==="committable"){finish(z,s,d);return {status:"unavailable"}}
   if(status!=="reserved"||!save(z,{...s,pending:null}))return {status:"blocked"};current={...s,pending:null}
  }
  if(activity(z,current,j.op,j.resident,actionId,tick,d))return {status:"complete"};
  return {status:"blocked"}
 }catch{return {status:"unavailable"}}
}
export function economyCargo(id){for(const z of ZONES){if(z.worker===id&&read(z)?.stock.carried>0)return 3}return 0}
export function economyStatus(){const d=dim();return ZONES.map(z=>{const s=read(z);return {id:z.id,status:examine(z,s,d),health:health.get(z.id)??"unobserved",stock:s?.stock??null,seq:s?.seq??null,pending:s?.pending??null,events:s?.events.slice(-8)??[]}})}
const jp={west:"トワ",east:"旧宿場"},reason={ready:"稼働中",occupied:"付近に人がいるため待機",reserved:"作業中断・再開待ち",changed:"現場確認待ち",unloaded:"未読込",corrupt:"台帳破損・隔離",committable:"記録照合中"};
function summary(z,s){return jp[z]+"：穀物 "+s.stock.grain+" / 食事 "+s.stock.meals+" / 運搬中 "+s.stock.carried+" / "+(s.stock.crop?"収穫可能":"育成中")}
export function economySummary(){return "\n共同炊事場\n"+economyStatus().map(s=>s.stock?.installed?summary(s.id,s)+"（"+(reason[s.health]??s.health)+"）":jp[s.id]+"：設置確認待ち").join("\n")}
export function economyFacts(e){if(!over(e.dimension))return [];return economyStatus().filter(s=>s.stock?.installed&&distance(e.location,ZONES.find(z=>z.id===s.id).grain)<32).map(s=>({id:"economy-"+s.id+"-"+s.seq+"-"+s.health,site:"food"+s.id,text:summary(s.id,s)+"。"+(reason[s.health]??"確認待ち")}))}
export function economyBlock(b){return !!(b&&ZONES.some(z=>[z.crop,z.grain,z.meal].some(c=>c.x===b.location.x&&c.y===b.location.y&&c.z===b.location.z))&&["grain_ripe","grain_bed","grain_crate","meal_crate","empty_crate"].some(x=>b.typeId===NS+x))}
export function economyTap(p,b){if(!economyBlock(b)||!visibleBlock(p,b.location,.35,4))return false;p.sendMessage("【共同炊事場】"+economySummary()+"\n住民が収穫・運搬・調理し、食事を受け取ります。");return true}

// Settle the cumulative receipt and personal inventory in the same resident-state write.
export function settleEconomyMeals(personal){
 const z=ZONES.find(z=>z.residents.includes(personal.id)),s=z&&read(z);
 if(!s||!s.stock.installed)return false;
 return settleMealReceipt(personal,s.stock.served[personal.id]??0);
}

export function economyManaged(id){return ZONES.some(z=>z.residents.includes(id)&&read(z)?.stock.installed)}

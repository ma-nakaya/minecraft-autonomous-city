import {GROUND_GUARD_OUTPOST as O} from './ground_guard_outpost_plan.js';
import {VENUE_COUNTERS as venueCounters,venueAccess} from './trade_venue.js';
import {sendReadable,ReadableForm} from './display_ja.js';
import {SHOP_OPS,shopOp,shopNext,balance,planShop,shopPhase} from "./shop_rules.js";
import {ActionFormData} from "@minecraft/server-ui";
import {WOOD,RATION,planTrade,inventoryPhase,exchangeWrites} from "./market_rules.js";
import {world,system} from "@minecraft/server";
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from "./trade_inventory.js";
import {ZONES,ECONOMY_JOBS,fresh,validate,allowed,reserve,reserveTrade,reserveShop,commit,physical,compare,receipt,settleMealReceipt,migrateMarket} from "./economy_rules.js";
import {typeAt,bodyClear} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
const NS="lanternmap:",INIT=NS+"initialized_v2",KEY=NS+"economy.v1.",over=d=>["minecraft:overworld","overworld"].includes(d?.id),dim=()=>world.getDimension("overworld"),now=()=>world.getDynamicProperty(NS+"sim_clock");
let tradeEntrance=null;export function configureTradeEntrance(fn){tradeEntrance=typeof fn==="function"?fn:null}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),health=new Map();
const read=z=>{try{const raw=world.getDynamicProperty(KEY+z.id);if(raw===undefined)return fresh();const s=migrateMarket(JSON.parse(raw));return validate(s,z)?s:null}catch{return null}};
function save(z,s){if(!validate(s,z))return false;const v=JSON.stringify(s);world.setDynamicProperty(KEY+z.id,v);return world.getDynamicProperty(KEY+z.id)===v}
const get=d=>p=>typeAt(d,p);
function report(z,code){if(health.get(z.id)!==code){health.set(z.id,code);console.log("[lanternmap] economy "+z.id+" "+code)}}
function site(z,d){const cells=physical(z,fresh().stock);for(const c of cells){const t=typeAt(d,{...c.pos,y:c.pos.y-1});if(!t)return "unloaded";if(!["lanternmap:ground","lanternmap:path","lanternmap:stone","lanternmap:moss"].includes(t))return "changed"}return "ready"}
function occupied(d,p){const at={x:p.x+.5,y:p.y+.5,z:p.z+.5},occ=e=>Math.abs(e.location.x-at.x)<.8&&Math.abs(e.location.z-at.z)<.8&&e.location.y<at.y+1&&e.location.y+1.8>at.y-.6;return world.getAllPlayers().some(e=>over(e.dimension)&&occ(e))||d.getEntities({location:at,maxDistance:3}).some(occ)}
function examine(z,s,d){if(!s)return "corrupt";const floor=site(z,d);return floor==="ready"?compare(z,s,get(d)):floor}
function finish(z,s,d){
 if((s.pending?.op==="trade"||shopOp(s.pending?.op))&&s.pending.exchange.stage!=="inventory_done"){report(z,"trade_pending");return null}
 const status=examine(z,s,d);
 if(status==="committable"){const next=commit(s,z);if(next&&save(z,next)){report(z,"ready");console.log("[lanternmap] economy committed "+z.id+" "+s.pending.op+" "+s.pending.resident+" "+next.seq);return next}report(z,"corrupt");return null}
 if(!["reserved","partial"].includes(status)){report(z,status);return null}
 const before=physical(z,s.stock),after=physical(z,s.pending.next),delta=after.filter((c,i)=>c.type!==before[i].type&&typeAt(d,c.pos)!==c.type);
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
  for(const z of ZONES){let s=read(z);if(s?.pending?.op==="trade"){recoverTrade(z,s,d);continue}if(shopOp(s?.pending?.op)){recoverShop(z,s,d);continue}if(!ps.some(p=>over(p.dimension)&&distance(p.location,z.harvest)<48))continue;const status=examine(z,s,d);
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
 try{const d=dim(),s=read(z);if(!s||!over(e.dimension)||e.typeId!==NS+"resident"||!e.hasTag(NS+"npc."+j.resident)||distance(e.location,j.pos)>.85||!bodyClear(d,j.pos)||!bodyClear(d,e.location))return {status:"unavailable"};
  // Exact action receipt enables recovery after the shared ledger is committed but the resident state was not saved.
  if(receipt(s,z,j.op,j.resident,actionId))return {status:"complete"};
  if(j.op==="collect"&&(personal.stock.meal??0)>=2)return {status:"unavailable"};
  // An earlier actor reservation with no physical change can be safely released and replaced only by the same resident and same job.
  let current=s;
  if(s.pending&&s.pending.id!==actionId&&s.pending.op===j.op&&s.pending.resident===j.resident){
   const status=examine(z,s,d);if(status==="committable"||status==="partial"){finish(z,s,d);return {status:"unavailable"}}
   if(status!=="reserved"||!save(z,{...s,pending:null}))return {status:"blocked"};current={...s,pending:null}
  }
  if(activity(z,current,j.op,j.resident,actionId,tick,d))return {status:"complete"};
  return {status:"blocked"}
 }catch{return {status:"unavailable"}}
}
export function economyCargo(id){for(const z of ZONES){if(z.worker===id&&read(z)?.stock.carried>0)return 3;else if(z.artisan===id&&read(z)?.stock.woodCarry>0)return 1}return 0}
export function economyStatus(){const d=dim();return ZONES.map(z=>{const s=read(z);return {id:z.id,status:examine(z,s,d),health:health.get(z.id)??"unobserved",stock:s?.stock??null,seq:s?.seq??null,pending:s?.pending??null,events:s?.events.slice(-8)??[]}})}
const jp={west:"トワ",east:"旧宿場"},reason={ready:"稼働中",occupied:"付近に人がいるため待機",reserved:"作業中断・再開待ち",changed:"現場確認待ち",unloaded:"未読込",corrupt:"台帳破損・隔離",committable:"記録照合中",partial:"途中の実体を確認済み・再開待ち",trade_pending:"交換の確認待ち",trade_uncertain:"交換結果を確認できず保留中"};
function summary(z,s){return jp[z]+"：穀物 "+s.stock.grain+" / 食事 "+s.stock.meals+" / 運搬中 "+s.stock.carried+" / 薪材 "+s.stock.wood+" / 薪材運搬中 "+s.stock.woodCarry+" / 加工部材 "+s.stock.parts+" / "+(s.stock.crop?"収穫可能":"育成中")}
export function economySummary(){return "\n共同炊事場\n"+economyStatus().map(s=>s.stock?.installed?summary(s.id,s)+"（"+(reason[s.health]??s.health)+"）":jp[s.id]+"：設置確認待ち").join("\n")}
export function economyFacts(e){if(!over(e.dimension))return [];return economyStatus().filter(s=>s.stock?.installed&&distance(e.location,ZONES.find(z=>z.id===s.id).grain)<32).map(s=>({id:"economy-"+s.id+"-"+s.seq+"-"+s.health,site:"food"+s.id,text:summary(s.id,s)+"。"+(reason[s.health]??"確認待ち")}))}

const venueSigns=Object.freeze([{zone:'west',pos:{x:-11,y:74,z:3}},{zone:'west',pos:{x:-1,y:73,z:-20}},{zone:'east',pos:{x:94,y:73,z:20}},{zone:'west',pos:{x:O.objects.trade_sign[0],y:O.objects.trade_sign[1],z:O.objects.trade_sign[2]}}]);
const atBlock=(b,p)=>b.location.x===p.x&&b.location.y===p.y&&b.location.z===p.z;
function venueEntry(b){if(!b)return null;const entries=b.typeId===NS+'market_counter'?venueCounters:b.typeId===NS+'market_sign'?venueSigns:[];return entries.find(e=>atBlock(b,e.pos))??null}
export function economyBlock(b){return !!(b&&(venueEntry(b)||ZONES.some(z=>[z.crop,z.grain,z.meal,z.wood,z.parts].some(c=>atBlock(b,c)))&&["grain_ripe","grain_bed","grain_crate","meal_crate","empty_crate","wood_trade_crate","parts_trade_crate"].some(x=>b.typeId===NS+x)))}
export function economyTap(p,b){
 if(!economyBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 const entry=venueEntry(b),z=entry?ZONES.find(z=>z.id===entry.zone):ZONES.find(z=>atBlock(b,z.meal));
 if(z){
  if(entry&&entry.zone==='west'&&b.typeId===NS+'market_sign'&&entry.pos.z===3){sendReadable(p,'共同商店は北へ（X=-5 Z=-20）。店員リコまたは受付で買い物できます。ここは荷物の受け渡し場です。');return true}
  // A new counter represents the same live stock, not an extra shop or inventory.
  if(entry&&!writable(p,z)){sendReadable(p,z.id==="west"?"【共同商店】受付の前へ。食料箱の見える位置から売買・契約交換ができます。":"【共同炊事場】食料箱の前で物資の交換ができます。");return true}
  if(z.id==="west")openShop(p,z);else openTrade(p,z);return true
 }
 sendReadable(p,"【共同炊事場】"+economySummary()+"\n住民が収穫・運搬・調理し、食事を受け取ります。");return true
}

// Settle the cumulative receipt and personal inventory in the same resident-state write.
export function settleEconomyMeals(personal){
 const z=ZONES.find(z=>z.residents.includes(personal.id)),s=z&&read(z);
 if(!s||!s.stock.installed)return false;
 return settleMealReceipt(personal,s.stock.served[personal.id]??0);
}

export function economyManaged(id){return ZONES.some(z=>z.residents.includes(id)&&read(z)?.stock.installed)}

// An exchange is explicit and bound to a player, observed stock, and the exact
// inventory cells. No reward is replayed when we cannot prove its previous state.
const forms=new Set();
function writable(p,z){try{return p.isValid&&over(p.dimension)&&["adventure","survival"].includes(String(p.getGameMode()).toLowerCase())&&venueAccess(p,z)&&world.getAllPlayers().some(q=>q.id===p.id&&owner(q)===owner(p))}catch{return false}}
function finishTradeInventory(z,s,p,d,{newTrade=false}={}){
 if(s.pending?.op!=="trade"||!p||owner(p)!==s.pending.exchange.owner)return {status:"unavailable"};
 const inv=inventory(p),exchange=s.pending.exchange;
 if(!inv)return {status:"unavailable"};
 if(exchange.stage==="inventory_done"){return {status:finish(z,s,d)?"complete":"pending"}}
 let phase=inventoryPhase(exchange,i=>sig(inv,i));
 if(phase==="before"&&!newTrade){
  // Nothing was removed. Cancel the stranded reservation, not the player's inventory.
  if(save(z,{...s,pending:null})){report(z,"ready");sendReadable(p,"前回の交換は未実行のため取消しました。");return {status:"cancelled"}}
  return {status:"pending"}
 }
 if(phase==="ambiguous"){report(z,"trade_uncertain");return {status:"uncertain"}}
 try{
  for(const write of exchangeWrites(exchange,phase)){if(!editSlot(inv,write))throw Error("slot readback failed")}
  if(inventoryPhase(exchange,i=>sig(inv,i))!=="after")throw Error("inventory comparison failed");
  const next={...s,pending:{...s.pending,exchange:{...exchange,stage:"inventory_done"}}};
  if(!save(z,next))throw Error("trade inventory receipt unconfirmed");
  const after=finish(z,next,d);
  sendReadable(p,after?"交換：落ち枝1個を納め、携帯食1個を受け取りました。":"持ち物は反映済み。街の在庫記録を確認しています。");
  return {status:after?"complete":"pending"}
 }catch{report(z,"trade_uncertain");return {status:"pending"}}
}
function recoverTrade(z,s,d){
 if(s.pending.exchange.stage==="inventory_done"){finish(z,s,d);return}
 const p=world.getAllPlayers().find(p=>owner(p)===s.pending.exchange.owner);
 if(!p){report(z,"trade_pending");return}
 finishTradeInventory(z,s,p,d)
}
export function performTrade(p,zoneId){
 const z=ZONES.find(z=>z.id===zoneId);if(!z||!writable(p,z))return {status:"unavailable"};
 const d=dim(),s=read(z),t=now();
 if(!s||!Number.isSafeInteger(t))return {status:"unavailable"};
 if(s.pending){if(s.pending.op==="trade"&&s.pending.exchange.owner===owner(p))return finishTradeInventory(z,s,p,d);return {status:"busy"}}
 if(examine(z,s,d)!=="ready"||!allowed(s,z,"trade","player",t))return {status:"sold_out"};
 const inv=inventory(p);if(!inv)return {status:"unavailable"};
 const slots=Array.from({length:inv.size},(_,i)=>sig(inv,i)),plan=planTrade(slots,owner(p));
 if(!plan)return {status:"inventory"};
 const r=reserveTrade(s,z,"trade-"+z.id+"-"+(s.seq+1),t,plan);if(!r)return {status:"unavailable"};
 const before=physical(z,s.stock),delta=physical(z,r.pending.next).filter((c,i)=>c.type!==before[i].type);
 if(delta.some(c=>occupied(d,c.pos)))return {status:"occupied"};
 if(!save(z,r))return {status:"unavailable"};
 return finishTradeInventory(z,r,p,d,{newTrade:true});
}
function openTrade(p,z){
 if(!writable(p,z)||forms.has(p.id))return false;const playerId=p.id;forms.add(playerId);
 const run=async()=>{
  try{
   const s=read(z);if(!s)return;
   const body=summary(z.id,s)+"\n\n落ち枝1個を町の薪材に納めると、携帯食1個と交換できます。住民が受け取った薪材を工房で加工します。";
   const result=await new ReadableForm(ActionFormData).title("共同炊事場・物々交換").body(body).button("落ち枝1 → 携帯食1").button("閉じる").show(p);
   if(result.canceled||result.selection!==0)return;
   await new Promise(resolve=>system.run(resolve));
   const r=performTrade(p,z.id),labels={sold_out:"携帯食が品切れ、または薪材置き場が満杯です。",inventory:"落ち枝がないか、持ち物に空きがありません。",busy:"別の交換・作業を確認しています。",occupied:"箱の上やそばから少し離れてください。",uncertain:"前回の交換結果を照合できません。再付与せず保留しています。",unavailable:"交換場所または在庫が確認できません。"};
   if(labels[r.status])sendReadable(p,labels[r.status])
  }catch{}finally{forms.delete(playerId)}
 };system.run(()=>run());return true
}

export function shopBalance(p){const s=read(ZONES[0]);return s?balance(s.stock,owner(p)):null}
function finishShopInventory(z,s,p,d,{newTrade=false}={}){
 const op=s.pending?.op,x=s.pending?.exchange;if(!shopOp(op)||!p||owner(p)!==x.owner)return {status:"unavailable"};
 const inv=inventory(p);if(!inv)return {status:"unavailable"};
 if(x.stage==="inventory_done")return {status:finish(z,s,d)?"complete":"pending"};
 const phase=shopPhase(x,op,i=>sig(inv,i));
 if(phase==="ambiguous"){report(z,"trade_uncertain");return {status:"uncertain"}}
 if(phase==="before"&&!newTrade){
  if(save(z,{...s,pending:null})){report(z,"ready");sendReadable(p,"前回の売買は未実行のため取り消しました。");return {status:"cancelled"}}
  return {status:"pending"};
 }
 try{
  if(phase==="before"&&!editSlot(inv,{slot:x.slot,item:x.after}))throw Error("shop slot readback failed");
  if(shopPhase(x,op,i=>sig(inv,i))!=="after")throw Error("shop comparison failed");
  const next={...s,pending:{...s.pending,exchange:{...x,stage:"inventory_done"}}};
  if(!save(z,next))throw Error("shop receipt unconfirmed");
  const done=finish(z,next,d),spec=SHOP_OPS[op];
  if(done)sendReadable(p,spec.label+"：取引成立（灯貨 "+(spec.coins>0?"+":"")+spec.coins+"） 残高 "+balance(done.stock,x.owner));
  else sendReadable(p,"品物の増減は確認済み。店の記録を照合しています。");
  return {status:done?"complete":"pending"};
 }catch{report(z,"trade_uncertain");return {status:"pending"}}
}
function recoverShop(z,s,d){
 if(s.pending.exchange.stage==="inventory_done"){finish(z,s,d);return}
 const p=world.getAllPlayers().find(p=>owner(p)===s.pending.exchange.owner);
 if(!p){report(z,"trade_pending");return}
 finishShopInventory(z,s,p,d)
}
export function performShop(p,op){
 const z=ZONES[0];if(!shopOp(op)||!writable(p,z))return {status:"unavailable"};
 const d=dim(),s=read(z),t=now();if(!s||!Number.isSafeInteger(t))return {status:"unavailable"};
 if(s.pending){if(shopOp(s.pending.op)&&s.pending.exchange.owner===owner(p))return finishShopInventory(z,s,p,d);return {status:"busy"}}
 if(examine(z,s,d)!=="ready")return {status:"unavailable"};
 const spec=SHOP_OPS[op];if(spec.coins<0&&balance(s.stock,owner(p))<-spec.coins)return {status:"money"};
 if(!shopNext(s.stock,op,owner(p)))return {status:"stock"};
 const inv=inventory(p);if(!inv)return {status:"unavailable"};
 const plan=planShop(Array.from({length:inv.size},(_,i)=>sig(inv,i)),op,owner(p));if(!plan)return {status:"inventory"};
 const r=reserveShop(s,z,op,"shop-"+(s.seq+1),t,plan);if(!r)return {status:"unavailable"};
 const before=physical(z,s.stock),delta=physical(z,r.pending.next).filter((c,i)=>c.type!==before[i].type);
 if(delta.some(c=>occupied(d,c.pos)))return {status:"occupied"};
 if(!save(z,r))return {status:"unavailable"};
 return finishShopInventory(z,r,p,d,{newTrade:true})
}
export function openWestShop(p){const z=ZONES.find(z=>z.id==="west");return z&&openShop(p,z)}
function openShop(p,z){
 if(!writable(p,z)||forms.has(p.id))return false;const playerId=p.id;forms.add(playerId);
 const run=async()=>{try{
  const s=read(z);if(!s){sendReadable(p,"店の記録を確認できません。");return}
  const ops=Object.keys(SHOP_OPS),money=balance(s.stock,owner(p));
  const branch=Math.hypot(p.location.x-O.objects.trade_desk[0],p.location.z-O.objects.trade_desk[2])<6;const form=new ReadableForm(ActionFormData).title(branch?"共同商店の出張所":"灯里の共同商店").body("所持金：灯貨 "+money+"枚\n住民が集め、加工した品物を販売します。\n携帯食 "+s.stock.meals+" / 建材 "+s.stock.parts+"\n売却：薪材 "+s.stock.wood+"/8 / 管殻片 "+(s.stock.shells??0)+"/12");
  for(const op of ops){const v=SHOP_OPS[op];form.button(v.label+"  "+(v.coins>0?"+":"")+v.coins+"灯貨"+(!shopNext(s.stock,op,owner(p))?"（取引不可）":""))}
  if(tradeEntrance)form.button("召喚獣の契約交換");
  const answer=await form.button("閉じる").show(p);
  if(answer.canceled)return;
  if(tradeEntrance&&answer.selection===ops.length){if(writable(p,z))system.run(()=>tradeEntrance(p));return}
  if(!ops[answer.selection])return;
  await new Promise(resolve=>system.run(resolve));
  const r=performShop(p,ops[answer.selection]),labels={money:"灯貨が不足しています。",stock:"品切れ、買い取り上限、または残高上限です。",inventory:"素材を同じ枠にまとめるか、持ち物に空きを作ってください。",busy:"他の取引を確認中です。",occupied:"箱のそばを空けてください。",uncertain:"前の取引結果を照合できないため保留中です。",unavailable:"店の近くで在庫を確認してから取引してください。"};
  if(labels[r.status])sendReadable(p,labels[r.status]);
 }catch{}finally{forms.delete(playerId)}};
 system.run(()=>run());return true
}

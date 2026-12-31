// A trade changes at most two exact inventory slots. Pending records are durable.
export const WOOD="lanternmap:material_wood",RATION="lanternmap:trail_ration";
const validSig=s=>s===null||s&&[WOOD,RATION].includes(s.type)&&Number.isInteger(s.amount)&&s.amount>=1&&s.amount<=64;
const equal=(a,b)=>a===null?b===null:!!b&&a.type===b.type&&a.amount===b.amount;
const clone=s=>s?{type:s.type,amount:s.amount}:null;
const ownerValid=x=>typeof x==="string"&&x.length>0&&x.length<=80&&!/[\x00-\x1f\x7f]/.test(x);
export function planTrade(slots,owner){
 if(!Array.isArray(slots)||!ownerValid(owner)||slots.length>100)return null;
 const pay=slots.findIndex(s=>s?.type===WOOD&&validSig(s));if(pay<0)return null;
 const item=slots[pay],same=item.amount===1;
 const reward=same?pay:slots.findIndex((s,i)=>i!==pay&&s?.type===RATION&&s.amount<64&&validSig(s));
 const dest=reward>=0?reward:slots.findIndex(s=>s===null);if(dest<0)return null;
 const before=[{slot:pay,item:clone(item)}],paid=[{slot:pay,item:item.amount===1?null:{type:WOOD,amount:item.amount-1}}],after=[{slot:pay,item:same?{type:RATION,amount:1}:clone(paid[0].item)}];
 if(!same){before.push({slot:dest,item:clone(slots[dest])});paid.push({slot:dest,item:clone(slots[dest])});after.push({slot:dest,item:{type:RATION,amount:(slots[dest]?.amount??0)+1}})}
 return {owner,before,paid,after,stage:"prepared"}
}
export function validExchange(x){
 if(!x||!ownerValid(x.owner)||!["prepared","inventory_done"].includes(x.stage)||!Array.isArray(x.before)||![1,2].includes(x.before.length)||!Array.isArray(x.paid)||!Array.isArray(x.after)||x.before.length!==x.paid.length||x.before.length!==x.after.length)return false;
 for(const arr of [x.before,x.paid,x.after])if(arr.some((c,i)=>!c||!Number.isInteger(c.slot)||c.slot<0||c.slot>=100||c.slot!==x.before[i].slot||!validSig(c.item)))return false;
 if(new Set(x.before.map(c=>c.slot)).size!==x.before.length)return false;
 const p=x.before[0].item;if(p?.type!==WOOD)return false;
 if(x.before.length===1)return p.amount===1&&x.paid[0].item===null&&equal(x.after[0].item,{type:RATION,amount:1});
 const b=x.before[1].item;if(p.amount<2||b&&b.type!==RATION||b?.amount===64)return false;
 return equal(x.paid[0].item,{type:WOOD,amount:p.amount-1})&&equal(x.after[0].item,x.paid[0].item)&&equal(x.paid[1].item,b)&&equal(x.after[1].item,{type:RATION,amount:(b?.amount??0)+1});
}
export function inventoryPhase(exchange,read){
 if(!validExchange(exchange))return "ambiguous";
 const match=cells=>cells.every(c=>equal(c.item,read(c.slot)));
 if(match(exchange.after))return "after";
 if(match(exchange.before))return "before";
 if(exchange.before.length===2&&match(exchange.paid))return "paid";
 return "ambiguous";
}
export function exchangeWrites(exchange,phase){
 if(!validExchange(exchange))return [];
 if(phase==="before")return exchange.before.length===1?[exchange.after[0]]:[exchange.paid[0],exchange.after[1]];
 if(phase==="paid")return [exchange.after[1]];
 return [];
}

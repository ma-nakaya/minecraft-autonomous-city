import {shopOp,shopNext,validShopStock,validShopExchange} from "./shop_rules.js";
import {validExchange} from "./market_rules.js";
// Recurring food economy: finite crop, identified carrier, grain and meals.
const P=(x,z)=>({x,y:71,z}),at=(x,z)=>({x:x+.5,y:71,z:z+.5}),N="lanternmap:";
const zone=(id,worker,crop,grain,meal,harvest,deliver,cook,collect,residents)=>({id,worker,crop,grain,meal,harvest,deliver,cook,collect,residents});
export const ZONES=[
 zone("west","nagi",P(-17,3),P(-13,5),P(-11,5),at(-16,3),at(-13,4),at(-12,4),at(-11,4),["nagi","mitsu","oru"]),
 zone("east","yuno",P(90,24),P(93,21),P(94,21),at(89,24),at(93,22),at(93,22),at(95,21),["yuno"])
];
for(const z of ZONES){
 Object.assign(z,z.id==="west"?{wood:P(-12,5),parts:P(15,3),woodPick:at(-12,4),woodProcess:at(15,2),artisan:"mitsu"}:{wood:P(95,22),parts:P(85,21),woodPick:at(95,21),woodProcess:at(85,22),artisan:"yuno"});
}
export const ECONOMY_JOBS=Object.freeze(Object.fromEntries(ZONES.flatMap(z=>[
 [z.id+"FoodHarvest",{zone:z.id,op:"harvest",resident:z.worker,pos:z.harvest,label:"畑の穀物を収穫する",economy:true}],
 [z.id+"FoodDeliver",{zone:z.id,op:"deliver",resident:z.worker,pos:z.deliver,label:"穀物を共同炊事場に運ぶ",economy:true}],
 [z.id+"FoodCook",{zone:z.id,op:"cook",resident:z.worker,pos:z.cook,label:"穀物を旅人用の食事に加工する",economy:true}],
 [z.id+"WoodPick",{zone:z.id,op:"woodPick",resident:z.artisan,pos:z.woodPick,label:"取引所で薪材を受け取る",economy:true}],
 [z.id+"WoodProcess",{zone:z.id,op:"woodProcess",resident:z.artisan,pos:z.woodProcess,label:"工房で薪材を部材に加工する",economy:true}],
 ...z.residents.map(id=>[z.id+"Meal"+id,{zone:z.id,op:"collect",resident:id,pos:z.collect,label:"共同炊事場で食事を受け取る",economy:true}])
])));
export const REGEN=3600,MAX_GRAIN=6,MAX_MEALS=8,VILLAGE_MEAL_INTERVAL=7200;
const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const val=x=>x&&validShopStock(x)&&typeof x.installed==="boolean"&&integer(x.crop,1)&&integer(x.carried,2)&&integer(x.grain,MAX_GRAIN)&&integer(x.meals,MAX_MEALS)&&integer(x.wood,8)&&integer(x.woodCarry,1)&&integer(x.parts,6)&&!(x.woodCarry&&x.carried)&&integer(x.due)&&x.served&&Object.keys(x.served).every(k=>["nagi","mitsu","oru","yuno","runa","toma"].includes(k)&&integer(x.served[k]))&&(!x.installed?x.crop===0&&x.carried===0&&x.grain===0&&x.meals===0&&x.due===0&&x.wood===0&&x.woodCarry===0&&x.parts===0:true);
const villageResident=id=>['runa','toma'].includes(id);
const validLocalMeals=x=>(x.mealCarry===undefined||x.mealCarry&&typeof x.mealCarry==='object'&&!Array.isArray(x.mealCarry)&&Object.keys(x.mealCarry).every(k=>villageResident(k)&&x.mealCarry[k]===true))&&(x.mealAt===undefined||x.mealAt&&typeof x.mealAt==='object'&&!Array.isArray(x.mealAt)&&Object.keys(x.mealAt).every(k=>villageResident(k)&&integer(x.mealAt[k])));
export function villageMealDue(s,id,tick){return !!s&&villageResident(id)&&s.installed&&s.meals>=2&&!s.mealCarry?.[id]&&integer(tick)&&(s.mealAt?.[id]===undefined||tick-s.mealAt[id]>=VILLAGE_MEAL_INTERVAL)}
const validPartsCarry=(x,z)=>x.partsCarry===undefined||z.id==='windgrain'&&integer(x.partsCarry,1)&&(!x.partsCarry||x.installed&&x.woodCarry===0&&x.carried===0&&x.parts<6&&!x.mealCarry?.toma);
const validRepair=(x,z)=>(x.repairCarry===undefined&&x.repairDone===undefined)||z.id==='windgrain'&&x.installed&&integer(x.repairCarry??0,1)&&(x.repairDone===undefined||typeof x.repairDone==='boolean')&&(!x.repairCarry||!x.repairDone&&!x.woodCarry&&!x.carried&&!x.partsCarry&&!x.mealCarry?.toma);
const token=x=>typeof x==="string"&&/^[a-zA-Z0-9_:-]{1,120}$/.test(x);
const event=(e,z)=>e&&token(e.id)&&integer(e.tick)&&(["install","harvest","deliver","cook","collect","regrow","trade","woodPick","woodProcess"].includes(e.op)||z.id==="windgrain"&&['eat','partsDeliver','repairPick','repair','partnerHarvest'].includes(e.op)||z.id==="west"&&shopOp(e.op))&&(e.op==="install"||e.op==="regrow"?e.resident==="system":["collect","eat"].includes(e.op)?z.residents.includes(e.resident):(e.op==="trade"||shopOp(e.op))?e.resident==="player":["woodPick","woodProcess","partsDeliver","repairPick","repair"].includes(e.op)?e.resident===z.artisan:e.resident===(e.op==="cook"?(z.cookResident??z.worker):z.worker));
export const fresh=()=>({v:1,seq:0,stock:{installed:false,crop:0,carried:0,grain:0,meals:0,wood:0,woodCarry:0,parts:0,due:0,served:{}},events:[],pending:null});
export function validate(s,z){
 if(!s||s.v!==1||!integer(s.seq)||!val(s.stock)||!validLocalMeals(s.stock)||!validPartsCarry(s.stock,z)||!validRepair(s.stock,z)||!Array.isArray(s.events)||s.events.length!==Math.min(32,s.seq)||!s.events.every(e=>event(e,z))||new Set(s.events.map(e=>e.id)).size!==s.events.length)return false;
 if([...Object.keys(s.stock.served),...Object.keys(s.stock.mealCarry??{}),...Object.keys(s.stock.mealAt??{})].some(id=>!z.residents.includes(id))||Object.values(s.stock.served).reduce((a,b)=>a+b,0)>s.seq)return false;
 if(s.pending===null)return true;
 const p=s.pending;return event(p,z)&&(p.op==="trade"?validExchange(p.exchange):shopOp(p.op)?validShopExchange(p.exchange,p.op):p.exchange===undefined)&&val(p.next)&&validLocalMeals(p.next)&&validPartsCarry(p.next,z)&&validRepair(p.next,z)&&!s.events.some(e=>e.id===p.id)&&JSON.stringify(p.next)===JSON.stringify(nextStock(s.stock,p.op,p.tick,p.resident,p.exchange?.owner));
}
function nextStock(a,op,tick,resident,owner){
 if(shopOp(op))return shopNext(a,op,owner);
 const n={...a};
 if(op==="install"&&!a.installed){n.installed=true;n.crop=1;return n}
 if(!a.installed)return null;
 if((op==="harvest"||op==="partnerHarvest"&&resident==="toma")&&a.crop===1&&a.carried===0&&a.woodCarry===0&&!a.partsCarry&&!a.repairCarry&&a.grain<=MAX_GRAIN-2&&a.meals<MAX_MEALS){n.crop=0;n.carried=2;n.due=tick+REGEN}
 else if(op==="deliver"&&a.carried>0&&a.grain+a.carried<=MAX_GRAIN){n.grain+=a.carried;n.carried=0}
 else if(op==="cook"&&a.grain>0&&a.meals<=MAX_MEALS-2){n.grain--;n.meals+=2}
 else if(op==="collect"&&villageResident(resident)&&villageMealDue(a,resident,tick)&&!(resident==='toma'&&(a.woodCarry||a.carried||a.partsCarry||a.repairCarry))){n.meals--;n.mealCarry={...a.mealCarry,[resident]:true}}
 else if(op==="eat"&&villageResident(resident)&&a.mealCarry?.[resident]===true){n.mealCarry={...a.mealCarry};delete n.mealCarry[resident];n.mealAt={...a.mealAt,[resident]:tick};n.served={...a.served,[resident]:(a.served[resident]??0)+1}}
 else if(op==="collect"&&!villageResident(resident)&&a.meals>0){n.meals--;n.served={...a.served,[resident]:(a.served[resident]??0)+1}}
 else if(op==="trade"&&a.meals>0&&a.wood<8){n.meals--;n.wood++}
 else if(op==="woodPick"&&a.wood>0&&a.woodCarry===0&&a.carried===0&&!a.partsCarry&&!a.repairCarry&&a.parts<6&&!(resident==='toma'&&a.mealCarry?.toma)){n.wood--;n.woodCarry=1}
 else if(op==="woodProcess"&&a.woodCarry===1&&a.parts<6){n.woodCarry=0;if(resident==='toma')n.partsCarry=1;else n.parts++}
 else if(op==="partsDeliver"&&resident==='toma'&&a.partsCarry===1&&a.parts<6){n.partsCarry=0;n.parts++}
 else if(op==="repairPick"&&resident==="toma"&&a.parts>0&&!a.repairDone&&!a.repairCarry&&!a.carried&&!a.woodCarry&&!a.partsCarry&&!a.mealCarry?.toma){n.parts--;n.repairCarry=1}
 else if(op==="repair"&&resident==="toma"&&a.repairCarry===1&&!a.repairDone){n.repairCarry=0;n.repairDone=true}
 else if(op==="regrow"&&a.crop===0&&tick>=a.due)n.crop=1;
 else return null;return n
}
export function allowed(s,z,op,resident,tick){
 if(!validate(s,z)||s.pending||!integer(tick))return false;
 return !!(event({id:"verify",tick,op,resident},z)&&nextStock(s.stock,op,tick,resident))
}
export function reserve(s,z,op,resident,id,tick){
 if(op==="trade"||shopOp(op)||!allowed(s,z,op,resident,tick)||!token(id)||s.events.some(e=>e.id===id))return null;
 return {...s,pending:{id,op,resident,tick,next:nextStock(s.stock,op,tick,resident)}}
}
export function reserveTrade(s,z,id,tick,exchange){
 if(!allowed(s,z,"trade","player",tick)||!token(id)||s.events.some(e=>e.id===id)||!validExchange(exchange)||exchange.stage!=="prepared")return null;
 return {...s,pending:{id,op:"trade",resident:"player",tick,next:nextStock(s.stock,"trade",tick,"player"),exchange}}
}
export function reserveShop(s,z,op,id,tick,exchange){
 if(z.id!=="west"||!validate(s,z)||s.pending||!integer(tick)||!token(id)||s.events.some(e=>e.id===id)||!validShopExchange(exchange,op)||exchange.stage!=="prepared")return null;
 const next=shopNext(s.stock,op,exchange.owner);return next?{...s,pending:{id,op,resident:"player",tick,next,exchange}}:null;
}
export function commit(s,z){
 if(!validate(s,z)||!s.pending||(s.pending.op==="trade"||shopOp(s.pending.op))&&s.pending.exchange.stage!=="inventory_done")return null;
 const {next,exchange,...e}=s.pending;
 return {...s,seq:s.seq+1,stock:next,events:[...s.events,e].slice(-32),pending:null}
}
export function physical(z,s){
 return [[z.crop,s.installed?N+(s.crop?"grain_ripe":"grain_bed"):"minecraft:air"],[z.grain,s.installed?N+(s.grain?"grain_crate":"empty_crate"):"minecraft:air"],[z.meal,s.installed?N+(s.meals?"meal_crate":"empty_crate"):"minecraft:air"],[z.wood,s.installed&&s.wood?N+"wood_trade_crate":"minecraft:air"],[z.parts,s.installed&&s.parts?N+"parts_trade_crate":"minecraft:air"],...(z.repairSite?[[z.repairSite,s.repairDone?N+"home_cargo_shelf":"minecraft:air"]]:[])].map(([pos,type])=>({pos,type}));
}
export function compare(z,s,get){
 if(!validate(s,z))return "corrupt";
 const before=physical(z,s.stock),after=s.pending&&physical(z,s.pending.next);
 const values=before.map(c=>get(c.pos));if(values.some(v=>!v))return "unloaded";
 if(after&&after.every((c,i)=>c.type===values[i]))return "committable";
 if(before.every((c,i)=>c.type===values[i]))return s.pending?"reserved":"ready";
 if(after&&before.every((c,i)=>c.type===values[i]||after[i].type===values[i]))return "partial";
 return "changed"
}
export function receipt(s,z,op,resident,id){return validate(s,z)&&s.events.some(e=>e.id===id&&e.resident===resident&&e.op===op)}

export function settleMealReceipt(personal,total){const seen=personal.economyMealsServed??0;if(!integer(total)||!integer(seen)||total<=seen||!integer(personal.stock?.meal??0)||!integer((personal.stock.meal??0)+total-seen))return false;personal.stock.meal=(personal.stock.meal??0)+total-seen;personal.economyMealsServed=total;return true}

export function migrateMarket(s){
 if(!s||s.v!==1)return s;
 const upgrade=a=>a&&a.wood===undefined&&a.woodCarry===undefined&&a.parts===undefined?{...a,wood:0,woodCarry:0,parts:0}:a;
 return {...s,stock:upgrade(s.stock),pending:s.pending?{...s.pending,next:upgrade(s.pending.next)}:s.pending}
}

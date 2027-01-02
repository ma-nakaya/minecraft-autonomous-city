import {WOOD,RATION} from "./market_rules.js";
export const SHOP_OPS=Object.freeze({
 sellWood:{type:WOOD,amount:4,coins:2,stock:"wood",cap:8,label:"落ち枝4個を売る"},
 sellShell:{type:"lanternmap:material_pipe_shell",amount:1,coins:3,stock:"shells",cap:12,label:"管殻片1個を売る"},
 buyWood:{type:WOOD,amount:4,coins:-3,stock:'wood',label:'落ち枝4本を買う'},
 buyShell:{type:'lanternmap:material_pipe_shell',amount:1,coins:-4,stock:'shells',label:'虫のカラ1個を買う'},
 buyMeal:{type:RATION,amount:1,coins:-2,stock:"meals",label:"携帯食1個を買う（空腹4回復）"},
 buyBeam:{type:"lanternmap:beam",amount:1,coins:-3,stock:"parts",label:"建材1個を買う"}
});
export const shopOp=op=>Object.hasOwn(SHOP_OPS,op);
const OWNER=x=>typeof x==="string"&&x.length>0&&x.length<=80&&!/[\x00-\x1f\x7f]/.test(x)&&x===x.normalize("NFC").toLowerCase();
const key=x=>"p:"+x,integer=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const LIMIT=100000,ACCOUNTS=100;
export function validShopStock(s){
 if(s.wallets===undefined&&s.shells===undefined)return true;
 return integer(s.shells,12)&&s.wallets&&Object.getPrototypeOf(s.wallets)===Object.prototype&&Object.keys(s.wallets).length<=ACCOUNTS&&Object.entries(s.wallets).every(([k,v])=>k.startsWith("p:")&&OWNER(k.slice(2))&&integer(v,LIMIT));
}
export const balance=(s,owner)=>s?.wallets?.[key(owner)]??0;
export function shopNext(s,op,owner){
 if(!shopOp(op)||!OWNER(owner)||!s.installed||!validShopStock(s))return null;
 const spec=SHOP_OPS[op],old=balance(s,owner),money=old+spec.coins,stock=s[spec.stock]??0;
 if(!integer(money,LIMIT)||(!Object.hasOwn(s.wallets??{},key(owner))&&Object.keys(s.wallets??{}).length>=ACCOUNTS))return null;
 if(spec.coins>0&&stock>=spec.cap||spec.coins<0&&stock<1)return null;
 const next={...s,wallets:{...s.wallets,[key(owner)]:money},shells:s.shells??0};
 next[spec.stock]=stock+(spec.coins>0?1:-1);return next;
}
const validItem=(i,type,max)=>i===null||i&&i.type===type&&integer(i.amount,max)&&i.amount>0;
const equal=(a,b)=>a===null?b===null:!!b&&a.type===b.type&&a.amount===b.amount;
export function planShop(slots,op,owner){
 if(!shopOp(op)||!OWNER(owner)||!Array.isArray(slots)||slots.length>100)return null;
 const s=SHOP_OPS[op],i=s.coins>0?slots.findIndex(x=>validItem(x,s.type,64)&&x?.amount>=s.amount):slots.findIndex(x=>validItem(x,s.type,64)&&(x?.amount??0)+s.amount<=64);
 if(i<0)return null;
 const before=slots[i],amount=(before?.amount??0)+(s.coins>0?-s.amount:s.amount);
 return {owner,slot:i,before:before?{type:before.type,amount:before.amount}:null,after:amount?{type:s.type,amount}:null,stage:"prepared"};
}
export function validShopExchange(x,op){
 if(!shopOp(op)||!x||!OWNER(x.owner)||!integer(x.slot,99)||!["prepared","inventory_done"].includes(x.stage))return false;
 const s=SHOP_OPS[op];if(!validItem(x.before,s.type,64)||!validItem(x.after,s.type,64))return false;
 return (x.after?.amount??0)-(x.before?.amount??0)===(s.coins>0?-s.amount:s.amount);
}
export function shopPhase(x,op,read){
 if(!validShopExchange(x,op))return "ambiguous";
 const value=read(x.slot);
 return equal(x.after,value)?"after":equal(x.before,value)?"before":"ambiguous";
}

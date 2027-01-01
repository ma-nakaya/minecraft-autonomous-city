import {ORCHARD_PLAN as P} from './orchard_plan.js';
export const FRUIT='lanternmap:orchard_berry',RIPE='lanternmap:orchard_berry_ripe',BARE='lanternmap:orchard_berry_bare',FULL='lanternmap:orchard_basket_full',EMPTY='lanternmap:orchard_basket_empty',CAP=4,REGEN=120000,GIFT_WAIT=120000;
const ids=P.nodes.map(n=>n.id),num=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max,own=x=>typeof x==='string'&&x.length>0&&x.length<100&&!/[\u0000-\u001f\u007f|]/u.test(x),key=x=>'p:'+x,clone=x=>JSON.parse(JSON.stringify(x)),validSig=x=>x===null||x?.type===FRUIT&&num(x.amount,64)&&x.amount>0,eq=(a,b)=>a===null?b===null:!!b&&a.type===b.type&&a.amount===b.amount;
export const basketType=n=>n>0?FULL:EMPTY;
export const freshOrchard=()=>({v:1,nodes:Object.fromEntries(ids.map(id=>[id,{due:0,seq:0}])),stock:0,carry:0,harvested:0,allocated:0,granted:0,cooldowns:{},claims:{},pending:null});
export function giftPlan(slots,owner,now){if(!Array.isArray(slots)||slots.length>100||!own(owner)||!num(now))return null;const i=slots.findIndex(x=>validSig(x)&&(x?.amount??0)<64);if(i<0)return null;return {owner,slot:i,before:slots[i],after:{type:FRUIT,amount:(slots[i]?.amount??0)+1},until:now+GIFT_WAIT}}
function validClaim(c){return !!c&&own(c.owner)&&num(c.slot,99)&&validSig(c.before)&&validSig(c.after)&&c.after?.amount===(c.before?.amount??0)+1&&num(c.until)}
export function claimPhase(c,sig){return !validClaim(c)?'unknown':eq(c.after,sig)?'after':eq(c.before,sig)?'before':'unknown'}
function validPending(p,s){if(p===null)return true;if(!p||typeof p.kind!=='string')return false;
 if(p.kind==='harvest')return ids.includes(p.node)&&s.nodes[p.node].due===0&&s.carry===0&&s.stock<CAP&&num(p.due)&&p.due>0;
 if(p.kind==='regrow')return ids.includes(p.node)&&s.nodes[p.node].due>0;
 if(p.kind==='deliver')return s.carry===1&&s.stock<CAP;
 if(p.kind==='gift')return validClaim(p.claim)&&s.stock>0&&!Object.hasOwn(s.claims,key(p.claim.owner))&&Object.keys(s.claims).length<32;
 return false}
export function validOrchard(s){return !!s&&s.v===1&&s.nodes&&Object.keys(s.nodes).length===ids.length&&ids.every(id=>num(s.nodes[id]?.due)&&num(s.nodes[id]?.seq))&&num(s.stock,CAP)&&num(s.carry,1)&&s.stock+s.carry<=CAP&&num(s.harvested)&&num(s.allocated)&&num(s.granted)&&s.harvested===s.stock+s.carry+s.allocated&&s.granted<=s.allocated&&s.claims&&Object.keys(s.claims).length<=32&&Object.entries(s.claims).every(([k,c])=>validClaim(c)&&k===key(c.owner))&&s.granted+Object.keys(s.claims).length===s.allocated&&s.cooldowns&&Object.keys(s.cooldowns).length<=100&&Object.entries(s.cooldowns).every(([k,v])=>k.startsWith('p:')&&own(k.slice(2))&&num(v))&&validPending(s.pending,s)}
export function readOrchard(raw){if(raw===undefined)return undefined;try{const s=JSON.parse(raw);return validOrchard(s)?s:null}catch{return null}}
export function reserveOrchard(s,op,now){if(!validOrchard(s)||s.pending||!num(now))return null;const t=clone(s);for(const [k,v] of Object.entries(t.cooldowns))if(v<=now&&!Object.hasOwn(t.claims,k))delete t.cooldowns[k];
 if(op.kind==='harvest')t.pending={kind:'harvest',node:op.node,due:now+REGEN};
 else if(op.kind==='regrow'){if(!(t.nodes[op.node]?.due>0&&t.nodes[op.node].due<=now))return null;t.pending={kind:'regrow',node:op.node}}
 else if(op.kind==='deliver')t.pending={kind:'deliver'};
 else if(op.kind==='gift'){const c=op.claim;if(!validClaim(c)||t.cooldowns[key(c.owner)]>now||Object.keys(t.cooldowns).length>=100&&!Object.hasOwn(t.cooldowns,key(c.owner)))return null;t.pending={kind:'gift',claim:c}}
 else return null;
 return validOrchard(t)?t:null}
export function orchardPhysical(s){if(!validOrchard(s)||!s.pending)return null;const p=s.pending;
 if(p.kind==='harvest')return {node:p.node,before:RIPE,after:BARE};
 if(p.kind==='regrow')return {node:p.node,before:BARE,after:RIPE};
 return {node:'basket',before:basketType(s.stock),after:basketType(s.stock+(p.kind==='deliver'?1:-1))}}
export function confirmOrchard(s,actual){const f=orchardPhysical(s);if(!f||actual!==f.after)return null;const t=clone(s),p=t.pending;t.pending=null;
 if(p.kind==='harvest'){t.nodes[p.node]={due:p.due,seq:t.nodes[p.node].seq+1};t.harvested++;t.carry=1}
 if(p.kind==='regrow')t.nodes[p.node].due=0;
 if(p.kind==='deliver'){t.carry=0;t.stock++}
 if(p.kind==='gift'){t.stock--;t.allocated++;t.claims[key(p.claim.owner)]=p.claim;t.cooldowns[key(p.claim.owner)]=p.claim.until}
 return validOrchard(t)?t:null}
export function finishGift(s,owner,actual){const c=s?.claims?.[key(owner)];if(!validOrchard(s)||!c||claimPhase(c,actual)!=='after')return null;const t=clone(s);delete t.claims[key(owner)];t.granted++;return validOrchard(t)?t:null}
export const claimFor=(s,owner)=>s?.claims?.[key(owner)]??null;

import {GROUND_SPRINGWOOD as S} from './ground_springwood_plan.js';
import {GROUND_REED_BASIN as R} from './ground_reed_basin_plan.js';
import {GROUND_NORTHWOOD as P} from './ground_northwood_plan.js';
const N='lanternmap:',h=new Map(P.height.map(([x,z,y])=>[x+','+z,y]));
export const REGEN=180000;
export const NODES=Object.freeze([['f',P.flowers,N+'north_bellflower',N+'north_petals','スズ草の花'],['r',P.reeds,N+'north_reed',N+'north_fiber','ミズカゲ草の繊維']].flatMap(([prefix,rows,block,item,label])=>rows.map(([x,z])=>Object.freeze({id:prefix+'_'+x+'_'+z,x,y:h.get(x+','+z)+1,z,block,item,label}))));
const rh=new Map(R.height.map(([x,z,y])=>[x+','+z,y]));
export const REED_NODES=Object.freeze([['f',R.flowers,N+'north_bellflower',N+'north_petals','モリスズの花'],['r',R.reeds,N+'north_reed',N+'north_fiber','ミズカゲシの繊維']].flatMap(([prefix,rows,block,item,label])=>rows.map(([x,z])=>Object.freeze({id:prefix+'_'+x+'_'+z,x,y:rh.get(x+','+z)+1,z,block,item,label,region:R.id}))));
const sh=new Map(S.height.map(([x,z,y])=>[x+','+z,y]));
export const SPRING_NODES=Object.freeze([['f',S.flowers,N+'north_bellflower',N+'north_petals','スズ草の花'],['r',S.reeds,N+'north_reed',N+'north_fiber','ミズカゲ草の繊維']].flatMap(([prefix,rows,block,item,label])=>rows.map(([x,z])=>Object.freeze({id:prefix+'_'+x+'_'+z,x,y:sh.get(x+','+z)+1,z,block,item,label,region:S.id}))));
const own=s=>typeof s==='string'&&s.length>0&&s.length<=80&&s===s.normalize('NFC').toLowerCase();
const sig=(v,item)=>v===null||v&&v.type===item&&Number.isSafeInteger(v.amount)&&v.amount>=1&&v.amount<=64;
const equal=(a,b)=>a===null?b===null:!!b&&a.type===b.type&&a.amount===b.amount;
export function plantRecord(raw,node){
 if(raw===undefined)return {v:1,phase:'ready',seq:0,due:0,claim:null};
 try{const s=JSON.parse(raw);if(!s||s.v!==1||!['ready','pending','cooldown'].includes(s.phase)||!Number.isSafeInteger(s.seq)||s.seq<0||!Number.isSafeInteger(s.due)||s.due<0)return null;
  if(s.phase!=='pending')return s.claim===null?s:null;
  const c=s.claim;if(!c||!own(c.owner)||!Number.isInteger(c.slot)||c.slot<0||c.slot>=100||!sig(c.before,node.item)||!sig(c.after,node.item)||!c.after||c.after.amount!==(c.before?.amount??0)+1)return null;return s
 }catch{return null}
}
export function planHarvest(slots,who,item){if(!own(who)||!Array.isArray(slots)||slots.length>100)return null;let i=slots.findIndex(s=>s?.type===item&&Number.isInteger(s.amount)&&s.amount<64&&s.amount>0);if(i<0)i=slots.findIndex(s=>s===null);if(i<0)return null;const before=slots[i]?{...slots[i]}:null;return {owner:who,slot:i,before,after:{type:item,amount:(before?.amount??0)+1}}}
export function reserveHarvest(s,plan,now){if(!s||s.phase!=='ready'||!plan||!Number.isSafeInteger(now)||now<0)return null;return {v:1,phase:'pending',seq:s.seq+1,due:now+REGEN,claim:plan}}
export function claimPhase(c,observed){if(!c)return 'ambiguous';return equal(c.after,observed)?'after':equal(c.before,observed)?'before':'ambiguous'}
export const finishHarvest=s=>s?.phase==='pending'?{...s,phase:'cooldown',claim:null}:null;
export function plantTransition(s,type,block,now,vacant){
 if(!s||!type||![block,'minecraft:air'].includes(type))return 'blocked';
 if(s.phase==='pending')return 'pending';
 if(s.phase==='ready')return type===block?'ready':'lost';
 if(now<s.due||!vacant)return 'wait';
 return type===block?'ready':'regrow'
}

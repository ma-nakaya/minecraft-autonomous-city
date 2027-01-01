import {SPRING_DISPATCH as P} from './spring_dispatch_plan.js';
import {principal} from './exploration_rules.js';
export const SITE_KEY='lanternmap:spring.dispatch.site.v1',STATE_KEY='lanternmap:spring.dispatch.state.v1',RECEIPT_PREFIX='lanternmap:spring.dispatch.player.v1.';
const mask=new Set(P.mask.map(([x,z])=>x+','+z));
export const inDispatch=q=>!!q&&Math.abs(q.y+49)<.7&&mask.has(Math.floor(q.x)+','+Math.floor(q.z));
export const spawnTag=g=>'springdispatch:guard:'+g;
const num=x=>Number.isSafeInteger(x)&&x>=0;
export function dispatchRead(raw){if(raw===undefined)return {v:1,gen:0,phase:'ready',at:0,proof:null};try{const s=JSON.parse(raw);return s?.v===1&&num(s.gen)&&num(s.at)&&['ready','reserved','active','retiring','routed','cleared'].includes(s.phase)&&((['routed','cleared'].includes(s.phase))?(s.gen>0&&typeof s.proof==='string'&&principal(s.proof)===s.proof):s.proof===null)&&(s.phase==='ready'||s.gen>0)?s:null}catch{return null}}
export function dispatchNext(s,event,at,who=null){if(!s||!num(at))return null;
 if(event==='reserve'&&s.phase==='ready'&&at>=s.at)return {...s,gen:s.gen+1,phase:'reserved',at};
 if(event==='confirm'&&s.phase==='reserved')return {...s,phase:'active',at};
 if(event==='retire'&&['reserved','active'].includes(s.phase))return {...s,phase:'retiring',at};
 if(event==='reset'&&s.phase==='retiring')return {...s,phase:'ready',at:at+12000,proof:null};
 if(event==='rout'&&s.phase==='active'&&principal(who))return {...s,phase:'routed',at,proof:principal(who)};
 if(event==='clear'&&s.phase==='routed')return {...s,phase:'cleared',at};
 return null;
}
export function dispatchReceipt(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['new','read'].includes(s.phase)&&(s.phase==='new'||num(s.gen)&&s.gen>0)?s:null}catch{return null}}
export const receiptKey=name=>principal(name)?RECEIPT_PREFIX+encodeURIComponent(principal(name)):null;
export function claimDispatch(r,s,chapter,physical){return r?.phase==='new'&&s?.phase==='cleared'&&chapter?.spring==='read'&&physical==='lanternmap:cache'?{...r,phase:'read',gen:s.gen}:null}

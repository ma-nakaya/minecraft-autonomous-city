export const NS='lanternmap:',AIR='minecraft:air',WATER='minecraft:water';
export const TYPES=Object.freeze({weight:NS+'sluice_weight',rail:NS+'sluice_rail',off:NS+'sluice_plate_off',on:NS+'sluice_plate_on',door:NS+'sluice_door',valve:NS+'sluice_valve',valveOn:NS+'sluice_valve_open',indicator:NS+'sluice_indicator_off',indicatorOn:NS+'sluice_indicator_on',reset:NS+'sluice_reset',reward:NS+'sluice_seal'});
export const water=t=>[WATER,'minecraft:flowing_water'].includes(t);
export const key=a=>a.join(',');
export function validState(s,n){
 if(!s||s.v!==1||!['locked','primed','flowing'].includes(s.stage)||!Number.isInteger(s.crate)||s.crate<0||s.crate>=n||!Number.isSafeInteger(s.seq)||s.seq<0)return false;
 const p=s.pending;if(p===null)return true;
 if(!p||!['move','prime','fill','reset'].includes(p.kind))return false;
 if(p.kind==='move')return p.from===s.crate&&Number.isInteger(p.to)&&p.to>=0&&p.to<n&&Math.abs(p.to-p.from)===1;
 if(p.kind==='prime')return s.stage==='locked';
 if(p.kind==='fill')return s.stage==='primed';
 return true
}
export function readState(raw,n){if(raw===undefined)return {v:1,stage:'locked',crate:0,seq:0,pending:null};try{const s=JSON.parse(raw);return validState(s,n)?s:null}catch{return null}}
export function reserve(s,op,n){if(!s||s.pending)return null;const next={...s,pending:op};return validState(next,n)?next:null}
export function finish(s,n){
 if(!validState(s,n)||!s.pending)return null;const k=s.pending.kind;
 return {...s,stage:k==='prime'?'primed':k==='fill'?'flowing':k==='reset'?'locked':s.stage,crate:k==='move'?s.pending.to:k==='reset'?0:s.crate,seq:s.seq+1,pending:null}
}
export function stateCells(P,s){
 const m=new Map(),put=(a,t)=>m.set(key(a),{pos:a,type:t});
 for(let i=0;i<P.rail.length;i++)put(P.rail[i],i===s.crate?TYPES.weight:AIR);
 for(const a of P.door1)put(a,s.stage==='locked'?TYPES.door:AIR);
 for(const a of P.door2)put(a,s.stage==='flowing'?AIR:TYPES.door);
 for(let i=0;i<P.indicators.length;i++)put(P.indicators[i],i===0?s.stage==='locked'?TYPES.indicator:TYPES.indicatorOn:s.stage==='flowing'?TYPES.indicatorOn:TYPES.indicator);
 const v=P.fixtures.valve;put([v.x,v.y,v.z],s.stage==='flowing'?TYPES.valveOn:TYPES.valve);
 for(const a of P.tank)put(a,s.stage==='flowing'?WATER:AIR);
 return m
}
export function equivalent(actual,expected){return expected===WATER?water(actual):actual===expected}
export function allowedTransition(P,s,observed){
 if(!validState(s,P.rail.length))return false;
 const from=stateCells(P,s),to=s.pending?stateCells(P,finish(s,P.rail.length)):from;
 for(const [k,c] of from){const actual=observed.get(k);if(!equivalent(actual,c.type)&&!equivalent(actual,to.get(k).type))return false}
 // Never conjure a lost crate from two air cells; pending move can only have one or two weights.
 const count=P.rail.filter(a=>observed.get(key(a))===TYPES.weight).length;
 return count>=1&&count<=(s.pending&&['move','reset'].includes(s.pending.kind)?2:1)
}
export function movementIndex(s,rail,player,sneak){
 if(!s||s.pending)return null;const a=rail[s.crate],dx=player.x-a[0]-.5,dz=player.z-a[2]-.5;
 if(Math.abs(dx)<.65||Math.abs(dx)>4||Math.abs(dz)>1.25||Math.abs(player.y-a[1])>1.5)return null;
 const i=s.crate+(dx<0?1:-1)*(sneak?-1:1);return i>=0&&i<rail.length?i:null
}
export function plateOccupied(q,crate,positions){return !!(crate&&crate[0]===q.x&&crate[2]===q.z&&crate[1]===q.y+1)||positions.some(p=>Math.abs(p.x-q.x-.5)<.58&&Math.abs(p.z-q.z-.5)<.58&&Math.abs(p.y-q.y-1)<.45)}
export function receipt(raw,who){if(raw===undefined)return {v:1,who,phase:'new'};try{const r=JSON.parse(raw);return r?.v===1&&r.who===who&&['new','pending','done'].includes(r.phase)?r:null}catch{return null}}


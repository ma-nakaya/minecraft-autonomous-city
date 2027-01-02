// Physical two-input lock, local authenticated identity, and durable personal proof.
const validTick=t=>Number.isSafeInteger(t)&&t>=0;
const principal=x=>typeof x==='string'&&x.length>0&&x.length<=128?x.normalize('NFC').toLowerCase():null;
export function waterworkGate(raw){if(raw===undefined)return {v:1,phase:'sealed'};try{const s=JSON.parse(raw);return s?.v===1&&['sealed','opening','open'].includes(s.phase)?s:null}catch{return null}}
export function waterworkReceipt(raw,who){if(!principal(who))return null;if(raw===undefined)return {v:1,who:principal(who),phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===principal(who)&&['new','proved','read'].includes(s.phase)?s:null}catch{return null}}
export const isSignal=v=>Number.isInteger(v)&&v>0&&v<=15;
export function validAction(shot,physical,tick){
 return !!shot&&principal(shot.who)===shot.who&&shot.arrow===true&&validTick(shot.tick)&&validTick(tick)&&tick>=shot.tick&&tick-shot.tick<=20&&physical?.targetType==='minecraft:target'&&physical?.plateType==='minecraft:light_weighted_pressure_plate'&&isSignal(physical.targetWire)&&isSignal(physical.plate)&&isSignal(physical.plateWire)
}
export function prove(r,shot,physical,tick){return r?.phase==='new'&&r.who===shot?.who&&validAction(shot,physical,tick)?{...r,phase:'proved'}:null}
export function readEvidence(r,g,physical){return r?.phase==='proved'&&g?.phase==='open'&&physical?.gate?.every(x=>x==='minecraft:air')&&physical.evidence==='lanternmap:survey_tag'?{...r,phase:'read'}:null}
export function gateTransition(g,physical,op){
 if(op==='reserve'&&g?.phase==='sealed'&&physical?.gate?.every(x=>x==='lanternmap:metal'))return {...g,phase:'opening'};
 if(op==='confirm'&&g?.phase==='opening'&&physical?.gate?.every(x=>x==='minecraft:air'))return {...g,phase:'open'};
 return null;
}

// A second participant gets proof only from holding the actual weighted plate during a valid shot.
export function helperProof(r,helper,shot,physical,tick){return r?.phase==='new'&&r.who===helper?.who&&helper.onPlate===true&&helper.who!==shot?.who&&validAction(shot,physical,tick)?{...r,phase:'proved'}:null}

export const WATERWORK_WITNESS_KEY='lanternmap:towa.waterwork.witness.v1';
export function waterworkWitness(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&principal(s.who)===s.who&&s.fact==='waterwork-erasure-record'?s:null}catch{return null}}

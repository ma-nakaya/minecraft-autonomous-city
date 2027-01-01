export const PUMP_TIMEOUT=12000;
const water=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
export function pumpRead(raw){
 if(raw===undefined)return {v:1,phase:'ready',at:0};
 try{const r=JSON.parse(raw);return r?.v===1&&['ready','powered','pushed','complete','blocked'].includes(r.phase)&&Number.isSafeInteger(r.at)&&r.at>=0?r:null}catch{return null}
}
// A physical source signal, pressure plate, actual piston and plug must agree.
// Water cannot be inferred from a timer or from the position of a player.
export function pumpPhysical(p){
 if(!p||p.plateType!=='minecraft:stone_pressure_plate'||p.leverType!=='minecraft:lever'||typeof p.leverOn!=='boolean'||typeof p.holder!=='boolean'||p.piston!=='minecraft:piston'||p.facing!==2||p.wires?.length!==2||p.wires.some(x=>!Number.isInteger(x)||x<0||x>15)||!Number.isInteger(p.plate)||p.plate<0||p.plate>15||!['minecraft:stone_bricks','minecraft:redstone_block'].includes(p.relay)||!water(p.source)||!p.sealed)return 'unknown';
 if(p.before==='minecraft:oak_planks'&&p.after==='minecraft:air'&&p.outlet==='minecraft:air')return 'initial';
 if(p.after==='minecraft:oak_planks'&&['minecraft:air','minecraft:piston_arm_collision','minecraft:water','minecraft:flowing_water'].includes(p.before)){
  if((water(p.before)&&water(p.outlet))&&p.relay==='minecraft:stone_bricks')return 'flowing';
  return 'moved';
 }
 return 'unknown'
}
export function pumpAction(r,p,now){
 if(!r||!Number.isSafeInteger(now)||now<0)return 'wait';
 const phase=pumpPhysical(p);if(phase==='unknown')return 'uncertain';
 const pressed=p.holder&&p.leverOn&&p.wires.every(x=>x>0),released=!p.holder&&p.plate===0;
 if(r.phase==='complete')return phase==='flowing'?'complete':'uncertain';
 if(r.phase==='ready')return phase==='initial'&&pressed?'reserve':phase==='initial'?'wait':'uncertain';
 if(r.phase==='blocked')return phase==='initial'&&released&&p.relay==='minecraft:stone_bricks'?'reset':phase==='moved'||phase==='flowing'?'pushed':'wait';
 if(r.phase==='powered'){
  if(phase==='moved'||phase==='flowing')return 'pushed';
  if(released)return p.relay==='minecraft:redstone_block'?'deenergize':'reset';
  if(!pressed)return 'wait';
  if(now-r.at>PUMP_TIMEOUT)return p.relay==='minecraft:redstone_block'?'deenergize':'block';
  return p.relay==='minecraft:stone_bricks'?'energize':'wait'
 }
 if(r.phase==='pushed'){
  if(p.relay==='minecraft:redstone_block'&&released)return 'deenergize';
  return phase==='flowing'&&released?'finish':['moved','flowing'].includes(phase)?'wait':'uncertain'
 }
 return 'wait'
}
export function pumpNext(r,action,now){
 const phase={reserve:'powered',pushed:'pushed',finish:'complete',reset:'ready',block:'blocked'}[action];return r&&phase?{v:1,phase,at:phase==='ready'||phase==='complete'?0:now}:null
}
export function pumpReceipt(raw,who){if(raw===undefined)return {v:1,who,phase:'new'};try{const r=JSON.parse(raw);return r?.v===1&&r.who===who&&['new','pending','done'].includes(r.phase)&&(r.phase!=='pending'||Number.isInteger(r.slot)&&r.slot>=0&&r.slot<100)?r:null}catch{return null}}

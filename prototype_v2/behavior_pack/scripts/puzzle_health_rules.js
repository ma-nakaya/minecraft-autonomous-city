// Read-only diagnostic view. Unknown or unloaded physical evidence is never
// promoted to healthy/complete. A shared world record is not a personal reward.
import {TRAIL_OPS} from './trial_trail.js';
import {TYPES as SL} from './sluice_rules.js';
import {pumpPhysical} from './spring_pump_rules.js';
import {finishProof,latchedProof} from './final_rules.js';
const A='minecraft:air',M='lanternmap:metal',water=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
const type=t=>typeof t==='string'&&t.length>0,types=v=>Array.isArray(v)&&v.length>0&&v.every(type),all=(v,t)=>types(v)&&v.every(x=>x===t);
const entry=(id,state,phase,detail,action)=>({id,state,phase:phase??null,detail,action});
const missing=(id,phase)=>entry(id,'unobserved',phase,'実ブロックの状態を確認できない','現地を読み込んで再確認');
const corrupt=(id,phase)=>entry(id,'blocked',phase,'保存記録の不整合','記録を保持して管理者が調査');
const conflict=(id,phase,detail)=>entry(id,'blocked',phase,detail,'実物の状態を確認して復旧');
const install=(id,v)=>v==='corrupt'||v?.phase==='corrupt'?corrupt(id,'install'):!v||v.phase==='absent'?entry(id,'not_installed',null,'未施工','施工・依存地域を確認'):v.phase!=='complete'?entry(id,'installing',v.phase,'施工途中','施工を再開して照合'):null;
export function trialHealth(v){const id='three_steles';if(!v)return missing(id);if(!v.fixture||v.trail?.corrupt||v.cleared===null)return corrupt(id,'ledger');
 if(!v.trail||v.trail.cursor!==TRAIL_OPS.length)return entry(id,'installing','trail','石碑の配置途中','現地に入り施工を確認');
 if(!Array.isArray(v.physical)||v.physical.length!==TRAIL_OPS.length||!v.physical.every(r=>type(r.type)))return missing(id,'trail');
 for(let i=0;i<TRAIL_OPS.length;i++){const o=TRAIL_OPS[i],r=v.physical[i];if(r.id!==o.m.id||!(o.after===A?[A,'minecraft:cave_air'].includes(r.type):r.type===o.after||r.id==='lens'&&r.type==='lanternmap:trial_lens_lit'||r.id==='vane'&&['lanternmap:trial_vane_south','lanternmap:trial_vane_east'].includes(r.type)))return conflict(id,'trail','碑の実ブロックが予定と一致しない')}
 if(['conflict','uncertain'].includes(v.seal)||['guardian_identity_unverified','guardian_identity_conflict'].includes(v.manifestHealth))return conflict(id,v.encounter?.phase,'祠の門または守り手の同一性を確認できない');
 if(v.encounter)return entry(id,'active',v.encounter.phase,'試練の世代が進行中','参加者の復帰・退避を待つ');
 return entry(id,'ready','trail','三つの碑を確認済み','現地の石碑から挑戦');
}
export function sluiceHealth(v,m){const id='waterworks';if(!v)return missing(id);const i=install(id,v);if(i)return i;if(!m)return missing(id);if(!m.state)return corrupt(id,'mechanism');
 const p=m.state.stage;
 if(!types(m.rails)||!types(m.plates)||!Array.isArray(m.doors)||!m.doors.every(types)||!types(m.indicators)||!type(m.valve))return missing(id,p);
 if(m.walls===null||m.walls===undefined)return missing(id,p);
 if(m.state.pending||String(m.health).startsWith('waiting_'))return entry(id,'active',p,'盤・扉の操作または占有待ち','装置から離れるか復旧盤を利用');
 if(m.rails.filter(t=>t===SL.weight).length!==1||m.rails[m.state.crate]!==SL.weight||!m.rails.every((t,i)=>i===m.state.crate?t===SL.weight:t===A)||!m.plates.every(t=>[SL.off,SL.on].includes(t))||!m.walls)return conflict(id,p,'重り・盤・水槽の実配置が保存記録と異なる');
 const first=p==='locked'?SL.door:A,second=p==='flowing'?A:SL.door;
 if(!all(m.doors[0],first)||!all(m.doors[1],second)||m.indicators[0]!== (p==='locked'?SL.indicator:SL.indicatorOn)||m.indicators[1]!== (p==='flowing'?SL.indicatorOn:SL.indicator)||m.valve!==(p==='flowing'?SL.valveOn:SL.valve)||m.water!==(p==='flowing'?m.tank:0))return conflict(id,p,'扉・弁・水槽が保存状態と異なる');
 return entry(id,p==='flowing'?'complete':'ready',p,'重り・扉・弁・水槽を確認済み','二つの荷重盤を同時に押すか復旧盤');
}
export function cisternHealth(v){const id='reed_cistern';if(!v)return missing(id);const i=install(id,v.install);if(i)return i;if(!v.state)return corrupt(id,'state');const p=v.state.phase;
 if(p==='blocked')return entry(id,'blocked',p,'水が届かない等の理由で停止','現地の弁から復旧する');
 if(!type(v.dam)||!type(v.target)||!types(v.gate)||!Array.isArray(v.signals)||v.signals.length!==2||v.signals.some(x=>!x))return missing(id,p);
 if(v.leak)return conflict(id,p,'水路の外に水がある');
 if(p==='opening'||p==='armed'||p==='resetting')return entry(id,'active',p,'水門の操作・復旧を確認中','期限後に弁から再挑戦');
 if(p==='open'&&(!water(v.target)||!all(v.gate,A)||!(v.dam===A||water(v.dam))))return conflict(id,p,'開通記録と水・門が一致しない');
 if(p==='idle'&&(!all(v.gate,M)||v.dam!==M))return conflict(id,p,'閉じた水門の実配置が異なる');
 return entry(id,p==='open'?'complete':'ready',p,'実水流と扉を照合','現地の水を入れるバルブと水を出すバルブ');
}
export function pumpHealth(v){const id='spring_pump';if(!v)return missing(id);const i=install(id,v.install);if(i)return i;if(!v.state)return corrupt(id,'state');const p=v.state.phase;
 if(p==='blocked')return entry(id,'blocked',p,'送水機の操作が止まった','足場から離れ、実物の状態を確認');
 const q=v.physical;if(!q||!type(q.plateType)||!type(q.leverType)||!type(q.piston)||!type(q.relay)||!type(q.outlet)||!Array.isArray(q.wires)||q.wires.some(x=>x===null||x===undefined))return missing(id,p);
 const physical=pumpPhysical(q);if(physical==='unknown')return conflict(id,p,'ピストン・配線・水路を確認できない');
 if(p==='complete'&&physical!=='flowing'||p==='ready'&&physical!=='initial')return conflict(id,p,'送水記録と実水流・栓が一致しない');
 return entry(id,p==='complete'?'complete':p==='ready'?'ready':'active',p,'実ピストンと水路を照合','感圧板とレバーを現地で操作');
}
export function relayHealth(v){const id='hollow_relay';if(!v)return missing(id);if(!v.ready)return entry(id,'not_installed',null,'未施工','依存地域を確認');if(!v.gate)return corrupt(id,'gate');
 const p=v.gate.phase,q=v.physical;if(!q||!type(q.target)||!type(q.plateType)||!types(q.gate)||!type(q.targetLamp)||!type(q.plateLamp))return missing(id,p);
 if(q.target!=='minecraft:target'||q.plateType!=='minecraft:stone_pressure_plate'||!Number.isInteger(q.wire)||!Number.isInteger(q.plateWire))return conflict(id,p,'研究室の実的・感圧板・配線を確認できない');
 if(p==='open'&&!all(q.gate,A)||p==='closed'&&!all(q.gate,M))return conflict(id,p,'研究室の実扉と保存段階が異なる');
 return entry(id,p==='open'?'complete':p==='pending'?'active':'ready',p,'的・感圧板・扉を照合','現地の的と感圧板');
}
export function finaleHealth(v){const id='final_engine';if(!v)return missing(id);if(!v.ready)return entry(id,'not_installed',null,'未施工','依存地域を確認');if(!v.state||!v.gate)return corrupt(id,'state');const p=v.state.phase,q=v.physical;if(!q||!types(q.gate)||!types(q.battleGate)||!q.engine||!type(q.engine.engineRelay)||!type(q.engine.engineLamp)||!types(q.engine.exitTypes))return missing(id,p);
 if(!Array.isArray(q.signals)||q.signals.length!==5||!q.signals.every(s=>type(s.target)&&type(s.lamp)&&type(s.relay)&&Number.isInteger(s.wire))||!q.plate||!type(q.plate.plate)||!Number.isInteger(q.plate.plateWire))return missing(id,p);
 if(!q.signals.every(s=>s.target==='minecraft:target'&&s.wire>=0&&s.wire<=15&&['minecraft:redstone_lamp','minecraft:lit_redstone_lamp'].includes(s.lamp)&&['lanternmap:stone','minecraft:redstone_block'].includes(s.relay))||q.plate.plate!=='minecraft:stone_pressure_plate')return conflict(id,p,'最終装置の的・配線・感圧板が予定と異なる');
 if(v.gate.phase==='closed'&&!all(q.gate,M)||v.gate.phase==='open'&&(!all(q.gate,A)||!q.signals.filter(s=>['north','south'].includes(s.k)).every(latchedProof)))return conflict(id,p,'入口の実扉・点灯と保存記録が異なる');
 if(p==='ready'&&(!all(q.battleGate,A)||q.engine.engineRelay!=='minecraft:redstone_block'||q.engine.engineLamp!=='minecraft:lit_redstone_lamp'||!all(q.engine.exitTypes,M)))return conflict(id,p,'戦闘前の装置または扉が予定と異なる');
 if(p==='active'&&!all(q.battleGate,M))return conflict(id,p,'戦闘中の封鎖が確認できない');
 if(p==='finished'&&!finishProof({nativeDeath:v.state.death,verifiedIdentity:v.state.death,health:0,...q.engine}))return conflict(id,p,'最終装置の消灯・出口が保存記録と異なる');
 return entry(id,p==='finished'?'complete':p==='ready'?'ready':'active',p,'実扉と装置を照合','現地の的・戦闘・記念札');
}
export function guideHealth(v){const id='waterworks_guide';if(!v)return missing(id);if(!v.ready)return entry(id,'not_installed',null,'水路工房未施工','地域施工を確認');if(!v.state)return corrupt(id,'sign');const p=v.state.phase;
 if(v.decision==='unobserved')return missing(id,p);if(v.decision==='conflict'||v.decision==='corrupt')return conflict(id,p,'看板または支持壁の実物を確認できない');
 if(p==='done'&&v.verified)return entry(id,'complete',p,'実文字・向き・ろう引きを確認','現地の看板を参照');
 return entry(id,p==='pending'?'active':'not_installed',p,'案内看板の設置途中または未施工','管理者が設置・読戻し');
}
export function puzzleHealthReport(f={},now){const read=k=>{try{return typeof f[k]==='function'?f[k]():null}catch{return null}};const rows=[trialHealth(read('trial')),sluiceHealth(read('sluice'),read('sluiceMech')),cisternHealth(read('cistern')),pumpHealth(read('pump')),relayHealth(read('relay')),finaleHealth(read('finale')),guideHealth(read('guide'))];return {v:1,checkedAt:now,rows,blocked:rows.filter(r=>r.state==='blocked').map(r=>r.id),unobserved:rows.filter(r=>r.state==='unobserved').map(r=>r.id)}}

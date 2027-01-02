import {principal} from './exploration_rules.js';
export const FINAL_PHASES=['new','entry','challenge','finished','memorial'];
const events={'new':'entry','entry':'challenge','challenge':'finished','finished':'memorial'};
export const finalKey=n=>principal(n)?'lanternmap:final.story.v1.'+encodeURIComponent(principal(n)):null;
export function finalRead(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new',generation:0,participated:false};try{const s=JSON.parse(raw);return s.v===1&&s.who===who&&FINAL_PHASES.includes(s.phase)&&Number.isSafeInteger(s.generation)&&s.generation>=0&&typeof s.participated==='boolean'&&(FINAL_PHASES.indexOf(s.phase)<2?s.generation===0:s.generation>0)&&(!s.participated||['finished','memorial'].includes(s.phase))?s:null}catch{return null}}
export function finalAdvance(s,event,physical,gen=0,participated=false){if(!s||physical!==true||events[s.phase]!==event)return null;if(event==='entry')return {...s,phase:event};if(event==='challenge'&&Number.isSafeInteger(gen)&&gen>0)return {...s,phase:event,generation:gen};if(event==='finished'&&gen===s.generation)return {...s,phase:event,participated:participated===true};if(event==='memorial'&&gen===s.generation)return {...s,phase:event};return null}
export function shotProof(s){return s?.eligible===true&&s?.nativeArrow===true&&s?.target==='minecraft:target'&&Number.isInteger(s.wire)&&s.wire>=7&&s.wire<=15&&s?.lamp==='minecraft:lit_redstone_lamp'}
export function latchedProof(s){return s?.relay==='minecraft:redstone_block'&&s?.lamp==='minecraft:lit_redstone_lamp'}
export function entryProof({north,south,plate,plateWire,plateRelay,plateLamp,holder}){return latchedProof(north)&&latchedProof(south)&&plate==='minecraft:stone_pressure_plate'&&Number.isInteger(plateWire)&&plateWire>=1&&plateWire<=15&&plateRelay==='minecraft:redstone_block'&&plateLamp==='minecraft:lit_redstone_lamp'&&holder===true}
export const MAX_HP=96;
export function phaseForHP(hp){if(!Number.isFinite(hp)||hp<=0||hp>MAX_HP)return null;return hp>64?0:hp>32?1:2}
export function shieldWindow({hp,latched,now,until,phase}){const p=phaseForHP(hp);return p!==null&&p===phase&&latched===true&&Number.isFinite(now)&&Number.isFinite(until)&&now<=until}
// Bedrock's before entityHurt event exposes the projected health after this
// particular native damage, even when the event is subsequently cancelled.
// Reconstruct the pre-hit value for phase selection, including lethal hits.
export function preHurtHealth(projected,amount){if(!Number.isFinite(projected)||!Number.isFinite(amount)||amount<=0)return null;const before=projected+amount;if(!Number.isFinite(before)||before<=0)return null;return Math.min(MAX_HP,before)}
export function damageAllowance(hp,amount,shieldOpen){if(!shieldOpen||!Number.isFinite(hp)||!Number.isFinite(amount)||amount<=0||hp<=0)return 0;const phase=phaseForHP(hp);if(phase===null)return 0;const floor=phase===0?64:phase===1?32:0;return Math.max(0,Math.min(amount,hp-floor))}
export function finishProof({nativeDeath,verifiedIdentity,health,engineRelay,engineLamp,exitTypes}){return nativeDeath===true&&verifiedIdentity===true&&health===0&&engineRelay==='lanternmap:metal'&&engineLamp==='minecraft:redstone_lamp'&&Array.isArray(exitTypes)&&exitTypes.length===9&&exitTypes.every(x=>x==='minecraft:air')}
export function completionMode({eligible,contributed,witnessed,physical}){if(eligible!==true||physical!==true)return null;return contributed===true?'battle':witnessed===true?'aftermath':null}
export function pulseHit({distance,covered,equipped}){if(covered===true||!Number.isFinite(distance)||distance>12||distance<0)return 0;const base=8;return equipped==='lanternmap:roadguard_coat'?Math.ceil(base*.55):base}

// The gate must not strand a physically present, bound companion outside the room.
// A player can recall it or wait for it to cross; the existing reservation timeout
// remains a recovery path instead of starting battle with the companion trapped.
export function finalEntranceDecision({elapsed,companionOutside,entranceDone}){
 if(!Number.isFinite(elapsed)||elapsed<0||typeof companionOutside!=='boolean'||typeof entranceDone!=='boolean')return 'wait';
 if(elapsed>15000)return 'retire';
 if(!entranceDone||elapsed<=2200||companionOutside)return 'wait';
 return 'start';
}

// A real HP phase change has a distinct shield-raising animation and repositioning
// opportunity. Initial entrance already has its own animation; no repeated grace
// while HP stays in the same phase. Damage and phase thresholds are unchanged.
export function phaseShiftTicks(previous,next){return Number.isInteger(previous)&&previous>=0&&next===previous+1&&next<=2?110:0}
export function finalRecoveryTicks(phase,wasPulse){if(!Number.isInteger(phase)||phase<0||phase>2)return null;return wasPulse===true?52:[38,32,26][phase]}

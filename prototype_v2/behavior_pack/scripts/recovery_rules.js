import {principal} from './exploration_rules.js';
const phases=['new','heard','trained','ready'];
export const RECOVERY_COAT='lanternmap:roadguard_coat';
export function recoveryKey(name){const who=principal(name);return who?'lanternmap:recovery.story.v1.'+encodeURIComponent(who):null}
export function recoveryRead(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new',gear:false};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&phases.includes(s.phase)&&typeof s.gear==='boolean'&&(s.phase!=='new'||!s.gear)?s:null}catch{return null}}
export function recoveryAdvance(s,op,proof){if(!s||proof!==true)return null;if(op==='gear'&&s.phase!=='new')return {...s,gear:true};if(op==='heard'&&s.phase==='new')return {...s,phase:'heard'};if(op==='trained'&&s.phase==='heard')return {...s,phase:'trained'};if(op==='ready'&&s.phase==='trained')return {...s,phase:'ready'};return null}
// Coat is an actual equipped native chest item; the ward pulse checks it
// at impact. The optional gear record never substitutes for equipment.
export function pulseDamage(base,equipped){return Number.isFinite(base)&&base>0?equipped===RECOVERY_COAT?Math.max(1,Math.ceil(base*.55)):base:0}
export function canTrainingCredit({hostileDefeated,playerContribution,companionContribution,near,phase}){return hostileDefeated===true&&near===true&&phase==='heard'&&(playerContribution===true||companionContribution===true)}

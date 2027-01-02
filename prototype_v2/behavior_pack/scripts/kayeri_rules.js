import {principal} from './exploration_rules.js';
const phases=['new','diary','rita','ledger','ao','depot'];
export function kayeriKey(name){const who=principal(name);return who?'lanternmap:kayeri.story.v1.'+encodeURIComponent(who):null}
export function kayeriRead(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new',shot:false};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&phases.includes(s.phase)&&typeof s.shot==='boolean'&&(!s.shot||['ao','depot'].includes(s.phase))?s:null}catch{return null}}
export function kayeriAdvance(s,op,proof){if(!s||proof!==true)return null;if(op==='shot'&&s.phase==='ao')return {...s,shot:true};const i=phases.indexOf(s.phase);if(op==='depot'&&!s.shot)return null;return phases[i+1]===op?{...s,phase:op}:null}
export const kayeriShot=(wire,hit,eligible)=>Number.isInteger(wire)&&wire>=7&&wire<=15&&hit===true&&eligible===true;
export function gateRead(raw){if(raw===undefined)return {v:1,phase:'closed'};try{const s=JSON.parse(raw);return s?.v===1&&['closed','pending','open'].includes(s.phase)?s:null}catch{return null}}
export function gateAction(s,types,signal){if(!s||types.length!==6||types.some(t=>!['minecraft:air','lanternmap:metal'].includes(t)))return null;if(s.phase==='closed')return signal&&types.every(t=>t==='lanternmap:metal')?'reserve':null;if(s.phase==='pending')return types.every(t=>t==='minecraft:air')?'confirm':'open';return types.every(t=>t==='minecraft:air')?'done':null}

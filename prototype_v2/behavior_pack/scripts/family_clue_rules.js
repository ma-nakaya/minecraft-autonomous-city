import {seenKey} from './erasure_scene_rules.js';
export const CLUE_ITEM='lanternmap:erased_trace',OWNER='lanternmap:trace.owner',REPORT='lanternmap:family.trace.reported.v1';
export const clueKey=n=>seenKey(n)?.replace('erasure.scene.player','family.trace.player')??null;
export function clueRead(raw,name){const k=clueKey(name);if(!k)return null;const who=name.trim().normalize('NFC').toLowerCase();if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['collected','reported'].includes(s.phase)?s:null}catch{return null}}
export function clueNext(s,op,valid){if(!s||!valid)return null;if(s.phase==='new'&&op==='collect')return {...s,phase:'collected'};if(s.phase==='collected'&&op==='report')return {...s,phase:'reported'};return null}
export const ownedClue=(item,who)=>!!item&&item.typeId===CLUE_ITEM&&item.amount===1&&item.keepOnDeath===true&&item.lockMode==='inventory'&&item.getDynamicProperty(OWNER)===who;

export const familyFact=w=>w.getDynamicProperty(REPORT)===true?{id:'story2-nagi-trace',site:'home',text:'旅人が谷の装置で名前が消えた札の写しを、現物としてナギ本人に見せた。ナギは残る印を父が荷物に付けていた印だと認識した。父の行方、札の持ち主、装置を使った者の正体や目的は未確認。作業小屋の奥の仕事の記録を探してほしいと頼んだ。'}:null;

import {ARCHIVE_PLAN as P,ARCHIVE_SHA as SHA} from './northwood_archive_plan.js';
export const AIR='minecraft:air',METAL='lanternmap:metal',DARK='lanternmap:north_lens_dark',LIT='lanternmap:north_lens_lit',OFF='lanternmap:north_plate_off',ON='lanternmap:north_plate_on';
export function installRecord(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.digest===SHA&&['installing','complete'].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=P.edits.length&&(s.phase!=='complete'||s.cursor===P.edits.length)?s:undefined}catch{return undefined}}
export const initialInstall=()=>({v:1,digest:SHA,phase:'installing',cursor:0});
export function expectedEdit(s,i){const q=P.edits[i];return !s?[q[3]]:i<s.cursor?[q[4]]:i===s.cursor?[q[3],q[4]]:[q[3]]}
export function gateRecord(raw){if(raw===undefined)return {v:1,phase:'locked'};try{const s=JSON.parse(raw);return s?.v===1&&['locked','opening','open'].includes(s.phase)?s:null}catch{return null}}
export function gatePhysical(s,gate,lens){if(!s||gate.length!==P.gate.length)return false;if(s.phase==='locked')return gate.every(x=>x===METAL)&&lens===DARK;if(s.phase==='open')return gate.every(x=>x===AIR)&&lens===LIT;return gate.every(x=>x===METAL||x===AIR)&&[DARK,LIT].includes(lens)}
export function gateRequest(s,gate,lens,pressed,held,power){return s?.phase==='locked'&&pressed&&Number.isFinite(power)&&power>0&&held==='lanternmap:scent_lantern'&&gatePhysical(s,gate,lens)?{v:1,phase:'opening'}:null}
export function platePressed(p,positions){return positions.some(q=>Math.abs(q.x-p.x-.5)<.58&&Math.abs(q.z-p.z-.5)<.58&&Math.abs(q.y-p.y-1)<.45)}
export const chart='lanternmap:northwood_chart';
export function chartRecord(raw,who){if(typeof who!=='string'||!who)return null;if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['new','pending','done'].includes(s.phase)&&(s.phase!=='pending'||Number.isInteger(s.slot)&&s.slot>=0&&s.slot<100)?s:null}catch{return null}}
export function currentArchivePower(direct,signal,tick){
 if(Number.isFinite(direct))return direct;
 if(!Number.isSafeInteger(tick)||!signal||!Number.isSafeInteger(signal.tick)||signal.tick>tick||tick-signal.tick>12||!Number.isFinite(signal.level))return null;
 return signal.level;
}
export function archiveHintCode({phase,pressed,platePower,power,held,hasLamp}){
 if(phase==='open')return 'open';
 if(phase==='opening')return 'opening';
 if(phase!=='locked')return 'uncertain';
 if(held!=='lanternmap:scent_lantern'){
  if(hasLamp===true)return 'equip';
  if(hasLamp===false)return 'craft';
  return 'unknownInventory';
 }
 if(!pressed||!(platePower>0))return 'plate';
 if(!(power>0))return 'signal';
 return 'ready';
}
export const archiveHintText=Object.freeze({
 open:'灯がともった。開いた門の奥でルート地図をタップしよう。',
 opening:'門が開いている途中だよ。少し待とう。',
 uncertain:'装置の状態を確認できないよ。',
 equip:'持ち物にある「香りランプ」を手に持って、レンズをタップしよう。',
 craft:'香りランプを作ろう。作業台でスズ草の花2＋ミズカゲ草のせんい2＋木の樹液1。またはカスミ花のはなびら1＋コハク草の根1。',
 unknownInventory:'香りランプを手に持っているか確認しよう。',
 plate:'レンズの南にある重さ板を押そう。ひとりなら召喚獣を出し、重さ板をタップして待ってもらおう。',
 signal:'重さ板は押されている。灯に電気が届くまで少し待とう。届かなければ板から降り、もう一度乗ろう。',
 ready:'重さ板を押したまま、香りランプでこのレンズをタップしよう。'
});

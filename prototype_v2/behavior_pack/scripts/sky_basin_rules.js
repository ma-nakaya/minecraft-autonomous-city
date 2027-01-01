import {BASIN_PLAN as P,BASIN_SHA as SHA} from './sky_basin_plan.js';
export function basinRecord(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.digest===SHA&&['installing','complete'].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=P.edits.length&&(s.phase!=='complete'||s.cursor===P.edits.length)?s:undefined}catch{return undefined}}
export const initialBasin=()=>({v:1,digest:SHA,phase:'installing',cursor:0});
export const wet=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
export function canEdit(s,i,t){const q=P.edits[i];if(!s)return t===q[3];if(i<s.cursor)return t===q[4];if(i===s.cursor)return t===q[3]||t===q[4]||(q[4]==='minecraft:water'&&wet(t));return t===q[3]||(q[4]==='minecraft:water'&&s.cursor>=P.edits.length-P.water.length&&wet(t))}
export function basinDiscovery(raw,who){if(raw===undefined)return {v:1,who,found:false};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&typeof s.found==='boolean'?s:null}catch{return null}}

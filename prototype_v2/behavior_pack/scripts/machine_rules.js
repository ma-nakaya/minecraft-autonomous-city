// Physical machine definitions, pure transition functions. Coordinates verified on generated map.
const pos=(x,y,z)=>({x,y,z});
export const MACHINES=[
 {id:'cargo',title:'旧荷運び機',control:'cargo_console',part:'cargo_trolley',controlPos:pos(3.5,71,-21.5),ends:[pos(6.5,72,-21),pos(19.5,72,-21)],duration:120,evidence:[{p:pos(6,71,-22),type:'lanternmap:metal'},{p:pos(19,71,-20),type:'lanternmap:metal'}],hint:'作動後、荷台の運行板を調べた。',discovery:'旧荷運び設備の運行記録: 橋を使えない日は南の尾根道で荷を向こう岸へ運んだ。線路のそばにある保守区画にも記録が残っているかもしれない。'},
 {id:'pump',title:'灯油汲上げ機',control:'oil_pump',part:'oil_piston',controlPos:pos(89.5,71,-17.5),ends:[pos(89.5,72,-17.5),pos(89.5,73.5,-17.5)],duration:70,evidence:[{p:pos(91,71,-17),type:'lanternmap:stone'}],hint:'ピストンが伸びて、槽の保守札を調べた。',discovery:'灯油汲上げ機の保守札: ここは旧集落の灯台用の油を汲む設備だった。管が向く先の灯塔は、谷を渡る人の目印として保守されていた。'}
];
export const initialMachine=()=>({version:1,endpoint:0,to:null,cycle:0});
import {validOperator} from "./civic_rules.js";
const validPause=p=>p===undefined||p&&["occupied","changed","missing"].includes(p.reason)&&Number.isSafeInteger(p.at)&&p.at>=0;
const validInstall=i=>i===undefined||["control_pending","part_unattempted","part_pending"].includes(i);
export function validMachine(s){return s?.version===1&&[0,1].includes(s.endpoint)&&(s.to===null||[0,1].includes(s.to)&&s.to!==s.endpoint)&&Number.isSafeInteger(s.cycle)&&s.cycle>=0&&validPause(s.pause)&&validInstall(s.installing)&&(s.interruptedResident===undefined||validOperator(s.interruptedResident)&&s.interruptedResident!==null)&&(s.pause===undefined||s.to!==null&&(!s.operator))&&(s.operator===undefined||validOperator(s.operator))&&(s.residentDue===undefined||Number.isSafeInteger(s.residentDue)&&s.residentDue>=0)&&(s.lastResident===undefined||validOperator(s.lastResident)&&s.lastResident!==null&&Number.isSafeInteger(s.lastResident.cycle)&&s.lastResident.cycle>0&&s.lastResident.cycle<=s.cycle&&[0,1].includes(s.lastResident.endpoint));}
export function startMachine(s){if(!validMachine(s)||s.to!==null||s.installing!==undefined)return null;return {...s,to:1-s.endpoint};}
export function finishMachine(s){if(!validMachine(s)||s.to===null||s.pause||s.installing!==undefined)return null;return {...s,endpoint:s.to,to:null,cycle:s.cycle+1};}
export function interpolate(def,s,progress){const a=def.ends[s.endpoint],b=def.ends[s.to??s.endpoint],t=Math.max(0,Math.min(1,progress));return pos(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);}
const air=t=>['minecraft:air','minecraft:cave_air','minecraft:void_air'].includes(t);
export function siteCheck(def,typeAt){for(const v of def.evidence){const t=typeAt(v.p);if(!t)return "unloaded";if(t!==v.type)return "changed"}
 const c=def.controlPos;for(let y=0;y<2;y++){const t=typeAt({...c,y:c.y+y});if(!t)return "unloaded";if(!air(t))return "changed"}
 const floor=typeAt({...c,y:c.y-1});if(!floor)return "unloaded";if(air(floor)||/water|lava/.test(floor))return "changed";
 // Platform and shaft volume remain entirely free before movement. Check endpoints and the swept volume.
 for(let i=0;i<=40;i++){const t=i/40,a=def.ends[0],b=def.ends[1],p=pos(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);for(let dy=0;dy<2;dy++){const t=typeAt({...p,y:p.y+dy});if(!t)return "unloaded";if(!air(t))return "changed"}}
 return "ready";
}

export const siteValid=(def,typeAt)=>siteCheck(def,typeAt)==="ready";
export function pauseMachine(s,tick,reason="occupied"){if(!validMachine(s)||s.to===null||s.pause||!Number.isSafeInteger(tick)||tick<0)return null;if(!["occupied","changed","missing"].includes(reason))return null;return {...s,pause:{reason,at:tick},operator:null,...(s.operator?{interruptedResident:s.operator}:{})}}
export function resumeMachine(s){if(!validMachine(s)||!s.pause)return null;const {pause,...next}=s;return {...next,operator:null}}
// Authored maintenance records become discoveries only after a physically verified completed cycle.
export function machineDiscovery(def,s){return validMachine(s)&&s.cycle>0?{id:"machine-discovery-"+def.id,site:def.id,kind:"machine_record",text:def.discovery}:null;}

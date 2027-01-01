export const STATION_PLAYER='lanternmap:opening.station.player.v1.';
export function stationPrincipal(name){return typeof name==='string'&&name.trim()&&name.length<=80?name.normalize('NFC').toLowerCase():null}
export const stationKey=name=>stationPrincipal(name)?STATION_PLAYER+encodeURIComponent(stationPrincipal(name)):null;
export function stationRead(raw,name){const who=stationPrincipal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['found','reported'].includes(s.phase)?s:null}catch{return null}}
export function stationNext(s,operation,evidence){if(!s||!evidence)return null;if(operation==='inspect'&&s.phase==='new')return {...s,phase:'found'};if(operation==='report'&&s.phase==='found')return {...s,phase:'reported'};return null}
export function liveLamp(signal){return signal?.on===true&&Number.isInteger(signal.power)&&signal.power>0&&signal.power<=15&&signal.lamp==='minecraft:lit_redstone_lamp'}
export function stationGoal(state,signal){if(!state||state.phase==='reported')return null;if(state.phase==='found')return 'report';if(!signal)return null;return liveLamp(signal)?'inspect':'light'}

// Called only after the story service re-read the nearby awake resident.
export const stationReported=world=>world.getDynamicProperty('lanternmap:opening.station.first_report.v1')===true;
export function stationReport(world,name,verifiedNagi){
 const k=stationKey(name),old=k?stationRead(world.getDynamicProperty(k),name):null;
 if(!old||!verifiedNagi)return false;
 const key='lanternmap:opening.station.first_report.v1',existing=world.getDynamicProperty(key);
 if(existing!==undefined&&existing!==true)return false;
 if(old.phase==='reported'){if(existing===true)return false;world.setDynamicProperty(key,true);return world.getDynamicProperty(key)===true}
 const next=stationNext(old,'report',verifiedNagi);if(!next)return false;const raw=JSON.stringify(next);world.setDynamicProperty(k,raw);if(world.getDynamicProperty(k)!==raw)return false;
 if(existing===undefined)world.setDynamicProperty(key,true);
 return world.getDynamicProperty(key)===true;
}

import {principal} from './exploration_rules.js';
const steps=['new','relay','confrontation','loss','escape'];
export const hollowKey=name=>principal(name)?'lanternmap:hollow.story.v1.'+encodeURIComponent(principal(name)):null;
export function hollowRead(raw,name){const who=principal(name);if(!who)return null;if(raw===undefined)return {v:1,who,phase:'new',generation:0};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&steps.includes(s.phase)&&Number.isSafeInteger(s.generation)&&s.generation>=0&&(steps.indexOf(s.phase)<2?s.generation===0:s.generation>0)?s:null}catch{return null}}
export function hollowAdvance(s,event,proof,gen=0){
 if(!s||proof!==true)return null;
 if(s.phase==='new'&&event==='relay')return {...s,phase:'relay'};
 if(s.phase==='relay'&&event==='confrontation'&&Number.isSafeInteger(gen)&&gen>0)return {...s,phase:'confrontation',generation:gen};
 if(s.phase==='confrontation'&&event==='rebind'&&Number.isSafeInteger(gen)&&gen>s.generation)return {...s,generation:gen};
 if(['relay','confrontation'].includes(s.phase)&&event==='aftermath'&&Number.isSafeInteger(gen)&&gen>0&&gen>=s.generation)return {...s,phase:'loss',generation:gen};
 if(s.phase==='confrontation'&&s.generation===gen&&event==='loss')return {...s,phase:'loss'};
 if(s.phase==='loss'&&s.generation===gen&&event==='escape')return {...s,phase:'escape'};
 return null;
}
// Native target signal + actual named shot + physical body on the plate and actual power.
export function relayProof({target,wire,plate,plateType,plateWire,plateRelay,targetLamp,plateLamp,holder,shot,eligible}){return target==='minecraft:target'&&Number.isInteger(wire)&&wire>=7&&wire<=15&&plateType==='minecraft:stone_pressure_plate'&&Number.isInteger(plate)&&plate>=0&&plate<=15&&Number.isInteger(plateWire)&&plateWire>0&&plateWire<=15&&(plate>0||plateRelay==='minecraft:redstone_block')&&targetLamp==='minecraft:lit_redstone_lamp'&&plateLamp==='minecraft:lit_redstone_lamp'&&holder===true&&shot===true&&eligible===true}
export function encounterRead(raw){if(raw===undefined)return {v:1,gen:0,phase:'ready',at:0,members:[],proof:[],hits:0};try{const s=JSON.parse(raw);if(s?.v!==1||!Number.isSafeInteger(s.gen)||s.gen<0||!Number.isSafeInteger(s.at)||s.at<0||!['ready','reserved','active','awakening','disaster','escape','retire'].includes(s.phase)||!Number.isSafeInteger(s.hits)||s.hits<0||!Array.isArray(s.members)||!Array.isArray(s.proof)||new Set(s.members).size!==s.members.length||s.members.some(w=>principal(w)!==w)||s.proof.some(w=>!s.members.includes(w)))return null;return s}catch{return null}}
// The encounter is not a fake defeat flag: device activation requires physical
// native transformation, captive identity and participant witness. A player
// who never entered or fought cannot receive this proof.
export function witnessLoss(s,who,{devicePowered,captiveChanged,seen,inArena}){
 if(!['disaster','escape'].includes(s?.phase)||!s.members.includes(who)||!devicePowered||!captiveChanged||!seen||!inArena)return null;
 return s.proof.includes(who)?s:{...s,proof:[...s.proof,who]};
}

// Exact designated physical room controls only, not arbitrary pressure plates.
export function relayControl(block,objects){if(!block?.location||!objects)return null;const match=a=>a?.length===3&&a[0]===block.location.x&&a[1]===block.location.y&&a[2]===block.location.z;return match(objects.relay_clue)&&block.typeId==='lanternmap:survey_tag'?'clue':(match(objects.hold_plate)&&block.typeId==='minecraft:stone_pressure_plate'||match(objects.plate_lamp)&&['minecraft:redstone_lamp','minecraft:lit_redstone_lamp'].includes(block.typeId)||match(objects.cargo_789_123)&&block.typeId==='lanternmap:home_cargo_shelf')?'plate':null}

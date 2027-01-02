import {validHintLevels} from './trial_hint_rules.js';
import {SUMMON_ENTITY_TYPES as types} from './summon_catalog.js';
import {matchesManifest} from './summon_manifestation.js';
// Exact identities and bounded persistent rules; no Minecraft module imports.
import {SHRINE_FLOOR,shrineArena,shrineGuardianArea,shrineFloorType} from "./shrine_plan.js";
import {getActiveSummon} from "./summon_ledger.js";
import {typeAt,canSee,bodyClear} from "./navigation.js";
export const TRIAL_KEY="lanternmap:trial.crossroads.v1",PERSONAL="lanternmap:trial.personal.v1",GUARDIAN="lanternmap:trial_guardian";
export {MARKS,LEGACY_MARKS} from "./trial_trail.js";
export const SEQUENCE=["root","light","wind"],SPAWN={x:18.5,y:71,z:21.5};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const principal=p=>p.name.normalize("NFC").toLowerCase();
export const inside=p=>p.x>=6.7&&p.x<=22.3&&p.z>=19.05&&p.z<=23.85&&p.y>=70.7&&p.y<=73.3;
export const trialPlayerArea=(p,arena=undefined)=>arena==="shrine"?shrineArena(p):p&&p.x>=4&&p.x<=27&&p.z>=16&&p.z<=29&&p.y>=70.5&&p.y<=74;
export const TRIAL_PLAYER_REACH=4.2,TRIAL_SUMMON_REACH=2.4;
export const playable=p=>{try{return p.typeId==="minecraft:player"&&["survival","adventure"].includes(String(p.getGameMode()).toLowerCase())&&["minecraft:overworld","overworld"].includes(p.dimension.id)&&(p.getComponent?.("minecraft:health")?.currentValue??20)>0}catch{return false}};
const integer=x=>Number.isSafeInteger(x)&&x>=0,validName=x=>typeof x==="string"&&x.length>0&&x.length<=128&&x===x.normalize("NFC").toLowerCase()&&!/[\u0000-\u001f]/.test(x),cid=x=>/^s[1-9]\d*$/.test(x);
export const initial=()=>({v:1,gen:0,encounter:null,cleared:[]});
export function valid(s){
 if(!s||s.v!==1||!integer(s.gen)||!Array.isArray(s.cleared)||s.cleared.length>48||new Set(s.cleared.map(x=>x.who)).size!==s.cleared.length||!s.cleared.every(x=>validName(x.who)&&cid(x.cid)&&integer(x.gen)&&x.gen>=1&&x.gen<=s.gen))return false;
 const e=s.encounter;if(e===null)return true;
 return !!e&&e.gen===s.gen&&e.gen>0&&["pending","active","retiring"].includes(e.phase)&&(e.arena===undefined||e.arena==="shrine")&&integer(e.started)&&integer(e.last)&&e.last>=e.started&&Array.isArray(e.members)&&e.members.length>=1&&e.members.length<=4&&new Set(e.members.map(x=>x.who)).size===e.members.length&&e.members.every(x=>validName(x.who)&&cid(x.cid)&&integer(x.player)&&x.player<=100&&integer(x.summon)&&x.summon<=100&&(x.defense===undefined||e.arena==="shrine"&&integer(x.defense)&&x.defense<=100)&&(s.cleared.some(c=>c.who===x.who)?e.arena==="shrine"&&x.replay===true:x.replay===undefined||x.replay===false));
}
export function readTrial(w){try{const raw=w.getDynamicProperty(TRIAL_KEY);if(raw===undefined)return initial();const s=JSON.parse(raw);return valid(s)?s:null}catch{return null}}
export function saveTrial(w,s){if(!valid(s))return false;const raw=JSON.stringify(s);w.setDynamicProperty(TRIAL_KEY,raw);return w.getDynamicProperty(TRIAL_KEY)===raw}
export function freshPersonal(){return {v:1,clue:false,steps:[]}}
const personalKey=p=>"lanternmap:trial.personal.v2."+encodeURIComponent(principal(p));
function validPersonal(s){return s?.v===1&&typeof s.clue==="boolean"&&Array.isArray(s.steps)&&s.steps.length<=3&&s.steps.every((v,i)=>v===SEQUENCE[i])&&(s.clue||!s.steps.length)&&validHintLevels(s.hintLevels)}
export function personal(p,w=null){try{
 // World-backed identity survives client/restart changes. Promote a valid legacy
 // player property only if no canonical record exists. Corruption is never reset.
 const k=w?personalKey(p):null,canonical=w?.getDynamicProperty(k);
 const raw=canonical===undefined?p.getDynamicProperty(PERSONAL):canonical;if(raw===undefined)return null;
 const s=JSON.parse(raw);if(!validPersonal(s))return undefined;
 if(w&&canonical===undefined){w.setDynamicProperty(k,raw);if(w.getDynamicProperty(k)!==raw)return undefined}
 return s
}catch{return undefined}}
export function savePersonal(p,s,w=null){if(!validPersonal(s))return false;try{
 const raw=JSON.stringify(s);
 if(w){const k=personalKey(p);w.setDynamicProperty(k,raw);if(w.getDynamicProperty(k)!==raw)return false;try{p.setDynamicProperty(PERSONAL,raw)}catch{};return true}
 p.setDynamicProperty(PERSONAL,raw);return p.getDynamicProperty(PERSONAL)===raw
}catch{return false}}
export function puzzle(s,mark,companion){if(!s||!s.clue||s.steps.length===3)return {state:s,code:"blocked"};if(mark==="root"&&!companion)return {state:s,code:"summon_needed"};if(SEQUENCE[s.steps.length]!==mark)return {state:{...s,steps:[]},code:"wrong"};const next={...s,steps:[...s.steps,mark]};return {state:next,code:next.steps.length===3?"solved":"progress"}}
export function register(s,who,c,now,arena=undefined){
 if(!valid(s)||!validName(who)||!cid(c)||!integer(now)||!(arena===undefined||arena==="shrine"))return null;
 const replay=s.cleared.some(x=>x.who===who);if(replay&&arena!=="shrine"||!replay&&s.cleared.length+(s.encounter?.members.filter(m=>!m.replay).length??0)>=48)return null;
 const member={who,cid:c,player:0,summon:0,...(replay?{replay:true}:{})};
 if(!s.encounter)return {...s,gen:s.gen+1,encounter:{gen:s.gen+1,phase:"pending",started:now,last:now,members:[member],...(arena?{arena}:{})}};
 const e=s.encounter;if(e.arena!==arena||e.phase!=="active"||e.members.length>=4||e.members.some(x=>x.who===who))return null;
 return {...s,encounter:{...e,last:Math.max(e.last,now),members:[...e.members,member]}}
}
// A replacement is recorded only after the server has manifested the owner's
// selected individual. The new companion must earn its own combat proof.
export function replaceTrialCompanion(s,who,nextCid,now){
 const e=s?.encounter;if(!valid(s)||e?.phase!=="active"||!cid(nextCid)||!integer(now))return null;
 const m=e.members.find(x=>x.who===who);if(!m||m.cid===nextCid)return null;
 return {...s,encounter:{...e,last:Math.max(e.last,now),members:e.members.map(v=>v.who===who?{...v,cid:nextCid,summon:0,...(v.defense===undefined?{}:{defense:0})}:v)}};
}
export function strike(s,who,id,kind,now){const e=s?.encounter;if(!valid(s)||e?.phase!=="active"||!["player","summon","defense"].includes(kind)||kind==="defense"&&e.arena!=="shrine"||!integer(now)||!e.members.some(m=>m.who===who&&m.cid===id))return null;return {...s,encounter:{...e,last:Math.max(e.last,now),members:e.members.map(m=>m.who===who?{...m,[kind]:Math.min(100,(m[kind]??0)+1)}:m)}}}
export function victory(s,gen){if(!valid(s)||s.encounter?.phase!=="active"||s.gen!==gen)return null;const next=[...s.cleared,...s.encounter.members.filter(m=>!m.replay&&m.player>0&&(m.summon>0||s.encounter.arena==="shrine"&&(m.defense??0)>0)).map(m=>({who:m.who,cid:m.cid,gen}))];if(next.length>48)return null;return {...s,encounter:null,cleared:next}}
const tag=e=>{try{return e.getTags().find(t=>/^trial:g[1-9]\d*$/.test(t))}catch{return null}};
export const guardianTag=gen=>"trial:g"+gen;
export const isTrialGuardian=(e,s)=>!!s?.encounter&&e?.typeId===GUARDIAN&&tag(e)===guardianTag(s.gen);
export function loadedGuardian(d,s){if(!s?.encounter)return null;try{const all=d.getEntities({type:GUARDIAN}).filter(e=>tag(e)===guardianTag(s.gen));return all.length===1?all[0]:null}catch{return null}}
export function activeCompanion(w,p,max=7,requireSight=true){try{const a=getActiveSummon(w,p);if(!a.ok||!a.creature)return null;const tags="bond:"+a.creature.id;const all=p.dimension.getEntities({type:types[a.creature.species],tags:[tags]}).filter(e=>matchesManifest(w,e,a.creature.id));if(all.length!==1||!((all[0].getComponent?.("minecraft:health")?.currentValue??1)>0)||distance(all[0].location,p.location)>max||requireSight&&!canSee(p.dimension,all[0].location,p.location))return null;return {entity:all[0],creature:a.creature}}catch{return null}}
export function trialTarget(w,d,p,c){const s=readTrial(w),m=s?.encounter?.members.find(x=>x.who===principal(p));if(!m||s.encounter.phase!=="active"||m.cid!==c.id||!trialPlayerArea(p.location,s.encounter.arena))return null;return loadedGuardian(d,s)}
export function trialSource(w,d,s,source){
 if(!s?.encounter||s.encounter.phase!=="active"||!source)return null;
 const players=w.getAllPlayers().filter(playable);
 for(const m of s.encounter.members){const p=players.find(q=>principal(q)===m.who);if(!p||!trialPlayerArea(p.location,s.encounter.arena))continue;if(source.id===p.id)return {p,m,kind:"player"};const a=activeCompanion(w,p,20,false);if(!a||a.creature.id!==m.cid)continue;if(source.id===a.entity.id&&trialPlayerArea(source.location,s.encounter.arena))return {p,m,kind:"summon"}}
 return null;
}
export function safeTrialGround(d,p,arena=undefined){if(arena==="shrine")return shrineGuardianArea(p)&&bodyClear(d,p,.68)&&[-.68,.68].every(dx=>[-.68,.68].every(dz=>shrineFloorType(typeAt(d,{x:p.x+dx,y:SHRINE_FLOOR-1,z:p.z+dz}))&&typeAt(d,{x:p.x+dx,y:SHRINE_FLOOR+2,z:p.z+dz})==="minecraft:air"));return p.x>=5.5&&p.x<=23.5&&p.z>=17.8&&p.z<=26&&Math.abs(p.y-71)<.3&&bodyClear(d,p,.68)&&[-.68,.68].every(dx=>[-.68,.68].every(dz=>typeAt(d,{x:p.x+dx,y:73,z:p.z+dz})==="minecraft:air"))}

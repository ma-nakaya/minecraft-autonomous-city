import {fresh,validate,allowed,reserve,reserveTrade,commit,physical,compare} from './economy_rules.js';
const P=(x,z)=>({x,y:-54,z}),at=(x,z)=>({x:x+.5,y:-54,z:z+.5});
export const VILLAGE_ZONE=Object.freeze({id:'windgrain',worker:'toma',cookResident:'runa',artisan:'toma',residents:['runa','toma'],crop:P(303,-39),grain:P(277,-74),meal:P(274,-71),wood:P(304,-67),parts:P(315,-68),harvest:at(304,-39),deliver:at(278,-74),cook:at(274,-72),woodPick:at(304,-68),woodProcess:at(306,-72),bench:P(306,-73),partsDeliver:at(315,-69),repairPick:at(315,-69),repairSite:P(315,-65),repair:at(315,-66)});
export const ROLES=Object.freeze([
 Object.freeze({id:'runa',name:'ルナ',variant:0,home:at(277,-81),rest:at(267,-81),work:VILLAGE_ZONE.cook}),
 Object.freeze({id:'toma',name:'トマ',variant:1,home:at(305,-70),rest:at(308,-68),work:VILLAGE_ZONE.harvest})
]);
export const APPROACH=Object.freeze({innOut:at(282,-76),innIn:at(279,-76),barnOut:at(300,-70),barnIn:at(303,-70)});
export function actorRecord(raw){
 if(raw===undefined)return {v:1,gen:1,phase:'ready',due:0};
 try{const s=JSON.parse(raw);return s?.v===1&&Number.isSafeInteger(s.gen)&&s.gen>0&&['ready','pending','alive','cooldown'].includes(s.phase)&&Number.isSafeInteger(s.due)&&s.due>=0&&(s.phase==='cooldown'||s.due===0)?s:null}catch{return null}
}
export function villageTask(role,s,tick,night){if(!validate(s,VILLAGE_ZONE)||!s.stock.installed)return 'home';if(s.pending)return s.pending.resident===role?s.pending.op==='partnerHarvest'?'harvest':s.pending.op:'home';if(s.stock.mealCarry?.[role]===true)return 'eat';if(role==='toma'&&s.stock.carried)return 'deliver';if(role==='toma'&&s.stock.woodCarry)return 'woodProcess';if(role==='toma'&&s.stock.partsCarry)return 'partsDeliver';if(role==='toma'&&s.stock.repairCarry)return 'repair';if(night)return 'rest';if(allowed(s,VILLAGE_ZONE,'collect',role,tick))return 'collect';if(role==='toma'&&allowed(s,VILLAGE_ZONE,'repairPick',role,tick))return 'repairPick';if(role==='toma'&&allowed(s,VILLAGE_ZONE,'woodPick',role,tick))return 'woodPick';if(role==='toma'&&allowed(s,VILLAGE_ZONE,'harvest',role,tick))return 'harvest';if(role==='runa'&&allowed(s,VILLAGE_ZONE,'cook',role,tick))return 'cook';return 'home'}
export function villageState(raw){if(raw===undefined)return fresh();try{const s=JSON.parse(raw);return validate(s,VILLAGE_ZONE)?s:null}catch{return null}}
export const villageOps=Object.freeze({allowed:(s,op,id,tick)=>allowed(s,VILLAGE_ZONE,op,id,tick),reserve:(s,op,id,token,tick)=>reserve(s,VILLAGE_ZONE,op,id,token,tick),reserveTrade:(s,token,tick,plan)=>reserveTrade(s,VILLAGE_ZONE,token,tick,plan),commit:s=>commit(s,VILLAGE_ZONE),physical:s=>physical(VILLAGE_ZONE,s),compare:(s,get)=>compare(VILLAGE_ZONE,s,get)});

const insideInn=p=>p.x>264&&p.x<280&&p.z>-83&&p.z<-69;
export function villageRouteTarget(p,goal){
 if(!insideInn(goal)&&p.x>=280&&p.x<282.05&&Math.abs(p.z+75.5)<1)return APPROACH.innOut;
 if(insideInn(p)===insideInn(goal))return goal;
 // Hold a crossing direction across the full entrance corridor.
 if(insideInn(p))return p.x>=278.5&&Math.abs(p.z+75.5)<1?APPROACH.innOut:APPROACH.innIn;
 return p.x>=280&&p.x<=283&&Math.abs(p.z+75.5)<1?APPROACH.innIn:APPROACH.innOut;
}
export function villageWorkTarget(task,p,goal){
 if(task==='deliver'&&p.z>-65&&p.x>299)return at(298,-62);
 if(['woodPick','repairPick'].includes(task)&&p.x<302.7)return p.x>=299.8&&Math.abs(p.z+69.5)<1?APPROACH.barnIn:APPROACH.barnOut;
 return goal
}

export const MEAL_POINTS=Object.freeze({runa:{collect:at(273,-71),eat:at(274,-79)},toma:{collect:at(275,-71),eat:at(275,-78)}});

// A compressed route can begin with a very short recentering waypoint beside a
// fixture. Do not discard it until the actual next segment is clear. This keeps
// the resident's real swept footprint away from the adjacent shelf.
export function villageWaypointReady(from,route,clear){if(!route.length)return false;const a=route[0],d=Math.hypot(from.x-a.x,from.y-a.y,from.z-a.z);if(d>=.30)return false;if(route.length>1&&d>.08&&Math.abs(from.y-route[1].y)<.24&&!clear(from,route[1]))return false;return true}

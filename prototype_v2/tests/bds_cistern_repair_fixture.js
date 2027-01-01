import * as gt65 from '@minecraft/server-gametest';
import {CISTERN_PLAN as P65} from './cistern_plan.js';
const jobs65=new Map();let a67,b67;
function ground65(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc65(p,q){p.teleport(q);p.clearVelocity()}
function walk65(p,points){const old=jobs65.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs65.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.35){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.7);if(stuck>=4){p.jump();stuck=0}},3);jobs65.set(p.name,h)}
const row65=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:cisternSummary(p)}:null;
function tap65(p,q){const v={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(v);log('QA67_TAP '+p.name+' '+p.interactWithBlock(v))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa67')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')log('QA67_STATE '+JSON.stringify({site:cisternStatus(),a:row65(a67),b:row65(b67)}));
 if(op==='players'){a67=gt65.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA67A','Survival');b67=gt65.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA67B','Survival');ground65(a67);ground65(b67);system.runTimeout(()=>{loc65(a67,{x:352.5,y:-55,z:78.5});loc65(b67,{x:345.5,y:-56,z:90.5})},10)}
 if(op==='obstruct'){const t=P65.target;const h=system.runInterval(()=>{if(cisternStatus().state?.phase==='opening'){system.clearRun(h);dim().getBlock({x:t[0],y:t[1],z:t[2]}).setType('minecraft:stone');log('QA67_OBSTRUCTED_AFTER_OPENING')}},1);system.runTimeout(()=>system.clearRun(h),120)}
 if(op==='clear'){const t=P65.target;const b=dim().getBlock({x:t[0],y:t[1],z:t[2]});if(b.typeId!=='minecraft:stone')throw Error('foreign block unexpectedly gone');b.setType('minecraft:air')}
 if(op==='a')tap65(a67,P65.valveA);
 if(op==='b_first'){loc65(a67,{x:356.5,y:-55,z:84.5});tap65(a67,P65.valveB)}
 if(op==='return_a')loc65(a67,{x:352.5,y:-55,z:78.5});
 if(op==='cross')walk65(a67,[{x:356.5,z:78.5},{x:356.5,z:79.5},{x:356.5,z:81.5},{x:356.5,z:83.5},{x:356.5,z:84.5}]);
 if(op==='b')tap65(a67,P65.valveB);
 if(op==='enter')walk65(a67,[{x:357.5,z:83.5},{x:359.5,z:83.5},{x:360.5,z:83.5}]);
 if(op==='marker')tap65(a67,P65.marker);
 if(op==='leave'){for(const h of jobs65.values())system.clearRun(h);jobs65.clear();a67?.disconnect();b67?.disconnect();a67=b67=null}
}catch(e){log('QA67_ERROR '+e+' '+e.stack)}})});

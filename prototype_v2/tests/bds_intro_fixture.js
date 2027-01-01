import * as gt69 from '@minecraft/server-gametest';
import {InputPermissionCategory as Input69} from '@minecraft/server';
import {INTRO_SHOTS as shots69,introCameraSafe,cameraVolume,cameraRay} from './intro_rules.js';
let a69,b69,c69;const spawn69=(name,x)=>gt69.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},name,'Survival');
const info69=p=>p?{...introStatus(p),loc:p.location,hp:p.getComponent('minecraft:health').currentValue,move:p.inputPermissions.isPermissionCategoryEnabled(Input69.Movement),look:p.inputPermissions.isPermissionCategoryEnabled(Input69.Camera),camera:p.camera?.isValid,hint:introActive(p)?null:openingCue(world,p)}:null;
function points69(){const d=dim();return shots69.map(v=>({at:v.at,loc:v.location,type:typeAt(d,v.location),target:v.target,targetType:typeAt(d,v.target),safe:introCameraSafe(v,q=>typeAt(d,q)==='minecraft:air'),blocked:[...cameraVolume(v.location),...cameraRay(v.location,v.target)].map(q=>({q,t:typeAt(d,q)})).filter(q=>q.t!=='minecraft:air').slice(0,6)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa69')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){a69=spawn69('QA69A',.5);b69=spawn69('QA69B',2.5)}
 if(op==='state')log('QA69_STATE '+JSON.stringify({a:info69(a69),b:info69(b69),c:info69(c69),points:points69()}));
 if(op==='moveB'){b69.moveRelative(0,1,.7)}
 if(op==='skipB')log('QA69_MANUAL_SKIP_B '+skipIntro(b69))
 if(op==='c'){c69=spawn69('QA69C',-1.5)}
 if(op==='disconnectC'){c69.disconnect();c69=null}
 if(op==='rejoinC'){c69=spawn69('QA69C',-1.5)}
 if(op==='replayA')log('QA69_REPLAY '+replayIntro(a69));
 if(op==='skipA')log('QA69_MANUAL_SKIP '+skipIntro(a69));
 if(op==='leave'){a69?.disconnect();b69?.disconnect();c69?.disconnect();a69=b69=c69=null}
}catch(e){log('QA69_ERROR '+e+' '+e.stack)}})});

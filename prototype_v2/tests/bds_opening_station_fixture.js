import {INTRO_SHOTS as shots73,introCameraSafe as camSafe73} from './intro_rules.js';
import * as gt73 from '@minecraft/server-gametest';
import {visibleBlock as stationVisible73} from './investigation.js';
import {stationPlayer,stationGoalFor} from './opening_station.js';
import {OPENING_STATION_PLAN as S73} from './opening_station_plan.js';
let a73,b73;
function spawn73(name,x,z){return gt73.spawnSimulatedPlayer({x,y:71,z,dimension:dim()},name,'Survival')}
function move73(p,q){p.teleport(q);p.clearVelocity()}
const block73=q=>({x:q[0],y:q[1],z:q[2]});
function tap73(p,q){const b=block73(q);p.lookAtBlock(b);log('QA73_VISIBLE '+p.name+' '+stationVisible73(p,b,.35,4));log('QA73_TAP '+p.name+' '+p.interactWithBlock(b))}
const info73=p=>p?{pos:p.location,record:stationPlayer(p),goal:stationGoalFor(p),story:currentJourney(world,p),hint:introActive(p)?null:openingCue(world,p),intro:introStatus(p)}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa73')return;system.run(()=>{try{const op=ev.message;
 if(op==='state')log('QA73_STATE '+JSON.stringify({station:stationStatus(),camera:shots73.map(q=>camSafe73(q,x=>typeAt(dim(),x)==='minecraft:air')),a:info73(a73),b:info73(b73),nagi:actorMap().get('nagi')?.location??null}));
 if(op==='players'){a73=spawn73('QA73A',.5,13.5);b73=spawn73('QA73B',2.5,13.5)}
 if(op==='skip'){skipIntro(a73);skipIntro(b73)}
 if(op==='skipB')skipIntro(b73)
 if(op==='nearA')move73(a73,{x:-1.5,y:71,z:12.5})
 if(op==='nearB')move73(b73,{x:-1.5,y:71,z:13.5})
 if(op==='darkA'){move73(a73,{x:-3.5,y:71,z:14.5});tap73(a73,S73.tag)}
 if(op==='leverA'){move73(a73,{x:-1.5,y:71,z:13.5});tap73(a73,S73.switch)}
 if(op==='tagA'){move73(a73,{x:-3.5,y:71,z:14.5});tap73(a73,S73.tag)}
 if(op==='tagB'){move73(b73,{x:-4.5,y:71,z:14.5});tap73(b73,S73.tag)}
 if(op==='remoteReport')handleStoryChat(world,a73,'物語:ナギ')
 if(op==='nagiA'){const n=actorMap().get('nagi');if(!n)throw Error('Nagi absent');const l=n.location;let v=[[1,0],[-1,0],[0,1],[0,-1],[2,0],[0,2]].map(([x,z])=>({x:l.x+x,y:l.y,z:l.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,l));if(!v)throw Error('Nagi approach blocked');move73(a73,v);handleStoryChat(world,a73,'物語:ナギ')}
 if(op==='leave'){a73?.disconnect();b73?.disconnect();a73=b73=null}
}catch(e){log('QA73_ERROR '+e+' '+e.stack)}})});

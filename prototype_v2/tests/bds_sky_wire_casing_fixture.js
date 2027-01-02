import {visibleBlock as visible68} from './investigation.js';
import * as gt68 from '@minecraft/server-gametest';
import {BASIN_ANNEX_PLAN as P68} from './basin_annex_plan.js';
let a68,b68;const at68=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});const job68=new Map();
function walk68(p,points){const old=job68.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,prev=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);job68.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.3){p.stopMoving();n++;return}if(prev&&Math.hypot(prev.x-a.x,prev.z-a.z)<.04)stuck++;else stuck=0;prev={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.63);if(stuck>=4){p.jump();stuck=0}},3);job68.set(p.name,h)}
const row68=p=>p?{loc:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:annexSummary(p)}:null;
const tap68=(p,q)=>{const v={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(v);log('QA68_VISIBLE '+p.name+' '+visible68(p,v,.35,4)+' '+typeAt(dim(),v));log('QA68_TAP '+p.name+' '+p.interactWithBlock(v))};
function loc68(p,q){p.stopMoving();p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa68')return;system.run(()=>{try{const op=ev.message;
 if(op==='state')log('QA68_STATE '+JSON.stringify({site:annexStatus(),old:basinStatus(),cover:skyWireCasingStatus(),a:row68(a68),b:row68(b68)}));
 if(op==='players'){a68=gt68.spawnSimulatedPlayer({x:39.5,y:51,z:1.5,dimension:dim()},'QA68A','Survival');b68=gt68.spawnSimulatedPlayer({x:40.5,y:51,z:-17.5,dimension:dim()},'QA68B','Survival')}
 if(op==='walk')walk68(a68,[{x:39.5,z:1.5},{x:39.5,z:-4.5},{x:40.5,z:-4.5},{x:40.5,z:-17.5},{x:43.5,z:-17.5},{x:44.5,z:-17.5}]);
 if(op==='a'){loc68(a68,{x:44.5,y:51,z:-19.5});tap68(a68,P68.switchA)}
 if(op==='b'){loc68(b68,{x:44.5,y:51,z:-17.5});tap68(b68,P68.switchB)}
 if(op==='cross'){loc68(a68,{x:44.5,y:51,z:-17.5});walk68(a68,[{x:49.5,z:-17.5},{x:49.5,z:-18.5}])}
 if(op==='record')tap68(a68,P68.record);
 if(op==='leave'){for(const h of job68.values())system.clearRun(h);job68.clear();a68?.disconnect();b68?.disconnect();a68=b68=null}
}catch(e){log('QA68_ERROR '+e+' '+e.stack)}})});

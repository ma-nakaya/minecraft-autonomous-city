import * as gt58 from '@minecraft/server-gametest';
import {BASIN_PLAN as BP58} from './sky_basin_plan.js';
let a58,b58;
const at58=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
const p58=w=>w==='b'?b58:a58;
const jobs58=new Map();
function walk58(p,points){const old=jobs58.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0;
 const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs58.delete(p.name);return}
  if(Math.hypot(a.x-q.x,a.z-q.z)<.23){p.stopMoving();n++;return}
  p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.55)
 },4);jobs58.set(p.name,h)}
const state58=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health')?.currentValue,summary:basinSummary(p)}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa58')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=p58(w);
 if(op==='players'){a58=gt58.spawnSimulatedPlayer({...at58(BP58.entry),dimension:dim()},'QA58A','Survival');b58=gt58.spawnSimulatedPlayer({x:38.5,y:71,z:27.5,dimension:dim()},'QA58B','Survival')}
 if(op==='state')log('QA58_STATE '+JSON.stringify({basin:basinStatus(),a:state58(a58),b:state58(b58)}));
 if(op==='down')walk58(p,[{x:w==='b'?38.5:37.5,z:24.5},{x:w==='b'?38.5:37.5,z:3.5}]);
 if(op==='up')walk58(p,[{x:40.5,z:1.5},{x:38.5,z:2.5},{x:38.5,z:3.5},{x:38.5,z:25.5}]);
 if(op==='stop')p.stopMoving();
 if(op==='room')walk58(p,[{x:38.5,z:3.5},{x:38.5,z:1.5},{x:41.5,z:1.5}]);
 if(op==='clue'){p.lookAtBlock({x:BP58.clue[0],y:BP58.clue[1],z:BP58.clue[2]});log('QA58_TAP '+p.interactWithBlock({x:BP58.clue[0],y:BP58.clue[1],z:BP58.clue[2]}))}
 if(op==='valve'){p.lookAtBlock({x:BP58.console[0],y:BP58.console[1],z:BP58.console[2]});log('QA58_TAP '+p.interactWithBlock({x:BP58.console[0],y:BP58.console[1],z:BP58.console[2]}))}
 if(op==='leave'){for(const h of jobs58.values())system.clearRun(h);jobs58.clear();a58?.disconnect();b58?.disconnect();a58=b58=null}
}catch(e){log('QA58_ERROR '+e+' '+e.stack)}})});

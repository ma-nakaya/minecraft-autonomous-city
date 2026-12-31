// Appended ONLY to isolated test pack.
import {bodyClear as qCBody} from './navigation.js';
import * as gt from '@minecraft/server-gametest';
import {COAST_PLAN as CP} from './coast_plan.js';
import {coastDiscoveries as qCFound} from './coast_rules.js';
import {coastWaterSafe} from './coast.js';
let qC1,qC2;
const qcstate=()=>{const p=q=>({pos:q?.location,hp:q?.getComponent('minecraft:health')?.currentValue,safe:coastWaterSafe(q),found:q?JSON.stringify(qCFound(world,q)):null});log('QA_COAST_STATE '+JSON.stringify({a:p(qC1),b:p(qC2),coast:coastStatus()}))};
function qccoastcheck(){
 const d=dim(),fail=[],t=(x,y,z)=>typeAt(d,{x,y,z}),wet=k=>['minecraft:water','minecraft:flowing_water'].includes(k);
 let water=0,plants=0;
 for(const [x,z,h] of CP.height){
  if(h<47){if(!wet(t(x,47,z)))fail.push([x,47,z,t(x,47,z)]);else water++;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(x+dx<CP.bounds[0]||x+dx>CP.bounds[3]||z+dz<CP.bounds[2]||z+dz>CP.bounds[5]){
   for(const y of [36,40,45,46,47,48])if(t(x+dx,y,z+dz)==null||wet(t(x+dx,y,z+dz)))fail.push(['leak',x+dx,y,z+dz]);
  }
  if(['lanternmap:coast_saltgrass','lanternmap:coast_fanreed'].includes(t(x,h+1,z)))plants++;
 }
 for(let z=-52;z>=-55;z--)for(let x=6;x<=8;x++){if(!qCBody(d,{x:x+.5,y:49,z:z+.5}))fail.push(['seam',x,z,t(x,48,z),t(x,49,z)])}
 log('QA_COAST_CHECK '+JSON.stringify({water,plants,fail,deep:t(0,42,-74),surface:t(0,47,-74),shore:t(7,48,-55)}));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
if(ev.id===NS+'qa_coast_check')qccoastcheck();
if(ev.id===NS+'qa_coast_start'){qC1=gt.spawnSimulatedPlayer({x:7.5,y:49,z:-54.5,dimension:dim()},'V015WEST','Survival');qC2=gt.spawnSimulatedPlayer({x:8.5,y:49,z:-53.5,dimension:dim()},'V015EAST','Survival')}
if(ev.id===NS+'qa_coast_state')qcstate();
if(ev.id===NS+'qa_coast_dive'){qC1.teleport({x:.5,y:43,z:-73.5});qC2.teleport({x:2.5,y:43,z:-73.5})}
if(ev.id===NS+'qa_coast_swim'){for(const q of [qC1,qC2]){q.lookAtLocation({x:q.location.x,y:48,z:q.location.z+15});q.moveToLocation({x:q.location.x,y:47.5,z:q.location.z+8},{speed:1,faceTarget:false});q.jump()}}
if(ev.id===NS+'qa_coast_return'){qC1.stopMoving();qC2.stopMoving();qC1.teleport({x:.5,y:47,z:-58.5});qC2.teleport({x:2.5,y:47,z:-58.5});const h=system.runInterval(()=>{for(const q of [qC1,qC2])if(q?.location.z<-54.8){q.moveToLocation({x:q.location.x,y:49,z:-54.5},{speed:1});q.jump()}},8);system.runTimeout(()=>{system.clearRun(h);for(const q of [qC1,qC2])q?.stopMoving()},200);}
if(ev.id===NS+'qa_coast_touch'){const [id,n]=ev.message.split(' '),q=n==='2'?qC2:qC1,m=CP.markers.find(v=>v.id===id);const pos=[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([x,z])=>[m.y,m.y-1].map(y=>({x:m.x+x+.5,y,z:m.z+z+.5}))).find(v=>qCBody(dim(),v));if(!pos)throw Error('missing approach '+id);q.stopMoving();q.teleport(pos);q.lookAtBlock(m);const ok=q.interact();log('QA_COAST_TAP '+id+' '+ok);if(!ok)log('QA_COAST_HIT '+q.breakBlock(m))}
if(ev.id===NS+'qa_coast_fall')qC2.teleport({x:26.5,y:42,z:-70.5});
if(ev.id===NS+'qa_coast_leave'){qC1?.disconnect();qC2?.disconnect();qC1=null;qC2=null}
}catch(e){log('QA_COAST_ERROR '+e)}})});

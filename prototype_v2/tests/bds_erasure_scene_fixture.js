import * as gt76 from '@minecraft/server-gametest';
import {ERASURE_SCENE_PLAN as Q76} from './erasure_scene_plan.js';
import {seenKey as seen76,sceneReceipt as receipt76} from './erasure_scene_rules.js';
import {visibleBlock as vis76} from './investigation.js';
let a76,b76;
const spawn76=(name,x,z)=>gt76.spawnSimulatedPlayer({x,y:51,z,dimension:dim()},name,'Survival');
const info76=p=>p?{loc:p.location,dir:p.getViewDirection(),record:receipt76(world.getDynamicProperty(seen76(p.name)),p.name)}:null;
const move76=(p,x,z)=>{p.teleport({x,y:51,z});p.clearVelocity()};
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa76')return;system.run(()=>{try{
 const op=ev.message; if(op==='players'){a76=spawn76('QA76A',45.5,-8.5);b76=spawn76('QA76B',41.5,-10.5);a76.lookAtLocation({x:44.5,y:52.4,z:-10.5});b76.lookAtLocation({x:40,y:52,z:-8})}
 if(op==='state')log('QA76_STATE '+JSON.stringify({scene:erasureStatus(),a:info76(a76),b:info76(b76)}));
 if(op==='stop'){move76(a76,43.5,-9.5);const q={x:43,y:51,z:-12};a76.lookAtBlock(q);log('QA76_NATIVE_SWITCH '+vis76(a76,q,.35,4)+' '+a76.interactWithBlock(q))}
 if(op==='inspectB'){move76(b76,47.5,-9.5);const q={x:47,y:51,z:-12};b76.lookAtBlock(q);log('QA76_NATIVE_TAG '+vis76(b76,q,.35,4)+' '+b76.interactWithBlock(q))}
 if(op==='leave'){a76?.disconnect();b76?.disconnect();a76=b76=null}
 }catch(e){log('QA76_ERROR '+e+' '+e.stack)}})});

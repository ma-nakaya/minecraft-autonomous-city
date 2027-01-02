import * as gt127 from '@minecraft/server-gametest';
import {TOWA_WATERWORK as P127} from './towa_waterwork_plan.js';
import {towaWaterworkProgress as pr127,towaWaterworkStatus as st127,towaWaterworkBlock as block127} from './towa_waterwork.js';
import {visibleBlock as visible127} from './investigation.js';
let a127,b127;const q127=a=>({x:a[0],y:a[1],z:a[2]}),center127=a=>({x:a[0]+.5,y:a[1],z:a[2]+.5}),inv127=p=>p.getComponent('minecraft:inventory').container;
function row127(p){if(!p)return null;const inv=inv127(p);return {loc:p.location,progress:pr127(p),items:Array.from({length:inv.size},(_,i)=>inv.getItem(i)).filter(Boolean).map(i=>[i.typeId,i.amount])}}
function plate127(){return [P127.plate,P127.plateWire,P127.targetWire,[P127.plate[0],65,P127.plate[2]]].map(a=>{const b=dim().getBlock(q127(a));return {type:b.typeId,states:b.permutation.getAllStates(),power:b.getRedstonePower()}})}
function state127(){log('QA127_STATE '+JSON.stringify({site:st127(),plateDetails:plate127(),a:row127(a127),b:row127(b127),weights:dim().getEntities({type:'minecraft:item',location:q127(P127.plate),maxDistance:5}).map(e=>({loc:e.location,velocity:e.getVelocity()})),arrows:dim().getEntities({type:'minecraft:arrow',location:q127(P127.target),maxDistance:8}).map(e=>({loc:e.location,owner:e.getComponent('minecraft:projectile')?.owner?.typeId??null}))}))}
function shot127(p,where){
 const a=where==='miss'?{x:-21.5,y:67.5,z:25.5}:{x:P127.target[0]+.5,y:P127.target[1]+.55,z:P127.target[2]+.5};
 const i=Array.from({length:inv127(p).size},(_,i)=>i).find(i=>inv127(p).getItem(i)?.typeId==='minecraft:bow');if(i===undefined)throw Error('no bow');p.selectedSlotIndex=i;p.lookAtLocation(a);
 log('QA127_NATIVE_DRAW '+p.useItemInSlot(i));system.runTimeout(()=>{p.lookAtLocation(a);log('QA127_NATIVE_RELEASE '+(p.stopUsingItem()?.typeId??'none'))},25);
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa127')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b127:a127;
 if(op==='state')state127();
 if(op==='players'){a127=gt127.spawnSimulatedPlayer({x:-21.5,y:66,z:22.5,dimension:dim()},'QA127A','Survival');b127=gt127.spawnSimulatedPlayer({x:-16.5,y:66,z:21.5,dimension:dim()},'QA127B','Survival')}
 if(op==='loan'){p.teleport({x:-21.5,y:66,z:22.5});p.clearVelocity();p.lookAtBlock(q127(P127.loan));log('QA127_NATIVE_LOAN '+p.interactWithBlock(q127(P127.loan)))}
 if(op==='hold'){p.teleport({x:-16.5,y:66,z:21.5});p.clearVelocity();p.navigateToLocation(center127(P127.plate),1)}
 if(op==='drop'){b127.teleport({x:-19.5,y:66,z:21.5});b127.stopMoving();const item=dim().spawnItem(new ItemStack('minecraft:cobblestone',1),{x:-16.5,y:66.2,z:22.5});item.clearVelocity();system.runTimeout(()=>{if(item.isValid){item.teleport({x:-16.5,y:66.1,z:22.5});item.clearVelocity()}},3)}
 if(op==='land'){p.stopMoving();p.teleport({x:-16.5,y:67.2,z:22.5});p.clearVelocity()}
 if(op==='stepOff'){p.teleport({x:-16.5,y:66,z:21.5});p.clearVelocity()}
 if(op==='aim'){p.teleport({x:-22.5,y:66,z:22.5});p.clearVelocity()}
 if(op==='shoot')shot127(p,'hit');
 if(op==='miss')shot127(p,'miss');
 if(op==='evidence'){p.teleport({x:-21.5,y:66,z:26.5});p.clearVelocity();const slot=Array.from({length:9},(_,i)=>i).find(i=>!inv127(p).getItem(i));if(slot!==undefined)p.selectedSlotIndex=slot;system.runTimeout(()=>{p.lookAtBlock(q127(P127.evidence));log('QA127_EVIDENCE_GEOM '+JSON.stringify({visible:visible127(p,q127(P127.evidence),.35,4),block:block127(dim().getBlock(q127(P127.evidence))),loc:p.location,mode:p.getGameMode()}));log('QA127_NATIVE_EVIDENCE '+p.interactWithBlock(q127(P127.evidence)))},5)}
 if(op==='leave'){a127?.disconnect();b127?.disconnect();a127=b127=null}
}catch(e){log('QA127_ERROR '+e+' '+e.stack)}})});

world.beforeEvents.playerInteractWithBlock.subscribe(e=>{if(e.player.name.startsWith('QA127'))log('QA127_INTERACT_EVENT '+JSON.stringify({block:e.block.location,type:e.block.typeId,cancel:e.cancel,item:e.itemStack?.typeId}))});

import * as gt77 from '@minecraft/server-gametest';
import {CLUE_ITEM as clue77,OWNER as owner77,REPORT as report77} from './family_clue_rules.js';
import {clueRecord as record77,reportTrace as actualReport77} from './family_clue.js';
import {visibleBlock as vis77} from './investigation.js';
let a77,b77;
const spawn77=(name,x,z)=>gt77.spawnSimulatedPlayer({x,y:51,z,dimension:dim()},name,'Survival');
function info77(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container;return {loc:p.location,record:record77(p),items:Array.from({length:inv.size},(_,i)=>({i,it:inv.getItem(i)})).filter(x=>x.it?.typeId===clue77).map(x=>({slot:x.i,owner:x.it.getDynamicProperty(owner77),locked:x.it.lockMode,keep:x.it.keepOnDeath})),free:Array.from({length:inv.size},(_,i)=>i).filter(i=>!inv.getItem(i))}}
function move77(p,x,y,z){p.teleport({x,y,z});p.clearVelocity()}
function touch77(p){move77(p,47.5,51,-9.5);const q={x:47,y:51,z:-12};p.lookAtBlock(q);log('QA77_NATIVE_TAG '+vis77(p,q,.35,4)+' '+p.interactWithBlock(q))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa77')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a77=spawn77('QA77A',45.5,-8.5);b77=spawn77('QA77B',41.5,-10.5);a77.lookAtLocation({x:44.5,y:52.4,z:-10.5});b77.lookAtLocation({x:40,y:52,z:-8})}
 if(op==='state')log('QA77_STATE '+JSON.stringify({scene:erasureStatus(),a:info77(a77),b:info77(b77),shared:world.getDynamicProperty(report77)===true,nagi:actorMap().get('nagi')?.location??null}));
 if(op==='tagA')touch77(a77);
 if(op==='fullB'){const inv=b77.getComponent('minecraft:inventory').container;for(let i=0;i<inv.size;i++)if(!inv.getItem(i))inv.setItem(i,new ItemStack('minecraft:dirt',64));touch77(b77)}
 if(op==='spaceB'){const inv=b77.getComponent('minecraft:inventory').container;const i=Array.from({length:inv.size},(_,i)=>i).find(i=>inv.getItem(i)?.typeId==='minecraft:dirt');inv.setItem(i,undefined);touch77(b77)}
 if(op==='remote'){log('QA77_REMOTE '+actualReport77(a77,actorMap().get('nagi')))}
 if(op==='nagiA'){const e=actorMap().get('nagi');if(!e)throw Error('Nagi absent');const l=e.location,q=[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[2,0],[0,2]].map(([x,z])=>({x:l.x+x,y:l.y,z:l.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,l));if(!q)throw Error('Nagi approach blocked');move77(a77,q.x,q.y,q.z);const slot=info77(a77).items[0].slot;const inv=a77.getComponent('minecraft:inventory').container;if(slot>8){const other=inv.getItem(0);const it=inv.getItem(slot);inv.setItem(0,it);inv.setItem(slot,other);a77.selectedSlotIndex=0}else a77.selectedSlotIndex=slot;a77.lookAtEntity(e);log('QA77_NATIVE_NAGI '+a77.interactWithEntity(e))}
 if(op==='nativeUse'){a77.lookAtLocation({x:a77.location.x,y:a77.location.y+3,z:a77.location.z});log('QA77_NATIVE_USE '+a77.useItemInSlot(a77.selectedSlotIndex))}
 if(op==='nagiMenuFallback'){const e=actorMap().get('nagi');log('QA77_REPORT_ENTRY '+actualReport77(a77,e))}
 if(op==='leave'){a77?.disconnect();b77?.disconnect();a77=b77=null}
 }catch(e){log('QA77_ERROR '+e+' '+e.stack)}})});

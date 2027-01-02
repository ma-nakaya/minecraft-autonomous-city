import * as gt80 from '@minecraft/server-gametest';
import {InputPermissionCategory as Input80} from '@minecraft/server';
import {INTRO_SKIP as skip80,INTRO_SHOTS as shots80,introSweepSafe as sweep80,finalRotation as rot80} from './intro_rules.js';
import {stationStatus as station80,stationPlayer as stationPlayer80} from './opening_station.js';
let a80,b80,c80;
const spawn80=(name,x)=>gt80.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},name,'Survival');
function info80(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container;const live=introStatus(p),shot=shots80.find(s=>s.at===live.shotAt);return {...live,brand:shot?[shot.title,shot.subtitle]:null,loc:p.location,rot:p.getRotation(),expectedRot:rot80(p.location),move:p.inputPermissions.isPermissionCategoryEnabled(Input80.Movement),look:p.inputPermissions.isPermissionCategoryEnabled(Input80.Camera),selected:p.selectedSlotIndex,items:Array.from({length:inv.size},(_,i)=>({i,type:inv.getItem(i)?.typeId??null})).filter(x=>x.type),station:stationPlayer80(p)}}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa80')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){a80=spawn80('QA116A',.5);b80=spawn80('QA116B',2.5)}
 if(op==='state')log('QA80_STATE '+JSON.stringify({brand:[shots80[0].title,shots80[0].subtitle],a:info80(a80),b:info80(b80),c:info80(c80),station:station80(),safe:shots80.map(q=>sweep80(q.location,q.to,q.target,v=>typeAt(dim(),v)==='minecraft:air'))}));
 if(op==='moveB')b80.moveRelative(0,1,.7);
 if(op==='skipB'){b80.stopMoving();log('QA80_NATIVE_SKIP '+b80.useItemInSlot(b80.selectedSlotIndex))}
 if(op==='c')c80=spawn80('QA116C',-1.5);
 if(op==='disconnectC'){c80.disconnect();c80=null}
 if(op==='rejoinC')c80=spawn80('QA116C',-1.5);
 if(op==='fullA'){const v=a80.getComponent('minecraft:inventory').container;for(let i=0;i<9;i++)if(!v.getItem(i))v.setItem(i,new ItemStack('minecraft:dirt',1));log('QA80_FULL_REPLAY '+replayIntro(a80))}
 if(op==='obstruct'){const q={x:-3,y:73,z:12};if(typeAt(dim(),q)!=='minecraft:air')throw Error('obstruction fixture not empty');dim().getBlock(q).setType('lanternmap:stone')}
 if(op==='clearObstruction'){const q={x:-3,y:73,z:12};if(typeAt(dim(),q)!=='lanternmap:stone')throw Error('fixture mismatch');dim().getBlock(q).setType('minecraft:air')}
 if(op==='leave'){a80?.disconnect();b80?.disconnect();c80?.disconnect();a80=b80=c80=null}
 }catch(e){log('QA80_ERROR '+e+' '+e.stack)}})});

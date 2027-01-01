import * as gt113 from '@minecraft/server-gametest';
import {captureSummon as cap113,readSummonLedger as led113} from './summon_ledger.js';
import {companionClear as clear113} from './summon_game.js';
let a113,b113,watch113=null;
function ground113(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc113(p,q){if(!bodyClear(dim(),q))throw Error('blocked '+JSON.stringify(q));p.stopMoving();p.teleport(q);p.clearVelocity()}
const at113=(x,z,y=-54)=>({x,y,z}),hp113=p=>p?.getComponent('minecraft:health')?.currentValue??null;
function bondEntity113(){const l=led113(world,a113);return l.active?dim().getEntities({tags:['bond:'+l.active]})[0]:null}
function bond113(){const e=bondEntity113();return e?{loc:e.location,hp:hp113(e),tags:e.getTags()}:null}
function state113(){log('QA113_STATE '+JSON.stringify({ram:ridgeRamStatus(),a:a113?{loc:a113.location,hp:hp113(a113)}:null,b:b113?{loc:b113.location,hp:hp113(b113)}:null,bond:a113?bond113():null,loot:dim().getEntities({type:'minecraft:item',location:at113(642.5,60.5),maxDistance:15}).map(e=>({loc:e.location,item:e.getComponent('minecraft:item')?.itemStack?.typeId}))}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa113')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b113:a113;
 if(op==='players'){a113=gt113.spawnSimulatedPlayer({...at113(645.5,60.5),dimension:dim()},'QA113A','Survival');b113=gt113.spawnSimulatedPlayer({...at113(645.5,65.5,-55),dimension:dim()},'QA113B','Survival');ground113(a113);ground113(b113);a113.getComponent('minecraft:player.hunger').setCurrentValue(8);b113.getComponent('minecraft:player.hunger').setCurrentValue(8);world.setTimeOfDay(1000)}
 if(op==='state')state113();
 if(op==='dodge'){if(watch113)system.clearRun(watch113);watch113=system.runInterval(()=>{try{const s=ridgeRamStatus();if(s.rush.phase!=='tell')return;system.clearRun(watch113);watch113=null;const q=at113(645.5,63.5);p.navigateToLocation(q,1);log('QA113_DODGE '+JSON.stringify(p.location))}catch(e){log('QA113_ERROR '+e)}},1)}
 if(op==='station'){loc113(p,at113(641.5,60.5));p.getComponent('minecraft:health').setCurrentValue(20)}
 if(op==='path')loc113(p,at113(642.5,65.5,-55));
 if(op==='summon'){if(!cap113(world,p,{species:'mete',kind:'craft',wildId:'qa113:owned',evidenceId:'qa113:owned'}).ok)throw Error('seed');p.getComponent('minecraft:player.hunger').setCurrentValue(16);p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA113_NATIVE_SUMMON '+p.attack())}
 if(op==='bondnear'){const e=dim().getEntities({type:NS+'bark_ram',location:at113(642.5,60.5),maxDistance:12})[0],b=bondEntity113();if(!e||!b)throw Error('missing combat actor');const a=e.location;loc113(p,at113(645.5,63.5));const q=[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(q=>clear113(dim(),'mete',q)&&q.x>=638.5&&q.x<=645.5&&q.z>=59.5&&q.z<=62.5);if(!q)throw Error('no bond approach');b.teleport(q);b.clearVelocity();log('QA113_BOND_NEAR '+JSON.stringify(q))}

 if(op==='strike'){const e=dim().getEntities({type:NS+'bark_ram',location:at113(642.5,60.5),maxDistance:12})[0];if(!e)throw Error('no ram');const a=e.location,q=[[1.7,0],[-1.7,0],[0,1.7],[0,-1.7]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(q=>bodyClear(dim(),q)&&q.x>=638.5&&q.x<=645.5&&q.z>=59.5&&q.z<=62.5);if(!q)throw Error('no safe approach');loc113(p,q);p.getComponent('minecraft:health').setCurrentValue(20);p.getComponent('minecraft:inventory').container.setItem(1,new ItemStack(NS+'guard_staff',1));p.selectedSlotIndex=1;p.lookAtEntity(e);log('QA113_STAFF '+JSON.stringify(playerAttack(world,p,e,Date.now(),true)))}
 if(op==='leave'){if(watch113)system.clearRun(watch113);a113?.disconnect();b113?.disconnect();a113=b113=null}
}catch(e){log('QA113_ERROR '+e+' '+e.stack)}})});

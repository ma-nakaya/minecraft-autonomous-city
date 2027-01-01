import * as gt96 from '@minecraft/server-gametest';
import {WRECK_PLAN as P96} from './wreck_plan.js';
import {readTreasureLedger as ledger96} from './treasure.js';
let a96,b96,jobs96=new Map();
const cache96={x:P96.cache[0],y:P96.cache[1],z:P96.cache[2]},d96=()=>dim(),row96=p=>p?{pos:p.location,headWet:['minecraft:water','minecraft:flowing_water'].includes(typeAt(d96(),p.getHeadLocation())),hp:p.getComponent('minecraft:health').currentValue,effect:p.getEffect('water_breathing')?.duration??0,ledger:ledger96(world,p),potion:p.getComponent('minecraft:inventory').container.getItem(6)?.amount??0}:null;
function ground96(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function walk96(p,points){const old=jobs96.get(p.name);if(old)system.clearRun(old);let at=0,steps=0;const h=system.runInterval(()=>{if(!p?.isValid||++steps>120){system.clearRun(h);return}const q=points[at],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs96.delete(p.name);return}if(Math.hypot(a.x-q[0],a.z-q[1])<.42){p.stopMoving();at++;return}p.lookAtLocation({x:q[0],y:p.getHeadLocation().y,z:q[1]});p.moveRelative(0,1,.32)},4);jobs96.set(p.name,h)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa96')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b96:a96;
 if(op==='players'||op==='rejoin'){
  a96=gt96.spawnSimulatedPlayer({x:8.5,y:-22,z:-148.5,dimension:d96()},'QA96A','Survival');b96=gt96.spawnSimulatedPlayer({x:9.5,y:-22,z:-148.5,dimension:d96()},'QA96B','Survival');for(const u of [a96,b96])ground96(u)
 }
 if(op==='drink'){p.selectedSlotIndex=6;p.getComponent('minecraft:inventory').container.setItem(6,new ItemStack(NS+'breathing_elixir',1));log('QA96_DRINK '+p.useItemInSlot(6))}
 if(op==='approach'){const v=who==='b'?{x:-8.5,y:-36,z:-178.5}:{x:-9.5,y:-36,z:-173.5};p.teleport(v);p.clearVelocity()}
 if(op==='walk'){walk96(p,who==='b'?[[-8.5,-177.5],[-8.5,-176.5],[-9.5,-176.5],[-10.5,-176.5]]:[[-9.5,-174.5],[-9.5,-175.5],[-9.5,-176.5],[-10.5,-176.5]])}
 if(op==='tap'){p.stopMoving();p.lookAtBlock(cache96);log('QA96_NATIVE_TAP '+who+' '+p.interactWithBlock(cache96))}
 if(op==='retreat'){walk96(p,who==='b'?[[-9.5,-176.5],[-8.5,-176.5],[-8.5,-177.5],[-8.5,-178.5]]:[[-9.5,-176.5],[-9.5,-175.5],[-9.5,-174.5],[-9.5,-173.5]])}
 if(op==='ascend'){const old=jobs96.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0;const h=system.runInterval(()=>{if(!p?.isValid||p.location.y>=-24.5||++n>100){system.clearRun(h);return}p.jump()},4);jobs96.set(p.name,h)}
 if(op==='surface'){p.stopMoving();p.teleport({x:8.5,y:-22,z:-148.5});p.clearVelocity()}
 if(op==='state')log('QA96_STATE '+JSON.stringify({site:wreckStatus(),a:row96(a96),b:row96(b96),marker:world.getDynamicProperty(NS+'treasure.v1.installed.wreck_cabin')??false,abyss:abyssStatus()}))
 if(op==='conflict')d96().getBlock(cache96).setType(NS+'stone');
 if(op==='restore')d96().getBlock(cache96).setType('minecraft:water');
 if(op==='leave'){for(const h of jobs96.values())system.clearRun(h);jobs96.clear();a96?.disconnect();b96?.disconnect();a96=b96=null}
 }catch(e){log('QA96_ERROR '+e+' '+e.stack)}})});

import {ORCHARD_WORK as plan119} from './orchard_work_plan.js';
import * as gt119 from '@minecraft/server-gametest';
let a119,b119;
function ground119(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const at119=(x,z)=>({x,y:-56,z});
function loc119(p,q){if(!bodyClear(dim(),q))throw Error('blocked fixture '+JSON.stringify(q));p.teleport(q);p.clearVelocity()}
function row119(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container;let fruit=0;for(let i=0;i<inv.size;i++)if(inv.getItem(i)?.typeId===NS+'orchard_berry')fruit+=inv.getItem(i).amount;const stock=JSON.parse(world.getDynamicProperty(NS+'orchard.v1.stock')??'{}'),key='p:'+p.name.normalize('NFC').toLowerCase();return {loc:p.location,fruit,cooldown:Math.max(0,(stock.cooldowns?.[key]??0)-Date.now()),hp:p.getComponent('minecraft:health').currentValue,hunger:p.getComponent('minecraft:player.hunger').currentValue}}
function state119(){log('QA119_STATE '+JSON.stringify({orchard:orchardStatus(),work:orchardWorkStatus(),units:plan119.units.map(u=>({source:typeAt(dim(),{x:u.source[0],y:u.source[1],z:u.source[2]}),target:typeAt(dim(),{x:u.target[0],y:u.target[1],z:u.target[2]}),type:u.type})),a:row119(a119),b:row119(b119)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa119')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b119:a119;
 if(op==='players'||op==='rejoin'){a119=gt119.spawnSimulatedPlayer({x:529.5,y:-56,z:104.5,dimension:dim()},'QA119A','Survival');b119=gt119.spawnSimulatedPlayer({x:530.5,y:-56,z:104.5,dimension:dim()},'QA119B','Survival');ground119(a119);ground119(b119);world.setTimeOfDay(1000)}
 if(op==='onlyB'){b119=gt119.spawnSimulatedPlayer({x:530.5,y:-56,z:104.5,dimension:dim()},'QA119B','Survival');ground119(b119);world.setTimeOfDay(1000)}
 if(op==='joinA'){a119=gt119.spawnSimulatedPlayer({x:529.5,y:-56,z:104.5,dimension:dim()},'QA119A','Survival');ground119(a119)}
 if(op==='state')state119();
 if(op==='tap'){loc119(p,at119(525.5,108.5));const q={x:525,y:-56,z:109};p.lookAtBlock(q);log('QA119_NATIVE_TAP '+p.name+' '+p.interactWithBlock(q))}
 if(op==='block')loc119(p,at119(525.5,121.5));
 if(op==='rest'){loc119(p,at119(526.5,120.5));p.getComponent('minecraft:health').setCurrentValue(10);const q={x:526,y:-56,z:121};p.lookAtBlock(q);log('QA119_NATIVE_REST '+p.interactWithBlock(q))}
 if(op==='remote')loc119(p,at119(532.5,104.5));
 if(op==='eat'){p.getComponent('minecraft:player.hunger').setCurrentValue(8);const inv=p.getComponent('minecraft:inventory').container,slot=Array.from({length:inv.size},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===NS+'orchard_berry');if(slot===undefined)throw Error('no fruit');p.selectedSlotIndex=slot;log('QA119_NATIVE_EAT '+p.useItemInSlot(slot))}
 if(op==='leave'){a119?.disconnect();b119?.disconnect();a119=b119=null}
}catch(e){log('QA119_ERROR '+e+' '+e.stack)}})});

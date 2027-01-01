import * as gt112 from '@minecraft/server-gametest';
let a112,b112;
function ground112(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const at112=(x,z)=>({x,y:-56,z});
function loc112(p,q){if(!bodyClear(dim(),q))throw Error('blocked fixture '+JSON.stringify(q));p.teleport(q);p.clearVelocity()}
function row112(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container;let fruit=0;for(let i=0;i<inv.size;i++)if(inv.getItem(i)?.typeId===NS+'orchard_berry')fruit+=inv.getItem(i).amount;const stock=JSON.parse(world.getDynamicProperty(NS+'orchard.v1.stock')??'{}'),key='p:'+p.name.normalize('NFC').toLowerCase();return {loc:p.location,fruit,cooldown:Math.max(0,(stock.cooldowns?.[key]??0)-Date.now()),hunger:p.getComponent('minecraft:player.hunger').currentValue}}
function state112(){log('QA112_STATE '+JSON.stringify({orchard:orchardStatus(),a:row112(a112),b:row112(b112)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa112')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b112:a112;
 if(op==='players'||op==='rejoin'){a112=gt112.spawnSimulatedPlayer({x:529.5,y:-56,z:104.5,dimension:dim()},'QA112A','Survival');b112=gt112.spawnSimulatedPlayer({x:530.5,y:-56,z:104.5,dimension:dim()},'QA112B','Survival');ground112(a112);ground112(b112);world.setTimeOfDay(1000)}
 if(op==='onlyB'){b112=gt112.spawnSimulatedPlayer({x:530.5,y:-56,z:104.5,dimension:dim()},'QA112B','Survival');ground112(b112);world.setTimeOfDay(1000)}
 if(op==='joinA'){a112=gt112.spawnSimulatedPlayer({x:529.5,y:-56,z:104.5,dimension:dim()},'QA112A','Survival');ground112(a112)}
 if(op==='state')state112();
 if(op==='tap'){loc112(p,at112(525.5,108.5));const q={x:525,y:-56,z:109};p.lookAtBlock(q);log('QA112_NATIVE_TAP '+p.name+' '+p.interactWithBlock(q))}
 if(op==='remote')loc112(p,at112(532.5,104.5));
 if(op==='eat'){p.getComponent('minecraft:player.hunger').setCurrentValue(8);const inv=p.getComponent('minecraft:inventory').container,slot=Array.from({length:inv.size},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===NS+'orchard_berry');if(slot===undefined)throw Error('no fruit');p.selectedSlotIndex=slot;log('QA112_NATIVE_EAT '+p.useItemInSlot(slot))}
 if(op==='leave'){a112?.disconnect();b112?.disconnect();a112=b112=null}
}catch(e){log('QA112_ERROR '+e+' '+e.stack)}})});

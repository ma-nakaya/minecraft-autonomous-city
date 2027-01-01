import {placeTravelerPin as pin88,removeTravelerPin as unpin88} from './traveler_map.js';
import * as gt72 from '@minecraft/server-gametest';
import {MAP_ITEM,mapKey} from './traveler_map_rules.js';
let a72,b72;
function ground72(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const teleport72=(p,q)=>{p.teleport(q);p.clearVelocity()};
const items72=p=>{const inv=p.getComponent('minecraft:inventory').container;return Array.from({length:inv.size},(_,slot)=>({slot,it:inv.getItem(slot)})).filter(x=>x.it?.typeId===MAP_ITEM).map(x=>({slot:x.slot,keep:x.it.keepOnDeath,lock:x.it.lockMode,token:x.it.getDynamicProperty('qa72_token')??null}))};
const row72=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,maps:items72(p),sky:travelerMapSnapshot(p,'sky'),under:travelerMapSnapshot(p,'under'),ground:travelerMapSnapshot(p,'ground'),metrics:travelerMapMetrics(),intro:introActive(p)}:null;
const spawn72=(name,x)=>gt72.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},name,'Survival');
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa72')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){a72=spawn72('QA72A',.5);b72=spawn72('QA72B',3.5)}
 if(op==='skip'){skipIntro(a72);skipIntro(b72)}
 if(op==='pinA'){const s=travelerMapSnapshot(a72);log('QA88_PIN_A '+pin88(a72,'explore',s.layer,s.current))}
 if(op==='pinBbad')log('QA88_PIN_B_BAD '+pin88(b72,'danger','ground','16,-7'));
 if(op==='removeA'){const s=travelerMapSnapshot(a72,'under');log('QA88_UNPIN '+unpin88(a72,'under',s.pins[0]))}
 if(op==='state')log('QA72_STATE '+JSON.stringify({a:row72(a72),b:row72(b72)}))
 if(op==='markA'){const inv=a72.getComponent('minecraft:inventory').container,i=items72(a72)[0].slot,it=inv.getItem(i);it.setDynamicProperty('qa72_token','original');inv.setItem(i,it)}
 if(op==='use'){const i=items72(a72)[0].slot;a72.selectedSlotIndex=i;log('QA72_ITEM_USE '+a72.useItemInSlot(i))}
 if(op==='skyA')teleport72(a72,{x:12.5,y:71,z:4.5})
 if(op==='underA')teleport72(a72,{x:7.5,y:57,z:16.5})
 if(op==='groundA'){ground72(a72);teleport72(a72,{x:263.5,y:-59,z:-106.5})}
 if(op==='dieA'){a72.kill();system.runTimeout(()=>{try{a72.respawn()}catch(e){log('QA72_RESPAWN '+e)}},20)}
 if(op==='disA'){a72.disconnect();a72=null}
 if(op==='reA')a72=spawn72('QA72A',.5)
 if(op==='leave'){a72?.disconnect();b72?.disconnect();a72=b72=null}
}catch(e){log('QA72_ERROR '+e+' '+e.stack)}})});

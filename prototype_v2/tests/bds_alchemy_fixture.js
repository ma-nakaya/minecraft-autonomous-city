// Scratch only; native recipe UI itself requires a real client, not simulated inventory crafting.
import * as gt32 from '@minecraft/server-gametest';
import {ALCHEMY_PLAN as AP32,ALCHEMY_EDITS as AE32,ALCHEMY_BENCH as AB32,ALCHEMY_ENTRY as EN32,ALCHEMY_RUNESTONE as AR32,ALCHEMY_ARCHIVE as AA32,ALCHEMY_POTION as POT32,ALCHEMY_GATE_KEY as GK32,ALCHEMY_READ_KEY as RK32} from './alchemy_plan.js';
import {alchemyActive as active32,alchemyTap as tap32} from './alchemy.js';
let a32=null,b32=null;
const inv32=p=>p.getComponent('minecraft:inventory').container;
function amount32(p,t){let n=0;for(let i=0;i<inv32(p).size;i++){const item=inv32(p).getItem(i);if(item?.typeId===t)n+=item.amount}return n}
const resin32={x:88,y:71,z:23},crystal32={x:94,y:71,z:24};
function qaState32(){const info=p=>p?{pos:p.location,active:active32(p),potion:amount32(p,POT32),resin:amount32(p,NS+'material_resin'),crystal:amount32(p,NS+'material_crystal'),read:world.getDynamicProperty(RK32+'.'+encodeURIComponent(p.name.toLowerCase()))??false}:null;log('QA32_STATE '+JSON.stringify({install:alchemyInstallStatus(),archive:alchemyStatus(),mismatch:AP32.filter(c=>typeAt(dim(),c)!==c.after).length,a:info(a32),b:info(b32),trial:trialStatus(),roads:townRouteStatus(),nodes:[typeAt(dim(),resin32),typeAt(dim(),crystal32)]}))}
function relocate32(p,q){p.teleport(q);p.clearVelocity()}
function touch32(p,m){p.lookAtBlock(m);const ok=p.interact();log('QA32_NATIVE_TAP '+ok);if(!ok)log('QA32_TAP_ADAPTER '+tap32(p,dim().getBlock(m)))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa32')return;system.run(()=>{try{const [op,who]=ev.message.split(' '),p=who==='b'?b32:a32,c=AE32[0];if(op==='state')qaState32();if(op==='install')log('QA32_INSTALL '+alchemyInstall());if(op==='conflict')dim().getBlock(c).setType(NS+'beam');if(op==='restore')dim().getBlock(c).setType(c.before);if(op==='occupy'){const c=AE32.find(c=>c.y===71&&c.after===NS+'beam');a32=gt32.spawnSimulatedPlayer({x:c.x+.5,y:71,z:c.z+.5,dimension:dim()},'QA32A','Survival')}if(op==='leave'){a32?.disconnect();b32?.disconnect();a32=b32=null}
 if(op==='players'){a32=gt32.spawnSimulatedPlayer({x:83.5,y:71,z:-8.5,dimension:dim()},'QA32A','Survival');b32=gt32.spawnSimulatedPlayer({...EN32,dimension:dim()},'QA32B','Survival')}
 if(op==='resinPos')relocate32(p,{x:86.5,y:71,z:23.5});
 if(op==='crystalPos')relocate32(p,{x:92.5,y:71,z:24.5});
 if(op==='resin'||op==='crystal'){const q=op==='resin'?resin32:crystal32;p.lookAtBlock(q);const yes=p.interact();log('QA32_FORAGE_NATIVE '+yes);if(!yes)log('QA32_FORAGE_ADAPTER '+fieldTap(p,dim().getBlock(q)))}
 if(op==='benchPos')relocate32(p,{x:83.5,y:71,z:-8.5});
 if(op==='bench'){p.lookAtBlock(AB32);log('QA32_NATIVE_BENCH '+p.interactWithBlock(AB32))}
 if(op==='entry'){relocate32(p,EN32)} // test starts at the outdoor entry; descent is physical.
 if(op==='descend'){p.navigateToLocation({x:89.5,y:63,z:-12.5},1)}
 if(op==='step'){const i=Number(ev.message.split(' ')[2]);p.navigateToLocation({x:89.5,y:70-i,z:-5.5-i},1)}
 if(op==='runePos')p.navigateToLocation({x:86.5,y:63,z:-13.5},1);
 if(op==='rune')touch32(p,AR32);
 if(op==='seedPotion'){const slot=Array.from({length:9},(_,i)=>i).find(i=>!inv32(p).getItem(i));if(slot===undefined)throw Error('no empty fixture slot');p.selectedSlotIndex=slot;inv32(p).setItem(slot,new ItemStack(POT32,1));log('QA32_FIXTURE_POTION native craft UI not emulated')}
 if(op==='drink'){log('QA32_DRINK_START '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='archivePos')p.navigateToLocation({x:82.5,y:63,z:-14.5},1);
 if(op==='archive')touch32(p,AA32);
 if(op==='back'){p.navigateToLocation(EN32,1)}
 }catch(e){log('QA32_ERROR '+e+' '+e.stack)}})});

// Scratch-only BDS contract-exchange QA, never shipped as a runtime script.
import * as gt33 from '@minecraft/server-gametest';
import {EXCHANGE_COUNTER as counter33,tradeAtCounter as at33} from './trade_venue.js';
import {captureSummon as seed33,readSummonLedger as ledger33} from './summon_ledger.js';
import {handleSummonChat as chat33} from './summon_game.js';
let a33=null,b33=null;
const q33a={x:-9.5,y:71,z:5.5},q33b={x:-10.5,y:71,z:4.5};
function info33(p){return p?{pos:p.location,at:at33(p),s:ledger33(world,p),sneak:p.isSneaking}:null}
function state33(){log('QA33_STATE '+JSON.stringify({a:info33(a33),b:info33(b33),counter:typeAt(dim(),counter33),trial:trialStatus(),roads:townRouteStatus(),alchemy:alchemyInstallStatus()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa33'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b33:a33;
 if(op==='players'){a33=gt33.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA33A','Survival');b33=gt33.spawnSimulatedPlayer({x:11.5,y:71,z:20.5,dimension:dim()},'QA33B','Survival');world.setTimeOfDay(3000);for(const q of [a33,b33]){const s=ledger33(world,q);if(!s.creatures.length&&!seed33(world,q,{species:'mete',kind:'craft',wildId:'qa33:'+q.name,evidenceId:'qa33:'+q.name}).ok)throw Error('seed');q.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));q.selectedSlotIndex=0}}
 if(op==='state')state33();
 if(op==='near'){p.teleport(who==='b'?q33b:q33a);p.clearVelocity();p.lookAtBlock(counter33)}
 if(op==='away'){p.teleport(who==='b'?{x:11.5,y:71,z:20.5}:{x:9.5,y:71,z:20.5});p.clearVelocity()}
 if(op==='offer'){const a=ledger33(world,a33).creatures[0],b=ledger33(world,b33).creatures[0];log('QA33_PROPOSE '+chat33(world,a33,'召喚獣:交換 | '+b33.name+' | '+a.id+' | '+b.id))}
 if(op==='accept'){const o=ledger33(world,b33).offers.find(v=>v.direction==='received');if(!o)throw Error('missing offer');log('QA33_ACCEPT '+chat33(world,b33,'召喚獣:承諾 '+o.id))}
 if(op==='tap'){p.lookAtBlock(counter33);log('QA33_NATIVE_COUNTER '+p.interact())}
 if(op==='sneak'){p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});p.isSneaking=true;log('QA33_NATIVE_SNEAK '+p.isSneaking+' '+p.useItemInSlot(0))}
 if(op==='stand'){p.isSneaking=false;p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA33_NATIVE_USE '+p.useItemInSlot(0))}
 if(op==='leave'){a33?.disconnect();b33?.disconnect();a33=b33=null}
 }catch(e){log('QA33_ERROR '+e+' '+e.stack)}})});


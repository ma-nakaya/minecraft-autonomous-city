import {captureSummon as cap63} from './summon_ledger.js';
import {tradeInventory as iv63,writeInventorySlot as edit63} from './trade_inventory.js';
import * as gt63 from '@minecraft/server-gametest';
let a63,b63;
function ground63(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const row63=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue}:null;
function state63(){log('QA63_STATE '+JSON.stringify({reed:reedLifeStatus(),old:northwoodLifeStatus(),a:row63(a63),b:row63(b63)}))}
function loc63(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa63')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')state63();
 if(op==='players'){a63=gt63.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA63A','Survival');b63=gt63.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA63B','Survival');ground63(a63);ground63(b63);system.runTimeout(()=>{loc63(a63,{x:317.5,y:-53,z:95.5});loc63(b63,{x:346.5,y:-56,z:101.5})},10)}
 if(op==='observe')loc63(a63,{x:305.5,y:-53,z:96.5});
 if(op==='attack')loc63(a63,{x:322.5,y:-53,z:95.5});
 if(op==='summon'){edit63(iv63(a63),{slot:0,item:{type:NS+'binding_whistle',amount:1}});a63.selectedSlotIndex=0;const r=cap63(world,a63,{species:'mete',kind:'craft',wildId:'qa:v063:mete',evidenceId:'qa:v063:binding'});if(!r.ok)throw Error('capture');handleSummonChat(world,a63,'召喚獣: 召喚 '+r.creature.id);log('QA63_SUMMON '+r.creature.id)}
 if(op==='staff'){edit63(iv63(a63),{slot:1,item:{type:NS+'guard_staff',amount:1}});a63.selectedSlotIndex=1}
 if(op==='hit'){const e=dim().getEntities({type:NS+'reed_stalker',location:a63.location,maxDistance:5})[0];if(e){a63.lookAtEntity(e);a63.moveRelative(0,1,.4);system.runTimeout(()=>{a63.stopMoving();a63.lookAtEntity(e);log('QA63_HIT '+a63.interactWithEntity(e))},8)}}
 if(op==='north')loc63(a63,{x:318.5,y:-55,z:60.5});
 if(op==='south')loc63(a63,{x:306.5,y:-55,z:134.5});
 if(op==='forest'){loc63(a63,{x:249.5,y:-53,z:-300.5});loc63(b63,{x:249.5,y:-53,z:-298.5})}
 if(op==='leave'){a63?.disconnect();b63?.disconnect();a63=b63=null}
 }catch(e){log('QA63_ERROR '+e+' '+e.stack)}})});

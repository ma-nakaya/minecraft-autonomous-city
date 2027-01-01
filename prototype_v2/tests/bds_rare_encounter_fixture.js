import * as gt79 from '@minecraft/server-gametest';
import {rareKey as k79,rareReceipt as rec79,SPAWN as spawn79} from './rare_encounter_rules.js';
import {captureSummon as cap79,readSummonLedger as ledger79} from './summon_ledger.js';
import {activeCompanion as bond79} from './trial_rules.js';
let a79,b79;
function ground79(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function info79(p){if(!p)return null;const b=bond79(world,p,100,false);return {loc:p.location,hp:p.getComponent('minecraft:health').currentValue,record:rec79(world.getDynamicProperty(k79(p.name)),p.name),ledger:ledger79(world,p),comp:b?{id:b.entity.id,loc:b.entity.location,hp:b.entity.getComponent('minecraft:health').currentValue}:null}}
function relocate79(p,x,z){p.teleport({x,y:-57,z});p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa79')return;system.run(()=>{try{
 const op=ev.message;if(op==='players'){a79=gt79.spawnSimulatedPlayer({x:323.5,y:-57,z:-249.5,dimension:dim()},'QA79A','Survival');b79=gt79.spawnSimulatedPlayer({x:325.5,y:-57,z:-247.5,dimension:dim()},'QA79B','Survival');ground79(a79);ground79(b79);relocate79(a79,323.5,-249.5);relocate79(b79,325.5,-247.5);a79.lookAtLocation({...spawn79,y:-56});b79.lookAtLocation({...spawn79,y:-56})}
 if(op==='state')log('QA79_STATE '+JSON.stringify({rare:rareStatus(),a:info79(a79),b:info79(b79),time:world.getTimeOfDay()}))
 if(op==='summon'){const inv=a79.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'binding_whistle',1));a79.selectedSlotIndex=0;const l=ledger79(world,a79);if(!l.creatures.length){const r=cap79(world,a79,{species:'mete',kind:'craft',wildId:'qa79:mete',evidenceId:'qa79:binding'});if(!r.ok)throw Error('contract fixture')};a79.lookAtLocation({x:a79.location.x,y:-53,z:a79.location.z});log('QA79_SWING '+a79.attack());system.runTimeout(()=>a79.lookAtLocation({...spawn79,y:-56}),8)}
 if(op==='escape'){a79.lookAtLocation({x:a79.location.x,y:-55.5,z:-253.5});a79.moveRelative(0,1,.75);system.runTimeout(()=>a79.stopMoving(),20)}
 if(op==='fatal'){const e=dim().getEntities({type:NS+'dusk_maw',location:spawn79,maxDistance:15})[0];if(!e)throw Error('no rare entity');log('QA79_TEST_FATAL '+e.applyDamage(100,{cause:'entityAttack',damagingEntity:a79}))}
 if(op==='roadB')relocate79(b79,325.5,-252.5)
 if(op==='leave'){a79?.disconnect();b79?.disconnect();a79=b79=null}
 }catch(e){log('QA79_ERROR '+e+' '+e.stack)}})});

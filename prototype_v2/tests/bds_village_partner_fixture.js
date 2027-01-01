import * as gt107 from '@minecraft/server-gametest';
import {captureSummon as cap107,readSummonLedger as ledger107,recordSummonActivity as xp107} from './summon_ledger.js';
import {activeCompanion as active107} from './trial_rules.js';
import {harvestPartnerKey as key107} from './summon_ability_rules.js';
let a107,b107;
function ground107(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function seed107(p){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;const r=cap107(world,p,{species:'mete',kind:'craft',wildId:'qa107:'+p.name,evidenceId:'qa107:cap:'+p.name});if(!r.ok)throw Error('capture fixture');return r.creature.id}
function xp107fixture(p){const id=ledger107(world,p).active;for(let i=0;i<3;i++)if(!xp107(world,p,{creatureId:id,evidenceId:'qa107:xp:'+p.name+':'+i,kind:'battle'}).ok)throw Error('xp fixture')}
function loc107(p,x,z){const q={x,y:-54,z};if(!bodyClear(dim(),q))throw Error('blocked approach');p.teleport(q);p.clearVelocity()}
function info107(p){if(!p)return null;const a=active107(world,p,30,false);return {loc:p.location,ledger:ledger107(world,p),hunger:p.getComponent('minecraft:player.hunger').currentValue,cooldown:world.getDynamicProperty(key107(p.name))??null,comp:a?{id:a.entity.id,loc:a.entity.location,harvesting:a.entity.getProperty(NS+'harvesting')}:null}}
function state107(){const es=dim().getEntities({type:NS+'village_resident'}).map(e=>({tag:e.getTags(),loc:e.location,carry:e.getProperty(NS+'carrying'),working:e.getProperty(NS+'working')}));log('QA107_STATE '+JSON.stringify({village:villageStatus(),a:info107(a107),b:info107(b107),entities:es,crop:typeAt(dim(),{x:303,y:-54,z:-39}),grain:typeAt(dim(),{x:277,y:-54,z:-74}),meal:typeAt(dim(),{x:274,y:-54,z:-71})}))}
function tap107(p){const t={x:303,y:-54,z:-39};p.lookAtBlock(t);log('QA107_NATIVE_TAP '+p.name+' '+p.interactWithBlock(t))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa107')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b107:a107;
 if(op==='players'||op==='rejoin'){a107=gt107.spawnSimulatedPlayer({x:303.5,y:-54,z:-41.5,dimension:dim()},'QA107A','Survival');b107=gt107.spawnSimulatedPlayer({x:301.5,y:-54,z:-40.5,dimension:dim()},'QA107B','Survival');ground107(a107);ground107(b107);if(op==='players'){seed107(a107);seed107(b107)}}
 if(op==='state')state107();
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='summon'){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA107_NATIVE_SWING '+p.name+' '+p.attack())}
 if(op==='xp')xp107fixture(p);
 if(op==='tap')tap107(p);
 if(op==='start'){world.setTimeOfDay(1000);tap107(a107)}
 if(op==='remote'){loc107(p,306.5,-42.5);tap107(p)}
 if(op==='near'){loc107(p,303.5,-41.5)}
 if(op==='bNear'){loc107(b107,304.5,-41.5)}
 if(op==='occupy'){b107.teleport({x:303.5,y:-54,z:-38.5});b107.clearVelocity();log('QA107_PHYSICAL_OCCUPY '+JSON.stringify(b107.location))}
 if(op==='inn')loc107(p,286.5,-76.5);
 if(op==='leave'){a107?.disconnect();b107?.disconnect();a107=b107=null}
 }catch(e){log('QA107_ERROR '+e+' '+e.stack)}})});

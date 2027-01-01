// Scratch-only test fixture. No production owner or IDs baked into runtime.
import {EAST_PLAN as E39} from './east_plan.js';
import {saveCoastDiscovery as coast39} from './coast_rules.js';
import {groundTravel as travel39} from './ocean.js';
import * as gt39 from '@minecraft/server-gametest';
import {loadedWild as wild39} from './ecology.js';
import {readSummonLedger as ledger39,retireInitialDuplicates as retire39,SUMMON_KEY as key39} from './summon_ledger.js';
import {readTrial as trial39} from './trial_rules.js';
import {EXCHANGE_COUNTER as counter39} from './trade_venue.js';
let a39=null,b39=null;
function info39(p){return p?ledger39(world,p):null}
function state39(){log('QA39_STATE '+JSON.stringify({a:info39(a39),b:info39(b39),wild:wild39(dim()).filter(x=>x.slot.species==='rekkyu').map(x=>({id:x.slot.id,pos:x.e.location,hp:x.e.getComponent('minecraft:health')?.currentValue})),trial:trial39(world)}))}
function move39(p,q){p.teleport(q);p.clearVelocity()}
function at39(p){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]]){const q={x:counter39.x+x+.5,y:counter39.y,z:counter39.z+z+.5};if(clearAt(dim(),q)){move39(p,q);p.lookAtBlock(counter39);return}}throw Error('no shop approach')}
function prep39(p){p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa39')return;system.run(()=>{try{
 const [op,arg,...ids]=ev.message.split(' '),p=arg==='b'?b39:a39;
 if(op==='players'){a39=gt39.spawnSimulatedPlayer({x:16.5,y:71,z:23.5,dimension:dim()},'QA39A','Survival');b39=gt39.spawnSimulatedPlayer({x:76.5,y:71,z:25.5,dimension:dim()},'QA39B','Survival');prep39(a39);prep39(b39)}
 if(op==='ground'){if(!coast39(world,p,'shore')||!coast39(world,p,'reef'))throw Error('coast prereq');move39(p,{x:9.5,y:50,z:-82.5});if(!travel39(p,'down'))throw Error('descent');const h=new Map(E39.height.map(([x,z,y])=>[x+','+z,y]));const x=arg==='b'?135:119,z=arg==='b'?-162:-188;move39(p,{x:x+.5,y:h.get(x+','+z)+1,z:z+.5})}
 if(op==='eastkill'){const s=E39.slots.find(x=>x.id===ids[0]),e=dim().getEntities({type:NS+'cinderling'}).find(e=>e.getTags().some(t=>t.startsWith('east:'+ids[0]+':')));if(!e)throw Error('east missing');for(const [x,z] of [[2,0],[-2,0],[0,2],[0,-2]]){const q={x:e.location.x+x,y:e.location.y,z:e.location.z+z};if(clearAt(dim(),q)&&canSee(dim(),q,e.location)){move39(p,q);p.lookAtEntity(e);log('QA39_EAST_DEATH '+ids[0]+' '+e.applyDamage(100,{cause:'entityAttack',damagingEntity:p}));return}}throw Error('no east approach')}
 if(op==='eaststate')log('QA39_EAST '+JSON.stringify(eastWildStatus()));
 if(op==='claimEast'){at39(p);log('QA39_EAST_CLAIM '+arg+' '+handleSummonChat(world,p,'召喚獣:契約 cinderling'))}
 if(op==='state')state39();
 if(op==='claim'){at39(p);log('QA39_CLAIM '+arg+' '+handleSummonChat(world,p,'召喚獣:契約 rekkyu'))}
 if(op==='remote')log('QA39_REMOTE '+arg+' '+handleSummonChat(world,p,'召喚獣:契約 rekkyu'));
 if(op==='kill'){const e=wild39(dim()).find(v=>v.slot.id===ids[0])?.e;if(!e)throw Error('no wild');for(const [x,z] of [[2,0],[-2,0],[0,2],[0,-2]]){const q={x:e.location.x+x,y:e.location.y,z:e.location.z+z};if(clearAt(dim(),q)&&canSee(dim(),q,e.location)){move39(p,q);p.lookAtEntity(e);log('QA39_DEATH '+ids[0]+' '+e.applyDamage(100,{cause:'entityAttack',damagingEntity:p}));return}}throw Error('no approach')}
 if(op==='leave'){a39?.disconnect();b39?.disconnect();a39=b39=null}
 if(op==='retire'){if(world.getAllPlayers().length)throw Error('empty world required');const t=trial39(world),raw=JSON.parse(world.getDynamicProperty(key39));if(!t||t.encounter)throw Error('trial state unavailable');const protectedIds=t.cleared.map(c=>c.cid);const before=ledger39(world,{name:arg});const r=retire39(world,{name:arg},ids,protectedIds);const after=ledger39(world,{name:arg});const now=JSON.parse(world.getDynamicProperty(key39));log('QA39_RETIRE '+JSON.stringify({r,before,after,beforeCount:raw.creatures.length,afterCount:now.creatures.length,trialSame:JSON.stringify(t)===JSON.stringify(trial39(world)),foreignSame:JSON.stringify(raw.creatures.filter(c=>c.owner!==arg))===JSON.stringify(now.creatures.filter(c=>c.owner!==arg))}))}
 }catch(e){log('QA39_ERROR '+e+' '+e.stack)}})});

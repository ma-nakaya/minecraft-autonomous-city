import * as gt134 from '@minecraft/server-gametest';
import {MARKS as M134,ROOT_PAD as PAD134,LENS as L134,VANE as V134} from './trial_trail.js';
import {personal as person134,readTrial as ledgerTrial134,activeCompanion as companion134} from './trial_rules.js';
import {captureSummon as cap134,readSummonLedger as summons134} from './summon_ledger.js';
import {trialSummary as summary134} from './trial.js';
import {visibleBlock as vis134} from './investigation.js';
let a134,b134;
const mark134=id=>[...M134,PAD134,L134,V134].find(v=>v.id===id);
function approach134(p,m){p.stopMoving();const y=m.y===70?71:m.y;for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const q={x:m.x+x+.5,y,z:m.z+z+.5};if(!clearAt(dim(),q))continue;p.teleport(q);p.clearVelocity();if(!vis134(p,m,.35,4))continue;p.lookAtBlock(m);return}throw Error('no observed approach '+m.id)}
function tap134(p,id){const m=mark134(id);if(!m)throw Error('mark');approach134(p,m);log('QA134_NATIVE '+p.name+' '+id+' '+p.interactWithBlock(m))}
function info134(p){if(!p)return null;const c=companion134(world,p,18,false);return {loc:p.location,personal:person134(p,world),summary:summary134(p),ledger:summons134(world,p),comp:c?{loc:c.entity.location,type:c.entity.typeId,hp:c.entity.getComponent('minecraft:health')?.currentValue}:null}}
function spawn134(){a134=gt134.spawnSimulatedPlayer({x:12.5,y:71,z:19.5,dimension:dim()},'QA134A','Survival');b134=gt134.spawnSimulatedPlayer({x:10.5,y:71,z:19.5,dimension:dim()},'QA134B','Survival')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa134'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,who,id]=ev.message.split(' '),p=who==='b'?b134:a134;
 if(op==='players')spawn134();
 if(op==='tap')tap134(p,id);
 if(op==='summon'){const c=cap134(world,p,{species:'mete',kind:'craft',wildId:'qa134:starter',evidenceId:'qa134:starter'});if(!c.ok)throw Error('starter '+JSON.stringify(c));approach134(p,PAD134);const inv=p.getComponent('minecraft:inventory').container;inv.setItem(3,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=3;p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});p.attack();log('QA134_SUMMON '+JSON.stringify(c))}
 if(op==='lamp'){p.getComponent('minecraft:inventory').container.setItem(4,new ItemStack(NS+'field_lantern',1));p.selectedSlotIndex=4}
 if(op==='state'){log('QA134_STATE '+JSON.stringify({a:info134(a134),b:info134(b134),trial:ledgerTrial134(world),status:trialStatus(),lens:typeAt(dim(),L134),vane:typeAt(dim(),V134),pad:typeAt(dim(),PAD134),wind:dim().getBlock(mark134('wind'))?.getRedstonePower?.()}))}
 if(op==='leave'){a134?.disconnect();b134?.disconnect();a134=b134=null}
 }catch(e){log('QA134_ERROR '+e+' '+e.stack)}})});

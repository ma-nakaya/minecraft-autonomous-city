import * as gt108 from '@minecraft/server-gametest';
import {readSummonLedger as led108} from './summon_ledger.js';
import {activeCompanion as active108} from './trial_rules.js';
import {companionOwnerFor as owner108} from './summon_game.js';
import {mineWildStatus as wild108} from './mine_wildlife.js';
let a108,b108;
const N108='lanternmap:',distance108=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function loc108(p,q){if(!bodyClear(dim(),q))throw Error('blocked player approach '+JSON.stringify(q));p.teleport(q);p.clearVelocity()}
function info108(p){if(!p)return null;const a=active108(world,p,30,false),l=led108(world,p);return {loc:p.location,hp:p.getComponent('minecraft:health').currentValue,hunger:p.getComponent('minecraft:player.hunger').currentValue,ledger:l,comp:a?{loc:a.entity.location,type:a.entity.typeId,tag:a.entity.getTags(),owner:owner108(a.entity)?.name??null,hp:a.entity.getComponent('minecraft:health').currentValue}:null}}
function state108(){const mobs=dim().getEntities({type:N108+'mine_claw',location:{x:22.5,y:51,z:-23.5},maxDistance:12}).map(e=>({hp:e.getComponent('minecraft:health').currentValue,loc:e.location,tags:e.getTags()}));const bond=dim().getEntities({type:N108+'bond_mine_claw'}).map(e=>({tags:e.getTags(),loc:e.location,hp:e.getComponent('minecraft:health').currentValue}));log('QA108_STATE '+JSON.stringify({a:info108(a108),b:info108(b108),mobs,bond,life:wild108()}))}
function staff108(p){p.getComponent('minecraft:inventory').container.setItem(1,new ItemStack(N108+'guard_staff',1));p.selectedSlotIndex=1}
function strike108(p){const e=dim().getEntities({type:N108+'mine_claw',location:{x:22.5,y:51,z:-23.5},maxDistance:12}).filter(e=>e.getTags().some(t=>t.startsWith('mine:claw'))).sort((a,b)=>a.getTags().join().localeCompare(b.getTags().join()))[0];if(!e)throw Error('no wild claw');const a=e.location;const q=[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>bodyClear(dim(),v)&&canSee(dim(),a,v));if(!q)throw Error('no actual strike approach');loc108(p,q);p.lookAtEntity(e);if(p.getComponent('minecraft:health').currentValue<8)p.getComponent('minecraft:health').setCurrentValue(20);log('QA108_STAFF '+JSON.stringify(playerAttack(world,p,e,Date.now(),true)))}
function shop108(p){loc108(p,{x:p.name.endsWith('B')?-3.5:-4.5,y:71,z:-18.5});p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(N108+'binding_whistle',1));p.selectedSlotIndex=0;p.lookAtBlock({x:-5,y:71,z:-20})}
function summon108(p){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA108_SWING '+p.name+' '+p.attack())}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa108')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b108:a108;
 if(op==='players'){a108=gt108.spawnSimulatedPlayer({x:22.5,y:51,z:-25.5,dimension:dim()},'QA108A','Survival');b108=gt108.spawnSimulatedPlayer({x:27.5,y:51,z:-30.5,dimension:dim()},'QA108B','Survival');staff108(a108);staff108(b108)}
 if(op==='rejoin'){a108=gt108.spawnSimulatedPlayer({x:-4.5,y:71,z:-18.5,dimension:dim()},'QA108A','Survival');b108=gt108.spawnSimulatedPlayer({x:-3.5,y:71,z:-18.5,dimension:dim()},'QA108B','Survival');shop108(a108);shop108(b108)}
 if(op==='state')state108();
 if(op==='strike')strike108(p);
 if(op==='shop')shop108(p);
 if(op==='claim'){shop108(p);log('QA108_CONTRACT '+p.name+' '+handleSummonChat(world,p,'召喚獣:契約 mine_claw'))}
 if(op==='summon')summon108(p);
 if(op==='mine'){loc108(p,{x:22.5,y:51,z:-25.5});p.getComponent('minecraft:health').setCurrentValue(20);p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(N108+'binding_whistle',1));p.selectedSlotIndex=0}
 if(op==='chamber'){loc108(p,{x:22.5,y:51,z:-23.5})}
 if(op==='follow'){const a=active108(world,p,30,false);if(!a)throw Error('no own claw');const o=p.location;const q=[[8,0],[-8,0],[0,8],[0,-8],[6,5],[-6,5]].map(([x,z])=>({x:o.x+x,y:o.y,z:o.z+z})).find(q=>bodyClear(dim(),q)&&canSee(dim(),o,q));if(!q)throw Error('no safe follow approach');loc108(p,q)}
 if(op==='leave'){a108?.disconnect();b108?.disconnect();a108=b108=null}
 }catch(e){log('QA108_ERROR '+e+' '+e.stack)}})});

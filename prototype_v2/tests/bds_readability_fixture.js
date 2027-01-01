// Scratch actual BDS hunger, food, native swing and inn use.
import {parseSummonChat as parse41} from './summon_game.js';
import {EXCHANGE_COUNTER as counter41} from './trade_venue.js';
import * as gt40 from '@minecraft/server-gametest';
import {captureSummon as cap40,readSummonLedger as led40} from './summon_ledger.js';
import {activeCompanion as comp40} from './trial_rules.js';
import {hungerSnapshot as hunger40} from './hunger_rules.js';
let a40=null,b40=null;
function p40(p){const h=hunger40(p),s=led40(world,p),e=comp40(world,p,100,false),inv=p.getComponent('minecraft:inventory').container;return {hunger:h?.value??null,max:h?.max??null,hp:p.getComponent('minecraft:health').currentValue,s,comp:e?.entity.id??null,tag:e?.entity.nameTag??null,food:Array.from({length:inv.size},(_,i)=>inv.getItem(i)).filter(x=>x?.typeId===NS+'trail_ration').reduce((n,x)=>n+x.amount,0),loc:p.location}}
function state40(){log('QA40_STATE '+JSON.stringify({a:p40(a40),b:p40(b40)}))}
function prep40(p){const r=cap40(world,p,{species:'mete',kind:'craft',wildId:'qa40:'+p.name,evidenceId:'qa40:'+p.name});if(!r.ok)throw Error('seed');p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5})}
function inn40(p){const q={x:-16,y:71,z:-5};for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){const v={x:q.x+x+.5,y:q.y,z:q.z+z+.5};if(clearAt(dim(),v)){p.teleport(v);p.clearVelocity();p.lookAtBlock(q);log('QA40_INN '+p.interactWithBlock(q));return}}throw Error('no seat approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa40')return;system.run(()=>{try{
 const [op,who,val]=ev.message.split(' '),p=who==='b'?b40:a40;
 if(op==='players'){a40=gt40.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA40A','Survival');b40=gt40.spawnSimulatedPlayer({x:19.5,y:71,z:20.5,dimension:dim()},'QA40B','Survival');prep40(a40);prep40(b40)}
 if(op==='state')state40();
 if(op==='menu'){p.selectedSlotIndex=0;p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA40_MENU '+p.useItemInSlot(0))}
 if(op==='aliases')log('QA40_ALIASES '+JSON.stringify(['召喚獣:カスミ','召喚獣:霞背獣','召喚獣:落ち枝さがし','召喚獣:採食探索'].map(parse41)))
 if(op==='shop'){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]]){const q={x:counter41.x+x+.5,y:counter41.y,z:counter41.z+z+.5};if(clearAt(dim(),q)){p.teleport(q);p.clearVelocity();p.lookAtBlock(counter41);log('QA40_SHOP '+p.interactWithBlock(counter41));return}}throw Error('no shop approach')}
 if(op==='npc'){const e=actorMap().get('oru');if(!e)throw Error('resident missing');for(const [x,z] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[2,0]]){const q={x:e.location.x+x,y:e.location.y,z:e.location.z+z};if(clearAt(dim(),q)&&canSee(dim(),q,e.location)){p.teleport(q);p.clearVelocity();p.lookAtEntity(e);log('QA40_NPC '+p.interactWithEntity(e));return}}throw Error('resident approach')}
 if(op==='hunger'){const h=hunger40(p);if(!h||!h.c.setCurrentValue(Number(val)))throw Error('hunger not writable');log('QA40_SET '+h.c.currentValue)}
 if(op==='swing'){p.selectedSlotIndex=0;p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA40_SWING '+p.attack())}
 if(op==='same'){const c=led40(world,p).creatures[0];log('QA40_SAME '+handleSummonChat(world,p,'召喚獣:召喚 '+c.id))}
 if(op==='eat'){p.selectedSlotIndex=1;p.getComponent('minecraft:inventory').container.setItem(1,new ItemStack(NS+'trail_ration',1));log('QA40_EAT '+p.useItemInSlot(1))}
 if(op==='inn')inn40(p);
 if(op==='leave'){a40?.disconnect();b40?.disconnect();a40=b40=null}
 }catch(e){log('QA40_ERROR '+e+' '+e.stack)}})});

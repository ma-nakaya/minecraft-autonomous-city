import * as gt109 from '@minecraft/server-gametest';
import {readSummonLedger as led109,recordDefeatProof as proof109,claimDefeatContract as claim109,recordSummonActivity as xp109} from './summon_ledger.js';
import {activeCompanion as active109} from './trial_rules.js';
let a109,b109;
function seed109(p){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;for(let i=0;i<2;i++)if(!proof109(world,p,{species:'mine_claw',wildId:'qa109:'+p.name+':'+i,evidenceId:'qa109:proof:'+p.name+':'+i}).ok)throw Error('proof fixture');if(!claim109(world,p,'mine_claw').ok)throw Error('contract fixture')}
function loc109(p,q){if(!bodyClear(dim(),q))throw Error('blocked approach '+JSON.stringify(q));p.teleport(q);p.clearVelocity()}
function info109(p){if(!p)return null;const a=active109(world,p,30,false),l=led109(world,p),inv=p.getComponent('minecraft:inventory').container;let count=0;for(let i=0;i<inv.size;i++){const item=inv.getItem(i);if(item?.typeId===NS+'material_crystal')count+=item.amount}return {loc:p.location,ledger:l,count,hunger:p.getComponent('minecraft:player.hunger').currentValue,comp:a?{loc:a.entity.location,warning:a.entity.getProperty(NS+'warning'),type:a.entity.typeId}:null}}
function tap109(p,q){p.lookAtBlock(q);log('QA109_TAP_PRE '+JSON.stringify({name:p.name,visible:clawVeinVisible(p,p.dimension.getBlock(q)),rock:clawVeinRock(p.dimension.getBlock(q)),loc:p.location,held:p.getComponent('minecraft:inventory').container.getItem(p.selectedSlotIndex)?.typeId}));log('QA109_NATIVE_TAP '+p.name+' '+p.interactWithBlock(q))}
function state109(){log('QA109_STATE '+JSON.stringify({a:info109(a109),b:info109(b109),vein:clawVeinStatus(),work:clawAbilityStatus(),diagnostic:clawAbilityDiagnostic()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa109')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b109:a109;
 if(op==='players'||op==='rejoin'){a109=gt109.spawnSimulatedPlayer({x:23.5,y:51,z:-28.5,dimension:dim()},'QA109A','Survival');b109=gt109.spawnSimulatedPlayer({x:24.5,y:51,z:-30.5,dimension:dim()},'QA109B','Survival');if(op==='players'){seed109(a109);seed109(b109)}}
 if(op==='state')state109();
 if(op==='summon'){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA109_SWING '+p.name+' '+p.attack())}
 if(op==='follow')log('QA109_FOLLOW '+handleSummonChat(world,p,'召喚獣:追従'));
 if(op==='xp'){const id=led109(world,p).active;for(let i=0;i<3;i++)if(!xp109(world,p,{creatureId:id,evidenceId:'qa109:xp:'+p.name+':'+i,kind:'battle'}).ok)throw Error('xp fixture')}
 if(op==='near'){loc109(p,{x:22.5,y:51,z:-28.5})}
 if(op==='remote'){loc109(p,{x:33.5,y:51,z:-30.5})}
 if(op==='tap')tap109(p,{x:20,y:52,z:-29});
 if(op==='sample'){loc109(p,{x:21.5,y:51,z:-28.5});tap109(p,{x:19,y:51,z:-29})}
 if(op==='leave'){a109?.disconnect();b109?.disconnect();a109=b109=null}
 }catch(e){log('QA109_ERROR '+e+' '+e.stack)}})});

let watch109=false;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(isServerEvent(ev)&&ev.id===NS+'qa109_watch')watch109=true});
system.runInterval(()=>{if(watch109){const v=clawVeinStatus();if(v.record?.phase==='pending'&&v.rocks.some(t=>t===NS+'claw_rock')){watch109=false;log('QA109_PENDING_PHYSICAL '+JSON.stringify(v));}}},1);

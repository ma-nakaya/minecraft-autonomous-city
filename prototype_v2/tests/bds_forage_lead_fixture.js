// Isolated, real ready field node and actual manifested companion; XP fixture only.
import * as gt38 from '@minecraft/server-gametest';
import {captureSummon as cap38,readSummonLedger as led38,recordSummonActivity as xp38} from './summon_ledger.js';
import {activeCompanion as comp38} from './trial_rules.js';
import {requestForageSense as sense38,forageLeadStatus as lead84} from './summon_game.js';
let a38=null,b38=null;
function summon38(p){p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});p.attack()}
function seed38(p){const r=cap38(world,p,{species:'mete',kind:'craft',wildId:'qa38:'+p.name,evidenceId:'qa38:'+p.name});if(!r.ok)throw Error('capture');summon38(p)}
function info38(p){if(!p)return null;const s=led38(world,p),c=comp38(world,p,20,false),near=!!comp38(world,p,7,true),inv=p.getComponent('minecraft:inventory').container;return {s,loc:p.location,near,comp:c?.entity.location??null,items:Array.from({length:inv.size},(_,i)=>{const v=inv.getItem(i);return v?[v.typeId,v.amount]:null}),cool:p.getDynamicProperty('lanternmap:summon.forage.v1')??null}}
function state38(){log('QA38_STATE '+JSON.stringify({a:info38(a38),b:info38(b38),field:fieldStatus(),leads:lead84()}))}
function spawn38(name,opts){for(const q of opts){const p={x:q[0]+.5,y:71,z:q[1]+.5};if(clearAt(dim(),p))return gt38.spawnSimulatedPlayer({...p,dimension:dim()},name,'Survival')}throw Error('no approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa38')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b38:a38;
 if(op==='players'){a38=spawn38('QA38A',[[-10,6],[-10,3],[-12,6],[-12,3],[-16,3]]);b38=spawn38('QA38B',[[-17,3],[-17,6],[-18,6],[-18,3]]);seed38(a38);seed38(b38)}
 if(op==='state')state38();
 if(op==='away'){const q=[[-7,3],[-8,3],[-8,5],[-9,7],[-10,9],[-16,9]].map(([x,z])=>({x:x+.5,y:71,z:z+.5})).find(q=>clearAt(dim(),q));if(!q)throw Error('no safe start');p.teleport(q);p.clearVelocity()}
 if(op==='xp'){const c=led38(world,p).active;for(let i=0;i<3;i++)if(!xp38(world,p,{creatureId:c,evidenceId:'qa38-battle:'+p.name+':'+i,kind:'battle'}).ok)throw Error('xp');log('QA38_LEVEL '+led38(world,p).creatures[0].level)}
 if(op==='sense')log('QA38_SENSE '+who+' '+sense38(world,p));
 if(op==='noWhistle'){p.selectedSlotIndex=1;log('QA38_SENSE '+who+' '+sense38(world,p));p.selectedSlotIndex=0}
 if(op==='approach')p.navigateToLocation({x:-12.5,y:71,z:3.5},1);
 if(op==='harvest'){p.selectedSlotIndex=1;const q={x:-14,y:71,z:3};p.lookAtBlock(q);log('QA38_NATIVE_HARVEST '+p.interactWithBlock(q));p.selectedSlotIndex=0}
 if(op==='leave'){a38?.disconnect();b38?.disconnect();a38=b38=null}
 }catch(e){log('QA38_ERROR '+e+' '+e.stack)}})});

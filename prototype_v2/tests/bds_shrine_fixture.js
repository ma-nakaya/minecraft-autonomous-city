// Scratch-only real BDS shrine construction and combat. Seed only prerequisite ownership,
// old completed trial and personal proofs; player/summon transfer, damage, exit, victory use normal adapters.
import * as gt30 from '@minecraft/server-gametest';
import {SHRINE_KEY as SK30,SHRINE_EXIT as EXIT30,SHRINE_ALTAR as ALT30,shrineInside as inside30,shrineArena as arena30,SHRINE_SPAWN as SPAWN30,SHRINE_EDITS as EDITS30} from './shrine_plan.js';
import {MARKS as TRM30,readTrial as read30,saveTrial as save30,register as reg30,savePersonal as personalSave30,personal as personalRead30,activeCompanion as comp30,loadedGuardian as guard30} from './trial_rules.js';
import {captureSummon as cap30,readSummonLedger as led30} from './summon_ledger.js';
let q30a=null,q30b=null;
const P30=n=>n==='b'?q30b:q30a;
const hp30=e=>e?.getComponent('minecraft:health')?.currentValue;
function state30(){const l=read30(world),g=guard30(dim(),l),info=p=>{if(!p)return null;const c=comp30(world,p,50,false);return {loc:p.location,hp:hp30(p),personal:personalRead30(p,world),ledger:led30(world,p),comp:c?{pos:c.entity.location,hp:hp30(c.entity),id:c.entity.id}:null}};log('QA30_STATE '+JSON.stringify({status:shrineStatus(),trail:trialStatus().trail,trial:l,guardian:g?{pos:g.location,hp:hp30(g)}:null,a:info(q30a),b:info(q30b),metrics:trialCombatMetrics()}))}
function move30(p,q){p.teleport(q);p.clearVelocity()}
function approach30(p,m){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(clearAt(dim(),q)){move30(p,q);p.lookAtBlock(m);return}}throw Error('no approach '+m.id)}
function tap30(p,id){const m=id==='gate'?TRM30[4]:id==='exit'?EXIT30:ALT30;approach30(p,m);if(p.interact())log('QA30_NATIVE '+id);else log('QA30_ADAPTER '+id+' '+trialTap(p,dim().getBlock(m)))}
function whistle30(p){p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'binding_whistle',1));log('QA30_USE '+p.useItemInSlot(p.selectedSlotIndex))}
function strike30(p,raw=false){const l=read30(world),g=guard30(dim(),l);if(!g){if(!l.encounter){log('QA30_ALREADY_WON');return}throw Error('guardian missing')}const a=g.location;
 const pos=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).find(q=>arena30(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));if(!pos)throw Error('no attack approach');move30(p,pos);p.lookAtEntity(g);
 if(raw){const before=hp30(g),ok=g.applyDamage(2,{cause:'entityAttack',damagingEntity:p});log('QA30_RAW '+JSON.stringify({before,after:hp30(g),ok}));return}
 p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));log('QA30_HIT '+p.useItemInSlot(p.selectedSlotIndex))
}
function seed30(p,name){const old=led30(world,p);if(old.creatures.length)return old.creatures[0];const c=cap30(world,p,{species:'mete',kind:'craft',wildId:'qa30:'+name,evidenceId:'qa30:'+name});if(!c.ok)throw Error('seed ownership');return c.creature}
function spawn30(){q30a=gt30.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA30A','Survival');q30b=gt30.spawnSimulatedPlayer({x:19.5,y:71,z:20.5,dimension:dim()},'QA30B','Survival')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa30')return;system.run(()=>{try{
 const [op,id,n]=ev.message.split(' '),p=P30(n||id);
 if(op==='legacy'){const old=read30(world),tmp=reg30(old,'qa30legacy','s9000',Date.now());if(!tmp||!save30(world,tmp))throw Error('legacy seed');log('QA30_LEGACY '+shrineInstallKick());if(!save30(world,old))throw Error('restore old');}
 if(op==='conflict'){const b=dim().getBlock({x:3,y:55,z:13});if(b.typeId!==NS+'stone')throw Error('probe mismatch');b.setType(NS+'beam');log('QA30_INSTALL '+shrineInstallKick())}
 if(op==='unconflict')dim().getBlock({x:3,y:55,z:13}).setType(NS+'stone');
 if(op==='occupy'){q30a=gt30.spawnSimulatedPlayer({x:12.5,y:71,z:23.5,dimension:dim()},'QA30Occupant','Survival');log('QA30_INSTALL '+shrineInstallKick())}
 if(op==='install')log('QA30_INSTALL '+shrineInstallKick());
 if(op==='start'){spawn30();seed30(q30a,'a');seed30(q30b,'b');if(!personalSave30(q30a,{v:1,clue:true,steps:['root','light','wind']},world))throw Error('seed A');}
 if(op==='oldwin'){const c=led30(world,q30b).creatures[0],old=read30(world);if(!old.cleared.some(x=>x.who==='qa30b')){const t={...old,gen:old.gen+1,cleared:[...old.cleared,{who:'qa30b',cid:c.id,gen:old.gen+1}]};if(!save30(world,t))throw Error('seed B legacy win')}}
 if(op==='whistle')whistle30(p);
 if(op==='tap')tap30(p,id);
 if(op==='walk'){p.navigateToLocation({x:15.5,y:57,z:23.5},1);log('QA30_WALK '+p.name)}
 if(op==='raw')strike30(p,true);
 if(op==='hit')strike30(p,false);
 if(op==='state')state30();
 if(op==='leave'){q30a?.disconnect();q30b?.disconnect();q30a=q30b=null}
}catch(e){log('QA30_ERROR '+e+' '+e.stack)}})});

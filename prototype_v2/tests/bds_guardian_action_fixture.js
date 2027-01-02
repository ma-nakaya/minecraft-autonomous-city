import {guardianRewardProgress as reward129Progress,guardianRewardStatus as reward129Status} from './guardian_reward.js';
import {trialCombatMetrics as metrics129,trialGuardianAttackSnapshot as attack129} from './trial.js';
import {GUARDIAN_ATTACKS as attacks129,guardianWave as wave129,guardianAttackHits as hit129} from './guardian_attack_rules.js';
// Scratch-only; real portal, movement, automatic boss, guardian HP and sealed exit.
import {handleSummonChat as chat36} from './summon_game.js';
import * as gt36 from '@minecraft/server-gametest';
import {captureSummon as cap36,readSummonLedger as led36} from './summon_ledger.js';
import {activeCompanion as comp36,MARKS as marks36,personal as pers36,savePersonal as save36,readTrial as trial36,loadedGuardian as guardian36} from './trial_rules.js';
import {shrineInside as inside36,shrineArena as arena36,SHRINE_EXIT as exit36} from './shrine_plan.js';
import {SEAL_CELLS as sealCells36,SEAL_TYPE as sealType36} from './shrine_battle_gate.js';
let a36=null,b36=null;
const inv36=p=>p.getComponent('minecraft:inventory').container;
function info36(p){if(!p)return null;const r=led36(world,p),c=comp36(world,p,100,false);return {pos:p.location,hp:p.getComponent('minecraft:health').currentValue,s:r,comp:c?{pos:c.entity.location,hp:c.entity.getComponent('minecraft:health').currentValue}:null,personal:pers36(p,world),reward:reward129Progress(p),hood:Array.from({length:inv36(p).size},(_,i)=>inv36(p).getItem(i)).filter(x=>x?.typeId===NS+"tide_hood").map(x=>({type:x.typeId,respiration:x.getComponent("minecraft:enchantable")?.getEnchantment("minecraft:respiration")?.level??null})),head:p.getComponent("minecraft:equippable")?.getEquipment("Head")?.typeId??null}}
let jump129=null,trace129=[],lastAttack129=null,auto129=false,autoTimes129=new Map(),autoJump129=new Map();
function state36(){const t=trial36(world),g=guardian36(dim(),t);log('QA36_STATE '+JSON.stringify({a:info36(a36),b:info36(b36),trial:t,g:g?{pos:g.location,hp:g.getComponent('minecraft:health').currentValue,name:g.nameTag}:null,rewardSite:reward129Status(),metrics:metrics129(),attack:attack129(),tick:system.currentTick,trace:trace129.slice(-8),sealed:sealCells36.filter(c=>typeAt(dim(),c)===sealType36).length,unloaded:sealCells36.filter(c=>typeAt(dim(),c)===null).length}))}
function move36(p,q){p.teleport(q);p.clearVelocity()}
function whistle36(p){p.selectedSlotIndex=0;inv36(p).setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA36_WHISTLE '+p.attack())}
function seed36(p){if(!led36(world,p).creatures.length&&!cap36(world,p,{species:'mete',kind:'craft',wildId:'qa36:'+p.name,evidenceId:'qa36:'+p.name}).ok)throw Error('capture fixture');if(!save36(p,{v:1,clue:true,steps:['root','light','wind']},world))throw Error('personal fixture');whistle36(p)}
function portal36(p,m){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(clearAt(dim(),q)){move36(p,q);p.lookAtBlock(m);const ok=p.interactWithBlock(m);log('QA36_NATIVE_PORTAL '+m.id+' '+ok);if(!ok)log('QA36_PORTAL_ADAPTER '+trialTap(p,dim().getBlock(m)));return}}throw Error('no portal approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa36')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b36:a36;
 if(op==='state')state36();
 if(op==='stale'){const t=trial36(world);if(t.encounter||world.getAllPlayers().length)throw Error('stale probe needs empty shrine');for(const c of sealCells36){const b=dim().getBlock(c);if(!b||b.typeId!=='minecraft:air')throw Error('stale probe conflict');b.setType(sealType36)}log('QA36_STALE_INSERTED')}
 if(op==='players'){a36=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA36A','Survival');b36=gt36.spawnSimulatedPlayer({x:19.5,y:71,z:25.5,dimension:dim()},'QA36B','Survival');seed36(a36);seed36(b36)}
 if(op==='switch'){const o=led36(world,p);const c=cap36(world,p,{species:'mete',kind:'craft',wildId:'qa37trial:'+p.name,evidenceId:'qa37trial:'+p.name});if(!c.ok)throw Error('second capture');const n=led36(world,p).creatures.find(v=>!o.creatures.some(x=>x.id===v.id));p.selectedSlotIndex=0;inv36(p).setItem(0,new ItemStack(NS+'binding_whistle',1));log('QA36_SWITCH '+chat36(world,p,'\u53ec\u559a\u7363:\u53ec\u559a '+n.id))}
 if(op==='enter')portal36(p,marks36[4]);
 if(op==='center'){p.navigateToLocation(who==='b'?{x:17,y:57,z:23.5}:{x:14.5,y:57,z:23.5},1)}
 if(op==='side'){p.navigateToLocation({x:9.5,y:57,z:22.5},1)}
 if(op==='walkAway')p.navigateToLocation({x:15.5,y:57,z:16.5},1);
 if(op==='exit')portal36(p,exit36);
 if(op==='forceExit'){move36(p,{x:15.5,y:57,z:16.5});p.lookAtBlock(exit36);log('QA36_EXIT_ATTEMPT '+trialTap(p,dim().getBlock(exit36))+' '+JSON.stringify(p.location))}
 if(op==='strike'){const g=guardian36(dim(),trial36(world));if(!g)return;const a=g.location,q=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).find(q=>arena36(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)return;move36(p,q);p.lookAtEntity(g);inv36(p).setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));log('QA36_STRIKE '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='claim'){p.stopMoving();const q={x:5,y:57,z:17};const slot=Array.from({length:9},(_,i)=>i).find(i=>!inv36(p).getItem(i));if(slot!==undefined)p.selectedSlotIndex=slot;p.lookAtBlock(q);log('QA36_REWARD_CLAIM '+p.interactWithBlock(q))}
 if(op==='hood_equip'){let index=Array.from({length:inv36(p).size},(_,i)=>i).find(i=>inv36(p).getItem(i)?.typeId===NS+'tide_hood');if(index===undefined)throw Error('hood unavailable');if(index>8){const n=[2,3,4,5,6,7,8].find(i=>!inv36(p).getItem(i));if(n===undefined)throw Error('hotbar full');inv36(p).swapItems(index,n,inv36(p));index=n}p.selectedSlotIndex=index;log('QA36_HOOD_EQUIP '+p.useItemInSlot(index))}
 if(op==='walk'){const args=ev.message.split(' ');p.navigateToLocation({x:Number(args[2]),y:Number(args[3]),z:Number(args[4])},1)}
 if(op==='auto'){auto129=true;for(const p of [a36,b36]){p.selectedSlotIndex=1;inv36(p).setItem(1,new ItemStack(NS+'guard_staff',1))}log('QA36_AUTO_START')}
 if(op==='stop'){p.stopMoving()}
 if(op==='heal'){p.getComponent('minecraft:health').resetToMaxValue()}
 if(op==='jumpwave'){jump129=who}
 if(op==='near'){const g=guardian36(dim(),trial36(world));if(!g)throw Error('guardian missing');const a=g.location;const choices=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).filter(q=>arena36(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));const q=choices.sort((x,y)=>Math.hypot(x.x-p.location.x,x.z-p.location.z)-Math.hypot(y.x-p.location.x,y.z-p.location.z))[0];if(!q)throw Error('no safe approach');p.navigateToLocation(q,1)}
 if(op==='native_strike'){const g=guardian36(dim(),trial36(world));if(!g)return;const a=g.location;if(Math.hypot(a.x-p.location.x,a.y-p.location.y,a.z-p.location.z)>4.2||!canSee(dim(),p.location,a))return;p.stopMoving();p.lookAtEntity(g);p.selectedSlotIndex=1;inv36(p).setItem(1,new ItemStack(NS+'guard_staff',1));log('QA36_NATIVE_STRIKE '+p.useItemInSlot(1))}
 if(op==='leave'){a36?.disconnect();b36?.disconnect();a36=b36=null}
 if(op==='disconnect'){p.disconnect();if(who==='b')b36=null;else a36=null}
 if(op==='rejoin'){a36=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA36A','Survival');whistle36(a36)}
 }catch(e){log('QA36_ERROR '+e+' '+e.stack)}})});


// Record actual player positions around the exact impact tick, and use a native jump input.
system.runInterval(()=>{try{
 const at=attack129(),g=guardian36(dim(),trial36(world));if(!at||!g||!a36?.isValid||!b36?.isValid)return;
 if(at.started!==lastAttack129){lastAttack129=at.started;trace129.push({type:'tell',key:at.key,at:at.started,origin:at.origin,due:at.due,a:a36.location,b:b36.location,hp:[info36(a36).hp,info36(b36).hp],g:g.location});log('QA36_ATTACK_TELL '+JSON.stringify(trace129[trace129.length-1]))}
 if(jump129&&wave129(at.key)&&system.currentTick>=at.due-5&&system.currentTick<at.due){const p=jump129==='b'?b36:a36;p.stopMoving();const ok=p.jump();log('QA36_NATIVE_JUMP '+JSON.stringify({tick:system.currentTick,at:at.due,ok,loc:p.location}));jump129=null}
 if(system.currentTick===at.due-1){trace129.push({type:'before',key:at.key,at:system.currentTick,a:a36.location,b:b36.location,hp:[info36(a36).hp,info36(b36).hp]});log('QA36_ATTACK_BEFORE '+JSON.stringify(trace129[trace129.length-1]))}
}catch(e){log('QA36_ERROR_JUMP '+String(e))}},1);
world.afterEvents.entityHurt.subscribe(e=>{try{if(!a36||!b36||e.damageSource?.damagingEntity?.typeId!==NS+'trial_guardian')return;const p=e.hurtEntity;const row={type:'hit',tick:system.currentTick,id:p.typeId,name:p.typeId==='minecraft:player'?p.name:null,loc:p.location,hp:p.getComponent('minecraft:health')?.currentValue,damage:e.damage};trace129.push(row);log('QA36_GUARDIAN_HIT '+JSON.stringify(row))}catch{}});

// End-to-end native input loop: seek, aim, strike, evade or jump; no teleport or heal in this controller.
system.runInterval(()=>{if(!auto129)return;try{
 const l=trial36(world),g=guardian36(dim(),l),now=system.currentTick;if(!g||!l.encounter){auto129=false;a36?.stopMoving();b36?.stopMoving();return}
 const at=attack129(),e=g.location;
 for(const p of [a36,b36]){if(!p?.isValid||p.getComponent('minecraft:health').currentValue<=0||!arena36(p.location))continue;
  const pos=p.location,dist=Math.hypot(pos.x-e.x,pos.y-e.y,pos.z-e.z),time=autoTimes129.get(p.id)??{strike:-100,move:-100};
  if(at&&wave129(at.key)&&now>=at.due-5&&now<at.due&&autoJump129.get(p.id)!==at.started){p.stopMoving();p.jump();autoJump129.set(p.id,at.started);continue}
  if(at&&!wave129(at.key)&&hit129(at,pos,e,canSee(dim(),e,pos))&&now-time.move>=10){
   const a=at.origin,dir=at.direction,options=[1,-1].map(sign=>({x:a.x+dir.z*3.7*sign,y:57,z:a.z-dir.x*3.7*sign})).filter(q=>arena36(q)&&clearAt(dim(),q)&&!hit129(at,q,e,true)).sort((x,y)=>Math.hypot(x.x-pos.x,x.z-pos.z)-Math.hypot(y.x-pos.x,y.z-pos.z));
   if(options.length){p.navigateToLocation(options[0],1);time.move=now;autoTimes129.set(p.id,time);continue}
  }
  if(at&&!wave129(at.key)&&now<at.due&&hit129(at,pos,e,true))continue;
  if(dist<=4.15&&dist>=1.4&&canSee(dim(),pos,e)&&now-time.strike>=25){p.stopMoving();p.lookAtEntity(g);p.selectedSlotIndex=1;p.useItemInSlot(1);time.strike=now;autoTimes129.set(p.id,time);continue}
  if((dist>4.15||!canSee(dim(),pos,e))&&now-time.move>=12){const qs=[];for(let i=0;i<8;i++){const v=i*Math.PI/4;qs.push({x:e.x+Math.cos(v)*3.7,y:57,z:e.z+Math.sin(v)*3.7})}const q=qs.filter(q=>arena36(q)&&clearAt(dim(),q)&&canSee(dim(),q,e)).sort((x,y)=>Math.hypot(x.x-pos.x,x.z-pos.z)-Math.hypot(y.x-pos.x,y.z-pos.z))[0];if(q){p.navigateToLocation(q,1);time.move=now;autoTimes129.set(p.id,time)}}
 }
}catch(e){log('QA36_AUTO_ERROR '+String(e));auto129=false}},1);

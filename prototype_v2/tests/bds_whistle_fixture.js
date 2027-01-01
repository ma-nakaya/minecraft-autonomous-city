try{world.afterEvents.playerInteractWithEntity.subscribe(e=>{if(e.player===a32||e.player===b32)log('QA46_INTERACT_EVENT '+e.target.typeId)})}catch{}
import {loadedWild as wild46} from './ecology.js';
import {directCaptureTarget as capture46} from './summon_game.js';
import {companionClear as compClear45} from './summon_game.js';
// Scratch-only: exact owned active ledger, intentionally missing manifestation, real input and reload.
import {captureSummon as capture45,setActiveSummon as set45,readSummonLedger as led45} from './summon_ledger.js';
import {manifestGeneration as gen45,matchesManifest as match45} from './summon_manifestation.js';
import {activeCompanion as actual45,MARKS as markers45,personal as pers45,savePersonal as savePers45,readTrial as readTrial45,loadedGuardian as guard45} from './trial_rules.js';
import {SHRINE_EXIT as exit45,SHRINE_ALTAR as altar45,shrineArena as arena45} from './shrine_plan.js';
let wildPick46=null,wildId46=null;
let swing45=0,modes45=[],old45=null,oldId45=null,stand45=null;
try{world.afterEvents.playerSwingStart.subscribe(e=>{if(e.player===a32||e.player===b32){swing45++;modes45.push(String(e.swingSource));log('QA45_SWING '+String(e.swingSource)+' '+e.heldItemStack?.typeId)}})}catch(e){log('QA45_SWING_EVENT_UNAVAILABLE '+e)}
const bonded45=(p,id)=>p.dimension.getEntities({type:NS+'mete',tags:['bond:'+id]});
function info45(p){if(!p)return null;const l=led45(world,p);const c=actual45(world,p,100,false),id=l.active??l.creatures[0]?.id;const ents=id?bonded45(p,id):[];return {loc:p.location,ledger:l,gen:id?gen45(world,id):null,entity:c?{id:c.entity.id,pos:c.entity.location,hp:c.entity.getComponent('minecraft:health').currentValue,tags:c.entity.getTags()}:null,loaded:ents.map(e=>({id:e.id,tags:e.getTags(),match:match45(world,e,id)}))}}
function state45(){const t=readTrial45(world),g=guard45(dim(),t);log('QA45_STATE '+JSON.stringify({a:info45(a32),b:info45(b32),swing:swing45,modes:modes45,wildStarter:wild46(dim()).filter(v=>v.slot.species==='mete'&&v.slot.zone==='starter').length,wildPick:wildId46,old:oldId45,trial:t,guardian:g?{id:g.id,pos:g.location,hp:g.getComponent('minecraft:health').currentValue}:null}))}
function whistle45(p){const inv=inv32(p);const slot=Array.from({length:9},(_,i)=>i).find(i=>!inv.getItem(i)||inv.getItem(i).typeId===NS+'binding_whistle');if(slot===undefined)throw Error('no whistle slot');p.selectedSlotIndex=slot;inv.setItem(slot,new ItemStack(NS+'binding_whistle',1))}
function seed45(p){const l=led45(world,p);let c=l.creatures[0];if(!c){const r=capture45(world,p,{species:'mete',kind:'craft',wildId:'qa45:'+p.name,evidenceId:'qa45:'+p.name});if(!r.ok)throw Error('seed45');c=r.creature}if(!set45(world,p,c.id).ok)throw Error('stale active seed');whistle45(p)}
function approach45(p,m){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(clearAt(dim(),q)){relocate32(p,q);p.lookAtBlock(m);return}}throw Error('no trial approach')}
function trTap45(p,m){approach45(p,m);if(p.interact())log('QA45_NATIVE_TRIAL_TAP');else log('QA45_ADAPTER_TRIAL_TAP '+trialTap(p,dim().getBlock(m)))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa45')return;system.run(()=>{try{const [op,who]=ev.message.split(' '),p=who==='b'?b32:a32;
 if(op==='state')state45();
 if(op==='seed'){relocate32(a32,{x:9.5,y:71,z:20.5});relocate32(b32,{x:19.5,y:71,z:20.5});seed45(a32);seed45(b32)}
 if(op==='use'){whistle45(p);log('QA45_NATIVE_USE '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='swing'){whistle45(p);p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA45_NATIVE_AIR_SWING '+p.attack())}
 if(op==='swingEntity'){whistle45(p);const q={x:p.location.x+1.6,y:p.location.y,z:p.location.z};if(!clearAt(dim(),q))throw Error('swing target blocked');stand45?.remove();stand45=dim().spawnEntity('minecraft:armor_stand',q);p.lookAtEntity(stand45);log('QA45_NATIVE_TARGET_SWING '+p.attackEntity(stand45))}
 if(op==='removeStand'){stand45?.remove();stand45=null;}
 if(op==='old'){const l=led45(world,p),c=actual45(world,p,100,false);if(!c)throw Error('manifest missing');old45={id:l.active,gen:gen45(world,l.active)};oldId45=c.entity.id}
 if(op==='stale'){if(!old45)throw Error('no old');const q=[[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,-2]].map(([x,z])=>({x:p.location.x+x,y:p.location.y,z:p.location.z+z})).find(q=>clearAt(dim(),q)&&compClear45(dim(),'mete',q));if(!q)throw Error('stale blocked');const e=dim().spawnEntity(NS+'mete',q);e.addTag('bond:'+old45.id);e.addTag('bondgen:'+old45.gen);oldId45=e.id;log('QA45_STALE_INJECT '+e.id)}
 if(op==='far'){const c=actual45(world,p,100,false);if(!c)throw Error('no actual');c.entity.teleport({x:24.5,y:71,z:23.5});c.entity.clearVelocity()}
 if(op==='disconnect'){a32.disconnect();a32=null}
 if(op==='reconnect'){a32=gt32.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA32A','Survival');whistle45(a32)}
 if(op==='captureNear'){relocate32(a32,{x:-11.5,y:71,z:25.5});relocate32(b32,{x:-10.5,y:71,z:24.5})}
 if(op==='capturePick'){const v=wild46(dim()).filter(v=>v.slot.species==='mete'&&v.slot.zone==='starter').find(v=>{try{return v.e.isValid&&v.e.getComponent('minecraft:health').currentValue>0}catch{return false}});if(!v)throw Error('no actual wild');wildPick46=v.e;wildId46=v.wildId}
 if(op==='noWhistle'||op==='captureWild'){if(!wildPick46?.isValid)throw Error('wild lost');const a=wildPick46.location,q=[[2,0],[-2,0],[0,2],[0,-2],[1.5,1.5],[-1.5,-1.5]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)throw Error('no wild approach');relocate32(p,q);if(op==='noWhistle'){const slot=Array.from({length:9},(_,i)=>i).find(i=>!inv32(p).getItem(i));if(slot===undefined)throw Error('no empty slot');p.selectedSlotIndex=slot}else whistle45(p);p.lookAtEntity(wildPick46);const result=p.interactWithEntity(wildPick46);log('QA46_NATIVE_INTERACT '+op+' '+result);if(!result)log('QA46_TARGET_ADAPTER '+capture46(world,p,wildPick46))}
 if(op==='captureAttack'||op==='captureUse'){if(!wildPick46?.isValid)throw Error('wild lost');const a=wildPick46.location,q=[[2,0],[-2,0],[0,2],[0,-2]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)throw Error('no attack approach');relocate32(p,q);whistle45(p);p.lookAtEntity(wildPick46);const result=op==='captureAttack'?p.attackEntity(wildPick46):p.useItemInSlot(p.selectedSlotIndex);log('QA46_NATIVE_'+op+' '+result)}
 if(op==='duplicateCapture'){log('QA46_DUPLICATE '+capture46(world,b32,wildPick46))}
 if(op==='trialResetPositions'){const ac=actual45(world,a32,100,false),bc=actual45(world,b32,100,false);relocate32(a32,{x:9.5,y:71,z:20.5});relocate32(b32,{x:19.5,y:71,z:20.5});if(ac){ac.entity.teleport({x:10.5,y:71,z:20.5});ac.entity.clearVelocity()}if(bc){bc.entity.teleport({x:20.5,y:71,z:20.5});bc.entity.clearVelocity()}}
 if(op==='trialSeed'){if(!savePers45(p,{v:1,clue:true,steps:['root','light','wind']},world))throw Error('personal seed')}
 if(op==='trialGate')trTap45(p,markers45[4]);if(op==='trialWalk')p.navigateToLocation({x:15.5,y:57,z:23.5},1);if(op==='trialAltar')trTap45(p,altar45);if(op==='trialExit')trTap45(p,exit45);
 if(op==='trialStrike'){const s=readTrial45(world),g=guard45(dim(),s);if(!g){if(!s.encounter)return;throw Error('guardian missing')};const a=g.location,q=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).find(q=>arena45(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)throw Error('no attack approach');relocate32(p,q);p.lookAtEntity(g);inv32(p).setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));log('QA45_STAFF_USE '+p.useItemInSlot(p.selectedSlotIndex))}
 }catch(e){log('QA45_ERROR '+e+' '+e.stack)}})});

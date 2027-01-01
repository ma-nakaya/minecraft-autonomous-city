// Scratch-only; real portal, movement, automatic boss, guardian HP and sealed exit.
import * as gt36 from '@minecraft/server-gametest';
import {captureSummon as cap36,readSummonLedger as led36} from './summon_ledger.js';
import {activeCompanion as comp36,MARKS as marks36,personal as pers36,savePersonal as save36,readTrial as trial36,saveTrial as saveTrial67,loadedGuardian as guardian36,GUARDIAN as guardianType82,guardianTag as tag82} from './trial_rules.js';
import {shrineInside as inside36,shrineArena as arena67t,SHRINE_EXIT as exit36,SHRINE_SPAWN as spawn82} from './shrine_plan.js';
import {SEAL_CELLS as sealCells36,SEAL_TYPE as sealType36} from './shrine_battle_gate.js';
let a67t=null,b67t=null,fixture82=null;
const inv36=p=>p.getComponent('minecraft:inventory').container;
function info36(p){if(!p)return null;const r=led36(world,p),c=comp36(world,p,100,false);return {pos:p.location,hp:p.getComponent('minecraft:health').currentValue,s:r,comp:c?{pos:c.entity.location,hp:c.entity.getComponent('minecraft:health').currentValue}:null,personal:pers36(p,world)}}
function state36(){const t=trial36(world),g=guardian36(dim(),t);log('QA67T_STATE '+JSON.stringify({a:info36(a67t),b:info36(b67t),trial:t,health:trialStatus().manifestHealth,all:dim().getEntities({type:guardianType82}).map(e=>({id:e.id,tags:e.getTags()})),g:g?{id:g.id,pos:g.location,hp:g.getComponent('minecraft:health').currentValue}:null,sealed:sealCells36.filter(c=>typeAt(dim(),c)===sealType36).length,unloaded:sealCells36.filter(c=>typeAt(dim(),c)===null).length}))}
function move36(p,q){p.teleport(q);p.clearVelocity()}
function whistle36(p){p.selectedSlotIndex=0;inv36(p).setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA67T_WHISTLE '+p.attack())}
function seed36(p){if(!led36(world,p).creatures.length&&!cap36(world,p,{species:'mete',kind:'craft',wildId:'qa67t:'+p.name,evidenceId:'qa67t:'+p.name}).ok)throw Error('capture fixture');if(!save36(p,{v:1,clue:true,steps:['root','light','wind']},world))throw Error('personal fixture');whistle36(p)}
function portal36(p,m){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(clearAt(dim(),q)){move36(p,q);p.lookAtBlock(m);const ok=p.interactWithBlock(m);log('QA67T_NATIVE_PORTAL '+m.id+' '+ok);if(!ok)log('QA67T_PORTAL_ADAPTER '+trialTap(p,dim().getBlock(m)));return}}throw Error('no portal approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa67t')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b67t:a67t;
 if(op==='state')state36();
 if(op==='stale'){const t=trial36(world);if(t.encounter||world.getAllPlayers().length)throw Error('stale probe needs empty shrine');for(const c of sealCells36){const b=dim().getBlock(c);if(!b||b.typeId!=='minecraft:air')throw Error('stale probe conflict');b.setType(sealType36)}log('QA67T_STALE_INSERTED')}
 if(op==='players'){a67t=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA67TA','Survival');b67t=gt36.spawnSimulatedPlayer({x:19.5,y:71,z:25.5,dimension:dim()},'QA67TB','Survival');seed36(a67t);seed36(b67t)}
 if(op==='enter')portal36(p,marks36[4]);
 if(op==='center'){p.navigateToLocation(who==='b'?{x:17,y:57,z:23.5}:{x:14.5,y:57,z:23.5},1)}
 if(op==='side'){p.navigateToLocation({x:9.5,y:57,z:22.5},1)}
 if(op==='walkAway')p.navigateToLocation({x:15.5,y:57,z:16.5},1);
 if(op==='exit')portal36(p,exit36);
 if(op==='forceExit'){move36(p,{x:15.5,y:57,z:16.5});p.lookAtBlock(exit36);log('QA67T_EXIT_ATTEMPT '+trialTap(p,dim().getBlock(exit36))+' '+JSON.stringify(p.location))}
 if(op==='unknown'||op==='old'){const t=trial36(world);if(t.encounter||dim().getEntities({type:guardianType82}).length||t.gen<1)throw Error('requires prior generation and empty shrine');fixture82=dim().spawnEntity(guardianType82,spawn82);if(op==='old')fixture82.addTag(tag82(t.gen));log('QA67T_INJECT '+op+' '+fixture82.id)}
 if(op==='removeFixture'){if(!fixture82?.isValid)throw Error('fixture absent');fixture82.remove();fixture82=null}
 if(op==='pendingOld'){const t=trial36(world),g=guardian36(dim(),t);if(!g||t.gen<2||t.encounter?.phase!=='active')throw Error('requires active current');g.remove();if(!saveTrial67(world,{...t,encounter:{...t.encounter,phase:'pending'}}))throw Error('pending write');fixture82=dim().spawnEntity(guardianType82,spawn82);fixture82.addTag(tag82(t.gen-1));log('QA67T_PENDING_OLD '+fixture82.id)}
 if(op==='retire'){const t=trial36(world);if(t.encounter?.phase!=='active'||!guardian36(dim(),t))throw Error('requires active guardian');if(!saveTrial67(world,{...t,encounter:{...t.encounter,phase:'retiring'}}))throw Error('retire write');log('QA67T_RETIRING '+t.gen)}
 if(op==='noGuardian'){const t=trial36(world),g=guardian36(dim(),t);if(!g||!t.encounter)throw Error('requires guardian');move36(a67t,{x:8.5,y:57,z:20.5});g.remove();if(!saveTrial67(world,{...t,encounter:{...t.encounter,phase:'retiring'}}))throw Error('retire write');log('QA67T_MISSING_GUARDIAN')}
 if(op==='strike'){const g=guardian36(dim(),trial36(world));if(!g)return;const a=g.location,q=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).find(q=>arena67t(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)return;move36(p,q);p.lookAtEntity(g);inv36(p).setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));log('QA67T_STRIKE '+p.attack())}
 if(op==='leave'){a67t?.disconnect();b67t?.disconnect();a67t=b67t=null}
 if(op==='disconnect'){p.disconnect();if(who==='b')b67t=null;else a67t=null}
 if(op==='rejoin'){a67t=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA67TA','Survival');whistle36(a67t)}
 }catch(e){log('QA67T_ERROR '+e+' '+e.stack)}})});


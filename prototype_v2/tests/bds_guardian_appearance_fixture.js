import {trialAppearanceStatus as trialAppearance70,trialCombatMetrics as trialMetrics70} from './trial.js';
// Scratch-only; real portal, movement, automatic boss, guardian HP and sealed exit.
import * as gt36 from '@minecraft/server-gametest';
import {captureSummon as cap36,readSummonLedger as led36} from './summon_ledger.js';
import {activeCompanion as comp36,MARKS as marks36,personal as pers36,savePersonal as save36,readTrial as trial36,saveTrial as saveTrial67,loadedGuardian as guardian36} from './trial_rules.js';
import {shrineInside as inside36,shrineArena as arena70,SHRINE_EXIT as exit36} from './shrine_plan.js';
import {SEAL_CELLS as sealCells36,SEAL_TYPE as sealType36} from './shrine_battle_gate.js';
let a70=null,b70=null;
const inv36=p=>p.getComponent('minecraft:inventory').container;
function info36(p){if(!p)return null;const r=led36(world,p),c=comp36(world,p,100,false);return {pos:p.location,hp:p.getComponent('minecraft:health').currentValue,s:r,comp:c?{pos:c.entity.location,hp:c.entity.getComponent('minecraft:health').currentValue}:null,personal:pers36(p,world)}}
function state36(){const t=trial36(world),g=guardian36(dim(),t);log('QA70_STATE '+JSON.stringify({a:info36(a70),b:info36(b70),trial:t,g:g?{id:g.id,pos:g.location,hp:g.getComponent('minecraft:health').currentValue,emerging:g.getProperty(NS+'emerging')}:null,appearance:trialAppearance70(),metrics:trialMetrics70(),sealed:sealCells36.filter(c=>typeAt(dim(),c)===sealType36).length,unloaded:sealCells36.filter(c=>typeAt(dim(),c)===null).length}))}
function move36(p,q){p.teleport(q);p.clearVelocity()}
function whistle36(p){p.selectedSlotIndex=0;inv36(p).setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});log('QA70_WHISTLE '+p.attack())}
function seed36(p){if(!led36(world,p).creatures.length&&!cap36(world,p,{species:'mete',kind:'craft',wildId:'qa70:'+p.name,evidenceId:'qa70:'+p.name}).ok)throw Error('capture fixture');if(!save36(p,{v:1,clue:true,steps:['root','light','wind']},world))throw Error('personal fixture');whistle36(p)}
function portal36(p,m){for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]]){const q={x:m.x+x+.5,y:m.y,z:m.z+z+.5};if(clearAt(dim(),q)){move36(p,q);p.lookAtBlock(m);const ok=p.interactWithBlock(m);log('QA70_NATIVE_PORTAL '+m.id+' '+ok);if(!ok)log('QA70_PORTAL_ADAPTER '+trialTap(p,dim().getBlock(m)));return}}throw Error('no portal approach')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa70')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b70:a70;
 if(op==='state')state36();
 if(op==='stale'){const t=trial36(world);if(t.encounter||world.getAllPlayers().length)throw Error('stale probe needs empty shrine');for(const c of sealCells36){const b=dim().getBlock(c);if(!b||b.typeId!=='minecraft:air')throw Error('stale probe conflict');b.setType(sealType36)}log('QA70_STALE_INSERTED')}
 if(op==='players'){a70=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA70A','Survival');b70=gt36.spawnSimulatedPlayer({x:19.5,y:71,z:25.5,dimension:dim()},'QA70B','Survival');seed36(a70);seed36(b70)}
 if(op==='enter')portal36(p,marks36[4]);
 if(op==='center'){p.navigateToLocation(who==='b'?{x:17,y:57,z:23.5}:{x:14.5,y:57,z:23.5},1)}
 if(op==='side'){p.navigateToLocation({x:9.5,y:57,z:22.5},1)}
 if(op==='walkAway')p.navigateToLocation({x:15.5,y:57,z:16.5},1);
 if(op==='exit')portal36(p,exit36);
 if(op==='forceExit'){move36(p,{x:15.5,y:57,z:16.5});p.lookAtBlock(exit36);log('QA70_EXIT_ATTEMPT '+trialTap(p,dim().getBlock(exit36))+' '+JSON.stringify(p.location))}
 if(op==='retire'){const t=trial36(world);if(t.encounter?.phase!=='active'||!guardian36(dim(),t))throw Error('requires active guardian');if(!saveTrial67(world,{...t,encounter:{...t.encounter,phase:'retiring'}}))throw Error('retire write');log('QA70_RETIRING '+t.gen)}
 if(op==='noGuardian'){const t=trial36(world),g=guardian36(dim(),t);if(!g||!t.encounter)throw Error('requires guardian');move36(a70,{x:8.5,y:57,z:20.5});g.remove();if(!saveTrial67(world,{...t,encounter:{...t.encounter,phase:'retiring'}}))throw Error('retire write');log('QA70_MISSING_GUARDIAN')}
 if(op==='strike'){const g=guardian36(dim(),trial36(world));if(!g)return;const a=g.location,q=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:57,z:a.z+z})).find(q=>arena70(q)&&clearAt(dim(),q)&&canSee(dim(),q,a));if(!q)return;move36(p,q);p.lookAtEntity(g);inv36(p).setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));log('QA70_STRIKE '+p.attack())}
 if(op==='leave'){a70?.disconnect();b70?.disconnect();a70=b70=null}
 if(op==='disconnect'){p.disconnect();if(who==='b')b70=null;else a70=null}
 if(op==='rejoin'){a70=gt36.spawnSimulatedPlayer({x:13.5,y:71,z:25.5,dimension:dim()},'QA70A','Survival');whistle36(a70)}
 }catch(e){log('QA70_ERROR '+e+' '+e.stack)}})});


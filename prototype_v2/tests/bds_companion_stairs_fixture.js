import * as gt78 from '@minecraft/server-gametest';
import {DRAIN_PLAN as D78} from './drain_plan.js';
import {readSummonLedger as l78,captureSummon as cap78} from './summon_ledger.js';
import {activeCompanion as bond78} from './trial_rules.js';
import {hungerSnapshot as hunger78} from './hunger_rules.js';
import {tutorialProgress as progress78,tutorialLiveStatus as live78} from './tutorial.js';
import {handleSummonChat as cmd78} from './summon_game.js';
let a78,b78,walk78=null,way78=-1,stuck78=0;
const points78=D78.routes[0].slice().reverse().map(q=>({x:q.x+.5,y:q.y,z:q.z+.5})).concat([{x:-18.5,y:66,z:15.5},{x:-20.5,y:66,z:15.5}]);
function spawn78(name,x,z){const p=gt78.spawnSimulatedPlayer({x,y:71,z,dimension:dim()},name,'Survival');p.teleport({x,y:71,z});p.clearVelocity();return p}
function info78(p){if(!p)return null;const c=bond78(world,p,100,false);return {p:p.location,ledger:l78(world,p),hunger:hunger78(p),comp:c?{eid:c.entity.id,id:c.creature.id,pos:c.entity.location,tag:c.entity.getTags(),hp:c.entity.getComponent('minecraft:health').currentValue}:null,record:progress78(p)}}
function state78(){log('QA78_STATE '+JSON.stringify({a:info78(a78),b:info78(b78),way:way78,stuck:stuck78,life:live78()}))}
function setup78(p){let l=l78(world,p);if(!l.creatures.length){const v=cap78(world,p,{species:'mete',kind:'craft',wildId:'qa78:fixture:'+p.name,evidenceId:'qa78:fixture:'+p.name});if(!v.ok)throw Error('fixture ownership only')};p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:75,z:p.location.z});log('QA78_SWING '+p.name+' '+p.attack())}
function beginWalk78(reverse=false){if(walk78!==null)system.clearRun(walk78);const route=reverse?points78.slice().reverse():points78;way78=0;stuck78=0;let last=null;
 walk78=system.runInterval(()=>{const p=a78;if(!p?.isValid){system.clearRun(walk78);walk78=null;return}const q=route[way78],a=p.location,c=bond78(world,p,100,false);if(!q){p.stopMoving();system.clearRun(walk78);walk78=null;return}
 const dx=Math.hypot(a.x-q.x,a.z-q.z),dy=Math.abs(a.y-q.y);
 if(dx<.28&&dy<.3){p.stopMoving();if(c&&Math.hypot(a.x-c.entity.location.x,a.y-c.entity.location.y,a.z-c.entity.location.z)>5)return;way78++;return}
 if(last&&Math.hypot(a.x-last.x,a.y-last.y,a.z-last.z)<.03)stuck78++;else stuck78=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.45);if(stuck78>=6){p.jump();stuck78=0}
 },4)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa78')return;system.run(()=>{try{
 const op=ev.message;if(op==='players'){a78=spawn78('QA78A',-2.5,22.5);b78=spawn78('QA78B',1.5,4.5);setup78(a78);setup78(b78)}
 if(op==='state')state78();
 if(op==='follow'){cmd78(world,a78,'召喚獣:追従');cmd78(world,b78,'召喚獣:追従')}
 if(op==='walk')beginWalk78();if(op==='up')beginWalk78(true);
 if(op==='guard')cmd78(world,a78,'召喚獣:護衛');
 if(op==='leave'){if(walk78!==null)system.clearRun(walk78);a78?.disconnect();b78?.disconnect();a78=b78=null;walk78=null;}
 }catch(e){log('QA78_ERROR '+e+' '+e.stack)}})});

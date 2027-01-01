import * as gt75 from '@minecraft/server-gametest';
import {TUTORIAL_PLAN as Q75} from './tutorial_plan.js';
import {TUTORIAL_COOP_KEY,coopRead as coop75} from './tutorial_coop_rules.js';
import {readSummonLedger as ledger75,captureSummon as cap75} from './summon_ledger.js';
import {tutorialProgress as progress75,tutorialTap as tap75, tutorialLiveStatus as live75} from './tutorial.js';
import {activeCompanion as active75} from './trial_rules.js';
import {visibleBlock as visible75} from './investigation.js';
import {inArena as arena75} from './tutorial_rules.js';
let a75,b75,c75;
const spawn75=(name,x,z)=>gt75.spawnSimulatedPlayer({x,y:66,z,dimension:dim()},name,'Survival');
const move75=(p,q)=>{p.teleport(q);p.clearVelocity()};
const foe75=()=>tutorialHostiles(dim())[0]?.e;
function item75(p,id){const inv=p.getComponent('minecraft:inventory').container;let n=0;for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v?.typeId===id)n+=v.amount}return n}
function info75(p){if(!p)return null;const c=active75(world,p,100,false);return {pos:p.location,record:progress75(p),ledger:ledger75(world,p),reward:item75(p,NS+'material_pipe_shell'),comp:c?{id:c.creature.id,pos:c.entity.location,hp:c.entity.getComponent('minecraft:health').currentValue}:null}}
function state75(){log('QA75_STATE '+JSON.stringify({a:info75(a75),b:info75(b75),c:info75(c75),life:live75(),coop:coop75(world.getDynamicProperty(TUTORIAL_COOP_KEY))}))}
function choose75(p,it){p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+it,1))}
function approach75(p,target,inside=true){for(const [x,z] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[2,0],[0,2],[-1.5,-1.5],[1.5,1.5]]){const q={x:target.x+x,y:target.y,z:target.z+z};if(clearAt(dim(),q)&&(!inside||arena75(q,Q75.arena))&&canSee(dim(),q,target)){move75(p,q);return}}throw Error('approach unavailable')}
function touch75(p,q){for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[0,2]]){const v={x:q.x+x+.5,y:66,z:q.z+z+.5};if(clearAt(dim(),v)){move75(p,v);if(visible75(p,q,.55,3.8)){p.lookAtBlock(q);log('QA75_NATIVE_TAP '+p.name+' '+p.interactWithBlock(q));return}}}throw Error('tap approach unavailable')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa75'||!isServerEvent(ev))return;system.run(()=>{try{const [op,arg]=ev.message.split(' '),p=arg==='b'?b75:arg==='c'?c75:a75;
 if(op==='players'){a75=spawn75('QA75A',-19.5,14.5);b75=spawn75('QA75B',-17.5,15.5);c75=spawn75('QA75C',-18.5,15.5);choose75(a75,'guard_staff');choose75(b75,'binding_whistle')}
 if(op==='state')state75()
 if(op==='pauseSettlement')world.setDynamicProperty(NS+'qa75_settlement_pause',true)
 if(op==='resumeSettlement')world.setDynamicProperty(NS+'qa75_settlement_pause',undefined)
 if(op==='hitA'){const e=foe75();if(!e)throw Error('no shell');approach75(a75,e.location);a75.lookAtEntity(e);log('QA75_PLAYER_STAFF '+JSON.stringify(playerAttack(world,a75,e,Date.now(),true)))}
 if(op==='summonB'){const e=foe75();if(!e)throw Error('no shell');let l=ledger75(world,b75);if(!l.creatures.length){const v=cap75(world,b75,{species:'mete',kind:'craft',wildId:'qa75:fixture:'+b75.name,evidenceId:'qa75:fixture:'+b75.name});if(!v.ok)throw Error('test companion fixture');log('QA75_COMPANION_FIXTURE ownership only; real attacks below')}approach75(b75,e.location);b75.lookAtLocation({x:b75.location.x,y:70,z:b75.location.z});log('QA75_NATIVE_SWING '+b75.attack())}
 if(op==='valve')touch75(p,Q75.valve);
 if(op==='cabinet')touch75(p,Q75.cabinet);
 if(op==='leave'){a75?.disconnect();b75?.disconnect();c75?.disconnect();a75=b75=c75=null}
}catch(e){log('QA75_ERROR '+e+' '+e.stack)}})});

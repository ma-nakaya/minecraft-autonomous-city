import * as gt74 from '@minecraft/server-gametest';
import {noviceKey,noviceReceipt} from './novice_companion_rules.js';
import {loadedWild as wild74} from './ecology.js';
import {readSummonLedger as ledger74} from './summon_ledger.js';
import {activeCompanion as companion74} from './trial_rules.js';
import {hungerSnapshot as hunger74} from './hunger_rules.js';
let a74,b74,follow74;
const spawn74=(name,x)=>gt74.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},name,'Survival');
const move74=(p,q)=>{p.teleport(q);p.clearVelocity()};
const inv74=p=>p.getComponent('minecraft:inventory').container;
function info74(p){if(!p)return null;const c=companion74(world,p,8,false);return {pos:p.location,goal:noviceGuideGoal(world,p),receipt:noviceReceipt(world.getDynamicProperty(noviceKey(p.name)),p.name),ledger:ledger74(world,p),comp:c?{id:c.creature.id,e:c.entity.id,hp:c.entity.getComponent('minecraft:health').currentValue}:null,hunger:hunger74(p)?.value,guide:guideByPlayer(playerKey(p))?.id??null}}
function approach74(p,e){let l=e.location,q=[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6],[2,0],[0,2]].map(([x,z])=>({x:l.x+x,y:l.y,z:l.z+z})).find(q=>clearAt(dim(),q)&&canSee(dim(),q,l));if(!q)throw Error('no approach');move74(p,q);p.lookAtEntity(e)}
function witness74(p){const e=actorMap().get('nagi');approach74(p,e);handleStoryChat(world,p,'物語:ナギ')}
function standIn74(p){const inv=inv74(p);let idx=-1;for(let i=0;i<inv.size;i++){const it=inv.getItem(i);if(it?.typeId===NS+'beam'&&it.amount>=2){idx=i;break}}if(idx<0)throw Error('missing beams');let it=inv.getItem(idx);if(it.amount===2)inv.setItem(idx,undefined);else{it.amount-=2;inv.setItem(idx,it)};let slot=-1;for(let i=0;i<9;i++)if(!inv.getItem(i)){slot=i;break}if(slot<0)throw Error('no hotbar');inv.setItem(slot,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=slot;log('QA74_CRAFT_STANDIN 2 beams (native recipe UI not automated)')}
function capture74(p){const candidates=wild74(dim()).filter(v=>v.slot.zone==='starter'&&v.slot.species==='mete');for(const v of candidates){try{approach74(p,v.e);log('QA74_WILD_TAP '+v.slot.id+' '+p.interactWithEntity(v.e));system.runTimeout(()=>{if(!ledger74(world,p).creatures.length){try{approach74(p,v.e);log('QA74_WILD_USE '+p.useItemInSlot(p.selectedSlotIndex))}catch(e){log('QA74_ERROR '+e)}}},30);return}catch{}}throw Error('no starter wild reachable')}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa74')return;system.run(()=>{try{const [op,arg]=ev.message.split(' '),p=arg==='b'?b74:a74;
 if(op==='state')log('QA74_STATE '+JSON.stringify({a:info74(a74),b:info74(b74),nagi:actorMap().get('nagi')?.location??null,wild:wild74(dim()).filter(v=>v.slot.zone==='starter').map(v=>({slot:v.slot.id,pos:v.e.location}))}));
 if(op==='players'){a74=spawn74('QA74A',.5);b74=spawn74('QA74B',2.5)}
 if(op==='skip'){skipIntro(a74);skipIntro(b74)}
 if(op==='witness'){witness74(p)}
 if(op==='guide'){const e=actorMap().get('nagi');approach74(p,e);log('QA74_NATIVE_GUIDE '+directGuide(p,'nagi','firstWorkbench','広場の作業台へ案内して'));follow74=system.runInterval(()=>{const g=guideByPlayer(playerKey(p)),e=actorMap().get('nagi');if(!g||!e){system.clearRun(follow74);follow74=null;return}const l=e.location;if(distance(p.location,l)>3.3){const d=distance(p.location,l),q={x:p.location.x+(l.x-p.location.x)*.8/d,y:71,z:p.location.z+(l.z-p.location.z)*.8/d};if(clearAt(dim(),q))move74(p,q)}},5)}
 if(op==='bench'){move74(p,{x:2.5,y:71,z:10.5});const q={x:3,y:71,z:10};p.lookAtBlock(q);log('QA74_NATIVE_BENCH '+p.interactWithBlock(q))}
 if(op==='craft')standIn74(p);
 if(op==='grass')move74(p,{x:-7.5,y:71,z:25.5});
 if(op==='capture')capture74(p);
 if(op==='summon'){p.lookAtLocation({x:p.location.x,y:p.location.y+5,z:p.location.z});log('QA74_SWING '+p.attack())}
 if(op==='leave'){if(follow74)system.clearRun(follow74);a74?.disconnect();b74?.disconnect();a74=b74=null}
}catch(e){log('QA74_ERROR '+e+' '+e.stack)}})});

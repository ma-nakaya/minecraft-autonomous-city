import * as gt95 from '@minecraft/server-gametest';
import {recordDefeatProof as proof95,claimDefeatContract as contract95,readSummonLedger as led95,recordSummonActivity as xp95} from './summon_ledger.js';
import {activeCompanion as comp95} from './trial_rules.js';
import {requestCinderGlow as glow95} from './summon_game.js';
import {ALCHEMY_USE_KEY as POTION95} from './alchemy_plan.js';
import {alchemyActive as potionActive95} from './alchemy.js';
import {glowKey as key95} from './summon_ability_rules.js';
let a95,b95;
const h95=p=>p.getComponent('minecraft:player.hunger');
function summon95(p){p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5});p.attack()}
function seed95(p){for(let i=0;i<2;i++){const q='qa95:'+p.name+':'+i;if(!proof95(world,p,{species:'cinderling',wildId:q,evidenceId:q}).ok)throw Error('proof')};const c=contract95(world,p,'cinderling');if(!c.ok)throw Error('contract');h95(p).setCurrentValue(18);summon95(p)}
function state95(){function row(p){if(!p)return null;const s=led95(world,p),a=comp95(world,p,7,true),inv=p.getComponent('minecraft:inventory').container;return {s,pos:p.location,hunger:h95(p).currentValue,near:!!a,potion:potionActive95(p),hp:p.getComponent('minecraft:health').currentValue,effect:p.getEffect('night_vision')?.duration??0,cool:world.getDynamicProperty(key95(p.name))??null,items:Array.from({length:inv.size},(_,i)=>{const v=inv.getItem(i);return v?[v.typeId,v.amount]:null}),comp:a?.entity.location??null}}log('QA95_STATE '+JSON.stringify({a:row(a95),b:row(b95)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa95')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b95:a95;
 if(op==='players'||op==='rejoin'){
  a95=gt95.spawnSimulatedPlayer({x:41.5,y:51,z:-36.5,dimension:dim()},'QA95A','Survival');b95=gt95.spawnSimulatedPlayer({x:43.5,y:51,z:-35.5,dimension:dim()},'QA95B','Survival');
  if(op==='players'){seed95(a95);seed95(b95)}
 }
 if(op==='state')state95();
 if(op==='xp'){const c=led95(world,p).active;for(let i=0;i<3;i++)if(!xp95(world,p,{creatureId:c,evidenceId:'qa95-battle:'+p.name+':'+i,kind:'battle'}).ok)throw Error('xp')}
 if(op==='glow')log('QA95_GLOW '+who+' '+glow95(world,p));
 if(op==='route'){log('QA95_ROUTE '+handleSummonChat(world,p,'召喚獣:暗がりの灯'))}
 if(op==='noWhistle'){p.selectedSlotIndex=1;log('QA95_GLOW '+who+' '+glow95(world,p));p.selectedSlotIndex=0}
 if(op==='hungry'){h95(p).setCurrentValue(3);log('QA95_GLOW '+who+' '+glow95(world,p));h95(p).setCurrentValue(16)}
 if(op==='buffed'){p.addEffect('night_vision',1200,{showParticles:false});log('QA95_GLOW '+who+' '+glow95(world,p));p.removeEffect('night_vision')}
 if(op==='potionWindow'){p.setDynamicProperty(POTION95,Date.now()+30000);log('QA95_POTION_WINDOW '+glow95(world,p));p.setDynamicProperty(POTION95,undefined)}
 if(op==='leave'){a95?.disconnect();b95?.disconnect();a95=b95=null}
 }catch(e){log('QA95_ERROR '+e+' '+e.stack)}})});

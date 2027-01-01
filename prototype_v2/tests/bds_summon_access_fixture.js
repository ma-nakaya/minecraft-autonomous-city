// Isolated actual native Use/Swing, switch, damage/nameTag and death cooldown.
import * as gt37 from '@minecraft/server-gametest';
import {captureSummon as cap37,readSummonLedger as led37} from './summon_ledger.js';
import {activeCompanion as comp37} from './trial_rules.js';
import {handleSummonChat as chat37} from './summon_game.js';
let a37=null,b37=null;
const pos37={x:9.5,y:71,z:20.5};
function info37(p){if(!p)return null;const s=led37(world,p),c=comp37(world,p,100,false);return {s,loc:p.location,comp:c?{id:c.entity.id,hp:c.entity.getComponent('minecraft:health').currentValue,name:c.entity.nameTag}:null}}
function state37(){log('QA37_STATE '+JSON.stringify({a:info37(a37),b:info37(b37),trial:trialStatus(),world:world.getAllPlayers().length}))}
function whistle37(p){p.selectedSlotIndex=0;p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.lookAtLocation({x:p.location.x,y:p.location.y+3,z:p.location.z+5})}
function seed37(p,n){if(!led37(world,p).creatures.length)for(let i=0;i<n;i++){const r=cap37(world,p,{species:'mete',kind:'craft',wildId:'qa37:'+p.name+':'+i,evidenceId:'qa37:'+p.name+':'+i});if(!r.ok)throw Error('seed')}whistle37(p)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa37')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b37:a37;
 if(op==='state')state37();
 if(op==='players'){a37=gt37.spawnSimulatedPlayer({...pos37,dimension:dim()},'QA37A','Survival');b37=gt37.spawnSimulatedPlayer({x:19.5,y:71,z:20.5,dimension:dim()},'QA37B','Survival');seed37(a37,2);seed37(b37,1)}
 if(op==='use'){whistle37(p);log('QA37_USE '+p.useItemInSlot(0))}
 if(op==='swing'){whistle37(p);log('QA37_SWING '+p.attack())}
 if(op==='first'||op==='second'){const c=led37(world,p).creatures[op==='first'?0:1];log('QA37_SELECT '+chat37(world,p,'召喚獣:召喚 '+c.id))}
 if(op==='hurt'){const c=comp37(world,p,100,false);if(!c)throw Error('no companion');const h=c.entity.getComponent('minecraft:health');h.setCurrentValue(2);log('QA37_HURT '+h.currentValue)}
 if(op==='kill'){const c=comp37(world,p,100,false);if(!c)throw Error('no companion');log('QA37_KILL '+c.entity.kill())}
 if(op==='recall')log('QA37_RECALL '+chat37(world,p,'召喚獣:戻す'));
 if(op==='leave'){a37?.disconnect();b37?.disconnect();a37=b37=null}
 if(op==='rejoin'){a37=gt37.spawnSimulatedPlayer({...pos37,dimension:dim()},'QA37A','Survival');whistle37(a37)}
 }catch(e){log('QA37_ERROR '+e+' '+e.stack)}})});


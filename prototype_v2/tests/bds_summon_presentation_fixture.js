// Scratch-only two-player test for native use and death.
import * as gt48 from '@minecraft/server-gametest';
import {captureSummon as cap48,readSummonLedger as led48} from './summon_ledger.js';
import {activeCompanion as comp48} from './trial_rules.js';
let a48=null,b48=null;
function info48(p){
 if(!p)return null;
 const inv=p.getComponent('minecraft:inventory')?.container,h=hungerSnapshot(p),s=led48(world,p),c=comp48(world,p,100,false);
 const hp=p.getComponent('minecraft:health')?.currentValue;
 return {s,hunger:h?.value,hp,bonus:p.getDynamicProperty('lanternmap:whistle.bonus.v1')??null,comp:c?{id:c.entity.id,species:c.creature.species,resistance:!!c.entity.getEffect('resistance')}:null,items:inv?Array.from({length:inv.size},(_,i)=>inv.getItem(i)).filter(Boolean).map(v=>({type:v.typeId,keep:v.keepOnDeath,amount:v.amount})):[]}
}
function seed48(p){
 for(const [species,kind] of [['mete','craft'],['kokuashi','mission']]){const x=cap48(world,p,{species,kind,wildId:'qa48:'+p.name+':'+species,evidenceId:'qa48:'+p.name+':'+species});if(!x.ok)throw Error(JSON.stringify(x))}
 const inv=p.getComponent('minecraft:inventory').container;for(const [i,t] of ['binding_whistle','guard_whistle','life_whistle','material_resin'].entries())inv.setItem(i,new ItemStack(NS+t,1));
 p.selectedSlotIndex=0;p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z+5});hungerSnapshot(p).c.setCurrentValue(20);p.getComponent('minecraft:health').setCurrentValue(10);
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa48')return;system.run(()=>{try{
 const [op,who,arg]=ev.message.split(' '),p=who==='b'?b48:a48;
 if(op==='players'){a48=gt48.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA48A','Survival');b48=gt48.spawnSimulatedPlayer({x:19.5,y:71,z:20.5,dimension:dim()},'QA48B','Survival');seed48(a48);seed48(b48)}
 if(op==='rejoin'){a48=gt48.spawnSimulatedPlayer({x:9.5,y:71,z:20.5,dimension:dim()},'QA48A','Survival');b48=gt48.spawnSimulatedPlayer({x:19.5,y:71,z:20.5,dimension:dim()},'QA48B','Survival')}
 if(op==='state'){log('QA48_STATE '+JSON.stringify({visual:summonPresentationStatus(),a:info48(a48),b:info48(b48),drops:dim().getEntities({type:'minecraft:item',location:{x:9.5,y:71,z:20.5},maxDistance:7}).map(e=>e.getComponent('minecraft:item')?.itemStack?.typeId)}))}
 if(op==='select')p.selectedSlotIndex=Number(arg);
 if(op==='summon'){const c=led48(world,p).creatures.find(v=>v.species===arg);handleSummonChat(world,p,'召喚獣:召喚 '+c.id)}
 if(op==='swing'){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z+5});log('QA48_SWING '+p.attack())}
 if(op==='kill'){log('QA48_KILL '+p.kill())}
 if(op==='respawn'){log('QA48_RESPAWN '+p.respawn())}
 if(op==='leave'){a48?.disconnect();b48?.disconnect();a48=b48=null}
 }catch(e){log('QA48_ERROR '+e+' '+e.stack)}})});


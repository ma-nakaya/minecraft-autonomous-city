import {captureSummon as cap61} from './summon_ledger.js';
import {battleDisplayFor} from './battle_display.js';
import * as gt61 from '@minecraft/server-gametest';
import {CAMP_PLAN as CP61} from './camp_plan.js';
import {tradeInventory as iv61,inventorySignature as sig61,writeInventorySlot as edit61} from './trade_inventory.js';
let a61,b61;const jobs61=new Map();
function ground61(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function walk61(p,points){const old=jobs61.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs61.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.28){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.45);if(stuck>=6){p.jump();stuck=0}},4);jobs61.set(p.name,h)}
const count61=p=>p?Array.from({length:iv61(p).size},(_,i)=>sig61(iv61(p),i)).filter(v=>v?.type===NS+'trail_ration').reduce((a,b)=>a+b.amount,0):0;
const row61=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:campSummary(p),ration:count61(p),battle:battleDisplayFor(p)??null}:null;
function tap61(p,q){const x={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(x);log('QA61_TAP '+p.name+' '+p.interactWithBlock(x))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa61')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b61:a61;
 if(op==='players'){a61=gt61.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA61A','Survival');b61=gt61.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA61B','Survival');for(const p of [a61,b61])ground61(p);system.runTimeout(()=>{a61.teleport({x:249.5,y:-53,z:-279.5});b61.teleport({x:249.5,y:-53,z:-278.5});a61.clearVelocity();b61.clearVelocity()},10)}
 if(op==='state')log('QA61_STATE '+JSON.stringify({site:campStatus(),life:northwoodLifeStatus(),a:row61(a61),b:row61(b61)}));
 if(op==='enter')walk61(p,[{x:246.5,z:-280.5},{x:242.5,z:-279.5},{x:239.5,z:-278.5},{x:236.5,z:-278.5}]);
 if(op==='summon'){edit61(iv61(p),{slot:0,item:{type:NS+'binding_whistle',amount:1}});p.selectedSlotIndex=0;const r=cap61(world,p,{species:'mete',kind:'craft',wildId:'qa:v061:mete:'+w,evidenceId:'qa:v061:binding:'+w});if(!r.ok)throw Error('capture');handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id);log('QA61_SUMMON '+r.creature.id)}
 if(op==='staff'){edit61(iv61(p),{slot:1,item:{type:NS+'guard_staff',amount:1}});p.selectedSlotIndex=1}
 if(op==='attack'){const old=jobs61.get(p.name);if(old){system.clearRun(old);jobs61.delete(p.name)}p.stopMoving();const e=dim().getEntities({type:NS+'camp_watcher',location:p.location,maxDistance:5}).sort((a,b)=>Math.hypot(a.location.x-p.location.x,a.location.z-p.location.z)-Math.hypot(b.location.x-p.location.x,b.location.z-p.location.z))[0];if(e){p.lookAtEntity(e);p.moveRelative(0,1,.4);system.runTimeout(()=>{p.stopMoving();try{p.lookAtEntity(e);log('QA61_HIT '+p.interactWithEntity(e))}catch{}},8)}}
 if(op==='loot'){walk61(p,[{x:235.5,z:-279.5}]);system.runTimeout(()=>tap61(p,CP61.cache),25)}
 if(op==='clue')tap61(p,CP61.clue);
 if(op==='retreat')walk61(p,[{x:239.5,z:-278.5},{x:242.5,z:-279.5},{x:246.5,z:-280.5},{x:249.5,z:-279.5}]);
 if(op==='recheck'){p.teleport({x:235.5,y:-53,z:-279.5});p.clearVelocity();system.runTimeout(()=>tap61(p,CP61.cache),5)}
 if(op==='leave'){for(const h of jobs61.values())system.clearRun(h);jobs61.clear();a61?.disconnect();b61?.disconnect();a61=b61=null}
}catch(e){log('QA61_ERROR '+e+' '+e.stack)}})});

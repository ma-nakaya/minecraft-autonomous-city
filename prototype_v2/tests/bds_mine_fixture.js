import * as gt59 from '@minecraft/server-gametest';
import {MINE_PLAN as MP59} from './mine_plan.js';
import {tradeInventory as iv59,inventorySignature as sig59,writeInventorySlot as edit59} from './trade_inventory.js';
import {captureSummon as cap59} from './summon_ledger.js';
let a59,b59;const jobs59=new Map();
function walk59(p,points){const old=jobs59.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs59.delete(p.name);return}
 if(Math.hypot(a.x-q.x,a.z-q.z)<.26){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.45);if(stuck>=6){p.jump();stuck=0}},4);jobs59.set(p.name,h)}
const count59=p=>p?Array.from({length:iv59(p).size},(_,i)=>sig59(iv59(p),i)).filter(v=>v?.type===NS+'material_crystal').reduce((a,b)=>a+b.amount,0):0;
const row59=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:mineSummary(p),crystal:count59(p)}:null;
const mobs59=()=>dim().getEntities({location:{x:25,y:51,z:-28},maxDistance:16}).filter(e=>e.typeId===NS+'mine_claw'||e.typeId===NS+'glow_crawler'||e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({type:e.typeId,pos:e.location,hp:e.getComponent('minecraft:health')?.currentValue,tags:e.getTags()}));
function tap59(p,q){const pt={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(pt);log('QA59_TAP '+p.name+' '+p.interactWithBlock(pt))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa59')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b59:a59;
 if(op==='players'){a59=gt59.spawnSimulatedPlayer({x:41.5,y:51,z:-36.5,dimension:dim()},'QA59A','Survival');b59=gt59.spawnSimulatedPlayer({x:43.5,y:51,z:-35.5,dimension:dim()},'QA59B','Survival')}
 if(op==='state')log('QA59_STATE '+JSON.stringify({site:mineStatus(),probe:[[-31,29],[-30,29],[-30,24],[-29,24],[-31,24],[-28,22],[-27,22]].map(([z,x])=>({x,z,t:[50,51,52,53].map(y=>typeAt(dim(),{x,y,z})),clear:bodyClear(dim(),{x:x+.5,y:51,z:z+.5})})),life:mineWildStatus(),a:row59(a59),b:row59(b59),mobs:mobs59()}));
 if(op==='rail'){p.lookAtLocation({x:p.location.x,y:p.location.y+1.5,z:-41});p.moveRelative(0,1,.55);system.runTimeout(()=>p.stopMoving(),50)}
 if(op==='companion'){p.stopMoving();p.teleport({x:25.5,y:51,z:-23.5});p.clearVelocity()}
 if(op==='sample_recheck'){p.teleport({x:21.5,y:51,z:-21.5});p.clearVelocity();system.runTimeout(()=>tap59(p,MP59.sample),5)}
 if(op==='entry')walk59(p,[{x:33.5,z:-36.5},{x:33.5,z:-31.5},{x:30.5,z:-30.5},{x:27.5,z:-30.5}]);
 if(op==='retreat')walk59(p,[{x:22.5,z:-25.5},{x:22.5,z:-29.5},{x:27.5,z:-30.5}]);
 if(op==='clue')tap59(p,MP59.clue);
 if(op==='summon'){edit59(iv59(p),{slot:0,item:{type:NS+'binding_whistle',amount:1}});p.selectedSlotIndex=0;const r=cap59(world,p,{species:'mete',kind:'craft',wildId:'qa:v059:mete:'+w,evidenceId:'qa:v059:binding:'+w});if(!r.ok)throw Error('capture '+JSON.stringify(r));handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id);log('QA59_SUMMON '+r.creature.id)}
 if(op==='chamber')walk59(p,[{x:25.5,z:-29.5},{x:22.5,z:-29.5},{x:22.5,z:-25.5},{x:22.5,z:-23.5}]);
 if(op==='withdraw')walk59(p,[{x:22.5,z:-25.5},{x:22.5,z:-29.5},{x:25.5,z:-29.5},{x:27.5,z:-30.5}]);
 if(op==='staff'){edit59(iv59(p),{slot:1,item:{type:NS+'guard_staff',amount:1}});p.selectedSlotIndex=1}
 if(op==='attack'){const old=jobs59.get(p.name);if(old){system.clearRun(old);jobs59.delete(p.name)}p.stopMoving();const e=dim().getEntities({type:NS+'mine_claw',location:p.location,maxDistance:4}).sort((a,b)=>Math.hypot(a.location.x-p.location.x,a.location.z-p.location.z)-Math.hypot(b.location.x-p.location.x,b.location.z-p.location.z))[0];if(e){p.lookAtEntity(e);p.moveRelative(0,1,.4);system.runTimeout(()=>{p.stopMoving();p.lookAtEntity(e);log('QA59_HIT '+p.attackEntity(e));log('QA59_INTERACT_HIT '+p.interactWithEntity(e))},8)}}
 if(op==='sample'){walk59(p,[{x:21.5,z:-21.5}]);system.runTimeout(()=>tap59(p,MP59.sample),50)}
 if(op==='second')walk59(p,[{x:33.5,z:-35.5},{x:33.5,z:-21.5},{x:27.5,z:-21.5},{x:23.5,z:-21.5}]);
 if(op==='exit')walk59(p,[{x:25.5,z:-21.5},{x:30.5,z:-21.5}]);
 if(op==='leave'){for(const h of jobs59.values())system.clearRun(h);jobs59.clear();a59?.disconnect();b59?.disconnect();a59=b59=null}
}catch(e){log('QA59_ERROR '+e+' '+e.stack)}})});

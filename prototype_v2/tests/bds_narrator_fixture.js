import {visibleBlock as vis103} from './investigation.js';
import {springPumpBlock as block103,springPumpTap as tap103} from './spring_pump.js';
import * as gt103 from '@minecraft/server-gametest';
import {SPRING_PUMP_PLAN as P103} from './spring_pump_plan.js';
import {springPumpSummary as sum103} from './spring_pump.js';
import {tradeInventory as inv103,inventorySignature as sig103,writeInventorySlot as edit103,tradeOwner as who103} from './trade_inventory.js';
let a103,b103;const jobs103=new Map(),q103=v=>({x:v[0],y:v[1],z:v[2]}),p103=v=>({x:v[0]+.5,y:v[1],z:v[2]+.5});
function ground103(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc103(p,q){p.teleport(q);p.clearVelocity()}
function walk103(p,q){const old=jobs103.get(p.name);if(old)system.clearRun(old);p.stopMoving();let last=null,stuck=0;const h=system.runInterval(()=>{if(!p.isValid){system.clearRun(h);return}const a=p.location;if(Math.hypot(a.x-q.x,a.z-q.z)<.28){p.stopMoving();p.clearVelocity();system.clearRun(h);jobs103.delete(p.name);return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.22);if(stuck>=8){p.jump();stuck=0}},1);jobs103.set(p.name,h)}
const row103=p=>p?{loc:p.location,grounded:p.isOnGround,hp:p.getComponent('minecraft:health').currentValue,items:Array.from({length:inv103(p).size},(_,i)=>sig103(inv103(p),i)).filter(s=>s?.type===NS+'breathing_elixir').reduce((a,b)=>a+b.amount,0),summary:sum103(p),receipt:world.getDynamicProperty(NS+'spring.pump.player.v1.'+encodeURIComponent(who103(p)))??null}:null;
function state103(){log('QA103_STATE '+JSON.stringify({pump:springPumpStatus(),a:row103(a103),b:row103(b103),spring:groundTileStatus('springwood_06'),old:springLifeStatus().stats.spawns}))}
function cache103(p,which){loc103(p,which==='a'?{x:620.5,y:-57,z:73.5}:{x:619.5,y:-57,z:72.5});p.lookAtBlock(q103(P103.cache));log('QA103_CACHE '+which+' '+p.interactWithBlock(q103(P103.cache)))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa103')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' '),p=arg==='b'?b103:a103;
 if(op==='state')state103();
 if(op==='players'){a103=gt103.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA125A','Survival');b103=gt103.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA125B','Survival');ground103(a103);ground103(b103);loc103(a103,{x:618.5,y:-55,z:66.5});loc103(b103,{x:619.5,y:-57,z:72.5})}
 if(op==='block')loc103(b103,p103(P103.after));
 if(op==='unblock')loc103(b103,{x:619.5,y:-57,z:73.5});
 if(op==='power'){loc103(a103,{x:617.5,y:-56,z:64.5});const target=q103(P103.control),bl=dim().getBlock(target);a103.lookAtBlock(target);log('QA103_VIS_POWER '+JSON.stringify({visible:vis103(a103,target,.35,4),valid:block103(bl),loc:a103.location,block:bl.typeId}));log('QA103_NATIVE_POWER '+a103.interactWithBlock(target));system.runTimeout(()=>loc103(a103,{x:618.5,y:-55,z:66.5}),10)}
 if(op==='press')walk103(a103,{x:618.5,z:65.5});
 if(op==='release')walk103(a103,{x:618.5,z:64.5});
 if(op==='cache')cache103(p,arg);
 if(op==='pendingBefore'||op==='pendingAfter'){const inv=inv103(p),slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig103(inv,i)===null);if(slot===undefined)throw Error('no slot');const who=who103(p),key=NS+'spring.pump.player.v1.'+encodeURIComponent(who);if(world.getDynamicProperty(key)!==undefined)throw Error('receipt exists');world.setDynamicProperty(key,JSON.stringify({v:1,who,phase:'pending',slot}));if(op==='pendingAfter'&&!edit103(inv,{slot,item:{type:NS+'breathing_elixir',amount:1}}))throw Error('pending write failed');log('QA103_PENDING '+op+' '+arg)}
 if(op==='full'){const inv=inv103(p);for(let i=0;i<inv.size;i++)edit103(inv,{slot:i,item:{type:'minecraft:stone',amount:64}})}
 if(op==='clear'){const inv=inv103(p);for(let i=0;i<inv.size;i++)edit103(inv,{slot:i,item:null})}
 if(op==='leave'){for(const h of jobs103.values())system.clearRun(h);jobs103.clear();a103?.disconnect();b103?.disconnect();a103=b103=null}
}catch(e){log('QA103_ERROR '+e+' '+e.stack)}})});


import * as gt104 from '@minecraft/server-gametest';
import {chapterKey as ck104} from './ground_chapter_rules.js';
import {groundChapterProgress as gp104} from './ground_chapter.js';
import {treasureLedgerKey as tk104,readTreasureLedger as tl104,claim as claim104} from './treasure.js';
let a104,b104;
function ground104(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function pump104(p){const who=p.name.toLowerCase();world.setDynamicProperty(NS+'spring.pump.player.v1.'+encodeURIComponent(who),JSON.stringify({v:1,who,phase:'done'}))}
function proof104(p,pump){const who=p.name.toLowerCase();world.setDynamicProperty(ck104(p.name),JSON.stringify({v:1,who,phase:'witness',road:'read'}));world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who);const s=tl104(world,p);claim104(s,{id:'east_workshop'});world.setDynamicProperty(tk104(p),JSON.stringify({principal:who,state:s}));if(pump)pump104(p)}
const io104=()=>dim().getEntities({type:NS+'spring_keeper',location:{x:609.5,y:-57,z:70.5},maxDistance:25})[0];
function touch104(p,e){const a=e.location;const q=[[1.8,0],[-1.8,0],[0,1.8],[0,-1.8],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>clearAt(dim(),v)&&canSee(dim(),a,v));if(!q)throw Error('approach');p.teleport(q);p.clearVelocity();system.runTimeout(()=>{p.lookAtEntity(e);log('QA104_NATIVE_PERSON '+p.name+' '+p.interactWithEntity(e));p.attack()},5)}
function board104(p,note){p.teleport({x:613.5,y:-57,z:74.5});p.clearVelocity();const t={x:613,y:note?-56:-57,z:72};system.runTimeout(()=>{p.lookAtBlock(t);log('QA104_NATIVE_'+(note?'NOTE ':'SHELF ')+p.name+' '+p.interactWithBlock(t))},5)}
function state104(){const e=io104();log('QA104_STATE '+JSON.stringify({keeper:springKeeperStatus(),a:a104?gp104(a104):null,b:b104?gp104(b104):null,loc:e?.location??null,working:e?.getProperty(NS+'working')??false,resting:e?.getProperty(NS+'resting')??false,talking:e?.getProperty(NS+'talking')??false,ledger:JSON.parse(world.getDynamicProperty(NS+'spring_narrator.v1')??'null'),playerA:a104?.location??null,playerB:b104?.location??null,physical:typeAt(dim(),{x:613,y:-56,z:72}),time:world.getTimeOfDay()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa104')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b104:a104;
 if(op==='players'||op==='rejoin'){a104=gt104.spawnSimulatedPlayer({x:607.5,y:-57,z:67.5,dimension:dim()},'QA125A','Survival');b104=gt104.spawnSimulatedPlayer({x:610.5,y:-57,z:74.5,dimension:dim()},'QA125B','Survival');ground104(a104);ground104(b104);if(op==='players'){proof104(a104,false);proof104(b104,false)}}
 if(op==='state')state104();
 if(op==='day')world.setTimeOfDay(2000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='tap')touch104(p,io104());
 if(op==='note')board104(p,true);
 if(op==='shelf')board104(p,false);
 if(op==='approach'){const e=io104(),a=e.location;const pos=[[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,-3]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>v.x>=605&&v.x<=615&&v.z>=66&&v.z<=75&&clearAt(dim(),v)&&canSee(dim(),a,v));if(!pos)throw Error('approach unavailable');p.teleport(pos);p.clearVelocity()}
 if(op==='move'){p.teleport({x:606.5,y:-57,z:w==='b'?69.5:70.5});p.clearVelocity()}
 if(op==='pump')pump104(p);
 if(op==='leave'){a104?.disconnect();b104?.disconnect();a104=b104=null}
 }catch(e){log('QA104_ERROR '+e+' '+e.stack)}})});

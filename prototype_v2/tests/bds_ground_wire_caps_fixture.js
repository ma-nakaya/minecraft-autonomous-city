import * as gt65 from '@minecraft/server-gametest';
import {CISTERN_PLAN as P65} from './cistern_plan.js';
const jobs65=new Map();let a65,b65;
function ground65(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc65(p,q){p.teleport(q);p.clearVelocity()}
function walk65(p,points){const old=jobs65.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs65.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.35){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.7);if(stuck>=4){p.jump();stuck=0}},3);jobs65.set(p.name,h)}
const row65=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:cisternSummary(p)}:null;
function tap65(p,q){const v={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(v);log('QA65_TAP '+p.name+' '+p.interactWithBlock(v))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa65')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='state')log('QA65_STATE '+JSON.stringify({site:cisternStatus(),a:row65(a65),b:row65(b65)}));
 if(op==='players'){a65=gt65.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA65A','Survival');b65=gt65.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA65B','Survival');ground65(a65);ground65(b65);system.runTimeout(()=>{loc65(a65,{x:352.5,y:-55,z:78.5});loc65(b65,{x:345.5,y:-56,z:90.5})},10)}
 if(op==='a')tap65(a65,P65.valveA);
 if(op==='b_first'){loc65(a65,{x:356.5,y:-55,z:84.5});tap65(a65,P65.valveB)}
 if(op==='return_a')loc65(a65,{x:352.5,y:-55,z:78.5});
 if(op==='cross')walk65(a65,[{x:356.5,z:78.5},{x:356.5,z:79.5},{x:356.5,z:81.5},{x:356.5,z:83.5},{x:356.5,z:84.5}]);
 if(op==='b')tap65(a65,P65.valveB);
 if(op==='enter')walk65(a65,[{x:357.5,z:83.5},{x:359.5,z:83.5},{x:360.5,z:83.5}]);
 if(op==='marker')tap65(a65,P65.marker);
 if(op==='startB')loc65(b65,{x:352.5,y:-55,z:78.5});
 if(op==='crossB')walk65(b65,[{x:356.5,z:78.5},{x:356.5,z:79.5},{x:356.5,z:81.5},{x:356.5,z:83.5},{x:356.5,z:84.5}]);
 if(op==='enterB')walk65(b65,[{x:357.5,z:83.5},{x:359.5,z:83.5},{x:360.5,z:83.5}]);
 if(op==='markerB')tap65(b65,P65.marker);
 if(op==='leave'){for(const h of jobs65.values())system.clearRun(h);jobs65.clear();a65?.disconnect();b65?.disconnect();a65=b65=null}
}catch(e){log('QA65_ERROR '+e+' '+e.stack)}})});

import * as gt81 from '@minecraft/server-gametest';
import {EAST_WORKSHOP_PLAN as Q81} from './east_workshop_plan.js';
import {readTreasureLedger as ledger81} from './treasure.js';
let a81,b81;
function ground81(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const spawn81=(name,x,z)=>gt81.spawnSimulatedPlayer({x,y:-51,z,dimension:dim()},name,'Survival');
const info81=p=>p?{loc:p.location,grounded:p.isOnGround,record:ledger81(world,p).opened.east_workshop??null}:null;
const move81=(p,x,z)=>p.navigateToLocation({x,y:-51,z},1);
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa81')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a81=spawn81('QA81A',454.5,103.5);b81=spawn81('QA81B',452.5,104.5);ground81(a81);ground81(b81);a81.teleport({x:454.5,y:-51,z:103.5});b81.teleport({x:452.5,y:-51,z:104.5});a81.clearVelocity();b81.clearVelocity()}
 if(op==='state')log('QA81_STATE '+JSON.stringify({workshop:workshopStatus(),a:info81(a81),b:info81(b81),installed:world.getDynamicProperty('lanternmap:treasure.v1.installed.east_workshop')??false}));
 if(op==='stone')move81(a81,458.5,105.5);
 if(op==='stoneB')move81(b81,458.5,105.5);
 if(op==='lever'){const q={x:451,y:-51,z:103};b81.lookAtBlock(q);log('QA81_NATIVE_PANEL '+b81.interactWithBlock(q))}
 if(op==='wood')move81(b81,450.5,103.5);
 if(op==='off')move81(b81,452.5,104.5);
 if(op==='awayA')move81(a81,454.5,103.5);
 if(op==='doorA')move81(a81,454.5,106.5);
 if(op==='insideA')move81(a81,454.5,109.5);
 if(op==='doorB')move81(b81,454.5,106.5);
 if(op==='insideB')move81(b81,454.5,109.5);
 if(op==='tapA'||op==='tapB'){const p=op==='tapA'?a81:b81,q={x:455,y:-51,z:110};p.lookAtBlock(q);log('QA81_NATIVE_CACHE '+p.interactWithBlock(q))}
 if(op==='leave'){a81?.disconnect();b81?.disconnect();a81=b81=null}
 }catch(e){log('QA81_ERROR '+e+' '+e.stack)}})});

import * as gt91 from '@minecraft/server-gametest';
import {WEST_CART_PLAN as P91} from './west_cart_plan.js';
import {tradeInventory as iv91,inventorySignature as sig91} from './trade_inventory.js';
let a91,b91;const jobs91=new Map();
function ground91(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function walk91(p,points){const old=jobs91.get(p.name);if(old)system.clearRun(old);p.stopMoving();let n=0,last=null,stuck=0;const h=system.runInterval(()=>{if(!p?.isValid){system.clearRun(h);return}const q=points[n],a=p.location;if(!q){p.stopMoving();system.clearRun(h);jobs91.delete(p.name);return}if(Math.hypot(a.x-q.x,a.z-q.z)<.28){p.stopMoving();n++;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.45);if(stuck>=6){p.jump();stuck=0}},4);jobs91.set(p.name,h)}

const count91=p=>p?Array.from({length:iv91(p).size},(_,i)=>sig91(iv91(p),i)).filter(v=>v?.type===NS+'material_wood').reduce((a,b)=>a+b.amount,0):0;
const row91=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:cartSummary(p),wood:count91(p)}:null;
function tap91(p,q){const x={x:q[0],y:q[1],z:q[2]};p.lookAtBlock(x);log('QA91_TAP '+p.name+' '+p.interactWithBlock(x))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa91')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b91:a91;
 if(op==='players'){a91=gt91.spawnSimulatedPlayer({x:381.5,y:-57,z:109.5,dimension:dim()},'QA91A','Survival');b91=gt91.spawnSimulatedPlayer({x:380.5,y:-57,z:109.5,dimension:dim()},'QA91B','Survival');for(const p of [a91,b91])ground91(p);system.runTimeout(()=>{a91.teleport({x:381.5,y:-57,z:109.5});b91.teleport({x:380.5,y:-57,z:109.5});a91.clearVelocity();b91.clearVelocity()},10)}
 if(op==='state')log('QA91_STATE '+JSON.stringify({site:cartStatus(),a:row91(a91),b:row91(b91)}));
 if(op==='walk')walk91(p,[{x:381.5,z:112.5},{x:382.5,z:114.5},{x:382.5,z:116.5},{x:382.5,z:118.5}]);
 if(op==='cacheApproach'){p.stopMoving();p.teleport({x:388.5,y:-57,z:121.5});p.clearVelocity()}
 if(op==='walkCache')walk91(p,[{x:382.5,z:122.5},{x:388.5,z:122.5},{x:388.5,z:121.5}]);
 if(op==='control')tap91(p,P91.control);
 if(op==='loot')tap91(p,P91.cache);
 if(op==='leave'){for(const h of jobs91.values())system.clearRun(h);jobs91.clear();a91?.disconnect();b91?.disconnect();a91=b91=null}
}catch(e){log('QA91_ERROR '+e+' '+e.stack)}})});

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
 if(op==='players'){a103=gt103.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA103A','Survival');b103=gt103.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA103B','Survival');ground103(a103);ground103(b103);loc103(a103,{x:617.5,y:-56,z:64.5});loc103(b103,{x:619.5,y:-57,z:72.5})}
 if(op==='block')loc103(b103,p103(P103.after));
 if(op==='unblock')loc103(b103,{x:619.5,y:-57,z:73.5});
 if(op==='power'){loc103(a103,{x:617.5,y:-56,z:64.5});const target=q103(P103.control),bl=dim().getBlock(target);a103.lookAtBlock(target);log('QA103_VIS_POWER '+JSON.stringify({visible:vis103(a103,target,.35,4),valid:block103(bl),loc:a103.location,block:bl.typeId}));log('QA103_NATIVE_POWER '+a103.interactWithBlock(target))}
 if(op==='press')walk103(a103,{x:618.5,z:65.5});
 if(op==='release')walk103(a103,{x:618.5,z:64.5});
 if(op==='cache')cache103(p,arg);
 if(op==='pendingBefore'||op==='pendingAfter'){const inv=inv103(p),slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig103(inv,i)===null);if(slot===undefined)throw Error('no slot');const who=who103(p),key=NS+'spring.pump.player.v1.'+encodeURIComponent(who);if(world.getDynamicProperty(key)!==undefined)throw Error('receipt exists');world.setDynamicProperty(key,JSON.stringify({v:1,who,phase:'pending',slot}));if(op==='pendingAfter'&&!edit103(inv,{slot,item:{type:NS+'breathing_elixir',amount:1}}))throw Error('pending write failed');log('QA103_PENDING '+op+' '+arg)}
 if(op==='full'){const inv=inv103(p);for(let i=0;i<inv.size;i++)edit103(inv,{slot:i,item:{type:'minecraft:stone',amount:64}})}
 if(op==='clear'){const inv=inv103(p);for(let i=0;i<inv.size;i++)edit103(inv,{slot:i,item:null})}
 if(op==='leave'){for(const h of jobs103.values())system.clearRun(h);jobs103.clear();a103?.disconnect();b103?.disconnect();a103=b103=null}
}catch(e){log('QA103_ERROR '+e+' '+e.stack)}})});


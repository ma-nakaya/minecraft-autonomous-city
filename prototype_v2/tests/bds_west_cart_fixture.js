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

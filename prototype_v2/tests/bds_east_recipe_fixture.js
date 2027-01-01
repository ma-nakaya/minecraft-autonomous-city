// Test-only two-player East Reach fixture. No production or external AI.
import * as gt from '@minecraft/server-gametest';
import {bodyClear as qEBodyClear} from './navigation.js';
import {EAST_PLAN as EP} from './east_plan.js';
import {OCEAN_PLAN as OP} from './ocean_plan.js';
import {saveCoastDiscovery} from './coast_rules.js';
import {groundTravel,groundMode} from './ocean.js';
let qE1,qE2;
const hE=new Map([...OP.height,...EP.height].map(([x,z,y])=>[x+','+z,y])),atE=(x,z)=>({x:x+.5,y:(hE.get(x+','+z)??-61)+1,z:z+.5});
const pE=n=>n==='2'?qE2:qE1;
const beastE=id=>{const s=EP.slots.find(x=>x.id===id);return dim().getEntities({type:NS+s.species}).find(e=>e.getTags().some(t=>t.startsWith('east:'+id+':')))};
function countsE(p){const inv=p.getComponent('minecraft:inventory')?.container,counts={};for(let i=0;i<inv.size;i++){let v=inv.getItem(i);if(v)counts[v.typeId]=(counts[v.typeId]??0)+v.amount}return counts}
function qstateE(){const who=p=>({pos:p.location,summary:eastSummary(p),inv:countsE(p),hp:p.getComponent('minecraft:health')?.currentValue,ground:groundMode(p)});log('QA_EAST_STATE '+JSON.stringify({a:who(qE1),b:who(qE2),field:eastFieldStatus(),wild:eastWildStatus(),outer:outerStatus(),gate:EP.gate.map(([x,y,z])=>typeAt(dim(),{x,y,z})),lamp:typeAt(dim(),{x:EP.lamp[0],y:EP.lamp[1],z:EP.lamp[2]})}))}
function touchE(p,id){
 const m=[...EP.markers,...EP.plants].find(x=>x.id===id);if(!m)throw Error('marker');
 const spots=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>atE(m.x+x,m.z+z));
 const spot=spots.find(v=>Math.abs(v.y-m.y)<=1.1&&qEBodyClear(dim(),v,.32));if(!spot)throw Error('no approach '+id);
 p.teleport(spot);p.lookAtBlock(m);let ok=p.interact();log('QA_EAST_TOUCH '+id+' '+ok);if(!ok)log('QA_EAST_HIT '+p.breakBlock(m))
}
function groundE(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:['signal'],ground:true}))}
function observeE(p,id){const e=beastE(id);if(!e)throw Error('no creature '+id);const a=e.location,spots=[[2,0],[-2,0],[0,2],[0,-2]].map(([x,z])=>atE(Math.floor(a.x)+x,Math.floor(a.z)+z)),q=spots.find(v=>Math.abs(v.y-a.y)<1&&qEBodyClear(dim(),v,.32));if(!q)throw Error('no observe approach');p.teleport(q);log('QA_EAST_OBSERVE '+p.interactWithEntity(e));system.runTimeout(()=>{if(eastSummary(p).includes('生物 0/2')){const inv=p.getComponent('minecraft:inventory').container;for(let i=0;i<9;i++)if(inv.getItem(i)?.typeId===NS+'adventure_journal'){p.selectedSlotIndex=i;break}const hp=e.getComponent('minecraft:health')?.currentValue;if([NS+'adventure_journal',NS+'scent_lantern'].includes(inv.getItem(p.selectedSlotIndex)?.typeId)){log('QA_EAST_OBSERVE_HIT '+p.attackEntity(e));system.runTimeout(()=>log('QA_EAST_OBSERVE_HP '+hp+' '+e.getComponent('minecraft:health')?.currentValue),2)}system.runTimeout(()=>{if(eastSummary(p).includes('生物 0/2'))log('QA_EAST_OBSERVE_MENU '+eastObserveNearest(p))},4)}},2)}
function giveScent(p){const inv=p.getComponent('minecraft:inventory').container;for(const t of ['material_veilflower','material_amberroot']){let ok=false;for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v?.typeId===NS+t){if(v.amount===1)inv.setItem(i);else{v.amount--;inv.setItem(i,v)}ok=true;break}}if(!ok)throw Error('fixture lacks harvested '+t)}
 const i=p.selectedSlotIndex;const old=inv.getItem(i);if(old){let slot=-1;for(let j=0;j<inv.size;j++)if(!inv.getItem(j)){slot=j;break}if(slot<0)throw Error('fixture inventory full');inv.setItem(slot,old)}
 inv.setItem(i,new ItemStack(NS+'scent_lantern',1));log('QA_EAST_CRAFT_STANDIN inventory ingredients consumed; native client recipe UI not simulated')
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa_east'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,id,n]=ev.message.split(' '),p=pE(n||id);
 if(op==='start'){qE1=gt.spawnSimulatedPlayer({x:9.5,y:50,z:-82.5,dimension:dim()},'QA68EASTA','Survival');qE2=gt.spawnSimulatedPlayer({x:8.5,y:50,z:-82.5,dimension:dim()},'QA68EASTB','Survival');groundE(qE1);groundE(qE2);qE1.teleport(atE(82,-176));qE2.teleport(atE(121,-176))}
 if(op==='restart'){qE1=gt.spawnSimulatedPlayer({...atE(120,-176),dimension:dim()},'QA68EASTA','Survival');qE2=gt.spawnSimulatedPlayer({...atE(122,-176),dimension:dim()},'QA68EASTB','Survival')}
 if(op==='walk'){qE1.navigateToLocation(atE(89,-176),1);log('QA_EAST_WALK_START')}
 if(op==='stopwalk')qE1.stopMoving();
 if(op==='town'){qE1.teleport(atE(120,-176));qE2.teleport(atE(122,-176))}
 if(op==='touch')touchE(p,id)
 if(op==='both'){touchE(qE1,id);touchE(qE2,id)}
 if(op==='observe')observeE(p,id);
 if(op==='harvest'){const m=EP.plants.find(x=>x.species===id&&typeAt(dim(),x)===x.block);if(!m)throw Error('no ripe plant');touchE(p,m.id)}
 if(op==='bench'){const q={x:111,y:-48,z:-181};if(typeAt(dim(),q)!==NS+'field_bench')throw Error('real bench missing');let near=[{x:110.5,y:-48,z:-180.5},{x:112.5,y:-48,z:-180.5},{x:111.5,y:-48,z:-179.5},{x:111.5,y:-48,z:-182.5}].find(v=>qEBodyClear(dim(),v,.32));if(!near)throw Error('bench approach');p.teleport(near);p.lookAtBlock(q);log('QA_EAST_NATIVE_BENCH '+p.interactWithBlock(q))}
 if(op==='craft')giveScent(p);
 if(op==='graze'){
  const plant=EP.plants.find(x=>x.species==='veilflower'&&['l1','l2','l3'].includes(x.id)&&typeAt(dim(),x)===x.block);if(!plant)throw Error('no ripe flower');
  const g=beastE('g1'),pred=beastE('p1');if(!g||!pred)throw Error('animals absent');pred.teleport(atE(117,-194));g.teleport(atE(plant.x,plant.z+1));qE1.teleport(atE(120,-176));qE2.teleport(atE(122,-176));
 }
 if(op==='night'){world.setTimeOfDay(15000);const g=beastE('g2'),pred=beastE('p1');if(!g||!pred)throw Error('animals absent');g.teleport(atE(111,-194));pred.teleport(atE(112,-194));qE1.teleport(atE(120,-176));qE2.teleport(atE(122,-176));}
 if(op==='state')qstateE();
 if(op==='leave'){qE1?.disconnect();qE2?.disconnect();qE1=qE2=null;}
}catch(e){log('QA_EAST_ERROR '+String(e)+' '+e.stack)}})});


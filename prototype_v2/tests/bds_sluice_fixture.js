// Isolated test fixture: actual Bedrock interactions, physical pressure and water.
import * as gt from '@minecraft/server-gametest';
import {SLUICE_PLAN as SP19} from './sluice_plan.js';
import {EAST_PLAN as EP19} from './east_plan.js';
import {saveCoastDiscovery} from './coast_rules.js';
import {groundTravel,groundMode} from './ocean.js';
import {bodyClear as qSBody} from './navigation.js';
import {captureSummon as qSCapture,getActiveSummon as qSActive} from './summon_ledger.js';
let qS1,qS2;
const hS=new Map([...SP19.height,...EP19.height].map(([x,z,y])=>[x+','+z,y])),atS=(x,z)=>({x:x+.5,y:(hS.get(x+','+z)??-61)+1,z:z+.5}),pS=n=>n==='2'?qS2:qS1;
const cratePosS=i=>({x:SP19.rail[i][0],y:SP19.rail[i][1],z:SP19.rail[i][2]});
function groundS(p){if(!saveCoastDiscovery(world,p,'shore')||!saveCoastDiscovery(world,p,'reef'))throw Error('fixture discovery');p.teleport({x:9.5,y:50,z:-82.5});if(!groundTravel(p,'down'))throw Error('fixture ground')}
function countS(p){const inv=p.getComponent('minecraft:inventory').container;let n=0;for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v?.typeId===NS+'sluice_seal')n+=v.amount}return n}
function stateS(){
 const who=p=>({pos:p.location,ground:groundMode(p),seal:countS(p),summary:sluiceSummary(p),active:qSActive(world,p)?.creature?.id??null});
 const leaks=[];for(let x=184;x<=190;x++)for(let z=-182;z<=-176;z++)for(let y=-51;y<=-48;y++){const wet=['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),{x,y,z}));if(wet&&!SP19.tank.some(a=>a[0]===x&&a[1]===y&&a[2]===z))leaks.push([x,y,z])}
 const companions=dim().getEntities({type:NS+'mete',location:{x:177,y:-51,z:-176},maxDistance:20}).filter(e=>e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({pos:e.location,tags:e.getTags()}));
 log('QA_SLUICE_STATE '+JSON.stringify({a:who(qS1),b:who(qS2),m:sluiceMechStatus(),leaks,companions,outer:outerStatus()}))
}
function actualTouch(p,pos,sneak=false){p.stopInteracting();p.stopBreakingBlock();p.isSneaking=sneak;p.lookAtBlock(pos);system.runTimeout(()=>{try{const ok=p.interact();log('QA_SLUICE_TOUCH '+JSON.stringify(pos)+' sneak='+p.isSneaking+' '+ok);if(!ok){const direct=p.interactWithBlock(pos);log('QA_SLUICE_DIRECT '+direct);if(!direct){log('QA_SLUICE_HIT '+p.breakBlock(pos));system.runTimeout(()=>p.stopBreakingBlock(),2)}}}catch(e){log('QA_SLUICE_ERROR touch '+e)}},3)}
function touchFixture(p,id,sneak=false){
 const m=SP19.fixtures[id];if(!m)throw Error('fixture');
 const q=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>atS(m.x+x,m.z+z)).find(q=>qSBody(dim(),q,.32)&&Math.abs(q.y-m.y)<1.2);
 if(!q)throw Error('no approach '+id);p.teleport(q);p.isSneaking=sneak;system.runTimeout(()=>actualTouch(p,m,sneak),2)
}
function weightS(p,sneak){
 const i=sluiceMechStatus().state.crate,a=SP19.rail[i],x= a[0]+.5-(sneak?2.1:1.1);
 p.teleport({x,y:a[1],z:a[2]+.5});p.isSneaking=sneak;system.runTimeout(()=>actualTouch(p,cratePosS(i),sneak),2)
}
function standS(p,id){const q=SP19.plates.find(x=>x.id===id);p.isSneaking=false;p.teleport({x:q.x+.5,y:q.y+1,z:q.z+.5})}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa_sluice'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,id,n]=ev.message.split(' '),p=pS(n||id);
 if(op==='start'){qS1=gt.spawnSimulatedPlayer({x:9.5,y:50,z:-82.5,dimension:dim()},'V019WEST','Survival');qS2=gt.spawnSimulatedPlayer({x:8.5,y:50,z:-82.5,dimension:dim()},'V019EAST','Survival');groundS(qS1);groundS(qS2);qS1.teleport(atS(154,-176));qS2.teleport(atS(165,-176))}
 if(op==='restart'){qS1=gt.spawnSimulatedPlayer({...atS(172,-175),dimension:dim()},'V019WEST','Survival');qS2=gt.spawnSimulatedPlayer({...atS(165,-176),dimension:dim()},'V019EAST','Survival')}
 if(op==='walk'){qS1.navigateToLocation(atS(162,-176),1)}
 if(op==='stopwalk')qS1.stopMoving();
 if(op==='outside'){p.isSneaking=false;p.teleport(atS(165,-176))}
 if(op==='courtyard'){p.isSneaking=false;p.teleport(atS(173,-175))}
 if(op==='block'){const i=sluiceMechStatus().state.crate+1;const a=SP19.rail[i];qS2.teleport({x:a[0]+.5,y:a[1],z:a[2]+.5})}
 if(op==='push')weightS(p,false);
 if(op==='pull')weightS(p,true);
 if(op==='stand')standS(p,id);
 if(op==='touch')touchFixture(p,id,false);
 if(op==='reset')touchFixture(p,'reset',true);
 if(op==='inside'){p.teleport(atS(193,-176))}
 if(op==='walkgate'){qS1.isSneaking=false;qS1.navigateToLocation(atS(186,-176),1)}
 if(op==='partial'){const s=sluiceMechStatus().state;if(s.crate!==0||s.stage!=='locked')throw Error('fixture partial state');world.setDynamicProperty(NS+'waterworks.mechanism.v1',JSON.stringify({...s,pending:{kind:'move',from:0,to:1}}));dim().getBlock(cratePosS(1)).setType(NS+'sluice_weight');log('QA_SLUICE_PARTIAL two known weights reserved')}
 if(op==='summon'){p.teleport(atS(177,-175));const r=qSCapture(world,p,{species:'mete',kind:'craft',wildId:'qa:v019:mete',evidenceId:'qa:v019:binding'});if(!r.ok)throw Error('capture '+JSON.stringify(r));handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id);log('QA_SLUICE_SUMMON '+r.creature.id)}
 if(op==='hold'){const q=SP19.plates[0];p.teleport(atS(q.x-1,q.z+1));p.isSneaking=false;actualTouch(p,q,false)}
 if(op==='recall')handleSummonChat(world,p,'召喚獣:戻す');
 if(op==='state')stateS();
 if(op==='leave'){qS1?.disconnect();qS2?.disconnect();qS1=qS2=null;}
}catch(e){log('QA_SLUICE_ERROR '+String(e)+' '+e.stack)}})});


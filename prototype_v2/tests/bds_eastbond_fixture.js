// Test-only BDS fixture. The adapter uses real entities, death events, persistent ledger and native route.
import * as gt20 from '@minecraft/server-gametest';
import {EAST_PLAN as E20} from './east_plan.js';
import {saveCoastDiscovery as coast20} from './coast_rules.js';
import {groundMode as ground20,groundTravel as travel20} from './ocean.js';
import {readSummonLedger as ledger20,captureSummon as cap20} from './summon_ledger.js';
import {bodyClear as clear20,canSee as see20} from './navigation.js';
let qa20a,qa20b;
const player20=n=>n==='2'?qa20b:qa20a;
const h20=new Map(E20.height.map(([x,z,y])=>[x+','+z,y]));
const q20=(x,z)=>({x:x+.5,y:(h20.get(x+','+z)??-60)+1,z:z+.5});
function beast20(id){const s=E20.slots.find(x=>x.id===id);return dim().getEntities({type:NS+s.species}).find(e=>e.getTags().some(t=>t.startsWith('east:'+id+':')))}
function bond20(id){return dim().getEntities({tags:['bond:'+id]})[0]}
function place20(p,x,z){p.teleport(q20(x,z))}
function prep20(p,ground){if(!ground)return;if(!coast20(world,p,'shore')||!coast20(world,p,'reef'))throw Error('coast prerequisites');p.teleport({x:9.5,y:50,z:-82.5});if(!travel20(p,'down'))throw Error('ground gate')}
function give20(p,name){const inv=p.getComponent('minecraft:inventory').container; if(!inv.addItem(new ItemStack(NS+name,1)))return;throw Error('missing inventory capacity')}
function approach20(p,e){let a=e.location;const q=[[2,0],[-2,0],[0,2],[0,-2]].map(([x,z])=>q20(Math.floor(a.x)+x,Math.floor(a.z)+z)).find(v=>Math.abs(v.y-a.y)<1&&clear20(dim(),v,.32));if(!q)throw Error('no approach');p.teleport(q)}
function info20(p){return {name:p.name,pos:p.location,ground:ground20(p),summons:ledger20(world,p),summary:eastSummary(p)}}
function state20(){log('QA20_STATE '+JSON.stringify({a:info20(qa20a),b:info20(qa20b),wild:eastWildStatus(),bonds:dim().getEntities().filter(e=>e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({type:e.typeId,tags:e.getTags(),pos:e.location,name:e.nameTag})),field:eastFieldStatus()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa_eastbond'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,x,y]=ev.message.split(' '),p=player20(y||x);
 if(op==='start'||op==='restart'){qa20a=gt20.spawnSimulatedPlayer({x:9.5,y:50,z:-82.5,dimension:dim()},'V020ALPHA','Survival');qa20b=gt20.spawnSimulatedPlayer({x:8.5,y:50,z:-82.5,dimension:dim()},'V020BRAVO','Survival');prep20(qa20a,op==='start');prep20(qa20b,op==='start');place20(qa20a,120,-188);place20(qa20b,120,-176);world.setTimeOfDay(4000)}
 if(op==='old'){const r=cap20(world,qa20a,{species:'mete',kind:'craft',wildId:'qa20:old',evidenceId:'qa20:old'});if(!r.ok)throw Error('legacy');}
 if(op==='quiet'){beast20('p1').teleport(q20(118,-195));beast20('g1').teleport(q20(110,-189));approach20(qa20a,beast20('g1'));approach20(qa20b,beast20('g1'))}
 if(op==='observe'){const e=beast20(x);approach20(p,e);log('QA20_OBSERVE '+eastObserve(p,e))}
 if(op==='give')give20(p,x);
 if(op==='capture')handleSummonChat(world,p,'召喚獣:霞背獣');
 if(op==='summon')handleSummonChat(world,p,'召喚獣:召喚 '+x);
 if(op==='recall')handleSummonChat(world,p,'召喚獣:戻す');
 if(op==='staffhit'){const e=beast20(x);approach20(p,e);const inv=p.getComponent('minecraft:inventory').container;inv.setItem(p.selectedSlotIndex,new ItemStack(NS+'guard_staff',1));const hp=e.getComponent('minecraft:health').currentValue;const result=playerAttack(world,p,e,Date.now(),true);log('QA20_STAFF '+JSON.stringify({result,before:hp,after:e.getComponent('minecraft:health').currentValue}));}
 if(op==='kill'){const e=beast20(x);if(!e)throw Error('no '+x);approach20(p,e);log('QA20_DAMAGE '+e.applyDamage(100,{cause:'entityAttack',damagingEntity:p}));}
 if(op==='compkill'){const e=beast20(x),a=ledger20(world,p).active,b=bond20(a);if(!e||!b)throw Error('no combatants');approach20(p,e);b.teleport(q20(Math.floor(p.location.x),Math.floor(p.location.z)+1));system.runTimeout(()=>{log('QA20_BOND_DAMAGE '+e.applyDamage(100,{cause:'entityAttack',damagingEntity:b}))},24)}
 if(op==='trade'){qa20a.teleport({x:170.5,y:-51,z:-174.5});qa20b.teleport({x:172.5,y:-51,z:-174.5});qa20a.clearVelocity();qa20b.clearVelocity();system.runTimeout(()=>{log('QA20_TRADE_SEE '+see20(dim(),qa20a.location,qa20b.location)+' '+JSON.stringify([qa20a.location,qa20b.location]));handleSummonChat(world,qa20a,'召喚獣:交換 | '+qa20b.name+' | '+x+' | '+y)},10)}
 if(op==='accept')handleSummonChat(world,qa20b,'召喚獣:承諾 '+x);
 if(op==='state')state20();
 if(op==='leave'){qa20a.disconnect();qa20b.disconnect();qa20a=qa20b=null;}
}catch(e){log('QA20_ERROR '+String(e)+' '+e.stack)}})});

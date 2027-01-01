// Test-only BDS: seed legacy personal progress + owned companion, prove safe migration and actual puzzle actions.
import * as gt29 from '@minecraft/server-gametest';
import {MARKS as MARK29,LEGACY_MARKS as OLD29,ROOT_PAD as PAD29,LENS as LENS29,VANE as VANE29,TRAIL_OPS as OPS29} from './trial_trail.js';
import {personal as personal29,savePersonal as savePersonal29,readTrial as readTrial29,activeCompanion as active29,loadedGuardian as guardian29} from './trial_rules.js';
import {captureSummon as cap29,readSummonLedger as ledger29} from './summon_ledger.js';
let q29a=null,q29b=null;
const off29={x:-20.5,y:71,z:-19.5};
const P29=n=>n==='b'?q29b:q29a;
const m29=id=>[...MARK29,PAD29,LENS29,VANE29].find(x=>x.id===id);
function playerInfo29(p){if(!p)return null;const a=active29(world,p,50,false);return {name:p.name,loc:p.location,personal:personal29(p,world),ledger:ledger29(world,p),comp:a?{loc:a.entity.location,hp:a.entity.getComponent('minecraft:health')?.currentValue}:null}}
function state29(){const l=readTrial29(world),g=guardian29(dim(),l);log('QA29_STATE '+JSON.stringify({status:trialStatus(),a:playerInfo29(q29a),b:playerInfo29(q29b),trial:l,guardian:g?{loc:g.location,hp:g.getComponent('minecraft:health')?.currentValue}:null,blocks:OPS29.map(o=>({x:o.m.x,y:o.m.y,z:o.m.z,type:typeAt(dim(),o.m),floor:o.floor?typeAt(dim(),{...o.m,y:o.m.y-1}):null})),power:dim().getBlock(m29('wind'))?.getRedstonePower?.()}))}
function move29(p,q){p.teleport(q);p.clearVelocity()}
function approach29(p,m){const d=dim(),y=m.y===70?71:m.y;for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0],[1,1],[-1,-1]]){const q={x:m.x+x+.5,y,z:m.z+z+.5};if(clearAt(d,q)){move29(p,q);p.lookAtBlock(m);return}}throw Error('no approach '+m.id)}
function tap29(p,id){const m=m29(id);if(!m)throw Error('unknown mark');approach29(p,m);const native=p.interact();if(!native)log('QA29_ADAPTER '+id+' '+trialTap(p,dim().getBlock(m)));else log('QA29_NATIVE '+id)}
function spawn29(){q29a=gt29.spawnSimulatedPlayer({...off29,dimension:dim()},'QA29A','Survival');q29b=gt29.spawnSimulatedPlayer({x:-18.5,y:71,z:-19.5,dimension:dim()},'QA29B','Survival')}
function whistle29(p){p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'binding_whistle',1));log('QA29_USE '+p.useItemInSlot(p.selectedSlotIndex))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa29'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,id,n]=ev.message.split(' '),p=P29(n||id);
 if(op==='seed'){
  // Seed the verified former layout only on a scratch copy without fixture data.
  if(trialStatus().fixture.cursor!==5){for(const m of OLD29){const b=dim().getBlock(m);if(!b||!['minecraft:air',m.type].includes(b.typeId))throw Error('old conflict');b.setType(m.type)}world.setDynamicProperty(NS+'trial.fixtures.v1',JSON.stringify({v:1,cursor:5,pending:false}))}
  spawn29();if(!savePersonal29(q29b,{v:1,clue:true,steps:['root']}))throw Error('seed older progress');if(personal29(q29b,world)?.steps[0]!=='root')throw Error('promote legacy');
  const o=cap29(world,q29a,{species:'mete',kind:'craft',wildId:'qa29:owned',evidenceId:'qa29:owned'});if(!o.ok)throw Error('owned starter')
 }
 if(op==='restart')spawn29();
 if(op==='conflict'){const m=MARK29[1],b=dim().getBlock(m);if(b.typeId!=='minecraft:air')throw Error('bad test origin');b.setType(NS+'beam');log('QA29_CONFLICT '+trialInstallStep());b.setType('minecraft:air')}
 if(op==='occupy'){move29(q29a,{x:MARK29[1].x+.5,y:71,z:MARK29[1].z+.5});log('QA29_OCCUPY '+trialInstallStep());move29(q29a,off29)}
 if(op==='migrate')log('QA29_MIGRATE '+trialInstallStep());
 if(op==='tap')tap29(p,id);
 if(op==='lamp')p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'field_lantern',1));
 if(op==='whistle')whistle29(p);
 if(op==='move'){const m=m29(id);approach29(p,m)}
 if(op==='state')state29();
 if(op==='leave'){q29a?.disconnect();q29b?.disconnect();q29a=q29b=null;}
}catch(e){log('QA29_ERROR '+e+' '+e.stack)}})});

import * as gt135 from '@minecraft/server-gametest';
import {InputPermissionCategory as Input135} from '@minecraft/server';
import {stationStatus as station135,stationPlayer as stationPlayer135,stationGoalFor as stationGoal135} from './opening_station.js';
import {OPENING_STATION_PLAN as PLAN135} from './opening_station_plan.js';
import {INTRO_SKIP as SKIP135,finalRotation as rot135} from './intro_rules.js';
import {visibleBlock as visible135} from './investigation.js';
import {noviceGuideGoal as guide135,noviceGuideCue as cue135} from './novice_companion.js';
import {noviceKey as key135,noviceReceipt as novice135} from './novice_companion_rules.js';
import {readSummonLedger as ledger135} from './summon_ledger.js';
import {summonFollowDiagnostic as follow136} from './summon_game.js';
import {activeCompanion as active135} from './trial_rules.js';
import {readEcology as ecology135,loadedWild as wild135} from './ecology.js';
import {hungerSnapshot as hunger135} from './hunger_rules.js';
import {BENCH as BENCH135,STARTER_BERRIES as BERRIES136,NODES as NODES147} from './forage_rules.js';
import {TAG_POS as CARGO136} from './opening.js';
import {DRAIN_PLAN as DRAIN136} from './drain_plan.js';
import {TUTORIAL_PLAN as TUT136} from './tutorial_plan.js';
import {tutorialProgress as tutProgress136,tutorialLiveStatus as tutLive136} from './tutorial.js';
import {drainDiscovery as drain136} from './drain.js';
let a135,b135,c135;const jobs135=new Map(),dist135=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),pos135=a=>({x:a[0],y:a[1],z:a[2]}),center135=b=>({x:b.x+.5,y:b.y+.5,z:b.z+.5});
const spawn135=(n,x)=>gt135.spawnSimulatedPlayer({x,y:71,z:13.5,dimension:dim()},n,'Survival');
const getNagi135=()=>dim().getEntities({type:NS+'resident'}).find(e=>e.hasTag(NS+'npc.nagi')&&e.getProperty(NS+'lying')===false);
function getWild135(p){const eco=ecology135(world);return wild135(dim()).filter(a=>a.slot.species==='mete'&&a.slot.zone==='starter'&&eco.slots[a.slot.id].state==='alive'&&eco.slots[a.slot.id].gen===a.gen).sort((a,b)=>dist135(a.e.location,p.location)-dist135(b.e.location,p.location))[0]?.e}
function info135(p){if(!p)return null;const inv=p.getComponent('minecraft:inventory').container,c=active135(world,p,18,false),ledger=ledger135(world,p),bound=ledger.active?dim().getEntities({tags:['bond:'+ledger.active]}).map(e=>({type:e.typeId,pos:e.location,hp:e.getComponent('minecraft:health').currentValue})):[];return {...introStatus(p),loc:p.location,rot:p.getRotation(),expectedRot:rot135(p.location,stationGoal135(p)),move:p.inputPermissions.isPermissionCategoryEnabled(Input135.Movement),look:p.inputPermissions.isPermissionCategoryEnabled(Input135.Camera),selected:p.selectedSlotIndex,items:Array.from({length:inv.size},(_,i)=>{const it=inv.getItem(i);return it?{i,type:it.typeId,n:it.amount}:null}).filter(Boolean),station:stationPlayer135(p),journey:currentJourney(world,p),novice:guide135(world,p),cue:cue135(world,p),receipt:novice135(world.getDynamicProperty(key135(p.name)),p.name),ledger,bound,follow:ledger.active?follow136(ledger.active,dim()):null,hunger:hunger135(p),companion:c?{loc:c.entity.location,type:c.entity.typeId}:null,drain:drain136(world,p),tutorial:tutProgress136(p),hp:p.getComponent("minecraft:health").currentValue,walking:jobs135.has(p.name)}}
function stop135(p){const j=jobs135.get(p.name);if(j)system.clearRun(j);jobs135.delete(p.name);p.stopMoving();p.clearVelocity()}
const air135=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
function ray135(a,t){const from={...a,y:a.y+1.62},n=Math.max(1,Math.ceil(dist135(from,t)*6));for(let i=0;i<n;i++){const f=i/n,q={x:from.x+(t.x-from.x)*f,y:from.y+(t.y-from.y)*f,z:from.z+(t.z-from.z)*f};if(dist135(q,t)<.6)break;if(!air135.has(typeAt(dim(),q)))return false}return true}
function path135(p,goal){const a=p.location,start=[Math.floor(a.x),Math.round(a.y),Math.floor(a.z)],k=(x,y,z)=>x+','+y+','+z,m=(x,y,z)=>({x:x+.5,y,z:z+.5});let queue=[start],seen=new Map([[k(...start),null]]),end=null;
 for(let i=0;i<queue.length;i++){const [x,y,z]=queue[i],q=m(x,y,z);if(goal(q)){end=[x,y,z];break}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const dy of [0,-1,1]){const xx=x+dx,yy=y+dy,zz=z+dz,key=k(xx,yy,zz),n=m(xx,yy,zz);if(xx<-30||xx>110||zz<-38||zz>35||yy<49||yy>82||seen.has(key)||!bodyClear(dim(),n))continue;if(dy===1&&!air135.has(typeAt(dim(),{x:x+.5,y:y+2,z:z+.5})))continue;if(dy===-1&&!air135.has(typeAt(dim(),{...n,y:y+1})))continue;seen.set(key,[x,y,z]);queue.push([xx,yy,zz])}}
 if(!end)throw Error('route unavailable from '+JSON.stringify(a)+' checked '+queue.length);let route=[];while(end){route.push(m(...end));end=seen.get(k(...end))}return route.reverse()}
function walk135(p,route){stop135(p);let i=1,n=0,previous=null,stuck=0;const j=system.runInterval(()=>{try{if(++n>1900||!p.isValid){stop135(p);log('QA135_WALK_TIMEOUT '+p.name);return}if(i>=route.length){stop135(p);log('QA135_ARRIVED '+p.name+' '+JSON.stringify(p.location));return}const q=route[i],a=p.location,ds=Math.hypot(q.x-a.x,q.z-a.z);if(ds<(i===route.length-1?.18:.27)&&Math.abs(a.y-q.y)<.3){i++;p.stopMoving();return}if(previous&&Math.hypot(previous.x-a.x,previous.z-a.z)<.025)stuck++;else stuck=0;previous={...a};p.lookAtLocation({x:q.x,y:p.getHeadLocation().y,z:q.z});p.moveRelative(0,1,ds<.55&&i===route.length-1?.18:.65);if(q.y-a.y>.4)p.jump();if(stuck>=5){p.jump();stuck=0}}catch(e){stop135(p);log('QA135_ERROR walk '+e)}},2);jobs135.set(p.name,j)}
function walkBlock135(p,b){const t=center135(b);walk135(p,path135(p,q=>dist135({...q,y:q.y+1.62},t)<3.2&&dist135(q,t)>1.25&&ray135(q,t)))}
function walkEnt135(p,e){const t=e.location;walk135(p,path135(p,q=>dist135(q,t)<2.2&&dist135(q,t)>1.1&&canSee(dim(),q,t)))}
function tapBlock135(p,b){stop135(p);p.lookAtBlock(b);if(!visible135(p,b,.35,4))throw Error('block not visible');log('QA135_TAP_BLOCK '+p.name+' '+JSON.stringify(b)+' '+p.interactWithBlock(b))}
function tapEnt135(p,e,hit=false){stop135(p);if(!e||dist135(p.location,e.location)>3.5){log('QA135_TARGET_MOVED');return}p.lookAtLocation({...e.location,y:e.location.y+(e.typeId===NS+'mete' ? .42 : 1.2)});if(e.typeId===NS+'resident'){const id=residentId(e),s=state(id);log('QA135_RESIDENT_DIAG '+JSON.stringify({id,validState:!!s,actor:e.location,player:p.location,range:dist135(p.location,e.location),chatRange,see:canSee(dim(),e.location,p.location),sleep:s?sleeping(s):null,lying:e.getProperty(NS+'lying'),open:openForms.has(playerKey(p)),action:s?.action?.kind??null,station:stationPlayer135(p)?.phase,view:p.getEntitiesFromViewDirection({maxDistance:4.3}).map(v=>({type:v.entity.typeId,id:v.entity.id,d:v.distance}))}))}
 if(hit&&e.typeId===NS+'mete'){
  // A moving animal can leave the ray before an actual swing. Do not turn
  // a failed capture aim into an accidental empty-air summon in the fixture.
  const h=p.getEntitiesFromViewDirection({maxDistance:4})?.[0]?.entity;
  if(h?.id!==e.id){log('QA135_TARGET_MOVED '+p.name+' ray '+(h?.typeId??'empty'));return}
 }
 log('QA135_TAP_ENTITY '+p.name+' '+e.typeId+' '+(hit?p.attack():p.interactWithEntity(e)))}
try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.player?.name?.startsWith('QA135'))log('QA135_EVENT_INTERACT '+ev.player.name+' '+ev.target?.typeId)})}catch{}
try{world.afterEvents.playerSwingStart.subscribe(ev=>{if(ev.player?.name?.startsWith('QA135'))log('QA135_EVENT_SWING '+ev.player.name+' '+String(ev.swingSource))})}catch{}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.player?.name?.startsWith('QA135'))log('QA135_EVENT_BEFORE_INTERACT '+ev.player.name+' '+ev.target?.typeId)})}catch{}
try{world.afterEvents.entityHitEntity.subscribe(ev=>{if(ev.damagingEntity?.name?.startsWith('QA135'))log('QA135_EVENT_HIT '+ev.damagingEntity.name+' '+ev.hitEntity?.typeId)})}catch{}

import {quickCraftAt as craft147,quickBenchStatus as bench147} from './quick_bench.js';
import {benchPlan as plan147} from './quick_bench_rules.js';
import {inventorySignature as sig147,writeInventorySlot as write147,tradeOwner as owner147} from './trade_inventory.js';
import {TOWA_WATERWORK as TOWA148} from './towa_waterwork_plan.js';
import {towaWaterworkStatus as water148,towaWaterworkProgress as progress148} from './towa_waterwork.js';
const pos148=a=>({x:a[0],y:a[1],z:a[2]});
import {OLD_SETTLEMENT_ROOMS as old149} from './old_settlement_rooms_plan.js';
import {oldSettlementProgress as oldProgress149} from './old_settlement_rooms.js';
const yuno149=()=>dim().getEntities({type:NS+'resident',tags:[NS+'npc.yuno']})[0];
const targets135={eastTag:{x:94,y:71,z:-13},oldDiary:pos148(old149.record),towaLoan:pos148(TOWA148.loan),towaPlate:pos148(TOWA148.plate),towaEvidence:pos148(TOWA148.evidence),artisan:{x:17,y:71,z:-12},woodA:NODES147[0].pos,woodB:NODES147[1].pos,tag:pos135(PLAN135.tag),switch:pos135(PLAN135.switch),bench:BENCH135.pos,berry:BERRIES136[2].pos,berry2:BERRIES136[1].pos,cargo:CARGO136,...Object.fromEntries(DRAIN136.sites.map(n=>[n.id,n.p])),valve:TUT136.valve,tutcab:TUT136.cabinet};
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa135')return;system.run(()=>{try{const [op,w,id]=ev.message.split(' '),p=w==='b'?b135:w==='c'?c135:a135;
 if(op==='players'){a135=spawn135('QA135A',.5);b135=spawn135('QA135B',2.5)}
 if(op==='third')c135=spawn135('QA135C',-1.5)
 if(op==='state')log('QA135_STATE '+JSON.stringify({a:info135(a135),b:info135(b135),c:info135(c135),station:station135(),old149:a135?oldProgress149(a135):null,yuno149:yuno149()?.location??null,towa148:water148(),aTowa:a135?progress148(a135):null,bTowa:b135?progress148(b135):null,bench147:bench147(),nagi: getNagi135()?.location??null,berries:BERRIES136.map(n=>({id:n.id,pos:n.pos,type:typeAt(dim(),n.pos),floor:typeAt(dim(),{...n.pos,y:n.pos.y-1})})),tut:tutLive136()}))
 if(op==='moveB')b135.moveRelative(0,1,.7);
 if(op==='skip'){p.stopMoving();log('QA135_SKIP '+p.name+' '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='eat'){const inv=p.getComponent('minecraft:inventory').container,slot=Array.from({length:inv.size},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===NS+'orchard_berry');if(slot===undefined)throw Error('no harvested berry');p.selectedSlotIndex=slot;log('QA136_EAT '+p.useItemInSlot(slot))}
 if(op==='select'){const inv=p.getComponent('minecraft:inventory').container,slot=Array.from({length:inv.size},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===NS+id);if(slot===undefined)throw Error('item not in inventory '+id);p.selectedSlotIndex=slot}
 if(['towaShoot','towaMiss'].includes(op)){
  const inv=p.getComponent('minecraft:inventory').container,i=Array.from({length:9},(_,i)=>i).find(i=>inv.getItem(i)?.typeId==='minecraft:bow');if(i===undefined)throw Error('no bow hotbar');const a=op==='towaMiss'?{x:-21.5,y:67.5,z:25.5}:{x:TOWA148.target[0]+.5,y:TOWA148.target[1]+.55,z:TOWA148.target[2]+.5};
  p.selectedSlotIndex=i;p.lookAtLocation(a);system.runTimeout(()=>{log('QA148_NATIVE_DRAW '+p.useItemInSlot(i));system.runTimeout(()=>{p.lookAtLocation(a);log('QA148_NATIVE_RELEASE '+(p.stopUsingItem()?.typeId??'none'))},25)},3);return
 }
 if(op==='interruptBeam'){
  const bench=targets135[id]||BENCH135.pos;
  const inv=p.getComponent('minecraft:inventory').container,src=Array.from({length:9},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===NS+'material_wood'),empty=Array.from({length:9},(_,i)=>i).find(i=>!inv.getItem(i));if(src===undefined||empty===undefined||inv.getItem(src).amount!==4||!visible135(p,bench,.35,4))throw Error('recovery preconditions');
  // Test-only split of real gathered material, reserve real transaction and simulate interruption after first debit.
  const item=inv.getItem(src);item.amount=2;inv.setItem(src,item);inv.setItem(empty,item);const before=Array.from({length:inv.size},(_,i)=>sig147(inv,i)),who=owner147(p),k=NS+'quickbench.pending.v1.'+encodeURIComponent(who),plan={...plan147(before,'beam',src),who};if(plan.edits.length!==3)throw Error('recovery plan');const raw=JSON.stringify(plan);world.setDynamicProperty(k,raw);if(world.getDynamicProperty(k)!==raw||!write147(inv,{slot:src,item:null}))throw Error('recovery seed');
  p.selectedSlotIndex=src;p.lookAtBlock(bench);log('QA147_RECOVERY_PARTIAL '+JSON.stringify({selected:src,remaining:2,record:plan.recipe}));
  system.runTimeout(()=>{p.breakBlock(bench);system.runTimeout(()=>p.stopBreakingBlock(),2)},4);return
 }
 if(['prepareStaff','prepareWhistle','prepareExistingWhistle','prepareBeam'].includes(op)){
  const bench=targets135[id]||BENCH135.pos;const inv=p.getComponent('minecraft:inventory').container,recipe=op==='prepareStaff'?'guard':op==='prepareBeam'?'beam':'whistle',input=NS+(recipe==='beam'?'material_wood':'beam'),output=NS+({guard:'guard_staff',beam:'beam',whistle:'binding_whistle'}[recipe]),cost=({guard:3,beam:4,whistle:2}[recipe]);
  if(!visible135(p,bench,.35,4)||![NS+'field_bench',NS+'home_artisan_bench'].includes(typeAt(dim(),bench))||op==='prepareWhistle'&&guide135(world,p)?.phase!=='craft'||op==='prepareExistingWhistle'&&!ledger135(world,p).creatures.length)throw Error('craft preconditions');
  const count=t=>Array.from({length:inv.size},(_,i)=>inv.getItem(i)).reduce((n,it)=>n+(it?.typeId===t?it.amount:0),0),before=count(input),old=count(output);
  const slot=Array.from({length:9},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===input);if(slot===undefined||before<cost)throw Error('no materials');
  p.selectedSlotIndex=slot;p.lookAtBlock(bench);const opens=bench147().opens;system.runTimeout(()=>{try{const ok=p.interact();log('QA147_NATIVE_CRAFT_UI_REQUEST '+p.name+' '+recipe+' '+ok);if(!ok)p.interactWithBlock(bench)}catch(e){log('QA135_ERROR bench tap '+e)}},3);
  system.runTimeout(()=>{try{if(bench147().opens===opens){p.stopInteracting();p.lookAtBlock(bench);log('QA147_NATIVE_CRAFT_HIT '+p.breakBlock(bench));system.runTimeout(()=>p.stopBreakingBlock(),2)}}catch(e){log('QA135_ERROR bench hit '+e)}},8);
  system.runTimeout(()=>{try{p.stopInteracting();p.stopBreakingBlock();const result=craft147(p,bench,recipe),after=count(input),made=count(output);if(result!=='done'||before-after!==cost||made-old!==1)throw Error(JSON.stringify({recipe,result,before,after,old,made}));const s=Array.from({length:9},(_,i)=>i).find(i=>inv.getItem(i)?.typeId===output);if(s===undefined)throw Error('output outside hotbar');p.selectedSlotIndex=s;log('QA147_CRAFT_DELTA '+JSON.stringify({player:p.name,recipe,input:before+'>'+after,output:old+'>'+made,keep:inv.getItem(s)?.keepOnDeath,metrics:bench147()}))}catch(e){log('QA135_ERROR craft147 '+e)}},15);return
 }
 if(op==='walk'){if(targets135[id])walkBlock135(p,targets135[id]);else if(id==='yuno'){const e=yuno149();if(!e)throw Error('Yuno not loaded');walkEnt135(p,e)}else if(['westStreet','ridgeWest','ridgeTrail','ridgeEast','eastCorner','eastStreet'].includes(id)){const pos={westStreet:[24.5,71,.5],ridgeWest:[24.5,71,27.5],ridgeTrail:[42.5,71,27.5],ridgeEast:[58.5,71,27.5],eastCorner:[78.5,71,27.5],eastStreet:[78.5,71,.5]}[id];walk135(p,path135(p,q=>q.x===pos[0]&&q.y===pos[1]&&q.z===pos[2]))}else if(id==='nagi'){const e=getNagi135();if(!e)throw Error('Nagi not awake/loaded');walkEnt135(p,e)}else if(id==='wild'){const e=getWild135(p);if(!e)throw Error('wild starter not observed');walkEnt135(p,e)}else if(id==='towaAim'){walk135(p,path135(p,q=>q.y===66&&q.x===-22.5&&q.z===22.5))}else if(id==='meadow'){walk135(p,path135(p,q=>Math.abs(q.x+11.5)<1&&Math.abs(q.z-26.5)<1))}else if(id==='plaza'){walk135(p,path135(p,q=>Math.abs(q.x-.5)<1&&Math.abs(q.z-13.5)<1&&q.y===71))}else if(id==='arenaEntry'){walk135(p,path135(p,q=>q.y===66&&q.x===-18.5&&q.z===15.5))}else if(id==='arena'){walk135(p,path135(p,q=>q.y===66&&q.x===-19.5&&q.z===14.5))}}
 if(op==='hit'){if(id==='yuno')tapEnt135(p,yuno149(),true);else if(id==='nagi')tapEnt135(p,getNagi135(),true);else if(id==='wild')tapEnt135(p,getWild135(p),true)}
 if(op==='tap'){if(id==='towaPlate'){tapBlock135(p,targets135[id]);system.runTimeout(()=>{try{const led=ledger135(world,p);if(!led.active||!follow136(led.active,dim())?.hold){log('QA148_PLATE_NATIVE_HIT '+p.breakBlock(targets135[id]));system.runTimeout(()=>p.stopBreakingBlock(),2)}}catch(e){log('QA135_ERROR plate gesture '+e)}},4)}else if(targets135[id])tapBlock135(p,targets135[id]);else if(id==='yuno')tapEnt135(p,yuno149());else if(id==='nagi')tapEnt135(p,getNagi135());else if(id==='wild')tapEnt135(p,getWild135(p))}
 // Native crafting UI is not automatable in GameTest. Only this isolated
 // fixture explicitly prepares the real item after the bench/material preconditions.
 if(op==='fight'){const e=dim().getEntities({type:NS+'pipe_shell'}).find(e=>dist135(p.location,e.location)<7);if(!e){log('QA136_WAIT_SETTLEMENT');return}if(e.getProperty(NS+'warning')){stop135(p);const a=p.location,t=e.location,d=Math.hypot(a.x-t.x,a.z-t.z)||1;p.lookAtLocation({...t,y:t.y+.5});p.moveRelative(0,-1,.65);system.runTimeout(()=>p.stopMoving(),8);log('QA136_DODGE')}else if(dist135(p.location,e.location)>2.7){walkEnt135(p,e)}else{stop135(p);p.lookAtLocation({...e.location,y:e.location.y+.5});log('QA136_ATTACK_USE '+p.useItemInSlot(p.selectedSlotIndex))}}
 if(op==='swing'){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});p.attack();log('QA135_SWING '+p.name)}
 if(op==='leave'){for(const q of [a135,b135,c135])if(q){stop135(q);q.disconnect()}a135=b135=c135=null}
 }catch(e){log('QA135_ERROR '+String(e)+' '+e.stack)}})});

try{world.afterEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==NS+'pipe_shell')return;const e=ev.damageSource?.damagingEntity;log('QA136_PIPE_DAMAGE '+JSON.stringify({type:e?.typeId??null,player:e?.typeId==='minecraft:player'?e.name:null,bond:e?.getTags()?.find(t=>t.startsWith('bond:'))??null,damage:ev.damage,hp:ev.hurtEntity.getComponent('minecraft:health')?.currentValue}))})}catch{}

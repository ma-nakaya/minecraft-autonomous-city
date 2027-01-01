import * as gt45 from '@minecraft/server-gametest';
import {MERCHANT_BUILD_PLAN as plan45} from './merchant_build_plan.js';
import {tradeAtCounter as at45} from './trade_venue.js';
import {performShop as shop45,economyTap as tap45} from './economy.js';
import {readSummonLedger as ledger45,captureSummon as seed45} from './summon_ledger.js';
import {handleSummonChat as chat45} from './summon_game.js';
import {WOOD as wood45} from './market_rules.js';
let a45,b45;
const mob45=()=>dim().getEntities({type:NS+'merchant'});
function state45(){const q=p=>p?{pos:p.location,at:at45(p),money:shopBalance(p),s:ledger45(world,p)}:null;log('QA45_STATE '+JSON.stringify({build:merchantBuildStatus(),mismatch:plan45.filter(c=>typeAt(dim(),c)!==c.after&&!(c.x===-2&&[-20,-19].includes(c.z)&&[71,72].includes(c.y)&&typeAt(dim(),c)==='minecraft:air')).length,merchant:merchantStatus(),entities:mob45().map(e=>({id:e.id,pos:e.location,hp:e.getComponent('minecraft:health').currentValue,tags:e.getTags(),talking:e.getProperty(NS+'talking')})),door:[-20,-19].flatMap(z=>[71,72].map(y=>typeAt(dim(),{x:-2,y,z}))),economy:economyStatus(),a:q(a45),b:q(b45)}))}
function move45(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa45')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b45:a45;
 if(op==='state')state45();
 if(op==='install')log('QA45_INSTALL '+merchantBuildInstall());
 if(op==='players'){a45=gt45.spawnSimulatedPlayer({x:.5,y:71,z:-19.5,dimension:dim()},'QA45A','Survival');b45=gt45.spawnSimulatedPlayer({x:1.5,y:71,z:-18.5,dimension:dim()},'QA45B','Survival');for(const q of [a45,b45]){if(!ledger45(world,q).creatures.length&&!seed45(world,q,{species:'mete',kind:'craft',wildId:'qa45:'+q.name,evidenceId:'qa45:'+q.name}).ok)throw Error('seed')}}
 if(op==='walk'){a45.navigateToLocation({x:-3.5,y:71,z:-19.5},1);b45.navigateToLocation({x:-3.5,y:71,z:-18.5},1)}
 if(op==='tap'){const e=mob45()[0];move45(p,{x:-4.5,y:71,z:-18.5});p.lookAtEntity(e);log('QA45_NPC_TAP '+p.interactWithEntity(e));system.runTimeout(()=>{p.lookAtEntity(e);log('QA45_NPC_INTERACT '+p.interact());},4)}
 if(op==='melee'){const e=mob45()[0];move45(p,{x:-5.5,y:71,z:-18.5});p.lookAtEntity(e);log('QA45_NPC_MELEE '+p.attackEntity(e))}
 if(op==='handler'){const e=mob45()[0];move45(p,{x:-4.5,y:71,z:-18.5});p.lookAtLocation({x:e.location.x,y:e.location.y+1.3,z:e.location.z});log('QA45_HANDLER '+merchantTap(p,e));log('QA45_RAY '+JSON.stringify(p.getEntitiesFromViewDirection({maxDistance:4}).map(v=>v.entity.typeId)))}
 if(op==='hurt'){const e=mob45()[0];log('QA45_DAMAGE_GUARD '+e.applyDamage(1,{cause:'entityAttack',damagingEntity:p}))}
 if(op==='counter'){const c={x:-5,y:71,z:-20};p.lookAtBlock(c);log('QA45_COUNTER '+p.interactWithBlock(c))}
 if(op==='sell'){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(5,new ItemStack(NS+'material_pipe_shell',1));log('QA45_SALE '+JSON.stringify(shop45(p,'sellShell')))}
 if(op==='stock'){const e=actorMap().get('nagi'),s=state('nagi');if(!e||!s)throw Error('no Nagi');if(s.action){endAction(s,false,'QA',time());trips.delete('nagi');routeJobs.delete('nagi');store(s)}for(const id of ['westFoodHarvest','westFoodDeliver','westFoodCook']){const j=ECONOMY_JOBS[id];move45(e,j.pos);log('QA45_STOCK '+id+' '+JSON.stringify(performEconomy(id,e,'qa45-'+id,time(),s)))}}
 if(op==='buy')log('QA45_PURCHASE '+JSON.stringify(shop45(p,'buyMeal')));
 if(op==='offer'){const a=ledger45(world,a45).creatures[0],b=ledger45(world,b45).creatures[0];log('QA45_OFFER '+chat45(world,a45,'召喚獣:交換 | '+b45.name+' | '+a.id+' | '+b.id))}
 if(op==='accept'){const o=ledger45(world,b45).offers.find(v=>v.direction==='received');if(!o)throw Error('missing offer');log('QA45_ACCEPT '+chat45(world,b45,'召喚獣:承諾 '+o.id))}
 if(op==='far'){move45(a45,{x:2.5,y:71,z:-12.5});move45(b45,{x:1.5,y:71,z:-12.5})}
 if(op==='leave'){a45?.disconnect();b45?.disconnect();a45=b45=null}
 }catch(e){log('QA45_ERROR '+e+' '+e.stack)}})});

try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>log('QA45_NATIVE_EVENT '+ev.target?.typeId+' '+ev.player?.name))}catch(e){log('QA45_ERROR '+e)}
try{world.afterEvents.entityHitEntity.subscribe(ev=>log('QA45_HIT_EVENT '+ev.hitEntity?.typeId+' '+ev.damagingEntity?.typeId))}catch(e){log('QA45_ERROR '+e)}

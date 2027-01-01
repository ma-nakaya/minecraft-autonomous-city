// Isolated QA only; tests real block edits, collision, recovery, native counter access.
import * as gt34 from '@minecraft/server-gametest';
import {MARKET_FACILITY_PLAN as plan34,MARKET_FACILITY_EDITS as edits34} from './market_facility_plan.js';
import {tradeAtCounter as at34} from './trade_venue.js';
import {economyTap as tap34,performShop as shop34} from './economy.js';
import {readSummonLedger as ledger34,captureSummon as seed34} from './summon_ledger.js';
import {handleSummonChat as chat34} from './summon_game.js';
import {bodyClear as body34,planWalk as plan34Walk} from './navigation.js';
import {WOOD as wood34} from './market_rules.js';
let a34=null,b34=null;
const conflict34=edits34.find(c=>c.y===71&&c.before==='minecraft:air');
const loc34={x:conflict34.x+.5,y:71,z:conflict34.z+.5};
function state34(){
 const info=p=>p?{pos:p.location,at:at34(p),s:ledger34(world,p),money:shopBalance(p)}:null;
 log('QA34_STATE '+JSON.stringify({market:marketFacilityStatus(),mismatch:plan34.filter(c=>typeAt(dim(),c)!==c.after).length,trial:trialStatus(),roads:townRouteStatus(),alchemy:alchemyInstallStatus(),economy:economyStatus(),worker:{pos:actorMap().get('yuno')?.location,action:state('yuno')?.action,stock:state('yuno')?.stock,body:actorMap().get('yuno')?body34(dim(),actorMap().get('yuno').location):false,working:actorMap().get('yuno')?.getProperty(NS+'working')},a:info(a34),b:info(b34)}))
}
function move34(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa34')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b34:a34;
 if(op==='state')state34();
 if(op==='install')log('QA34_INSTALL '+marketFacilityInstall());
 if(op==='conflict')dim().getBlock(conflict34).setType(NS+'beam');
 if(op==='restore')dim().getBlock(conflict34).setType(conflict34.before);
 if(op==='occupy')a34=gt34.spawnSimulatedPlayer({...loc34,dimension:dim()},'QA34A','Survival');
 if(op==='leave'){a34?.disconnect();b34?.disconnect();a34=b34=null}
 if(op==='players'){a34=gt34.spawnSimulatedPlayer({x:-10.5,y:71,z:.5,dimension:dim()},'QA34A','Survival');b34=gt34.spawnSimulatedPlayer({x:-12.5,y:71,z:.5,dimension:dim()},'QA34B','Survival');for(const q of [a34,b34]){const s=ledger34(world,q);if(!s.creatures.length&&!seed34(world,q,{species:'mete',kind:'craft',wildId:'qa34:'+q.name,evidenceId:'qa34:'+q.name}).ok)throw Error('seed');}}
 if(op==='walk'){a34.navigateToLocation({x:-10.5,y:71,z:4.5},1);b34.navigateToLocation({x:-11.5,y:71,z:3.5},1)}
 if(op==='tap'){const c={x:-10,y:71,z:5};p.lookAtBlock(c);const ok=p.interactWithBlock(c);log('QA34_NATIVE_COUNTER '+ok);if(!ok)log('QA34_COUNTER_ADAPTER '+tap34(p,dim().getBlock(c)))}
 if(op==='offer'){const a=ledger34(world,a34).creatures[0],b=ledger34(world,b34).creatures[0];log('QA34_OFFER '+chat34(world,a34,'召喚獣:交換 | '+b34.name+' | '+a.id+' | '+b.id))}
 if(op==='accept'){const o=ledger34(world,b34).offers.find(v=>v.direction==='received');if(!o)throw Error('missing offer');log('QA34_ACCEPT '+chat34(world,b34,'召喚獣:承諾 '+o.id))}
 if(op==='buy'){log('QA34_SHOP '+JSON.stringify(shop34(p,'buyMeal')))}
 if(op==='sell'){p.getComponent('minecraft:inventory').container.setItem(5,new ItemStack(wood34,4));log('QA34_SHOP '+JSON.stringify(shop34(p,'sellWood')))}
 if(op==='routes'){const out=Object.entries(ECONOMY_JOBS).map(([id,j])=>({id,clear:body34(dim(),j.pos),path:plan34Walk(dim(),j.zone==='west'?{x:-11.5,y:71,z:.5}:{x:91.5,y:71,z:23.5},j.pos,{maxNodes:1200})?.length??0}));log('QA34_ROUTES '+JSON.stringify(out))}
 if(op==='job'){const j=ECONOMY_JOBS[who],id=j.resident,e=actorMap().get(id),s=state(id);if(!e||!s)throw Error('resident unavailable');if(s.action){endAction(s,false,'QA',time());trips.delete(id);routeJobs.delete(id);store(s)}const v=viewFor(id,e,actorMap()),q=economySite(id,who,s);if(!q)throw Error('economy unavailable '+who);v.sites[who]=q;v.siteDetails[who]={purpose:'inspect',label:j.label,roles:[id],civicDuty:true};const req={id:SESSION+'-qa34-'+(++seq),revision:s.revision,expires:Date.now()+10000};const res=beginDecision(s,req,{action:'inspect',target:who,reason:'QA market',text:''},v,time());if(!res.ok)throw Error(res.error);store(s);log('QA34_JOB '+who)}
 if(op==='prepareMeal'){const e=actorMap().get('yuno'),s=state('yuno'),j=ECONOMY_JOBS.eastFoodCook;if(!e||!s)throw Error('no worker');if(s.action){endAction(s,false,'QA',time());trips.delete('yuno');routeJobs.delete('yuno');store(s)}e.teleport(j.pos);e.clearVelocity();log('QA34_PREP_MEAL '+JSON.stringify(performEconomy('eastFoodCook',e,'qa47-cook',time(),s)))}
 if(op==='workerStart'){const e=actorMap().get('yuno'),s=state('yuno');if(!e||!s)throw Error('resident missing');if(s.action){endAction(s,false,'QA',time());trips.delete('yuno');routeJobs.delete('yuno')}s.stock.meal=0;store(s);e.teleport({x:94.9,y:71,z:21.5});e.clearVelocity();move34(b34,{x:96.5,y:71,z:18.5})}
 if(op==='eat'){const id='yuno',e=actorMap().get(id),s=state(id);if(!e||!s)throw Error('resident unavailable');if(s.action){endAction(s,false,'QA',time());trips.delete(id);routeJobs.delete(id);store(s)}const v=viewFor(id,e,actorMap()),req={id:SESSION+'-qa42eat-'+(++seq),revision:s.revision,expires:Date.now()+10000};const res=beginDecision(s,req,{action:'eat',target:null,reason:'QA eat',text:''},v,time());if(!res.ok)throw Error(res.error);store(s);log('QA34_EAT')}
 if(op==='worker'){const e=actorMap().get('nagi'),s=state('nagi');log('QA34_WORKER '+JSON.stringify({pos:e?.location,action:s?.action,stock:s?.stock,working:e?.getProperty(NS+'working'),history:s?.history?.slice(-2)}))}

 if(op==='east'){move34(a34,{x:93.5,y:71,z:22.5});a34.lookAtBlock({x:94,y:71,z:21});log('QA34_EAST_TAP '+a34.interact())}
 }catch(e){log('QA34_ERROR '+e+' '+e.stack)}})});


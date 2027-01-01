// Scratch-only test of real facility construction, native taps and real health.
import * as gt35 from '@minecraft/server-gametest';
import {INN_WORKSHOP_PLAN as plan35,INN_WORKSHOP_EDITS as edits35} from './inn_workshop_plan.js';
import {restCooldown as cooldown35} from './facility_use.js';
import {bodyClear as body35,planWalk as walk35} from './navigation.js';
let a35=null,b35=null,hold35=false;
const conflict35=edits35.find(c=>c.y===71&&c.before==='minecraft:air'),seat35={x:-16,y:71,z:-5},bench35={x:17,y:71,z:-12};
function info35(p){return p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,cool:cooldown35(world,p)??null}:null}
function state35(){log('QA35_STATE '+JSON.stringify({facility:innWorkshopStatus(),market:marketFacilityStatus(),mismatch:plan35.filter(c=>typeAt(dim(),c)!==c.after).length,trial:trialStatus(),roads:townRouteStatus(),alchemy:alchemyInstallStatus(),economy:economyStatus(),a:info35(a35),b:info35(b35)}))}
function move35(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa35')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b35:a35;
 if(op==='state')state35();
 if(op==='install')log('QA35_INSTALL '+innWorkshopInstall());
 if(op==='hold')hold35=true;
 if(op==='conflict')dim().getBlock(conflict35).setType(NS+'beam');
 if(op==='restore')dim().getBlock(conflict35).setType(conflict35.before);
 if(op==='occupy')a35=gt35.spawnSimulatedPlayer({x:conflict35.x+.5,y:71,z:conflict35.z+.5,dimension:dim()},'QA35A','Survival');
 if(op==='leave'){a35?.disconnect();b35?.disconnect();a35=b35=null}
 if(op==='players'){a35=gt35.spawnSimulatedPlayer({x:-12.5,y:71,z:-2.5,dimension:dim()},'QA35A','Survival');b35=gt35.spawnSimulatedPlayer({x:12.5,y:71,z:-2.5,dimension:dim()},'QA35B','Survival')}
 if(op==='routes'){const out=[{id:'inn',start:{x:-12.5,y:71,z:-2.5},goal:{x:-14.5,y:71,z:-4.5}},{id:'workshop',start:{x:12.5,y:71,z:-2.5},goal:{x:16.5,y:71,z:-10.5}}].map(j=>({id:j.id,clear:body35(dim(),j.goal),route:walk35(dim(),j.start,j.goal,{maxNodes:1200})?.length??0}));log('QA35_ROUTES '+JSON.stringify(out))}
 if(op==='sign'){const c=who==='b'?{x:12,y:73,z:-3}:{x:-12,y:73,z:-3};p.lookAtBlock(c);log('QA35_SIGN '+p.interactWithBlock(c))}
 if(op==='walk'){a35.navigateToLocation({x:-14.5,y:71,z:-4.5},1);b35.navigateToLocation({x:16.5,y:71,z:-10.5},1)}
 if(op==='bench'){p.lookAtBlock(bench35);log('QA35_NATIVE_BENCH '+p.interactWithBlock(bench35))}
 if(op==='seat'){move35(p,{x:-14.5,y:71,z:-4.5});p.getComponent('minecraft:health').setCurrentValue(10);p.lookAtBlock(seat35)}
 if(op==='rest'){p.lookAtBlock(seat35);log('QA35_NATIVE_REST '+p.interactWithBlock(seat35))}
 if(op==='away')move35(p,{x:-12.5,y:71,z:-3.5});
 if(op==='secondSeat'){move35(p,{x:-14.5,y:71,z:-5.5});p.getComponent('minecraft:health').setCurrentValue(8);p.lookAtBlock(seat35)}
 }catch(e){log('QA35_ERROR '+e+' '+e.stack)}})});


system.runInterval(()=>{if(!hold35)return;const s=innWorkshopStatus().state;if(s?.phase==='build'&&s.cursor>0&&s.cursor<24){hold35=false;const c=edits35.find(v=>v.y===71&&v.before==='minecraft:air');a35=gt35.spawnSimulatedPlayer({x:c.x+.5,y:71,z:c.z+.5,dimension:dim()},'QA35H','Survival');log('QA35_HOLD '+s.cursor)}},1);

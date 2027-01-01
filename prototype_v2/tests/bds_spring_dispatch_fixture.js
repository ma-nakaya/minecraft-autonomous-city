import * as gt105 from '@minecraft/server-gametest';
import {chapterKey as ck105} from './ground_chapter_rules.js';
import {groundChapterProgress as gp105} from './ground_chapter.js';
import {treasureLedgerKey as tk105,readTreasureLedger as tl105,claim as claim105} from './treasure.js';
import {receiptKey as dk105,dispatchReceipt as dr105} from './spring_dispatch_rules.js';
let a105,b105,walkJob105;
function ground105(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function proof105(p){const who=p.name.toLowerCase();world.setDynamicProperty(ck105(p.name),JSON.stringify({v:1,who,phase:'witness',road:'read',spring:'read'}));world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who);const s=tl105(world,p);claim105(s,{id:'east_workshop'});world.setDynamicProperty(tk105(p),JSON.stringify({principal:who,state:s}));world.setDynamicProperty(NS+'spring.pump.player.v1.'+encodeURIComponent(who),JSON.stringify({v:1,who,phase:'done'}))}
const guard105=()=>dim().getEntities({type:NS+'spring_dispatcher',location:{x:618.5,y:-49,z:129.5},maxDistance:25})[0];
function info105(p){return p?{loc:p.location,hp:p.getComponent('minecraft:health').currentValue,chapter:gp105(p),receipt:dr105(world.getDynamicProperty(dk105(p.name)),p.name)}:null}
function walk105(p,q){if(walkJob105)system.clearRun(walkJob105);p.stopMoving();let last=null,stuck=0;walkJob105=system.runInterval(()=>{if(!p.isValid){system.clearRun(walkJob105);return}const a=p.location;if(Math.hypot(a.x-q.x,a.z-q.z)<.28){p.stopMoving();p.clearVelocity();system.clearRun(walkJob105);walkJob105=null;return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.03)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:a.y+1.5,z:q.z});p.moveRelative(0,1,.30);if(stuck>=8){p.jump();stuck=0}},1)}
function hit105(p){const e=guard105();if(!e)throw Error('no guard');const a=e.location;const q=[[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>clearAt(dim(),v)&&canSee(dim(),a,v)&&v.x>=613&&v.x<623&&v.z>=128&&v.z<131);if(!q)throw Error('no approach');p.teleport(q);p.clearVelocity();p.lookAtEntity(e);log('QA105_NATIVE_HIT '+p.name+' '+p.attack())}
function cache105(p){p.teleport({x:621.5,y:-52,z:141.5});p.clearVelocity();const t={x:623,y:-52,z:142};system.runTimeout(()=>{p.lookAtBlock(t);log('QA105_NATIVE_CACHE '+p.name+' '+p.interactWithBlock(t))},5)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa105')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b105:a105;
 if(op==='players'||op==='rejoin'){a105=gt105.spawnSimulatedPlayer({x:615.5,y:-49,z:130.5,dimension:dim()},'QA105A','Survival');b105=gt105.spawnSimulatedPlayer({x:621.5,y:-49,z:130.5,dimension:dim()},'QA105B','Survival');ground105(a105);ground105(b105);if(op==='players')proof105(a105)}
 if(op==='state')log('QA105_STATE '+JSON.stringify({dispatch:springDispatchStatus(),a:info105(a105),b:info105(b105)}));
 if(op==='cache')cache105(p);
 if(op==='proof')proof105(p);
 if(op==='hit')hit105(p);
 if(op==='staff'){const e=guard105();if(!e)throw Error('no guard');const a=e.location;const v=[[-1.6,0],[1.6,0],[0,-1.6],[0,1.6],[-1.2,1.2],[-1.2,-1.2]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>v.x>=614&&v.x<622&&v.z>=128&&v.z<131&&clearAt(dim(),v)&&canSee(dim(),a,v));if(!v)throw Error('staff approach');p.teleport(v);p.clearVelocity();const inv=p.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'branch_staff',1));p.selectedSlotIndex=0;p.lookAtEntity(e);log('QA105_STAFF '+JSON.stringify(playerAttack(world,p,e,Date.now(),true)))}
 if(op==='damage'){const e=guard105();log('QA105_TEST_DAMAGE '+p.name+' '+e.applyDamage(2,{cause:'entityAttack',damagingEntity:p}))}
 if(op==='heal')p.getComponent('minecraft:health').setCurrentValue(20);
 if(op==='escape')walk105(a105,{x:611.5,z:132.5});
 if(op==='return'){p.teleport({x:615.5,y:-49,z:130.5});p.clearVelocity()}
 if(op==='leave'){if(walkJob105)system.clearRun(walkJob105);a105?.disconnect();b105?.disconnect();a105=b105=null}
 }catch(e){log('QA105_ERROR '+e+' '+e.stack)}})});

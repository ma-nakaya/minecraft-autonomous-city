import * as gt114 from '@minecraft/server-gametest';
import {captureSummon as cap114,readSummonLedger as led114} from './summon_ledger.js';
import {companionClear as cc114} from './summon_game.js';
import {campTargetAllowed as ct114} from './northwood_life_rules.js';
import {combatMetrics as cm114} from './combat_targets.js';
import {CAMP_PLAN as cp114} from './camp_plan.js';
import {allowed as allowed114} from './northwood_life_rules.js';
import {canSee as see114} from './navigation.js';
import {battleDisplayFor as bd114} from './battle_display.js';
let a114,b114;const m114=new Map(cp114.area.cells.map(([x,y,z])=>[x+','+z,y]));
const q114=(x,y,z)=>({x,y,z});
function ground114(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc114(p,q){if(!bodyClear(dim(),q))throw Error('blocked '+JSON.stringify(q)+' '+JSON.stringify([-1,0,1].map(d=>typeAt(dim(),{...q,y:q.y+d}))));p.stopMoving();p.teleport(q);p.clearVelocity()}
const es114=()=>dim().getEntities({type:NS+'camp_watcher',location:q114(235,-53,-279),maxDistance:20});
function row114(p){if(!p)return null;return {loc:p.location,hp:p.getComponent('minecraft:health').currentValue,inside:allowed114(m114,p.location),camp:ct114(m114,p.location),battle:bd114(p)??null}}
function bond114(){const l=a114?led114(world,a114):null;return l?.active?dim().getEntities({tags:['bond:'+l.active]})[0]:null}
function state114(){const es=es114(),s=northwoodLifeStatus();log('QA114_STATE '+JSON.stringify({guard:es.map(e=>({loc:e.location,hp:e.getComponent('minecraft:health').currentValue,tag:e.getTags(),warning:e.getProperty(NS+'warning'),toA:a114?{range:Math.hypot(e.location.x-a114.location.x,e.location.y-a114.location.y,e.location.z-a114.location.z),see:see114(dim(),e.location,a114.location),inside:allowed114(m114,a114.location)}:null})),life:s.slots.filter(s=>s.kind==='camp_guard'),stats:s.stats,combat:cm114(),a:row114(a114),b:row114(b114),bond:bond114()?{loc:bond114().location,hp:bond114().getComponent('minecraft:health').currentValue,tags:bond114().getTags()}:null}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa114')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b114:a114;
 if(op==='players'){a114=gt114.spawnSimulatedPlayer({...q114(248.5,-53,-279.5),dimension:dim()},'QA114A','Survival');b114=gt114.spawnSimulatedPlayer({...q114(249.5,-53,-279.5),dimension:dim()},'QA114B','Survival');ground114(a114);ground114(b114);a114.getComponent('minecraft:player.hunger').setCurrentValue(8);b114.getComponent('minecraft:player.hunger').setCurrentValue(8);world.setTimeOfDay(1000)}
 if(op==='state')state114();
 if(op==='edge'){const e=es114().find(v=>v.hasTag('northlife:camp_0_0:1')),cand=[q114(231.5,-53,-281.5),q114(231.5,-53,-282.5),q114(231.5,-53,-283.5)].filter(v=>bodyClear(dim(),v)&&!allowed114(m114,v)&&ct114(m114,v)).sort((a,b)=>Math.hypot(a.x-e.location.x,a.y-e.location.y,a.z-e.location.z)-Math.hypot(b.x-e.location.x,b.y-e.location.y,b.z-e.location.z));if(!cand.length)throw Error('edge approach missing');loc114(p,cand[0]);p.getComponent('minecraft:health').setCurrentValue(20);log('QA114_EDGE '+JSON.stringify(cand[0]))}
 if(op==='summon'){const r=cap114(world,p,{species:'mete',kind:'craft',wildId:'qa114:own',evidenceId:'qa114:own'});if(!r.ok)throw Error('capture seed');p.getComponent('minecraft:player.hunger').setCurrentValue(16);p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA114_NATIVE_SUMMON '+p.attack())}
 if(op==='bondnear'){const e=es114().find(v=>v.hasTag('northlife:camp_0_1:1')),b=bond114();if(!e||!b)throw Error('missing actors');const m=[...m114].map(([k,y])=>{const [x,z]=k.split(',').map(Number);return q114(x+.5,y,z+.5)}).filter(q=>cc114(dim(),'mete',q)&&Math.hypot(q.x-e.location.x,q.y-e.location.y,q.z-e.location.z)>=1.3&&Math.hypot(q.x-e.location.x,q.y-e.location.y,q.z-e.location.z)<=2.2&&see114(dim(),q,e.location));if(!m.length)throw Error('no bond approach');loc114(p,q114(234.5,-54,-275.5));b.teleport(m[0]);b.clearVelocity();log('QA114_BOND_LOC '+JSON.stringify(m[0]))}
 if(op==='nearfire'){const e=es114().find(v=>v.hasTag('northlife:camp_0_0:1'));const q=[q114(232.5,-53,-279.5),q114(231.5,-54,-279.5),q114(232.5,-53,-280.5),q114(233.5,-53,-281.5)].filter(v=>bodyClear(dim(),v)).sort((a,b)=>Math.hypot(a.x-e.location.x,a.y-e.location.y,a.z-e.location.z)-Math.hypot(b.x-e.location.x,b.y-e.location.y,b.z-e.location.z))[0];if(!q)throw Error('no fire safe');loc114(p,q);log('QA114_FIRE_APPROACH '+JSON.stringify(q));p.getComponent('minecraft:health').setCurrentValue(20)}
 if(op==='nearother'){loc114(p,q114(234.5,-54,-275.5));p.getComponent('minecraft:health').setCurrentValue(20)}
 if(op==='path')loc114(p,q114(249.5,-53,-279.5));
 if(op==='leave'){a114?.disconnect();b114?.disconnect();a114=b114=null}
}catch(e){log('QA114_ERROR '+e+' '+e.stack)}})});

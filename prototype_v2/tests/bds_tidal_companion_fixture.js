import * as gt145 from '@minecraft/server-gametest';
import {readSummonLedger as sum145} from './summon_ledger.js';
import {readTreasureLedger as tre145} from './treasure.js';
import {WRECK_PLAN as wr145} from './wreck_plan.js';
import {OCEAN_PLAN as oc145} from './ocean_plan.js';
import {tidalClear as tc145,tidalSpawn as ts145,tidalLine as tl145} from './tidal_companion_rules.js';
import {huntArea as ha145,ENTITY as ab145} from './ocean_rules.js';
import {waterClear as wc145} from './ocean.js';
import {visibleBlock as vis145} from './investigation.js';
import {combatMetrics as cm145} from './combat_targets.js';
let a145,b145,signalStand145=null,wetStand145=null,jobs145=new Map();
const d145=()=>dim(),q145=v=>({x:v[0],y:v[1],z:v[2]}),wet145=q=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(d145(),q));
const sig145=()=>{const m=oc145.markers.find(x=>x.id==='signal');return {x:m.x,y:m.y,z:m.z}};
const wreck145=()=>{const m=oc145.markers.find(x=>x.id==='wreck');return {x:m.x,y:m.y,z:m.z}};
const pet145=()=>d145().getEntities({type:NS+'bond_namine'}).filter(e=>e.getTags().some(t=>t.startsWith('bond:')));
function loc145(p,q){p.stopMoving();p.teleport(q);p.clearVelocity()}
function equip145(p){const i=p.getComponent('minecraft:inventory').container;i.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;}
function touch145(p,q){p.lookAtBlock(q);log('QA145_NATIVE_TAP '+p.name+' '+JSON.stringify(q)+' '+p.interactWithBlock(q))}
function ground145(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const c of who){h^=c.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function stand145(p){const m=sig145(),a=[];for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=-2;dy<=1;dy++){const q={x:m.x+dx+.5,y:m.y+dy,z:m.z+dz+.5};if(Math.hypot(dx,dz)>0&&Math.hypot(dx,dz)<=3&&bodyClear(d145(),q)&&canSee(d145(),q,{x:m.x+.5,y:m.y+.5,z:m.z+.5}))a.push(q)}if(!a.length)throw Error('no signal approach');a.sort((x,y)=>Math.hypot(x.x-m.x-.5,x.z-m.z-.5)-Math.hypot(y.x-m.x-.5,y.z-m.z-.5));signalStand145=a[0];loc145(p,signalStand145);log('QA145_SIGNAL_STAND '+JSON.stringify(signalStand145))}
function walk145(p,points){let prev=jobs145.get(p.name);if(prev)system.clearRun(prev);let at=0,n=0;const h=system.runInterval(()=>{if(!p.isValid||++n>180){p.stopMoving();system.clearRun(h);return}const a=p.location,q=points[at];if(!q){p.stopMoving();system.clearRun(h);jobs145.delete(p.name);return}if(Math.hypot(a.x-q[0],a.z-q[1])<.4){p.stopMoving();at++;return}p.lookAtLocation({x:q[0],y:p.getHeadLocation().y,z:q[1]});p.moveRelative(0,1,.32)},4);jobs145.set(p.name,h)}
function wetPoint145(){const read=q=>typeAt(d145(),q),a=signalStand145??sig145(),out=[];for(let x=24;x<=36;x++)for(let z=-172;z<=-159;z++)for(let y=-27;y>=-36;y--){const q={x:x+.5,y,z:z+.5};if(!ha145(q)||!wet145(q)||!wc145(d145(),q))continue;if(Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)>14)continue;const s=ts145(read,q,()=>false);if(!s||!ha145(s)||![[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([dx,dz])=>wet145({x:s.x+dx,y:-32,z:s.z+dz})))continue;out.push({q,s})}
 if(!out.length)throw Error('no deep pool near signal');out.sort((x,y)=>Math.hypot(x.q.x-a.x,x.q.y-a.y,x.q.z-a.z)-Math.hypot(y.q.x-a.x,y.q.y-a.y,y.q.z-a.z));wetStand145=out[0].q;log('QA145_WET_POINT '+JSON.stringify(out[0]));return wetStand145}
function row145(p){return p?{pos:p.location,hp:p.getComponent('minecraft:health').currentValue,hunger:p.getComponent('minecraft:player.hunger').currentValue,wet:wet145(p.location),treasure:tre145(world,p).opened.wreck_cabin??null,ledger:sum145(world,p)}:null}
function state145(){log('QA145_STATE '+JSON.stringify({a:row145(a145),b:row145(b145),pet:pet145().map(e=>({pos:e.location,hp:e.getComponent('minecraft:health').currentValue,tags:e.getTags(),wet:wet145(e.location)})),abyss:abyssStatus(),combat:cm145().abyss??null,signal:signalStand145,deep:wetStand145}));}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa145')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b145:a145;
 if(op==='players'||op==='rejoin'){a145=gt145.spawnSimulatedPlayer({x:8.5,y:-22,z:-148.5,dimension:d145()},'QA145A','Survival');b145=gt145.spawnSimulatedPlayer({x:9.5,y:-22,z:-148.5,dimension:d145()},'QA145B','Survival');for(const u of [a145,b145]){if(op==='players')ground145(u);equip145(u);u.getComponent('minecraft:player.hunger').setCurrentValue(20)}}
 if(op==='signal'){stand145(p);equip145(p);system.runTimeout(()=>touch145(p,sig145()),4)}
 if(op==='gear'){const inv=p.getComponent('minecraft:inventory').container;for(const [i,k] of [[1,'netherite_helmet'],[2,'netherite_chestplate'],[3,'netherite_leggings'],[4,'netherite_boots']]){inv.setItem(i,new ItemStack('minecraft:'+k,1));p.useItemInSlot(i)}equip145(p)}
 if(op==='drink'){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(6,new ItemStack(NS+'breathing_elixir',1));p.selectedSlotIndex=6;log('QA145_DRINK '+p.useItemInSlot(6))}
 if(op==='wreck'){loc145(p,{x:-9.5,y:-36,z:-173.5});system.runTimeout(()=>touch145(p,wreck145()),4)}
 if(op==='walkWreck'){walk145(p,[[-9.5,-174.5],[-9.5,-175.5],[-9.5,-176.5],[-10.5,-176.5]])}
 if(op==='cache')touch145(p,q145(wr145.cache));
 if(op==='retreat'){walk145(p,[[-9.5,-176.5],[-9.5,-175.5],[-9.5,-174.5],[-9.5,-173.5]])}
 if(op==='dry'){stand145(p);equip145(p)}
 if(op==='dive'){loc145(p,wetPoint145());equip145(p);p.addEffect('water_breathing',1800,{showParticles:false})}
 if(op==='swing'){p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA145_SWING '+p.attack())}
 if(op==='lake'){const r=q=>typeAt(d145(),q),points=[];for(let x=291;x<=306;x++)for(let z=-310;z<=-298;z++)for(let y=-58;y<=-57;y++){const q={x:x+.5,y:y+.05,z:z+.5};if(wet145(q)&&wc145(d145(),q)&&ts145(r,q,()=>false)&&[{...q,x:q.x+4},{...q,x:q.x-4},{...q,z:q.z+4},{...q,z:q.z-4}].some(v=>wet145(v)&&wc145(d145(),v)&&tl145(r,q,v)))points.push(q)}if(!points.length)throw Error('no safe lake route');loc145(p,points[0]);equip145(p);p.addEffect('water_breathing',1800,{showParticles:false});log('QA145_LAKE_POINT '+JSON.stringify(points[0]))}
 if(op==='lakeMove'){const a=p.location,r=q=>typeAt(d145(),q),qs=[[4,0],[-4,0],[0,4],[0,-4],[3,0],[-3,0],[0,3],[0,-3]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).filter(q=>wet145(q)&&wc145(d145(),q)&&tl145(r,a,q));if(!qs.length)throw Error('no lake move');loc145(p,qs[0]);log('QA145_LAKE_OWNER_MOVE '+JSON.stringify(qs[0]))}
 if(op==='dryNear'){const pet=pet145()[0];if(!pet)throw Error('no pet');const a=pet.location,qs=[];for(let x=Math.floor(a.x)-12;x<=Math.floor(a.x)+12;x++)for(let z=Math.floor(a.z)-12;z<=Math.floor(a.z)+12;z++)for(let y=-24;y<=-20;y++){const q={x:x+.5,y,z:z+.5};if(Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)<=17&&bodyClear(d145(),q)&&!wet145(q))qs.push(q)}if(!qs.length)throw Error('no dry shore near pet');qs.sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y,x.z-a.z)-Math.hypot(y.x-a.x,y.y-a.y,y.z-a.z));loc145(p,qs[0]);equip145(p);log('QA145_DRY_NEAR '+JSON.stringify(qs[0]))}
 if(op==='move'){const a=p.location,r=q=>typeAt(d145(),q),qs=[[5,0],[-5,0],[0,5],[0,-5]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).filter(q=>ha145(q)&&wet145(q)&&wc145(d145(),q)&&Math.hypot(q.x-signalStand145.x,q.y-signalStand145.y,q.z-signalStand145.z)<=15);if(!qs.length)throw Error('no movement point');loc145(p,qs[0]);log('QA145_OWNER_MOVE '+JSON.stringify(qs[0]))}
 if(op==='state')state145();
 if(op==='leave'){for(const h of jobs145.values())system.clearRun(h);jobs145.clear();a145?.disconnect();b145?.disconnect();a145=b145=null}
}catch(e){log('QA145_ERROR '+e+' '+e.stack)}})});

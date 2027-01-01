// Test-only, isolate actual BDS combat. Seed ownership and starting positions, never damage or rewards.
import * as gt28 from '@minecraft/server-gametest';
import {TUTORIAL_PLAN as TP28} from './tutorial_plan.js';
import {EAST_PLAN as EP28} from './east_plan.js';
import {saveCoastDiscovery as coast28} from './coast_rules.js';
import {groundTravel as travel28,groundMode as ground28mode} from './ocean.js';
import {inArena as inArena28} from './tutorial_rules.js';
import {predatorTerritory as terr28,loadedWild as wild28} from './ecology.js';
import {withinZone as zone28} from './east_rules.js';
import {captureSummon as cap28,readSummonLedger as ledger28} from './summon_ledger.js';
import {companionClear as clearBond28} from './summon_game.js';
let q28a,q28b,kind28='rekkyu';
const hp28=e=>e?.getComponent('minecraft:health')?.currentValue;
const height28=new Map(EP28.height.map(([x,z,y])=>[x+','+z,y]));
const qEast28=(x,z)=>({x:x+.5,y:(height28.get(x+','+z)??-60)+1,z:z+.5});
function foe28(){if(kind28==='rekkyu')return wild28(dim()).find(x=>x.slot.id==='r3')?.e; if(kind28==='pipe_shell')return tutorialHostiles(dim())[0]?.e;return eastHostiles(dim()).find(x=>x.wildId.startsWith('east:p1:'))?.e}
function bond28(){const id=ledger28(world,q28a).active;if(!id)return null;return dim().getEntities({tags:['bond:'+id]})[0]}
function move28(p,q){p.teleport(q);p.clearVelocity()}
function safe28(){return kind28==='rekkyu'?{x:16.5,y:71,z:23.5}:kind28==='pipe_shell'?{x:-17.5,y:66,z:15.5}:qEast28(120,-188)}
function inside28(q){return kind28==='rekkyu'?terr28(q,wild28(dim()).find(v=>v.slot.id==='r3')?.slot):kind28==='pipe_shell'?inArena28(q,TP28.arena):zone28(q,EP28.zones.grove)&&Math.abs(q.y+50)<.6}
function choose28(e,range,summon){const a=e.location,d=dim();for(const n of range)for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]]){const q={x:a.x+x*n,y:a.y,z:a.z+z*n};if(inside28(q)&&(summon?clearBond28(d,'mete',q):clearAt(d,q))&&canSee(d,q,a))return q}throw Error('no approach '+kind28+' '+JSON.stringify(a))}
function ground28(p){if(!coast28(world,p,'shore')||!coast28(world,p,'reef'))throw Error('coast prerequisites');move28(p,{x:9.5,y:50,z:-82.5});if(!travel28(p,'down'))throw Error('ground travel')}
function state28(){const e=foe28(),b=bond28();const player=p=>({pos:p.location,hp:hp28(p),ledger:ledger28(world,p)});log('QA28_STATE '+JSON.stringify({kind:kind28,a:player(q28a),b:player(q28b),enemy:e?{pos:e.location,hp:hp28(e)}:null,bond:b?{id:b.id,pos:b.location,hp:hp28(b)}:null,combat:combatMetrics(),tutorial:tutorialLiveStatus(),east:eastStatus(),wild:eastWildStatus(),ground:[ground28mode(q28a),ground28mode(q28b)]}))}
function whistle28(){const p=q28a;p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex,new ItemStack(NS+'binding_whistle',1));log('QA28_USE '+p.useItemInSlot(p.selectedSlotIndex))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa28'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' ');
 if(op==='start'){
  q28a=gt28.spawnSimulatedPlayer({x:16.5,y:71,z:23.5,dimension:dim()},'QA28A','Survival');q28b=gt28.spawnSimulatedPlayer({x:8.5,y:71,z:19.5,dimension:dim()},'QA28B','Survival');
  const r=cap28(world,q28a,{species:'mete',kind:'craft',wildId:'qa28:owned',evidenceId:'qa28:owned'});if(!r.ok)throw Error('ownership seed')
 }
 if(op==='region'){
  kind28=arg;
  if(arg==='pipe_shell'){move28(q28a,safe28());move28(q28b,{x:-15.5,y:66,z:18.5})}
  else if(arg==='cinderling'){ground28(q28a);ground28(q28b);move28(q28a,safe28());move28(q28b,qEast28(120,-176))}
 }
 if(op==='enter'){if(kind28==='pipe_shell')move28(q28a,{x:-19.5,y:66,z:15.5});else if(kind28==='cinderling')move28(q28a,qEast28(117,-190));else move28(q28a,{x:16.5,y:71,z:26.5})}
 if(op==='near'){const e=foe28();if(!e)throw Error('foe missing');move28(q28a,choose28(e,[1.45,1.6,1.8],false))}
 if(op==='safe')move28(q28a,safe28());
 if(op==='whistle')whistle28();
 if(op==='follow')handleSummonChat(world,q28a,'召喚獣:追従');
 if(op==='guard')handleSummonChat(world,q28a,'召喚獣:護衛');
 if(op==='bondnear'){const e=foe28(),b=bond28();if(kind28==='rekkyu'&&!b&&ledger28(world,q28a).active===null){log('QA28_ALREADY_DEFEATED');return}if(!e||!b)throw Error('foe or bond missing');move28(q28a,safe28());move28(b,choose28(e,[1.5,1.8,2],true))}
 if(op==='state')state28();
 if(op==='leave'){q28a?.disconnect();q28b?.disconnect();q28a=q28b=null;}
}catch(e){log('QA28_ERROR '+String(e)+' '+e.stack)}})});

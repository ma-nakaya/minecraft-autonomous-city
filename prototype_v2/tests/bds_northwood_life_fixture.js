import * as gt60 from '@minecraft/server-gametest';
import {LIFE_PLAN as LP60} from './northwood_life_plan.js';
import {tradeInventory as iv60,writeInventorySlot as edit60} from './trade_inventory.js';
import {captureSummon as cap60} from './summon_ledger.js';
import {companionClear as companionClear60} from './summon_game.js';
let a60,b60;
function ground60(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const predator60=()=>dim().getEntities({type:NS+'briar_wolf',location:{x:230,y:-54,z:-307},maxDistance:25}).find(e=>e.getTags().some(t=>t.startsWith('northlife:h8_0:')));
const distance60=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const row60=p=>p?{pos:p.location,hp:p.getComponent('minecraft:health')?.currentValue}:null;
const beasts60=()=>dim().getEntities({location:{x:268,y:-55,z:-290},maxDistance:100}).filter(e=>[NS+'reed_wader',NS+'moss_hart',NS+'briar_wolf'].includes(e.typeId)||e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({type:e.typeId,loc:e.location,hp:e.getComponent('minecraft:health')?.currentValue,tags:e.getTags()}));
const q60=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
function safe60(p,q){const loc=q60(q);if(!bodyClear(dim(),loc))throw Error('fixture unsafe');p.teleport(loc);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa60')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b60:a60;
 if(op==='players'){a60=gt60.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA60A','Survival');b60=gt60.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA60B','Survival');for(const p of [a60,b60])ground60(p);system.runTimeout(()=>{
  const shore=LP60.areas.h0.cells.find(q=>q[0]===279&&q[2]===-300&&bodyClear(dim(),q60(q)))??LP60.areas.h0.cells.find(q=>bodyClear(dim(),q60(q)));safe60(a60,shore);
  const safe=LP60.areas.h4.cells.filter(q=>Math.hypot(q[0]-230,q[2]+307)>15.5&&bodyClear(dim(),q60(q))).sort((a,b)=>Math.hypot(a[0]-214,a[2]+310)-Math.hypot(b[0]-214,b[2]+310))[0];safe60(b60,safe)
 },10)}
 if(op==='state')log('QA60_STATE '+JSON.stringify({life:northwoodLifeStatus(),a:row60(a60),b:row60(b60),mobs:beasts60()}));
 if(op==='pred'){const e=predator60(),a=e.location;const q=LP60.areas.h8.cells.map(q60).filter(q=>distance60(q,a)>1.7&&distance60(q,a)<3&&bodyClear(dim(),q)).sort((x,y)=>distance60(x,a)-distance60(y,a))[0];if(!q)throw Error('no player approach');p.teleport(q);p.clearVelocity()}
 if(op==='petnear'){const e=predator60(),a=e.location,d=dim(),candidates=LP60.areas.h8.cells.map(q60).filter(q=>distance60(q,a)>4&&distance60(q,a)<8&&bodyClear(d,q));
  const choice=candidates.map(q=>{const v=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[3,3],[-3,-3],[3,-3],[-3,3]].map(([x,z])=>({x:Math.floor(q.x+x)+.5,y:Math.floor(q.y+.06),z:Math.floor(q.z+z)+.5})).find(v=>companionClear60(d,'mete',v)&&d.getEntities({location:v,maxDistance:1.8}).length===0);return {q,v}}).filter(({q,v})=>v&&distance60(v,a)<distance60(q,a)-1.4&&distance60(v,a)>=1.9&&distance60(v,a)<=3.8).sort((x,y)=>distance60(x.v,a)-distance60(y.v,a))[0];
  if(!choice)throw Error('no summon approach');p.teleport(choice.q);p.clearVelocity();edit60(iv60(p),{slot:0,item:{type:NS+'binding_whistle',amount:1}});p.selectedSlotIndex=0;const r=cap60(world,p,{species:'mete',kind:'craft',wildId:'qa:v060:petnear:'+w,evidenceId:'qa:v060:petnear:'+w});if(!r.ok)throw Error('capture');handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id);log('QA60_PET_SETUP '+JSON.stringify(choice))}

 if(op==='summon'){edit60(iv60(p),{slot:0,item:{type:NS+'binding_whistle',amount:1}});p.selectedSlotIndex=0;const r=cap60(world,p,{species:'mete',kind:'craft',wildId:'qa:v060:mete:'+w,evidenceId:'qa:v060:binding:'+w});if(!r.ok)throw Error('capture');handleSummonChat(world,p,'召喚獣:召喚 '+r.creature.id)}
 if(op==='leave'){a60?.disconnect();b60?.disconnect();a60=b60=null}
 }catch(e){log('QA60_ERROR '+e+' '+e.stack)}})});

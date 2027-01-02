// TEST ONLY: append to the ISOLATED BDS copy after installing GameTest dependency.
// Never ship, append to live main.js or use with real players. Coordinates are
// verified before the one initial QA relocation; timed trials do not teleport.
import * as gt137 from '@minecraft/server-gametest';
import {RETURN_PADS as pads137} from './shrine_plan.js';
import {TOWA_LEGACY_RETURN_PADS as old137,towaSanctuary as safe137,towaSanctuaryFootprint as foot137,TOWA_TUTORIAL as cfg137} from './towa_combat_rules.js';
import {predatorTerritory as territory137,loadedWild as wild137} from './ecology.js';
import {tutorialLiveStatus as tutorial137,tutorialHostiles as tutorialFoes137} from './tutorial.js';
import {captureSummon as capture137,readSummonLedger as ledger137} from './summon_ledger.js';
import {companionClear as cc137} from './summon_game.js';
let qa137a=null,qa137b=null,qa137run=null;
const dst137=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const hp137=e=>e?.getComponent('minecraft:health')?.currentValue??null;
const pos137=e=>e?.isValid?{...e.location}:null;
const focus137=id=>wild137(dim()).find(v=>v.slot.id===id);
const companion137=p=>{const a=ledger137(world,p);return a.ok&&a.active?dim().getEntities({tags:['bond:'+a.active]})[0]:null};
const row137=p=>p?.isValid?{pos:pos137(p),hp:hp137(p),sprinting:p.isSprinting===true,companion:rowEntity137(companion137(p))}:null;
const rowEntity137=e=>e?.isValid?{id:e.id,pos:pos137(e),hp:hp137(e),tags:e.getTags()}:null;
function initLoc137(p,q){
 if(!bodyClear(dim(),q,.35))throw Error('initial QA cell obstructed '+JSON.stringify(q));
 p.stopMoving();p.teleport(q,{keepVelocity:false,checkForBlocks:true});p.clearVelocity();
}
function log137(label,obj){log('QA137_'+label+' '+JSON.stringify(obj))}
function finish137(reason){
 const r=qa137run;if(!r)return;
 qa137run=null;qa137a?.stopMoving();
 log137('TRACE',{name:r.name,reason,rows:r.rows,pipe:tutorial137().metrics});
}
function begin137(name,foe,slot=null,ticks=120,action=null){
 if(qa137run)throw Error('trial running');
 const p=qa137a,start=system.currentTick;
 if(!p?.isValid||!foe?.isValid)throw Error('QA actors unavailable');
 qa137run={name,foe,slot,start,ticks,action,rows:[],dodged:false};
 log137('BEGIN',{name,player:row137(p),foe:rowEntity137(foe),start});
}
function padsCheck137(){
 const p=[...pads137,...old137];
 log137('PADS',p.map(q=>({q,safety:safe137(q),clear:bodyClear(dim(),q,.42),mate:[{...q,x:q.x+2},{...q,x:q.x-2},{...q,z:q.z+1.5},{...q,z:q.z-1.5}].filter(v=>safe137(v)&&cc137(dim(),'kokuashi',v))})))
}
function fieldStart137(id){
 const q=focus137(id);if(!q?.e?.isValid)throw Error('observe existing predator first');
 const a=q.e.location,z=id==='r5'?-23.5:28.75;
 const positions=[6,-6,5,-5,4,-4,3,-3].map(dx=>({x:a.x+dx,y:71,z})).filter(p=>territory137(p,q.slot)&&!safe137(p)&&bodyClear(dim(),p,.35));
 const start=positions.find(p=>Math.abs(p.x-a.x)>=3);if(!start)throw Error('no measured field starting lane');
 initLoc137(qa137a,start);return q;
}
system.runInterval(()=>{
 const r=qa137run,p=qa137a;
 if(!r)return;
 if(!p?.isValid||!r.foe?.isValid){finish137('entity ended');return}
 const a=pos137(r.foe),b=pos137(p),t=system.currentTick-r.start,comp=companion137(p);
 r.rows.push({t,player:b,hp:hp137(p),sprinting:p.isSprinting===true,enemy:a,enemyHP:hp137(r.foe),distance:dst137(a,b),safe:safe137(b),enemySafe:r.slot?!territory137(a,r.slot):null,warning:r.foe.getProperty(r.name.startsWith('pipe')?NS+'warning':NS+'alert'),companion:comp?.isValid?{pos:pos137(comp),hp:hp137(comp),gap:dst137(comp.location,b),enemyGap:dst137(comp.location,a)}:null});
 if(r.action==='dodge'&&!r.dodged&&r.foe.getProperty(NS+'warning')===true){
  r.dodged=true;const choices=[{x:-19.5,y:66,z:13.5},{x:-22.5,y:66,z:13.5},{x:-19.5,y:66,z:17.5}].filter(q=>bodyClear(dim(),q,.35)).sort((x,y)=>dst137(a,y)-dst137(a,x));
  if(choices.length)p.navigateToLocation(choices[0],1);
 }
 if(t>=r.ticks)finish137('time');
},4);
system.afterEvents.scriptEventReceive.subscribe(ev=>{
 if(ev.id!==NS+'qa_towa_combat'||!isServerEvent(ev))return;
 system.run(()=>{try{
  const [op,arg]=ev.message.trim().split(/\s+/);
  if(op==='players'){
   if(qa137a?.isValid||qa137b?.isValid)throw Error('already started');
   qa137a=gt137.spawnSimulatedPlayer({x:5.5,y:71,z:21.5,dimension:dim()},'QA137A','Survival');
   qa137b=gt137.spawnSimulatedPlayer({x:19.5,y:71,z:21.5,dimension:dim()},'QA137B','Survival');
   log137('PLAYERS',{a:row137(qa137a),b:row137(qa137b)});
  }
  if(op==='swap'){const a=qa137a;qa137a=qa137b;qa137b=a;}
  if(op==='heal')qa137a.getComponent('minecraft:health').resetToMaxValue();
  if(op==='pads')padsCheck137();
  if(op==='state')log137('STATE',{a:row137(qa137a),b:row137(qa137b),field:['r1','r2','r5'].map(id=>rowEntity137(focus137(id)?.e)),pipe:tutorial137()});
  if(op==='north_observe')initLoc137(qa137a,{x:88.5,y:71,z:-18.5});
  if(op==='field_stand'){const q=fieldStart137(arg??'r3');begin137('field_stand',q.e,q.slot,120)}
  if(op==='field_run'){
   const q=fieldStart137(arg??'r3'),p=qa137a,a=q.e.location,b=p.location,dir=Math.sign(b.x-a.x)||1;
   const x=q.slot.zone==='eastNorth'?(dir>0?95.2:88.8):(dir>0?77.8:62.2);
   const end={x,y:71,z:b.z};
   p.lookAtLocation({...end,y:end.y+1.5});begin137('field_run',q.e,q.slot,80);
   // Actual movement speed and sprint flag are logged; this fixture cannot
   // assert that an iPhone player's sprint input is equivalent.
   p.navigateToLocation(end,1);
  }
  if(op==='field_escape'){
   const q=fieldStart137(arg??'r3'),p=qa137a;begin137('field_escape',q.e,q.slot,100);
   const end={x:p.location.x,y:71,z:q.slot.zone==='eastNorth'?-18.5:24.5};
   p.navigateToLocation(end,1);
  }
  if(op==='meadow_observe')initLoc137(qa137a,{x:69.5,y:71,z:24.5});
  if(op==='companion_observe'){initLoc137(qa137a,{x:70.5,y:71,z:25.5});}
  if(op==='pipe_observe'){
   initLoc137(qa137a,{x:-17.5,y:66,z:15.5});qa137a.navigateToLocation({x:-20.5,y:66,z:15.5},1);
  }
  if(op==='pipe_stand'||op==='pipe_dodge'){
   const e=tutorialFoes137(dim())[0]?.e;if(!e)throw Error('observe pipe first');
   const q=qa137a,a=e.location,b=q.location;
   if(dst137(a,b)>cfg137.reach+1.3)throw Error('walk into pipe arena before start; no fixture teleport');
   begin137(op,e,null,120,op==='pipe_dodge'?'dodge':null);
  }
  if(op==='bond'){
   const p=qa137a,inv=p.getComponent('minecraft:inventory').container;
   if(!ledger137(world,p).creatures.length){const r=capture137(world,p,{species:'mete',kind:'craft',wildId:'qa137:mete',evidenceId:'qa137:binding'});if(!r.ok)throw Error('synthetic owner seed failed')}
   p.getComponent('minecraft:player.hunger').setCurrentValue(16);inv.setItem(0,new ItemStack(NS+'binding_whistle',1));p.selectedSlotIndex=0;const id=ledger137(world,p).creatures[0].id;
   handleSummonChat(world,p,'召喚獣:召喚 '+id);handleSummonChat(world,p,'召喚獣:護衛');
   log137('BOND',{ledger:ledger137(world,p)});
  }
  if(op==='field_coop'){const q=fieldStart137(arg??'r1');if(!companion137(qa137a))throw Error('companion missing');begin137('field_coop',q.e,q.slot,160)}
  if(op==='pipe_coop'){
   const e=tutorialFoes137(dim())[0]?.e;if(!e||!companion137(qa137a))throw Error('observe shell and summon actual mate first');
   begin137('pipe_coop',e,null,160);
  }
  if(op==='stop')finish137('cancel');
  if(op==='leave'){finish137('leave');qa137a?.disconnect();qa137b?.disconnect();qa137a=null;qa137b=null}
 }catch(e){log137('ERROR',String(e))}});
});

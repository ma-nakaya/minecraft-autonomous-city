import * as gt133 from '@minecraft/server-gametest';
import {GROUND_FINAL_ENGINE as F133} from './ground_final_engine_plan.js';
import {finalProgress as fp133} from './final_encounter.js';
import {finalRewardRecord as fr133} from './final_reward.js';
import {recoveryKey as rk133} from './recovery_rules.js';
import {hollowKey as hk133} from './hollow_rules.js';
import {kayeriKey as kk133} from './kayeri_rules.js';
import {receiptKey as dr133,STATE_KEY as ds133} from './spring_dispatch_rules.js';
import {chapterKey as ck133} from './ground_chapter_rules.js';
import {treasureLedgerKey as tk133,readTreasureLedger as tl133,claim as cl133} from './treasure.js';
import {captureSummon as cap133} from './summon_ledger.js';
let a133,b133,fire133;const jobs133=new Map(),q133=v=>({x:v[0],y:v[1],z:v[2]}),dist133=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function pre133(p){const who=p.name.toLowerCase();let h=2166136261;for(const c of who){h^=c.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}));
 world.setDynamicProperty(ck133(p.name),JSON.stringify({v:1,who,phase:'witness',road:'read',spring:'read'}));world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who);const s=tl133(world,p);cl133(s,{id:'east_workshop'});world.setDynamicProperty(tk133(p),JSON.stringify({principal:who,state:s}));world.setDynamicProperty(NS+'spring.pump.player.v1.'+encodeURIComponent(who),JSON.stringify({v:1,who,phase:'done'}));const old=world.getDynamicProperty(ds133);if(!old||JSON.parse(old).phase==='ready')world.setDynamicProperty(ds133,JSON.stringify({v:1,gen:1,phase:'cleared',at:1,proof:who}));const shared=JSON.parse(world.getDynamicProperty(ds133));world.setDynamicProperty(dr133(p.name),JSON.stringify({v:1,who,phase:'read',gen:shared.gen}));world.setDynamicProperty(kk133(p.name),JSON.stringify({v:1,who,phase:'depot',shot:true}));
 world.setDynamicProperty(hk133(p.name),JSON.stringify({v:1,who,phase:'escape',generation:1}));world.setDynamicProperty(rk133(p.name),JSON.stringify({v:1,who,phase:'ready',gear:true}));
}
const heights133=new Map(F133.walk.map(([x,z,y])=>[x+','+z,y+1]));for(let z=126;z<=131;z++)heights133.set('895,'+z,-59);
function stop133(p){const j=jobs133.get(p.name);if(j)system.clearRun(j);jobs133.delete(p.name);p.stopMoving();p.clearVelocity()}
function route133(p,target,range=.65){const a=p.location,start=[Math.floor(a.x),Math.floor(a.z)],k=(x,z)=>x+','+z,pos=(x,z)=>({x:x+.5,y:heights133.get(k(x,z)),z:z+.5});let queue=[start],seen=new Map([[k(...start),null]]),goal=null;
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i],c=pos(x,z);if(dist133(c,target)<=range){goal=[x,z];break}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,key=k(nx,nz),n=pos(nx,nz);if(seen.has(key)||!Number.isFinite(n.y)||Math.abs(n.y-c.y)>1||!bodyClear(dim(),n))continue;seen.set(key,[x,z]);queue.push([nx,nz])}}
 if(!goal)throw Error('route '+JSON.stringify({from:a,target,visited:queue.length}));let path=[];while(goal){const c=pos(...goal);path.push([c.x,c.y,c.z]);goal=seen.get(k(...goal))}return path.reverse()
}
function walk133(p,steps){stop133(p);let i=1,n=0,last=null,stuck=0;const j=system.runInterval(()=>{try{if(!p.isValid||++n>2800){stop133(p);return}if(i>=steps.length){stop133(p);log('QA133_ARRIVED '+p.name+' '+JSON.stringify(p.location));return}const q=q133(steps[i]),a=p.location,len=Math.hypot(a.x-q.x,a.z-q.z);if(len<(i===steps.length-1?.19:.28)&&Math.abs(a.y-q.y)<.65){i++;p.stopMoving();if(i>=steps.length)p.clearVelocity();return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.025)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q.x,y:p.getHeadLocation().y,z:q.z});p.moveRelative(0,1,len<.6&&i===steps.length-1?.18:.65);if(q.y>a.y+.24||stuck>=5){p.jump();stuck=0}}catch(e){stop133(p);log('QA133_ERROR walk '+e)}},2);jobs133.set(p.name,j)}
function to133(p,x,z){walk133(p,route133(p,{x:x+.5,z:z+.5,y:heights133.get(x+','+z)}))}
function shoot133(p,name,miss=false){stop133(p);const inv=p.getComponent('minecraft:inventory').container;inv.setItem(4,new ItemStack('minecraft:bow',1));inv.setItem(5,new ItemStack('minecraft:arrow',64));p.selectedSlotIndex=4;const a=F133.objects[name+'_target'];const t={x:a[0]+.5,y:a[1]+.5+(miss?2:.06),z:a[2]+.5};p.lookAtLocation(t);log('QA133_BOW_USE '+name+' '+p.useItemInSlot(4));system.runTimeout(()=>{p.lookAtLocation(t);log('QA133_BOW_RELEASE '+name+' '+p.stopUsingItem())},26)}
const boss133=()=>dim().getEntities({type:NS+'final_regent',location:q133(F133.boss),maxDistance:30})[0];
function info133(p){if(!p)return null;const v=fp133(p),inv=p.getComponent('minecraft:inventory').container,emblems=[];for(let i=0;i<inv.size;i++){const x=inv.getItem(i);if(x?.typeId===NS+'memoria_emblem')emblems.push({owner:x.getDynamicProperty(NS+'final_reward_owner'),gen:x.getDynamicProperty(NS+'final_reward_generation'),keep:x.keepOnDeath})}return {loc:p.location,hp:p.getComponent('minecraft:health').currentValue,stage:v,walk:jobs133.has(p.name),held:inv.getItem(p.selectedSlotIndex)?.typeId??null,emblems,reward:v?.generation?fr133(p,v.generation):null}}
function stopFight133(){if(fire133){system.clearRun(fire133);fire133=null}for(const p of [a133,b133])if(p)stop133(p)}
function flee133(p,e){const a=p.location,t=e.location,dx=a.x-t.x,dz=a.z-t.z,n=Math.max(.1,Math.hypot(dx,dz)),candidates=[];for(const ang of [0,.45,-.45,.9,-.9,1.57,-1.57,2.2,-2.2]){const vx=(dx*Math.cos(ang)-dz*Math.sin(ang))/n,vz=(dx*Math.sin(ang)+dz*Math.cos(ang))/n,q={x:a.x+vx*2,y:a.y,z:a.z+vz*2};if(q.x<929.5||q.x>953.4||q.z<116.5||q.z>141.4)continue;if([.25,.5,.75,1].every(k=>bodyClear(dim(),{x:a.x+vx*2*k,y:a.y,z:a.z+vz*2*k})))candidates.push(q)}const q=candidates.sort((x,y)=>dist133(y,t)-dist133(x,t))[0];if(q){p.lookAtLocation({...q,y:p.getHeadLocation().y});p.moveRelative(0,1,.95);return true}p.stopMoving();return false}
// Simulated players react to the same synchronized visible pulse telegraph as human players.
function pulseDodge133(p,e){const a=p.location,t=e.location;if(!canSee(dim(),t,a)||dist133(a,t)>12){p.stopMoving();return true}
 const candidates=[];for(const r of [2,3,4])for(let i=0;i<16;i++){const ang=i*Math.PI/8,dx=Math.cos(ang)*r,dz=Math.sin(ang)*r,q={x:a.x+dx,y:a.y,z:a.z+dz};
 if(q.x<929.5||q.x>953.4||q.z<116.5||q.z>141.4)continue;if(![.25,.5,.75,1].every(k=>bodyClear(dim(),{x:a.x+dx*k,y:a.y,z:a.z+dz*k})))continue;
 const cover=!canSee(dim(),t,q),far=dist133(q,t)>12;let score=(cover?30:0)+(far?20:0)+dist133(q,t)-r*.5;candidates.push({q,score})}
 const best=candidates.sort((a,b)=>b.score-a.score)[0];if(!best)return flee133(p,e);p.lookAtLocation({...best.q,y:p.getHeadLocation().y});p.moveRelative(0,1,.95);return true}
function fight133(){stopFight133();for(const p of [a133,b133].filter(Boolean)){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'roadguard_spear',1));p.selectedSlotIndex=0}let n=0;fire133=system.runInterval(()=>{try{const e=boss133(),s=finalStatus();if(++n>400||!e||s.state.phase!=='active'||s.state.shield!==Math.max(0,Math.min(2,Math.floor((96-s.boss.hp)/32)))||Date.now()>s.state.until){stopFight133();return}for(const p of [a133,b133].filter(Boolean)){const a=p.location,t=e.location,len=Math.hypot(a.x-t.x,a.z-t.z);if(p.getComponent('minecraft:health').currentValue<10&&flee133(p,e))continue;p.lookAtLocation({...t,y:t.y+1.4});if(len>2.2){p.moveRelative(0,1,.75);if(n%10===0)p.jump()}else{p.stopMoving();if(n%5===0)log('QA133_FIGHT_HIT '+JSON.stringify({who:p.name,interact:p.interactWithEntity(e),use:p.useItemInSlot(0),attack:p.attack(),range:len}))}}}catch(e){log('QA133_ERROR fight '+e);stopFight133()}},2)}
function ranged133(){stopFight133();const shots=new Map();for(const p of [a133,b133].filter(Boolean)){const inv=p.getComponent('minecraft:inventory').container;inv.setItem(0,new ItemStack(NS+'roadguard_spear',1));inv.setItem(4,new ItemStack('minecraft:bow',1));inv.setItem(5,new ItemStack('minecraft:arrow',64))}let n=0;fire133=system.runInterval(()=>{try{const e=boss133(),s=finalStatus();if(++n>500||!e||s.state.phase!=='active'||s.state.shield!==Math.max(0,Math.min(2,Math.floor((96-s.boss.hp)/32)))||Date.now()>s.state.until){for(const p of [a133,b133].filter(Boolean))if(shots.has(p.id))p.stopUsingItem();stopFight133();return}for(const p of [a133,b133].filter(Boolean)){const a=p.location,t=e.location,len=dist133(a,t),hp=p.getComponent('minecraft:health').currentValue;if(hp<=0)continue;const now=system.currentTick,shot=shots.get(p.id);if(e.getProperty(NS+'warning')&&e.getProperty(NS+'pulse')&&len<=12){if(shot){p.stopUsingItem();shots.delete(p.id)}pulseDodge133(p,e);continue}if(shot){if(now>=shot){p.lookAtLocation({...t,y:t.y+1.25});p.stopUsingItem();shots.delete(p.id)}else if(len<3&&hp<12){p.stopUsingItem();shots.delete(p.id);flee133(p,e)}continue}if(len<5&&flee133(p,e))continue;if(hp<14&&len>=8&&n%12===0){const f=p.getComponent('minecraft:inventory').container.getItem(7);if(f?.typeId===NS+'trail_ration'){p.stopMoving();p.selectedSlotIndex=7;if(p.useItemInSlot(7)){shots.set(p.id,now+38);continue}}}if(len>=5&&len<=19&&canSee(dim(),a,t)){p.stopMoving();p.selectedSlotIndex=4;p.lookAtLocation({...t,y:t.y+1.25});if(p.useItemInSlot(4))shots.set(p.id,now+26);continue}if(len<4){p.selectedSlotIndex=0;p.lookAtLocation({...t,y:t.y+1.25});if(n%6===0){p.interactWithEntity(e);p.useItemInSlot(0);p.attack()}continue}const q={x:a.x+(t.x-a.x)*Math.min(1,2/len),y:a.y,z:a.z+(t.z-a.z)*Math.min(1,2/len)};if(bodyClear(dim(),q)){p.lookAtLocation({...q,y:p.getHeadLocation().y});p.moveRelative(0,1,.65)}else flee133(p,e)}}catch(e){log('QA133_ERROR ranged '+e);stopFight133()}},2)}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa133')return;system.run(()=>{try{const [op,w,arg,arg2]=ev.message.split(' '),p=w==='b'?b133:a133;
 if(op==='players'||op==='rejoin'){a133=gt133.spawnSimulatedPlayer({x:895.5,y:-59,z:128.5,dimension:dim()},'QA133A','Survival');b133=gt133.spawnSimulatedPlayer({x:895.5,y:-59,z:129.5,dimension:dim()},'QA133B','Survival');if(op==='players'){pre133(a133);pre133(b133)}world.setTimeOfDay(1000)}
 if(op==='alone'){a133=gt133.spawnSimulatedPlayer({x:895.5,y:-59,z:128.5,dimension:dim()},'QA133A','Survival')}
 if(op==='late'){a133=gt133.spawnSimulatedPlayer({x:895.5,y:-59,z:128.5,dimension:dim()},'QA133C','Survival');pre133(a133)}
 if(op==='entranceHit'){const e=dim().getEntities({type:NS+'final_regent'})[0];if(!e)throw Error('no intro boss');const hp=e.getComponent('minecraft:health'),before=hp.currentValue,accepted=e.applyDamage(6,{cause:'entityAttack',damagingEntity:a133});log('QA133_ENTRANCE_HIT '+JSON.stringify({before,after:e.getComponent('minecraft:health')?.currentValue,accepted,emerging:e.getProperty(NS+'emerging')}))}
 if(op==='state')log('QA133_STATE '+JSON.stringify({tile:groundTileStatus(F133.id),final:finalStatus(),a:info133(a133),b:info133(b133)}));
 if(op==='to')to133(p,Number(arg),Number(arg2));
 if(op==='plate'){const t=F133.objects.weight_socket,a={x:t[0]+.5,y:t[1],z:t[2]-.5};const path=route133(p,a);path.push([t[0]+.5,t[1],t[2]+.5]);walk133(p,path)}
 if(op==='shoot')shoot133(p,arg,arg2==='miss');
 if(op==='bossBow'){stop133(p);const e=boss133();if(!e)throw Error('no regent');const inv=p.getComponent('minecraft:inventory').container;inv.setItem(4,new ItemStack('minecraft:bow',1));inv.setItem(5,new ItemStack('minecraft:arrow',64));p.selectedSlotIndex=4;p.lookAtLocation({...e.location,y:e.location.y+1.2});log('QA133_BOSS_BOW '+p.useItemInSlot(4));system.runTimeout(()=>{if(e.isValid)p.lookAtLocation({...e.location,y:e.location.y+1.2});log('QA133_BOSS_RELEASE '+p.stopUsingItem())},26)}
 if(op==='gear'){
  const inv=p.getComponent('minecraft:inventory').container;inv.setItem(6,new ItemStack(NS+'roadguard_coat',1));p.useItemInSlot(6);inv.setItem(7,new ItemStack(NS+'trail_ration',8));
  // HUD regression is not the progression/gear balance test. Additional
  // genuine native armor is test-only preparation, never HP manipulation.
  const eq=p.getComponent('minecraft:equippable');for(const [slot,id] of [['Head','minecraft:diamond_helmet'],['Legs','minecraft:diamond_leggings'],['Feet','lanternmap:valley_boots']])if(!eq.setEquipment(slot,new ItemStack(id,1)))throw Error('fixture armor '+slot);
  log('QA140_REAL_ARMOR '+p.name+' '+eq.totalArmor);
 }
 if(op==='summon'){const guard=arg==='guard',c=cap133(world,p,{species:guard?'kokuashi':'mete',kind:guard?'mission':'craft',wildId:'qa133:'+p.name,evidenceId:'qa133:'+p.name});log('QA133_SUMMON '+JSON.stringify(c));const inv=p.getComponent('minecraft:inventory').container;inv.setItem(3,new ItemStack(NS+(guard?'guard_whistle':'binding_whistle'),1));p.selectedSlotIndex=3;p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});p.attack()}
 if(op==='fight')fight133();if(op==='ranged')ranged133();if(op==='stop')stopFight133();
 if(op==='tap'){stop133(p);const t=q133(F133.objects[arg]);p.lookAtBlock(t);log('QA133_TAP '+arg+' '+p.interactWithBlock(t))}
 if(op==='leave'){stopFight133();for(const f of [a133,b133])if(f){stop133(f);f.disconnect()}a133=b133=null}
 }catch(e){log('QA133_ERROR '+e+' '+e.stack)}})});

world.afterEvents.projectileHitBlock.subscribe(ev=>{if(ev.projectile?.typeId==='minecraft:arrow')log('QA133_ARROW_BLOCK '+JSON.stringify({loc:ev.projectile.location,block:ev.getBlockHit()?.block?.location,source:ev.source?.name}))});
world.afterEvents.projectileHitEntity.subscribe(ev=>{if(ev.projectile?.typeId==='minecraft:arrow')log('QA133_ARROW_ENTITY '+JSON.stringify({entity:ev.getEntityHit()?.entity?.typeId,source:ev.source?.name}))});

import {setRichBattleHud as setRich140} from './battle_hud_rules.js';
import {setMinimapEnabled as setMap140,minimapFor as map140} from './minimap_runtime.js';
import {storyTitleStatus as title140} from './story_title.js';
import {battleDisplayFor as battle140} from './battle_display.js';
const hudProof140=new Map();
function hudRow140(p){return p?hudProof140.get(p.name)??null:null}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa140hud')return;system.run(()=>{try{
 if(ev.message==='prefs'){if(!a133||!b133||!setMap140(a133,true)||!setMap140(b133,true)||!setRich140(a133,true)||!setRich140(b133,false))throw Error('prefs')}
 if(ev.message==='state')log('QA140_HUD_STATE '+JSON.stringify({tick:system.currentTick,a:hudRow140(a133),b:hudRow140(b133)}))
}catch(e){log('QA133_ERROR HUD '+e+' '+e.stack)}})});
system.runInterval(()=>{for(const p of [a133,b133])try{
 if(!p?.isValid)continue;
 const z=hudProof140.get(p.name)??{mapBefore:false,battle:false,rich:false,first:null,last:null,until:null,overlap:0,richOverlap:0,resumed:null,cleared:false};
 const m=map140(p),b=battle140(p),s=title140(p),now=system.currentTick;
 if(m?.owned&&z.first===null)z.mapBefore=true;
 if(b){z.battle=true;if(b.hudMarker)z.rich=true}
 if(s.active){z.first??=now;z.last=now;z.until=s.until;if(m?.owned)z.overlap++;if(b?.hudMarker)z.richOverlap++;}
 if(z.first!==null&&!b)z.cleared=true;
 if(z.first!==null&&!s.active&&m?.owned&&now>=z.until)z.resumed??=now;
 hudProof140.set(p.name,z);
}catch(e){log('QA133_ERROR HUD poll '+e)}},2);

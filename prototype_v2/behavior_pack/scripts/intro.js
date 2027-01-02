import {stationGoalFor} from './opening_station.js';
import {world,system,InputPermissionCategory,ItemStack,EasingType} from '@minecraft/server';
import {LAYOUT} from './layout.js';
import {openingPhase} from './opening.js';
import {typeAt} from './navigation.js';
import {readableTitle,readableActionBar,sendReadable} from './display_ja.js';
import {introIdentity,introRead,introDecision,introShot,INTRO_SHOTS,introSweepSafe,introFrame,finalIntroShot,finalRotation,introGuide,INTRO_SKIP,SKIP_OWNER,skipSlot,ownedSkip} from './intro_rules.js';
const N='lanternmap:',INIT=N+'initialized_v2',KEY=N+'intro.v1.',sessions=new Map(),AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
let metrics={starts:0,shots:0,moves:0,effects:0,sounds:0,clears:0,skips:0,tapSkips:0,completed:0,errors:0};
const k=w=>KEY+encodeURIComponent(w),read=w=>introRead(world.getDynamicProperty(k(w)),w),save=(w,phase,permissions,skip)=>{const raw=JSON.stringify({v:1,who:w,phase,...(permissions?{permissions}:{}),...(skip?{skip}:{})});world.setDynamicProperty(k(w),raw);return world.getDynamicProperty(k(w))===raw};
const hp=p=>p.getComponent('minecraft:health')?.currentValue,inv=p=>p.getComponent('minecraft:inventory')?.container;
function air(d,q){return AIR.has(typeAt(d,{x:Math.floor(q.x),y:Math.floor(q.y),z:Math.floor(q.z)}))}
const getPermissions=p=>({move:p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Movement),look:p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Camera)});
function setPermissions(p,state){p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement,state.move);p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera,state.look);const check=getPermissions(p);return check.move===state.move&&check.look===state.look}
function placeSkip(p,who,slot){const box=inv(p);if(!box||box.getItem(slot))return false;const it=new ItemStack(INTRO_SKIP,1);it.keepOnDeath=true;it.lockMode='inventory';it.setDynamicProperty(SKIP_OWNER,who);box.setItem(slot,it);if(!ownedSkip(box.getItem(slot),who))return false;p.selectedSlotIndex=slot;return p.selectedSlotIndex===slot}
function removeSkip(p,s){const box=inv(p);if(!box)return false;for(let i=0;i<box.size;i++)if(ownedSkip(box.getItem(i),s.who)){box.setItem(i,undefined);if(box.getItem(i))return false}if(s.skip){p.selectedSlotIndex=s.skip.selected;if(p.selectedSlotIndex!==s.skip.selected)return false}return true}
function finish(p,s,phase){let restored=false,cleared=false,removed=false;try{if(phase==='done'&&s.initial)p.setRotation(finalRotation(p.location,stationGoalFor(p)))}catch{}try{restored=!s.permissions||setPermissions(p,s.permissions)}catch{}try{p.camera.clear();cleared=true;metrics.clears++}catch{}try{removed=removeSkip(p,s)}catch{}if(!restored||!cleared||!removed){metrics.errors++;s.finish=phase;return false}try{if(!save(s.who,phase))throw Error('intro record uncertain');sessions.delete(s.who);if(phase==='done')metrics.completed++;else metrics.skips++;try{p.onScreenDisplay.setTitle('',{subtitle:'',fadeInDuration:0,stayDuration:0,fadeOutDuration:0});readableActionBar(p,introGuide(stationGoalFor(p)).action)}catch{}return true}catch(e){metrics.errors++;s.finish=phase;return false}}
function showFrame(p,s,v,age){const f=introFrame(v,age),cut=s.lastShot!==v;const from=cut?f.location:s.lastFrame.location;
 if(!introSweepSafe(from,f.location,f.target,q=>air(p.dimension,q)))throw Error('camera clearance or view obstructed');
 p.camera.setCamera('minecraft:free',{location:f.location,facingLocation:f.target,...(!cut?{easeOptions:{easeTime:.25,easeType:EasingType.Linear}}:{})});
 if(cut){readableTitle(p,v.title,{subtitle:v.subtitle,fadeInDuration:4,stayDuration:v.end-v.at-10,fadeOutDuration:6});s.lastShot=v;metrics.shots++}else metrics.moves++;
 s.lastFrame=f;
}
function effect(p,s,age){if(age<85||s.effect)return;s.effect=true;
 // A private visual reconstruction over the existing, already faded tag. No block,
 // story, station signal or discovery record is changed, including during replay.
 if(typeAt(p.dimension,{x:-4,y:72,z:13})!==N+'faded_tag')return;
 try{p.spawnParticle(N+'intro_paper',{x:-3.5,y:73.02,z:13.5});p.spawnParticle(N+'intro_ink',{x:-3.45,y:73.02,z:13.5});metrics.effects+=2}catch{}
 try{p.spawnParticle(N+'opening_glint',{x:-5.5,y:73.0,z:12.5});p.playSound('random.orb',{volume:.7,pitch:.65});metrics.sounds++}catch{}
}
export function recoverIntro(p){try{const who=introIdentity(p);if(!who)return false;const s=read(who);if(s?.phase!=='started')return false;const active=sessions.get(who);if(active){finish(p,active,'skipped');return true}const recovering={who,permissions:s.permissions,skip:s.skip,p,finish:'skipped'};sessions.set(who,recovering);return finish(p,recovering,'skipped')}catch{return false}}
export function beginIntro(p,replay=false){try{if(!world.getDynamicProperty(INIT))return false;const who=introIdentity(p);if(!who)return false;const old=read(who);if(old?.phase==='started'){recoverIntro(p);return false}if(old===undefined||!replay&&(old!==null||openingPhase(world,p)!=='label')||!['minecraft:overworld','overworld'].includes(p.dimension.id)||Math.hypot(p.location.x-LAYOUT.arrival.x,p.location.y-LAYOUT.arrival.y,p.location.z-LAYOUT.arrival.z)>5||!p.camera)return false;
 const goal=stationGoalFor(p);let final=finalIntroShot(p.location,goal);if(!final||!introSweepSafe(final.location,final.to,final.target,q=>air(p.dimension,q))){const fallback=finalIntroShot(p.location,'light');if(!fallback)return false;final={...fallback,subtitle:introGuide(goal).subtitle}}const shots=[...INTRO_SHOTS.slice(0,2),final];if(!shots.every(v=>introSweepSafe(v.location,v.to,v.target,q=>air(p.dimension,q))))return false;
 const health=hp(p),permissions=getPermissions(p),skip=skipSlot(inv(p),p.selectedSlotIndex);if(!skip){sendReadable(p,'導入には持ち物バーの空きが1つ必要です。冒険を続けよう。');return false}
 if(!permissions.move||!permissions.look||!Number.isFinite(health)||health<=0||!save(who,'started',permissions,skip))return false;
 const s={who,p,permissions,skip,initial:{...p.location},initialHealth:health,dimension:p.dimension.id,start:system.currentTick,lastShot:null,lastFrame:null,shots,goal,effect:false};sessions.set(who,s);metrics.starts++;
 try{if(!placeSkip(p,who,skip.slot))throw Error('skip item unavailable');if(!setPermissions(p,{move:false,look:false}))throw Error('input lock unverified');showFrame(p,s,shots[0],0);readableActionBar(p,'「スキップ」をタップして導入を終了');return true}catch(e){console.warn('[lanternmap] intro first camera '+String(e).slice(0,120));finish(p,s,'skipped');return false}
 }catch{return false}}
system.runInterval(()=>{if(!sessions.size)return;for(const [who,s] of sessions){const p=s.p;try{if(!p?.isValid){sessions.delete(who);continue}if(s.finish){finish(p,s,s.finish);continue}const age=system.currentTick-s.start,op=introDecision({valid:true,current:p.location,initial:s.initial,health:hp(p),initialHealth:s.initialHealth,age,dimension:p.dimension.id,initialDimension:s.dimension});if(op!=='play'){finish(p,s,op==='done'?'done':'skipped');continue}
 // A held skip item is the normal mobile interaction; keep it selected, without altering any other item.
 if(!ownedSkip(inv(p)?.getItem(s.skip.slot),who)){finish(p,s,'skipped');continue}if(p.selectedSlotIndex!==s.skip.slot)p.selectedSlotIndex=s.skip.slot;
 if(age>=180&&s.lastShot?.at!==180){const goal=stationGoalFor(p),candidate=finalIntroShot(s.initial,goal);if(candidate&&introSweepSafe(candidate.location,candidate.to,candidate.target,q=>air(p.dimension,q))){s.shots[2]=candidate;s.goal=goal}else{s.shots[2]={...s.shots[2],subtitle:introGuide(goal).subtitle};s.goal=goal}}
 const v=[...s.shots].reverse().find(x=>x.at<=age);if(v)showFrame(p,s,v,age);effect(p,s,age);if(age%20<5)readableActionBar(p,'「スキップ」をタップして導入を終了');
 }catch(e){console.warn('[lanternmap] intro camera '+String(e).slice(0,120));finish(p,s,'skipped')}}},5);
export const introStatus=p=>({state:read(introIdentity(p)),active:sessions.has(introIdentity(p)),shots:metrics.shots,frame:sessions.get(introIdentity(p))?.lastFrame?.location??null,shotAt:sessions.get(introIdentity(p))?.lastShot?.at??null,goal:stationGoalFor(p),shotSubtitle:sessions.get(introIdentity(p))?.lastShot?.subtitle??null,metrics:{...metrics}});
export const introActive=p=>sessions.has(introIdentity(p));
export function skipIntro(p){const s=sessions.get(introIdentity(p));return !!s&&finish(p,s,'skipped')}
function tappedSkip(p){try{const who=introIdentity(p),s=sessions.get(who);if(!s||!ownedSkip(inv(p)?.getItem(p.selectedSlotIndex),who))return;if(skipIntro(p))metrics.tapSkips++}catch{}}
system.beforeEvents.startup.subscribe(e=>e.itemComponentRegistry.registerCustomComponent(N+'skip_intro',{onUse:e=>tappedSkip(e.source)}));
world.afterEvents.itemUse.subscribe(e=>{if(e.itemStack?.typeId===INTRO_SKIP)tappedSkip(e.source)});
export function replayIntro(p){if(introActive(p))return false;if(beginIntro(p,true))return true;sendReadable(p,'導入を見直すには、広場に戻り、持ち物バーを1つ空けてね。');return false}

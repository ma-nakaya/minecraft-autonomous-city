import {world,system,EasingType,InputPermissionCategory} from '@minecraft/server';
import {LAYOUT} from './layout.js';
import {openingPhase} from './opening.js';
import {typeAt} from './navigation.js';
import {readableTitle,sendReadable} from './display_ja.js';
import {introIdentity,introRead,introDecision,introShot,INTRO_SHOTS} from './intro_rules.js';
const N='lanternmap:',INIT=N+'initialized_v2',KEY=N+'intro.v1.',sessions=new Map(),AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
let metrics={starts:0,shots:0,clears:0,skips:0,completed:0,errors:0};
const k=w=>KEY+encodeURIComponent(w),read=w=>introRead(world.getDynamicProperty(k(w)),w),save=(w,phase,permissions)=>{const raw=JSON.stringify({v:1,who:w,phase,...(permissions?{permissions}:{})});world.setDynamicProperty(k(w),raw);return world.getDynamicProperty(k(w))===raw};
const hp=p=>p.getComponent('minecraft:health')?.currentValue;
function air(d,q){return AIR.has(typeAt(d,{x:Math.floor(q.x),y:Math.floor(q.y),z:Math.floor(q.z)}))}
function clearLine(d,a,b){const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z));for(let i=0;i<=n;i++){const t=n?i/n:0;if(!air(d,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}))return false}return true}
const getPermissions=p=>({move:p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Movement),look:p.inputPermissions.isPermissionCategoryEnabled(InputPermissionCategory.Camera)});
function setPermissions(p,state){p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement,state.move);p.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera,state.look);const check=getPermissions(p);return check.move===state.move&&check.look===state.look}
function finish(p,s,phase){let restored=false,cleared=false;try{restored=!s.permissions||setPermissions(p,s.permissions)}catch{}try{p.camera.clear();cleared=true;metrics.clears++}catch{}if(!restored||!cleared){metrics.errors++;s.finish=phase;return false}try{if(!save(s.who,phase))throw Error('intro record uncertain');sessions.delete(s.who);if(phase==='done')metrics.completed++;else metrics.skips++;readableTitle(p,'さあ、冒険へ！',{subtitle:'光をたどって荷札を調べよう。',fadeInDuration:4,stayDuration:50,fadeOutDuration:10});return true}catch(e){metrics.errors++;s.finish=phase;return false}}
function shot(p,s,v){if(!air(p.dimension,v.location))throw Error('camera point not clear');const options={location:v.location,facingLocation:v.target};if(s.last&&clearLine(p.dimension,s.last.location,v.location)){try{p.camera.setCamera('minecraft:free',{...options,easeOptions:{easeTime:1.6,easeType:EasingType.InOutSine}})}catch{p.camera.setCamera('minecraft:free',options)}}else p.camera.setCamera('minecraft:free',options);readableTitle(p,v.title,{subtitle:v.subtitle+'  （スキップ：チャット「導入スキップ」）',fadeInDuration:10,stayDuration:95,fadeOutDuration:15});s.last=v;metrics.shots++}
export function recoverIntro(p){try{const who=introIdentity(p);if(!who)return false;const s=read(who);if(s?.phase!=='started')return false;const active=sessions.get(who);if(active){finish(p,active,'skipped');return true}return finish(p,{who,permissions:s.permissions},'skipped')}catch{return false}}
export function beginIntro(p,replay=false){try{if(!world.getDynamicProperty(INIT))return false;const who=introIdentity(p);if(!who)return false;const old=read(who);if(old?.phase==='started'){recoverIntro(p);return false}if(old===undefined||!replay&&(old!==null||openingPhase(world,p)!=='label')||!['minecraft:overworld','overworld'].includes(p.dimension.id)||Math.hypot(p.location.x-LAYOUT.arrival.x,p.location.y-LAYOUT.arrival.y,p.location.z-LAYOUT.arrival.z)>5||!p.camera||!INTRO_SHOTS.every(v=>air(p.dimension,v.location)))return false;
 const health=hp(p),permissions=getPermissions(p);if(!permissions.move||!permissions.look||!Number.isFinite(health)||health<=0||!save(who,'started',permissions))return false;const s={who,p,permissions,initial:{...p.location},initialHealth:health,dimension:p.dimension.id,start:system.currentTick,last:null};sessions.set(who,s);metrics.starts++;try{if(!setPermissions(p,{move:false,look:false}))throw Error('input lock unverified');shot(p,s,INTRO_SHOTS[0]);return true}catch(e){console.warn('[lanternmap] intro first camera '+String(e).slice(0,120));finish(p,s,'skipped');return false}
 }catch{return false}}
system.runInterval(()=>{if(!sessions.size)return;for(const [who,s] of sessions){const p=s.p;try{if(!p?.isValid){sessions.delete(who);continue}if(s.finish){finish(p,s,s.finish);continue}const age=system.currentTick-s.start,op=introDecision({valid:true,current:p.location,initial:s.initial,health:hp(p),initialHealth:s.initialHealth,age,dimension:p.dimension.id,initialDimension:s.dimension});if(op!=='play'){finish(p,s,op==='done'?'done':'skipped');continue}const v=introShot(age);if(v&&v!==s.last)shot(p,s,v)}catch(e){console.warn('[lanternmap] intro camera '+String(e).slice(0,120));finish(p,s,'skipped')}}},5);
export const introStatus=p=>({state:read(introIdentity(p)),active:sessions.has(introIdentity(p)),shots:metrics.shots,metrics:{...metrics}});

export const introActive=p=>sessions.has(introIdentity(p));

export function skipIntro(p){const s=sessions.get(introIdentity(p));return !!s&&finish(p,s,'skipped')}

export function replayIntro(p){if(introActive(p))return false;if(beginIntro(p,true))return true;sendReadable(p,'導入を見直すには、最初に降り立った町の広場に戻ってね。');return false}

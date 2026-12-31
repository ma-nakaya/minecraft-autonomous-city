// Bounded wildlife population. Persistent slots represent individuals, never chunk-loading absence.
// This module does not place blocks or use an AI API.
import {typeAt,canSee} from './navigation.js';
import {isCapturedWild,captureSummon,recordSummonActivity,getActiveSummon} from './summon_ledger.js';
export const ECO_KEY='lanternmap:ecology.v1';
export const ECO_SLOTS=Object.freeze([
 {id:'m1',species:'mete',zone:'meadow',x:64.5,y:71,z:29.5},
 {id:'m2',species:'mete',zone:'meadow',x:69.5,y:71,z:29.5},
 {id:'m3',species:'mete',zone:'meadow',x:73.5,y:71,z:29.5},
 {id:'m4',species:'mete',zone:'refuge',x:85.5,y:71,z:29.5},
 {id:'m5',species:'mete',zone:'refuge',x:91.5,y:71,z:29.5},
 {id:'m6',species:'mete',zone:'starter',x:-14.5,y:71,z:27.5},
 {id:'m7',species:'mete',zone:'starter',x:-7.5,y:71,z:27.5},
 {id:'r1',species:'rekkyu',zone:'meadow',x:71.5,y:71,z:29.5}
]);
const IDS=new Set(ECO_SLOTS.map(s=>s.id)),speciesType={mete:'lanternmap:mete',rekkyu:'lanternmap:rekkyu'};
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const FLOOR=new Set(['lanternmap:ground','lanternmap:moss','lanternmap:stone','lanternmap:path']);
const box={meadow:[63.5,74.5],refuge:[83.5,93.5],starter:[-16.5,-5.5]};
const center=zone=>zone==='starter'?27.5:29.5;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const finite=n=>Number.isSafeInteger(n)&&n>=0;
const tag=(slot,record)=>'eco:'+slot.id+':'+record.gen;
const knownState=new Set(['ready','pending','alive','cooldown']);
const fresh=now=>({v:1,last:now,food:80,hunger:55,slots:Object.fromEntries(ECO_SLOTS.map(s=>[s.id,{gen:1,state:'ready',next:0}]))});
export function readEcology(world,now=Date.now()){
 const raw=world.getDynamicProperty(ECO_KEY);if(raw===undefined)return fresh(now);
 if(typeof raw!=='string')throw Error('invalid ecology state');
 const s=JSON.parse(raw);
 if(s.v!==1||!finite(s.last)||!finite(s.food)||s.food>100||!finite(s.hunger)||s.hunger>100||!s.slots||Object.keys(s.slots).length!==IDS.size)throw Error('invalid ecology state');
 for(const id of IDS){const x=s.slots[id];if(!x||!finite(x.gen)||x.gen<1||!knownState.has(x.state)||!finite(x.next))throw Error('invalid wildlife slot')}
 return s;
}
const save=(w,s)=>w.setDynamicProperty(ECO_KEY,JSON.stringify(s));
export function evolveEcology(s,now,{observed=false,grazing=0}={}){
 // Bound catch-up; no invisible predation or fake deaths.
 const dt=Math.max(0,Math.min(300_000,now-s.last)),steps=Math.floor(dt/5000);if(!steps)return false;
 s.last+=steps*5000;s.food=Math.max(0,Math.min(100,s.food+steps*2-(observed?Math.min(5,grazing):0)));
 if(observed)s.hunger=Math.min(100,s.hunger+steps*2);
 return true;
}
export function retireSlot(s,id,now,species){
 const r=s.slots[id];if(!r||r.state!=='alive')return false;
 r.state='cooldown';r.next=now+(species==='rekkyu'?420_000:120_000);return true;
}
export function canRegrow(s,slot,now){
 const r=s.slots[slot.id];
 return r.state==='ready'||(r.state==='cooldown'&&now>=r.next&&(slot.species==='rekkyu'||s.food>=25));
}
const within=(zone,p,wide=false)=>p.x>=box[zone][0]-.08&&p.x<=box[zone][1]+.08&&Math.abs(p.z-center(zone))<(wide ? .32:1.04)&&Math.abs(p.y-71)<.28;
export function ecologyClear(d,slot,p){
 if(!within(slot.zone,p,slot.species==='rekkyu'))return false;
 const r=slot.species==='rekkyu'?.68:.34, h=slot.species==='rekkyu'?3:2,seen=new Set();
 for(const dx of [-r,r])for(const dz of [-r,r]){
  const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);
  if(!FLOOR.has(typeAt(d,{x,y:70,z})))return false;
  for(let y=71;y<71+h;y++)if(!AIR.has(typeAt(d,{x,y,z})))return false;
 }return true;
}
function lineSafe(d,slot,a,b){
 if(!ecologyClear(d,slot,a)||!ecologyClear(d,slot,b))return false;
 const n=Math.ceil(dist(a,b)*2);for(let i=1;i<n;i++){const t=i/n;if(!ecologyClear(d,slot,{x:a.x+(b.x-a.x)*t,y:a.y,z:a.z+(b.z-a.z)*t}))return false}return true;
}
export function chooseWildIntent(slot,pos,others,hunger,now,players=[]){
 const range=box[slot.zone],z0=center(slot.zone),limit=slot.species==='rekkyu' ? .25:.95,point=(x,z=z0)=>({x:Math.max(range[0],Math.min(range[1],x)),y:71,z:Math.max(z0-limit,Math.min(z0+limit,z))});
 if(slot.species==='mete'){
  const predator=others.filter(v=>v.species==='rekkyu'&&v.zone===slot.zone&&dist(v.pos,pos)<5.5).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
  if(predator)return {kind:'flee',goal:point(pos.x+(predator.pos.x<pos.x?3:-3),pos.z+(predator.pos.z<pos.z ? .65 : -.65)),alert:true};
  return {kind:'graze',goal:point(pos.x+(Math.floor(now/10000+slot.x)%2===0?1.5:-1.5),z0+(Math.floor(now/8000+slot.x)%2 ? .75:-.75)),alert:false};
 }
 const prey=others.filter(v=>v.species==='mete'&&v.zone===slot.zone&&dist(v.pos,pos)<10).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
 const intruder=players.filter(v=>within(slot.zone,v.pos)&&dist(v.pos,pos)<3).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
 if(intruder)return {kind:'defend',goal:point(intruder.pos.x),target:intruder,alert:true};
 if(hunger>=45&&prey)return {kind:'hunt',goal:point(prey.pos.x),target:prey,alert:true};
 return {kind:'rest',goal:point(pos.x+((Math.floor(now/12000)%2)?-1.5:1.5)),alert:false};
}
function wildTag(e){try{return e.getTags().find(t=>/^eco:m[1-7]:[1-9]\d*$|^eco:r1:[1-9]\d*$/.test(t))}catch{return undefined}}
export function ecoIdentity(e){
 const k=wildTag(e);if(!k)return null;const [,id,gen]=k.split(':');const slot=ECO_SLOTS.find(v=>v.id===id);if(!slot||e.typeId!==speciesType[slot.species])return null;
 return {slot,wildId:k,gen:Number(gen)};
}
export function loadedWild(d){return Object.values(speciesType).flatMap(type=>d.getEntities({type})).map(e=>({e,...ecoIdentity(e)})).filter(v=>v.wildId)}
const safeRemove=e=>{try{e.remove()}catch{}};
function stop(e){try{const v=e.getVelocity();if(Math.hypot(v.x,v.z)>.01)e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function moveWild(d,e,slot,wanted){
 const p=e.location,to=wanted.goal;if(!to||!ecologyClear(d,slot,p)){stop(e);return}
 const dx=to.x-p.x,dz=to.z-p.z,n=Math.hypot(dx,dz);if(n<.28){stop(e);return}
 const speed=wanted.kind==='flee'?.12:wanted.kind==='hunt'?.11:.065;
 const step={x:p.x+dx/n*Math.min(.5,n),y:p.y,z:p.z+dz/n*Math.min(.5,n)};
 if(!lineSafe(d,slot,p,step)){stop(e);return}
 try{const v=e.getVelocity();e.applyImpulse({x:dx/n*speed-v.x,y:0,z:dz/n*speed-v.z});e.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI})}catch{stop(e)}
}
const attackAt=new Map(),lastObserved=new Set();
function survival(p){try{return ['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
function makeSeen(d,players,p){return players.filter(q=>q.dimension.id===d.id&&survival(q)&&dist(q.location,p)<=48)}
let reported=false;
export function tickEcology(world,d,players,now=Date.now()){
 let s;
 try{s=readEcology(world,now)}catch{if(!reported){console.warn('[lanternmap] ecology ledger invalid; paused');reported=true}return}
 const wild=loadedWild(d),observed=ECO_SLOTS.some(q=>makeSeen(d,players,q).length>0);
 let dirty=evolveEcology(s,now,{observed,grazing:wild.filter(x=>x.slot.species==='mete'&&x.slot.zone==='meadow').length});
 // Nothing is spawned or moved outside observed, loaded habitat.
 for(const stale of wild){const r=s.slots[stale.slot.id];if(stale.gen!==r.gen&&isCapturedWild(world,stale.wildId)===true)safeRemove(stale.e)}
 for(const slot of ECO_SLOTS){
  const r=s.slots[slot.id],matches=wild.filter(v=>v.slot.id===slot.id&&v.gen===r.gen),e=matches[0]?.e;
  if(matches.length>1){for(const v of matches)stop(v.e);continue}
  if(!makeSeen(d,players,slot).length){if(e&&lastObserved.has(slot.id))stop(e);lastObserved.delete(slot.id);continue}
  lastObserved.add(slot.id);
  const capture=isCapturedWild(world,tag(slot,r));if(capture===null)continue;
  if(capture&&r.state!=='cooldown'){if(e)safeRemove(e);if(r.state==='alive'||r.state==='pending'){r.state='alive';retireSlot(s,slot.id,now,slot.species);dirty=true}continue}
  if(capture&&e){safeRemove(e);continue}
  if(r.state==='pending'&&e){r.state='alive';dirty=true;continue}
  if(r.state==='pending'&&!e)continue; // state uncertainty does not mint duplicates
  if(r.state==='alive'&&!e)continue; // may be unloaded, never treat as a death
  if(canRegrow(s,slot,now)&&!e){
   if(!ecologyClear(d,slot,slot)||d.getEntities({location:slot,maxDistance:1.6}).length)continue;
   if(r.state==='cooldown')r.gen++;
   r.state='pending';r.next=0;save(world,s);dirty=false;
   let spawned=null;try{spawned=d.spawnEntity(speciesType[slot.species],{x:slot.x,y:slot.y,z:slot.z});spawned.addTag(tag(slot,r));if(wildTag(spawned)!==tag(slot,r))throw Error('tag unconfirmed');r.state='alive';save(world,s)}catch{if(spawned&&!wildTag(spawned))safeRemove(spawned);console.warn('[lanternmap] ecology spawn uncertain; slot paused')}
   continue;
  }
  if(!e||r.state!=='alive')continue;
  const others=wild.filter(v=>v.e.id!==e.id).map(v=>({species:v.slot.species,zone:v.slot.zone,pos:v.e.location,e:v.e}));
  const ps=makeSeen(d,players,e.location).map(p=>({pos:p.location,e:p})).filter(p=>canSee(d,e.location,p.pos));
  const decision=chooseWildIntent(slot,e.location,others,s.hunger,now,ps);
  try{if(e.getProperty('lanternmap:alert')!==decision.alert)e.setProperty('lanternmap:alert',decision.alert)}catch{}
  if(decision.target&&dist(e.location,decision.target.pos)<1.55&&canSee(d,e.location,decision.target.pos)){
   stop(e);
   if((attackAt.get(e.id)||0)<=now){
    attackAt.set(e.id,now+2500);
    try{decision.target.e.applyDamage(decision.kind==='hunt'?3:2,{cause:'entityAttack',damagingEntity:e})}catch{}
   }
  }else moveWild(d,e,slot,decision);
 }
 if(dirty)save(world,s);
}
export function retireCaptured(world,e,now=Date.now()){
 const ident=ecoIdentity(e);if(!ident)return false;
 if(isCapturedWild(world,ident.wildId)!==true)return false;
 try{const s=readEcology(world,now),r=s.slots[ident.slot.id];if(r.gen!==ident.gen)return false;if(r.state==='alive'){retireSlot(s,ident.slot.id,now,ident.slot.species);save(world,s)}safeRemove(e);return true}catch{return false}
}
export function onEcologyDeath(world,ev,ownerForCompanion=()=>null,now=Date.now(),companionParticipated=()=>false){
 const dead=ev.deadEntity,ident=ecoIdentity(dead);if(!ident)return;
 try{
  const s=readEcology(world,now),slot=ident.slot,r=s.slots[slot.id];if(r.state!=='alive'||r.gen!==ident.gen)return;
  const damager=ev.damageSource?.damagingEntity;
  if(slot.species==='mete'&&damager?.typeId===speciesType.rekkyu&&ecoIdentity(damager))s.hunger=Math.max(0,s.hunger-35);
  const owner=damager?.typeId==='minecraft:player'?damager:ownerForCompanion(damager);
  if(owner&&survival(owner)){
   if(slot.species==='rekkyu'){
    const result=captureSummon(world,owner,{species:'rekkyu',kind:'boss',wildId:ident.wildId,evidenceId:'defeat:'+ident.wildId},now);
    if(result.ok)owner.sendMessage('裂穹 Lv1 が召喚獣図鑑に登録された。召喚獣 と入力して確認。');
    else if(result.reason==='storage_uncertain')owner.sendMessage('討伐報酬の記録状態を確認できないため、再付与しない。図鑑を確認してください。')
   }
   const active=getActiveSummon(world,owner,now);
   if(active.ok&&active.creature&&(damager?.typeId!=='minecraft:player'||companionParticipated(owner,active.creature.id,ident.wildId,now))){
    const xp=recordSummonActivity(world,owner,{creatureId:active.creature.id,evidenceId:'battle:'+ident.wildId,kind:'battle'},now);
    if(xp.ok)owner.sendMessage(active.creature.name+' が戦闘経験値を得た '+xp.awarded+' XP')
   }
  }
  retireSlot(s,slot.id,now,slot.species);save(world,s);
 }catch{console.warn('[lanternmap] ecology death outcome uncertain; no auto retry')}
}

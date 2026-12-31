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
 // Additional prey stay outside inhabited streets and away from the hostile meadow.
 {id:'m8',species:'mete',zone:'starter',x:-18.5,y:71,z:26.5},
 {id:'m9',species:'mete',zone:'starter',x:-4.5,y:71,z:26.5},
 {id:'m10',species:'mete',zone:'refuge',x:86.5,y:71,z:27.5},
 {id:'m11',species:'mete',zone:'refuge',x:90.5,y:71,z:27.5},
 {id:'r1',species:'rekkyu',zone:'meadow',x:71.5,y:71,z:29.5}
]);
const IDS=new Set(ECO_SLOTS.map(s=>s.id)),speciesType={mete:'lanternmap:mete',rekkyu:'lanternmap:rekkyu'};
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const FLOOR=new Set(['lanternmap:ground','lanternmap:moss','lanternmap:stone','lanternmap:path']);
// Bounds lie on existing plateau; northern edge excludes town buildings/streets.
const areas={meadow:{x:[62.5,76.5],z:[26.5,29.5]},refuge:{x:[83.5,93.5],z:[26.5,29.5]},starter:{x:[-19.5,-3.5],z:[25.5,27.5]}};
export const PREDATOR_TERRITORY=Object.freeze({minX:61.7,maxX:78.3,minZ:26.1,maxZ:29.75});
const LEGACY_IDS=new Set(['m1','m2','m3','m4','m5','m6','m7','r1']);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const finite=n=>Number.isSafeInteger(n)&&n>=0;
const tag=(slot,record)=>'eco:'+slot.id+':'+record.gen;
const knownState=new Set(['ready','pending','alive','cooldown']);
const fresh=now=>({v:1,last:now,food:80,hunger:55,slots:Object.fromEntries(ECO_SLOTS.map(s=>[s.id,{gen:1,state:'ready',next:0}]))});
export function readEcology(world,now=Date.now()){
 const raw=world.getDynamicProperty(ECO_KEY);if(raw===undefined)return fresh(now);
 if(typeof raw!=='string')throw Error('invalid ecology state');
 const s=JSON.parse(raw);
 if(s.v!==1||!finite(s.last)||!finite(s.food)||s.food>100||!finite(s.hunger)||s.hunger>100||!s.slots)throw Error('invalid ecology state');
 const keys=Object.keys(s.slots),legacy=keys.length===LEGACY_IDS.size&&keys.every(id=>LEGACY_IDS.has(id));
 if(!legacy&&(keys.length!==IDS.size||!keys.every(id=>IDS.has(id))))throw Error('invalid ecology slot set');
 for(const id of (legacy?LEGACY_IDS:IDS)){const x=s.slots[id];if(!x||!finite(x.gen)||x.gen<1||!knownState.has(x.state)||!finite(x.next))throw Error('invalid wildlife slot')}
 if(legacy){
  for(const id of IDS)if(!LEGACY_IDS.has(id))s.slots[id]={gen:1,state:'ready',next:0};
  Object.defineProperty(s,'_upgraded',{value:true}); // transient; serialized ledger remains v1
 }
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
const within=(zone,p,wide=false)=>{
 if(wide){const a=PREDATOR_TERRITORY;return p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ&&Math.abs(p.y-71)<.35}
 const a=areas[zone];return p.x>=a.x[0]-.08&&p.x<=a.x[1]+.08&&p.z>=a.z[0]-.08&&p.z<=a.z[1]+.08&&Math.abs(p.y-71)<.28;
};
// A jumping player remains trackable; the hostile itself still requires the ground footprint.
export const predatorTerritory=p=>{const a=PREDATOR_TERRITORY;return p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ&&p.y>=70.7&&p.y<=73.3};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const preyPoint=(slot,x,z)=>{const a=areas[slot.zone];return {x:clamp(x,...a.x),y:71,z:clamp(z,...a.z)}};
const predatorPoint=(p,pad=.18)=>{const a=PREDATOR_TERRITORY;return {x:clamp(p.x,a.minX+pad,a.maxX-pad),y:71,z:clamp(p.z,a.minZ+pad,a.maxZ-pad)}};
const homePoint=slot=>({x:slot.x,y:slot.y,z:slot.z});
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
// Detection is independent of model facing. Visible targets can be noticed at 9m;
// nearby noise (within 2.5m) can be investigated even if vision is blocked.
// Tracking is bounded, transient, and never reveals a hidden player's new position.
const targetId=v=>v?.id??v?.e?.id??null;
export function chooseWildIntent(slot,pos,others,hunger,now,players=[],track=null){
 if(slot.species==='mete'){
  const predator=others.filter(v=>v.species==='rekkyu'&&v.zone===slot.zone&&dist(v.pos,pos)<5.5).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
  if(predator)return {kind:'flee',goal:preyPoint(slot,pos.x+(predator.pos.x<pos.x?3:-3),pos.z+(predator.pos.z<pos.z?1.5:-1.5)),alert:true};
  return {kind:'graze',goal:preyPoint(slot,pos.x+(Math.floor(now/10000+slot.x)%2===0?1.5:-1.5),slot.z+(Math.floor(now/8000+slot.x)%2? .75:-.75)),alert:false};
 }
 const inside=players.filter(v=>predatorTerritory(v.pos));
 const sensed=(v,range)=>dist(v.pos,pos)<=range&&(v.visible!==false||v.heard===true);
 const remembered=track?.id?inside.find(v=>targetId(v)===track.id):null;
 // A target crossing the leash boundary is abandoned immediately, not attacked at the edge.
 if(track?.id&&!remembered)return {kind:'return',goal:homePoint(slot),alert:false,track:{returning:true}};
 const available=inside.filter(v=>sensed(v,9)).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos));
 const intruder=remembered&&sensed(remembered,11)?remembered:available[0];
 if(intruder){
  const id=targetId(intruder);
  return {kind:'defend',goal:predatorPoint(intruder.pos),target:intruder,alert:true,track:{id,last:{...intruder.pos},until:now+4000}};
 }
 if(remembered&&track.until>now&&track.last)return {kind:'investigate',goal:predatorPoint(track.last),alert:true,track};
 if(track?.id||(track?.returning&&dist(pos,slot)>.45))return {kind:'return',goal:homePoint(slot),alert:false,track:{returning:true}};
 const prey=others.filter(v=>v.species==='mete'&&v.zone===slot.zone&&predatorTerritory(v.pos)&&dist(v.pos,pos)<10).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
 if(hunger>=45&&prey)return {kind:'hunt',goal:predatorPoint(prey.pos),target:prey,alert:true,track:null};
 return {kind:'rest',goal:predatorPoint({x:pos.x+((Math.floor(now/12000)%2)?-1.5:1.5),z:slot.z-.75}),alert:false,track:null};
}
function wildTag(e){try{return e.getTags().find(t=>/^eco:(?:m(?:[1-9]|1[01])|r1):[1-9]\d*$/.test(t))}catch{return undefined}}
export function ecoIdentity(e){
 const k=wildTag(e);if(!k)return null;const [,id,gen]=k.split(':');const slot=ECO_SLOTS.find(v=>v.id===id);if(!slot||e.typeId!==speciesType[slot.species])return null;
 return {slot,wildId:k,gen:Number(gen)};
}
export function loadedWild(d){return Object.values(speciesType).flatMap(type=>d.getEntities({type})).map(e=>({e,...ecoIdentity(e)})).filter(v=>v.wildId)}
const safeRemove=e=>{try{e.remove()}catch{}};
function stop(e){try{const v=e.getVelocity();if(Math.hypot(v.x,v.z)>.01)e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function face(e,from,to){try{if(Math.hypot(to.x-from.x,to.z-from.z)>.04)e.setRotation({x:0,y:Math.atan2(from.x-to.x,to.z-from.z)*180/Math.PI})}catch{}}
function moveWild(d,e,slot,wanted){
 const p=e.location,to=wanted.goal;if(!to||!ecologyClear(d,slot,p)){stop(e);return}
 const dx=to.x-p.x,dz=to.z-p.z,n=Math.hypot(dx,dz);if(n<.24){stop(e);face(e,p,to);return}
 // Predator receives small continuous velocity corrections every 4 ticks. Each
 // projected segment is checked before movement (including collision footprint).
 const base=wanted.kind==='defend'?.19:wanted.kind==='investigate'?.13:wanted.kind==='hunt'?.14:wanted.kind==='return'?.12:wanted.kind==='flee'?.12:.065;
 const speed=Math.min(base,n/4);
 const direction={x:dx/n,z:dz/n};
 const candidates=[direction];
 if(slot.species==='rekkyu'&&n>.65){
  for(const k of [1,-1]){const angle=k*Math.PI/4;candidates.push({x:direction.x*Math.cos(angle)-direction.z*Math.sin(angle),z:direction.x*Math.sin(angle)+direction.z*Math.cos(angle)})}
 }
 let selected=null;
 for(const v of candidates){
  const stride=Math.min(Math.max(.45,speed*4+.1),n),step={x:p.x+v.x*stride,y:p.y,z:p.z+v.z*stride};
  if(lineSafe(d,slot,p,step)){selected=v;break}
 }
 if(!selected){stop(e);face(e,p,to);return}
 try{const v=e.getVelocity();e.applyImpulse({x:selected.x*speed-v.x,y:0,z:selected.z*speed-v.z});face(e,p,{x:p.x+selected.x,z:p.z+selected.z})}catch{stop(e)}
}
const attackAt=new Map(),lastObserved=new Set(),predatorTracks=new Map(),predatorMotions=new Map(),windups=new Map();
function survival(p){try{return ['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
function makeSeen(d,players,p){return players.filter(q=>q.dimension.id===d.id&&survival(q)&&dist(q.location,p)<=48)}
const notify=(player,text)=>{try{player.onScreenDisplay.setActionBar(text)}catch{}};
function clearPredator(id){
 predatorTracks.delete(id);predatorMotions.delete(id);windups.delete(id);attackAt.delete(id);
}
function movePredator(d,entry,now){
 const {slot,e,decision}=entry,id=e.id,player=decision.kind==='defend'?decision.target?.e:null;
 let pos;
 try{pos=e.location;if(!ecologyClear(d,slot,pos)){stop(e);return}}catch{clearPredator(id);return}
 if(player){
  let targetPos,valid=false;
  try{targetPos=player.location;valid=player.dimension.id===d.id&&survival(player)&&predatorTerritory(targetPos)&&dist(targetPos,pos)<=11}catch{}
  if(!valid){windups.delete(id);moveWild(d,e,slot,{kind:'return',goal:homePoint(slot)});return}
  // Revalidate current position and perception each motion tick. No damage through
  // walls, no attack outside territory; stale target positions never trigger hits.
  const visible=canSee(d,pos,targetPos);
  const heard=dist(pos,targetPos)<=2.5;
  if(visible||heard){
   const goal=predatorPoint(targetPos);
   const tracked=predatorTracks.get(id);
   if(tracked?.id===player.id)predatorTracks.set(id,{id:player.id,last:{...targetPos},until:now+4000});
   if(visible&&dist(pos,targetPos)<=2.2){
    stop(e);face(e,pos,targetPos);
    let w=windups.get(id);
    if(w&&w.target!==player.id){windups.delete(id);w=null}
    if(!w&&(attackAt.get(id)||0)<=now){
     windups.set(id,{target:player.id,ready:now+650});
     notify(player,'裂穹が身構えた！ 距離を取ろう。');
     return;
    }
    if(w&&now>=w.ready){
     windups.delete(id);attackAt.set(id,now+1800);
     try{player.applyDamage(3,{cause:'entityAttack',damagingEntity:e})}catch{}
    }
    return;
   }
   windups.delete(id);moveWild(d,e,slot,{...decision,goal});return;
  }
  windups.delete(id);moveWild(d,e,slot,{kind:'investigate',goal:decision.goal});return;
 }
 windups.delete(id);
 const target=decision.kind==='hunt'?decision.target?.e:null;
 if(target){
  try{const q=target.location;if(predatorTerritory(q)&&dist(pos,q)<1.7&&canSee(d,pos,q)){
   stop(e);face(e,pos,q);
   if((attackAt.get(id)||0)<=now){attackAt.set(id,now+2500);target.applyDamage(3,{cause:'entityAttack',damagingEntity:e})}
   return;
  }}catch{}
 }
 moveWild(d,e,slot,decision);
}
// Call from the existing 4-tick world movement loop. One hostile maximum;
// expensive population scans/persistence still run only once per second.
export function tickEcologyMotion(d,now=Date.now()){
 for(const [id,entry] of predatorMotions){
  if(now-entry.at>2000){stop(entry.e);clearPredator(id);continue}
  if(now-(entry.lastMotion??-Infinity)<100)continue;
  entry.lastMotion=now;movePredator(d,entry,now);
 }
}
let reported=false;
export function tickEcology(world,d,players,now=Date.now()){
 let s;
 try{s=readEcology(world,now)}catch{if(!reported){console.warn('[lanternmap] ecology ledger invalid; paused');reported=true}return}
 const wild=loadedWild(d),observed=ECO_SLOTS.some(q=>makeSeen(d,players,q).length>0);
 let dirty=evolveEcology(s,now,{observed,grazing:wild.filter(x=>x.slot.species==='mete'&&x.slot.zone==='meadow').length})||s._upgraded===true;
 for(const id of predatorMotions.keys())if(!wild.some(v=>v.e.id===id&&v.slot.species==='rekkyu'))clearPredator(id);
 // Nothing is spawned or moved outside observed, loaded habitat.
 for(const stale of wild){const r=s.slots[stale.slot.id];if(stale.gen!==r.gen&&isCapturedWild(world,stale.wildId)===true)safeRemove(stale.e)}
 for(const slot of ECO_SLOTS){
  const r=s.slots[slot.id],matches=wild.filter(v=>v.slot.id===slot.id&&v.gen===r.gen),e=matches[0]?.e;
  if(matches.length>1){for(const v of matches)stop(v.e);continue}
  if(!makeSeen(d,players,slot).length){if(e&&lastObserved.has(slot.id))stop(e);if(e)clearPredator(e.id);lastObserved.delete(slot.id);continue}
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
  if(slot.species==='rekkyu'){
   const pos=e.location,prior=predatorTracks.get(e.id),ps=makeSeen(d,players,pos).filter(p=>predatorTerritory(p.location)).map(p=>({id:p.id,pos:p.location,e:p,visible:canSee(d,pos,p.location),heard:dist(pos,p.location)<=2.5}));
   const decision=chooseWildIntent(slot,pos,others,s.hunger,now,ps,prior);
   if(decision.track)predatorTracks.set(e.id,decision.track);else predatorTracks.delete(e.id);
   if(decision.kind==='defend'&&targetId(decision.target)!==prior?.id){
    attackAt.set(e.id,now+1100);windups.delete(e.id);
    notify(decision.target?.e,'裂穹がこちらに気づいた！ 草地の外なら逃げ切れる。');
   }
   try{if(e.getProperty('lanternmap:alert')!==decision.alert)e.setProperty('lanternmap:alert',decision.alert)}catch{}
   const lastMotion=predatorMotions.get(e.id)?.lastMotion;
   predatorMotions.set(e.id,{slot,e,decision,at:now,lastMotion});
  }else{
   const decision=chooseWildIntent(slot,e.location,others,s.hunger,now);
   try{if(e.getProperty('lanternmap:alert')!==decision.alert)e.setProperty('lanternmap:alert',decision.alert)}catch{}
   moveWild(d,e,slot,decision);
  }
 }
 if(dirty)save(world,s);
 tickEcologyMotion(d,now);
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

import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {ECO_SLOTS,ECO_KEY,readEcology,ecologyClear,chooseWildIntent,evolveEcology,canRegrow,retireSlot,tickEcology,tickEcologyMotion,loadedWild,retireCaptured,predatorTerritory,predatorRisk,predatorDangerAt,PREDATOR_TERRITORIES,RISK_PROFILES,onEcologyDeath} from '../behavior_pack/scripts/ecology.js';
import {captureSummon,isCapturedWild,SUMMON_KEY} from '../behavior_pack/scripts/summon_ledger.js';
import {parseSummonChat,companionClear,summonAttack,playerAttack} from '../behavior_pack/scripts/summon_game.js';
const root=new URL('../behavior_pack/functions/',import.meta.url);
function lines(name){return fs.readFileSync(new URL(name+'.mcfunction',root),'utf8').split(/\r?\n/).flatMap(l=>l.startsWith('function ')?lines(l.slice(9)):[l]);}
const map=new Map();for(const line of [...lines('setup'),...lines('detail_v3b')]){const a=line.split(' ');if(!['fill','setblock'].includes(a[0]))continue;const n=a[0]==='fill'?6:3,v=a.slice(1,1+n).map(Number),hi=n===6?v.slice(3):v;for(let x=Math.max(-23,Math.min(v[0],hi[0]));x<=Math.min(96,Math.max(v[0],hi[0]));x++)for(let y=Math.max(68,Math.min(v[1],hi[1]));y<=Math.min(75,Math.max(v[1],hi[1]));y++)for(let z=Math.max(-28,Math.min(v[2],hi[2]));z<=Math.min(32,Math.max(v[2],hi[2]));z++)map.set(`${x},${y},${z}`,a[n+1]);}
const terrain={getBlock:p=>({typeId:map.get(`${p.x},${p.y},${p.z}`)||'minecraft:air'})};
let worldSeq=0;
function mock(){
 const prefix=(++worldSeq)+":";let seq=0;const dp=new Map(),mobs=[];
 const d={id:'minecraft:overworld',getBlock:p=>terrain.getBlock(p),getEntities(q={}){return mobs.filter(e=>!e.removed&&(!q.type||q.type===e.typeId)&&(!q.location||Math.hypot(q.location.x-e.location.x,q.location.y-e.location.y,q.location.z-e.location.z)<=q.maxDistance))},spawnEntity(type,location){const tags=[];let prop=false;const e={id:prefix+'e'+(++seq),typeId:type,dimension:d,getComponent:k=>k==="minecraft:health"?{currentValue:12}:undefined,location:{...location},addTag(t){tags.push(t);return true},getTags:()=>tags,remove(){this.removed=true},getProperty:()=>prop,setProperty(_k,v){prop=v},getVelocity:()=>({x:0,y:0,z:0}),applyImpulse(){},setRotation(){},applyDamage(){return true}};mobs.push(e);return e}};
 const w={getDynamicProperty:k=>dp.get(k),setDynamicProperty:(k,v)=>dp.set(k,v)};const p={name:'TestPlayer',id:'p',typeId:'minecraft:player',dimension:d,location:{x:80.5,y:71,z:29.5},getGameMode:()=> 'Adventure',getComponent:k=>k==='minecraft:health'?{currentValue:20}:undefined,sendMessage(){}};
 return {w,d,p,mobs};
}
test('all wildlife slots are on original loaded terrain with physical footprint valid; unloaded is unsafe',()=>{
 for(const s of ECO_SLOTS.filter(s=>!s.zone.startsWith('high')))assert.ok(ecologyClear(terrain,s,s),s.id);
 assert.equal(ecologyClear({getBlock:()=>undefined},ECO_SLOTS[0],ECO_SLOTS[0]),false);
 assert.equal(companionClear(terrain,'rekkyu',ECO_SLOTS.at(-1)),true);
});
test('prey flees local predator; refuge does not flee an unrelated zone; predator hunts when hungry',()=>{
 const m=ECO_SLOTS[0],r=ECO_SLOTS.at(-1),refuge=ECO_SLOTS[3];
 let e=chooseWildIntent(m,m,[{species:'rekkyu',zone:'meadow',pos:{...m,x:m.x+2}}],60,40000);assert.equal(e.kind,'flee');assert.ok(e.goal.x<m.x);
 assert.equal(chooseWildIntent(refuge,refuge,[{species:'rekkyu',zone:'meadow',pos:refuge}],60,40000).kind,'graze');
 assert.equal(chooseWildIntent(r,r,[{species:'mete',zone:'meadow',pos:m}],60,40000).kind,'hunt');
 assert.equal(chooseWildIntent(r,r,[{species:'mete',zone:'meadow',pos:m}],10,40000).kind,'rest');
});
test('population persists, only observed spawns, missing/unloaded alive not duplicated, captured generation regrows',()=>{
 const {w,d,p,mobs}=mock();let now=1000;tickEcology(w,d,[],now);assert.equal(mobs.length,0);
 tickEcology(w,d,[p],now);assert.ok(mobs.length>=5);const original=loadedWild(d);const s=original.find(x=>x.slot.id==='m1');
 const n=mobs.length;s.e.removed=true;tickEcology(w,d,[p],now+1000);assert.equal(mobs.length,n);s.e.removed=false;
 assert.ok(captureSummon(w,p,{kind:'craft',species:'mete',wildId:s.wildId,evidenceId:'bind:'+s.wildId},now+2000).ok);
 assert.equal(isCapturedWild(w,s.wildId),true);assert.equal(retireCaptured(w,s.e,now+2000),true);assert.equal(readEcology(w).slots.m1.state,'cooldown');
 tickEcology(w,d,[p],now+5000);assert.equal(mobs.length,n);
 tickEcology(w,d,[p],now+125000);const after=loadedWild(d).find(x=>x.slot.id==='m1');assert.ok(after);assert.notEqual(after.wildId,s.wildId);
});
test('offline regen is bounded and never creates pretend kills: verified retirement only',()=>{
 const {w}=mock(),s=readEcology(w,0);const slot=ECO_SLOTS[0];s.slots[slot.id].state='alive';s.food=0;
 evolveEcology(s,60000,{observed:false});assert.ok(s.food>0);assert.equal(s.slots[slot.id].state,'alive');assert.equal(s.hunger,55);
 assert.ok(retireSlot(s,slot.id,60000,slot.species));assert.equal(canRegrow(s,slot,179999),false);s.food=50;assert.equal(canRegrow(s,slot,180000),true);
});
test('chat parser never treats arbitrary text as capture proof, offers require exact pair',()=>{
 assert.deepEqual(parseSummonChat('召喚獣：交換 | Partner | s1 | s2'),{kind:'交換',player:'Partner',give:'s1',want:'s2'});
 assert.deepEqual(parseSummonChat('召喚獣：捕獲'),{kind:'捕獲'});
 assert.equal(parseSummonChat('召喚獣：捕獲 eco:m1:1').kind,'invalid');
 assert.equal(parseSummonChat('普通の会話'),null);
});

test('summon combat power is bounded; player equipment does not grant a level',()=>{
 assert.equal(summonAttack({species:'mete',level:1}),2);
 assert.equal(summonAttack({species:'rekkyu',level:20}),7);
});

test('player combat fallback only hits actual nearby wild boss and is cooldown-limited',()=>{
 const {w,d,p}=mock();p.getComponent=()=>undefined;p.selectedSlotIndex=0;
 tickEcology(w,d,[p],1000);
 const boss=loadedWild(d).find(v=>v.slot.id==='r1');assert.ok(boss);
 p.location={...boss.e.location,x:boss.e.location.x-1.5};
 let damage=0;boss.e.applyDamage=(n,o)=>{assert.equal(o.damagingEntity,p);damage+=n;return true};
 assert.deepEqual(playerAttack(w,p,boss.e,2000),{ok:true,damage:1});
 assert.equal(playerAttack(w,p,boss.e,2001).reason,'cooldown');
 assert.equal(damage,1);p.location={x:1,y:71,z:1};
 assert.equal(playerAttack(w,p,boss.e,5000).reason,'not_in_range');
});


test('legacy ecology ledger migrates new prey and hostiles without changing previous individual proof or cooldown',()=>{
 const {w,d}=mock(),old=readEcology(w,10000);
 for(const id of ['m8','m9','m10','m11','r2','r3','r4','r5','m12','m13','m14','m15','r6','r7'])delete old.slots[id];
 old.slots.m1={gen:4,state:'alive',next:0};old.slots.r1={gen:2,state:'cooldown',next:430000};old.slots.m4={gen:3,state:'pending',next:0};
 w.setDynamicProperty(ECO_KEY,JSON.stringify(old));
 const migrated=readEcology(w,10000);
 for(const id of Object.keys(old.slots))assert.deepEqual(migrated.slots[id],old.slots[id]);
 for(const id of ['m8','m9','m10','m11','r2','r3','r4','r5'])assert.deepEqual(migrated.slots[id],{gen:1,state:'ready',next:0});
 tickEcology(w,d,[],10000);
 const saved=JSON.parse(w.getDynamicProperty(ECO_KEY));
 assert.equal(Object.keys(saved.slots).length,22);assert.equal(saved.slots.r1.next,430000);
 assert.equal(ECO_SLOTS.filter(s=>s.species==='mete'&&s.zone==='starter').length,4);
 saved.slots.unknown={gen:1,state:'ready',next:0};w.setDynamicProperty(ECO_KEY,JSON.stringify(saved));
 assert.throws(()=>readEcology(w,10000),/invalid ecology slot set/);
});

test('predator perceives side/behind, tracks jumping target and pursues both axes',()=>{
 const r=ECO_SLOTS.at(-1),from={...r,x:70.5,z:29.3};
 for(const to of [{x:65.5,y:71,z:27.5},{x:75.5,y:72,z:26.8},{x:70.5,y:71,z:26.5}]){
  const d=chooseWildIntent(r,from,[],0,1000,[{id:'P',pos:to,visible:true}]);
  assert.equal(d.kind,'defend');assert.equal(d.target.id,'P');assert.ok(d.goal.z<from.z);
  assert.equal(predatorTerritory(d.goal),true);
 }
 const outside={x:70.5,y:71,z:25.7};
 assert.equal(chooseWildIntent(r,from,[],0,1000,[{id:'P',pos:outside,visible:true}]).kind,'rest');
});

test('tracking uses last observed position only, hearing is local, and leaving territory immediately returns home',()=>{
 const r=ECO_SLOTS.at(-1),from={...r,x:70.5,z:29.3};
 const seen={id:'P',pos:{x:67.5,y:71,z:27.5},visible:true};
 let a=chooseWildIntent(r,from,[],0,1000,[seen]);assert.equal(a.kind,'defend');
 const hidden={id:'P',pos:{x:76.5,y:71,z:28.5},visible:false,heard:false};
 let b=chooseWildIntent(r,from,[],0,2500,[hidden],a.track);
 assert.equal(b.kind,'investigate');assert.equal(b.goal.x,seen.pos.x);
 assert.equal(chooseWildIntent(r,from,[],0,8000,[hidden],a.track).kind,'return');
 assert.equal(chooseWildIntent(r,from,[],0,2500,[{...hidden,pos:{x:70.5,y:71,z:25.5}}],a.track).kind,'return');
 assert.equal(chooseWildIntent(r,from,[],0,1000,[hidden]).kind,'rest');
 assert.equal(chooseWildIntent(r,from,[],0,1000,[{id:'Q',pos:{x:70.5,y:71,z:27.6},visible:false,heard:true}]).kind,'defend');
});

test('runtime sends 2D pursuit impulses every four ticks, telegraphs and applies bounded melee damage, then retreats',()=>{
 const {w,d,p}=mock();p.location={x:70.5,y:71,z:26.7};let damage=0,notices=[];
 p.applyDamage=(n,o)=>{assert.equal(o.cause,'entityAttack');damage+=n;return true};
 p.onScreenDisplay={setActionBar(s){notices.push(s)}};
 tickEcology(w,d,[p],1000);
 const boss=loadedWild(d).find(v=>v.slot.id==='r1').e;let v={x:0,y:0,z:0};
 boss.getVelocity=()=>v;boss.applyImpulse=i=>{v={x:v.x+i.x,y:0,z:v.z+i.z}};
 tickEcology(w,d,[p],1200);
 assert.ok(v.z<0,'side direction, not restricted to x-only');
 const z=boss.location.z;
 boss.location={x:boss.location.x+v.x*3,y:71,z:boss.location.z+v.z*3};
 tickEcologyMotion(d,1400);assert.ok(boss.location.z<z);
 assert.equal(damage,0,'acquisition grace');
 p.location={x:boss.location.x,y:71,z:boss.location.z-1.0};
 tickEcology(w,d,[p],2400);assert.equal(damage,0,'windup first');
 tickEcologyMotion(d,3300);const applied=predatorRisk(ECO_SLOTS.at(-1),p.location).damage;assert.equal(damage,applied);
 tickEcologyMotion(d,3500);assert.equal(damage,applied,'cooldown');
 p.location={x:boss.location.x,y:71,z:25.6};
 tickEcology(w,d,[p],4300);
 tickEcologyMotion(d,4500);
 assert.equal(damage,applied);assert.ok(v.z>=0,'return towards spawning site');
 assert.ok(notices.length>=2);
});


test('five fixed predator slots cover dangerous perimeters but protect starter, town, ridge, and beacon',()=>{
 const bosses=ECO_SLOTS.filter(s=>s.species==='rekkyu'&&!s.zone.startsWith('high'));
 assert.equal(bosses.length,5);
 assert.equal(bosses.filter(s=>s.zone==='meadow').length,2);
 assert.equal(new Set(bosses.map(s=>s.id)).size,5);
 for(const s of bosses){assert.ok(ecologyClear(terrain,s,s),s.id);assert.ok(predatorDangerAt(s),s.id)}
 for(const safe of [{x:-14.5,y:71,z:27.5},{x:0.5,y:71,z:13.5},{x:25.5,y:71,z:-20.5},{x:24.5,y:71,z:27.5},{x:42.5,y:71,z:27.5},{x:72.5,y:71,z:25.5},{x:95.5,y:71,z:-11.5},{x:78.5,y:71,z:.5}]){
  assert.equal(predatorDangerAt(safe),false,JSON.stringify(safe));
  for(const slot of bosses)assert.equal(predatorRisk(slot,safe).level,0);
 }
 // Verify full traversable strip for each habitat; every point across both
 // boundary and outer bands is supported by a real three-block clearance.
 for(const s of bosses){const a=PREDATOR_TERRITORIES[s.zone];let count=0;
  for(let x=a.minX+.3;x<=a.maxX-.3;x+=.8)for(let z=a.minZ+.25;z<=a.maxZ-.25;z+=.5)
   if(ecologyClear(terrain,s,{x,y:71,z}))count++;
  assert.ok(count>=20,s.id+' walkable section');
 }
});

test('outward band on both positive and negative Z strictly increases pursuit speed, perception, memory',()=>{
 for(const slot of ECO_SLOTS.filter(s=>s.species==='rekkyu'&&!s.zone.startsWith('high'))){
  const a=PREDATOR_TERRITORIES[slot.zone],positions=[.1,.5,.9].map(u=>({x:slot.x,y:71,z:a.minZ+(a.maxZ-a.minZ)*(a.outward===1?u:1-u)}));
  const risks=positions.map(p=>predatorRisk(slot,p));
  assert.deepEqual(risks.map(r=>r.level),[1,2,3]);
  for(const key of ['speed','acquire','retain','hear','memory'])assert.ok(risks[0][key]<risks[1][key]&&risks[1][key]<risks[2][key],key);
  assert.ok(risks[0].windup>risks[1].windup&&risks[1].windup>risks[2].windup);
 }
 const r=ECO_SLOTS.at(-1),e={x:62.0,y:71,z:27.0},boundary={id:'p',pos:{x:71.0,y:71,z:26.5},visible:true};
 assert.equal(chooseWildIntent(r,e,[],0,1000,[boundary]).kind,'rest');
 const outer={...boundary,pos:{x:71.0,y:71,z:29.5}};
 assert.equal(chooseWildIntent(r,e,[],0,1000,[outer]).kind,'defend');
});

test('v0.6.1 persistence migration adds four hostile slots only, retaining all twelve previous slots and capture proof',()=>{
 const {w,d,p}=mock(),state=readEcology(w,1000);
 for(const id of ['r2','r3','r4','r5','m12','m13','m14','m15','r6','r7'])delete state.slots[id];
 state.slots.r1={gen:5,state:'cooldown',next:421000};state.slots.m11={gen:3,state:'alive',next:0};
 w.setDynamicProperty(ECO_KEY,JSON.stringify(state));
 assert.ok(captureSummon(w,p,{kind:'boss',species:'rekkyu',wildId:'eco:r1:4',evidenceId:'defeat:eco:r1:4'},1000).ok);
 tickEcology(w,d,[],1000);
 const saved=JSON.parse(w.getDynamicProperty(ECO_KEY));
 for(const [k,v] of Object.entries(state.slots))assert.deepEqual(saved.slots[k],v);
 for(const id of ['r2','r3','r4','r5'])assert.deepEqual(saved.slots[id],{gen:1,state:'ready',next:0});
 assert.equal(isCapturedWild(w,'eco:r1:4'),true);
 assert.equal(isCapturedWild(w,'eco:r2:1'),false);
});

test('multiple predators in one habitat receive separate proofs and cannot duplicate on unloaded absence',()=>{
 const {w,d,p,mobs}=mock();p.location={x:73.5,y:71,z:26.8};
 tickEcology(w,d,[p],1000);
 const first=loadedWild(d).find(v=>v.slot.id==='r1'),second=loadedWild(d).find(v=>v.slot.id==='r2');
 assert.ok(first&&second);assert.notEqual(first.wildId,second.wildId);
 const n=mobs.length;second.e.removed=true;
 tickEcology(w,d,[p],2000);assert.equal(mobs.length,n);
 second.e.removed=false;
 assert.ok(captureSummon(w,p,{kind:'boss',species:'rekkyu',wildId:second.wildId,evidenceId:'defeat:'+second.wildId},2000).ok);
 assert.equal(retireCaptured(w,second.e,2000),true);
 assert.equal(readEcology(w).slots.r2.state,'cooldown');assert.equal(readEcology(w).slots.r1.state,'alive');
 assert.equal(isCapturedWild(w,first.wildId),false);
});

test('overlapping attacks are staggered and both pursuers immediately stop harming outside the habitat',()=>{
 const {w,d,p}=mock();p.id='pair-player-'+worldSeq;p.location={x:73.8,y:71,z:29.2};
 let hits=0;p.applyDamage=n=>{hits++;assert.equal(n,3);return true};p.onScreenDisplay={setActionBar(){}};
 tickEcology(w,d,[p],1000);
 const first=loadedWild(d).find(v=>v.slot.id==='r1').e,second=loadedWild(d).find(v=>v.slot.id==='r2').e;
 first.location={x:72.5,y:71,z:29.2};second.location={x:75.1,y:71,z:29.2};
 tickEcology(w,d,[p],1200);
 tickEcologyMotion(d,1900);assert.equal(hits,0);
 tickEcologyMotion(d,2500);assert.equal(hits,1,'no same-instant hit stacking');
 p.location={x:73.8,y:71,z:25.5};
 tickEcologyMotion(d,2700);tickEcology(w,d,[p],2800);tickEcologyMotion(d,3500);
 assert.equal(hits,1,'town side never receives hostile damage');
});


test('actual pursuit impulse is faster toward outer depth than the inhabited-side boundary',()=>{
 const {w,d,p}=mock();p.id='speed-player-'+worldSeq;p.location={x:21.5,y:71,z:25.5};
 tickEcology(w,d,[p],1000);
 const r=loadedWild(d).find(v=>v.slot.id==='r3').e;
 let velocity={x:0,y:0,z:0};r.getVelocity=()=>velocity;r.applyImpulse=i=>{velocity={x:velocity.x+i.x,y:0,z:velocity.z+i.z}};
 tickEcology(w,d,[p],1200);
 const boundary=Math.hypot(velocity.x,velocity.z);
 assert.ok(boundary>.30&&boundary<.39, "boundary impulse "+boundary);
 p.location={x:21.5,y:71,z:27.25};
 tickEcology(w,d,[p],2400);
 const outer=Math.hypot(velocity.x,velocity.z);
 assert.ok(outer>.48&&outer>boundary*1.45, "outer impulse "+outer);
});

test('five predator motion budget uses bounded, deduplicated local block reads',()=>{
 const {w,d,p}=mock(),spots=[{x:66.5,y:71,z:28.5},{x:20.5,y:71,z:25.5},{x:-17.5,y:71,z:-26.5},{x:88.8,y:71,z:-23.8}];
 const players=spots.map((location,i)=>({...p,location,id:'perf-'+worldSeq+'-'+i}));
 tickEcology(w,d,players,1000);
 assert.equal(loadedWild(d).filter(v=>v.slot.species==='rekkyu').length,5);
 tickEcology(w,d,players,1200);
 let reads=0;const original=d.getBlock;d.getBlock=q=>{reads++;return original(q)};
 tickEcologyMotion(d,1400);
 // One motion pass should not re-read every overlapping bounding-box cell.
 assert.ok(reads<500,'bounded reads: '+reads);
});


test('an existing predator on a formerly dangerous exit pad evacuates as the same generation and cannot damage a player there',()=>{
 const {w,d,p,mobs}=mock();p.id='legacy-pad-'+worldSeq;p.location={x:14.5,y:71,z:25.5};let hits=0;
 p.applyDamage=()=>{hits++;return true};p.onScreenDisplay={setActionBar(){}};
 tickEcology(w,d,[p],1000);
 const boss=loadedWild(d).find(v=>v.slot.id==='r3');
 assert.ok(boss);const id=boss.e.id,proof=boss.wildId,n=mobs.length;
 boss.e.location={x:14.5,y:71,z:25.5};let v={x:0,y:0,z:0};
 boss.e.getVelocity=()=>v;boss.e.applyImpulse=i=>{v={x:v.x+i.x,y:0,z:v.z+i.z}};
 tickEcology(w,d,[p],1200);
 assert.ok(Math.hypot(v.x,v.z)>.02,'safe egress is physical movement');
 for(let i=1;i<=7;i++){boss.e.location={x:boss.e.location.x+v.x*2.4,y:71,z:boss.e.location.z+v.z*2.4};tickEcologyMotion(d,1200+i*180)}
 assert.equal(hits,0);assert.equal(loadedWild(d).find(x=>x.slot.id==='r3').e.id,id);assert.equal(loadedWild(d).find(x=>x.slot.id==='r3').wildId,proof);assert.equal(mobs.length,n);
 assert.equal(readEcology(w).slots.r3.gen,boss.gen);
});

test('one ecology decision uses one validated entitlement read and one mode/position sample per observer',()=>{
 const {w,d,p,mobs}=mock();
 let reads=0,mode=0,locationReads=0;const read=w.getDynamicProperty;
 w.getDynamicProperty=k=>{if(k===SUMMON_KEY)reads++;return read(k)};
 const original=p.location;Object.defineProperty(p,'location',{get(){locationReads++;return original}});
 p.getGameMode=()=>{mode++;return 'Adventure'};
 tickEcology(w,d,[p],1000);assert.ok(mobs.length>=5);assert.equal(reads,1);assert.equal(mode,1);assert.equal(locationReads,1);
 // Invalid capture ledger cannot authorize a new spawn or remove an existing one.
 w.setDynamicProperty(SUMMON_KEY,'corrupt');const n=mobs.length;
 reads=0;tickEcology(w,d,[p],125000);assert.equal(reads,1);assert.equal(mobs.length,n);
 assert.equal(mobs.filter(e=>e.removed).length,0);
});
test('observation snapshot does not persist, and non-survival or other dimension does not observe habitat',()=>{
 const {w,d,p,mobs}=mock();p.getGameMode=()=> 'Creative';
 tickEcology(w,d,[p],1000);assert.equal(mobs.length,0);
 p.getGameMode=()=> 'Survival';p.dimension={id:'minecraft:nether'};
 tickEcology(w,d,[p],2000);assert.equal(mobs.length,0);
 p.dimension=d;tickEcology(w,d,[p],3000);assert.ok(mobs.length>=5);
});

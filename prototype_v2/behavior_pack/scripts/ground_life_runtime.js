import {springViewCandidate,springViewClear,hareFootprint,hareSweep,hareRecoveryCandidates,hareVelocity} from './spring_life_rules.js';
import {world,system} from '@minecraft/server';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,spawnDecision,prepareSpawn,retired} from './east_rules.js';
import {allowed,center,coord,distance} from './northwood_life_rules.js';
import {bodyClear,clearLine,nextMotion,stopMotion,typeAt,faceToward} from './navigation.js';
import {living} from './combat_targets.js';
import {sendReadable} from './display_ja.js';
export function createGroundLife(P,{prefix,tagPrefix,bounds,regionName,logName}){
const N='lanternmap:',KEY=N+prefix+'.life.slot.v1.',OBS=N+prefix+'.life.observed.v1.',d=()=>world.getDimension('overworld'),ready=()=>groundTileReady(P.id);
const TYPES={fish:N+'spring_dart',hare:N+'moss_hare'},labels={fish:'イズミヒレ',hare:'コモリウサ'};
const slots=new Map(P.slots.map(s=>[s.id,s])),areas=new Map(Object.entries(P.areas).map(([k,a])=>[k,new Map(a.cells.map(([x,y,z])=>[x+','+z,y]))]));
const active=new Map(),motion=new Map(),health=new Map(),stats={spawns:0,moved:0,fishMoves:0,hareMoves:0,flees:0,rested:0,observations:0,recoveries:0,recoveryMoves:0,outside:0,scanMaxMs:0,motionMaxMs:0,over40:0};let cursor=0;
const tag=(s,r)=>tagPrefix+':'+s.id+':'+r.gen;
const read=s=>slotRecord(world.getDynamicProperty(KEY+s.id));
function save(s,r){try{const raw=JSON.stringify(r);world.setDynamicProperty(KEY+s.id,raw);return world.getDynamicProperty(KEY+s.id)===raw}catch{return false}}
function mark(s,v){if(health.get(s.id)!==v){health.set(s.id,v);if(!['ready','inactive'].includes(v))console.log('[lanternmap] '+logName+' life '+s.id+' '+v)}}
const matches=(e,s,r)=>{try{return e.typeId===TYPES[s.kind]&&e.hasTag(tag(s,r))}catch{return false}};
const water=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
const area=s=>areas.get(s.habitat);
function clear(dim,s,p){return s.kind==='fish'?allowed(area(s),p,.45)&&water(typeAt(dim,p))&&typeAt(dim,{...p,y:p.y+1})==='minecraft:air':hareFootprint(area(s),p)&&bodyClear(dim,p,.26)}
function players(){return world.getAllPlayers().filter(p=>{try{return p.dimension.id===d().id&&groundMode(p)&&p.location.x>=bounds[0]&&p.location.x<bounds[2]&&p.location.z>=bounds[1]&&p.location.z<bounds[3]&&p.location.y>=-64&&p.location.y<-12&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}})}
const near=(p,s)=>distance(p.location,center(s.spawn))<28;
const who=p=>p.name.normalize('NFC').toLowerCase();
function obsKey(p,kind){return OBS+kind+'.'+encodeURIComponent(who(p))}
function observe(p){try{
 const head=p.getHeadLocation(),view=p.getViewDirection(),dim=p.dimension;
 // Water can truncate the native entity ray before a fish. Independently read every actual
 // intervening block and constrain the actual view ray to the real entity's small body.
 const choices=[];
 for(const [id,e] of active){const slot=slots.get(id);if(!matches(e,slot,read(slot))||!living(e)||!allowed(area(slot),e.location,.8))continue;
  const target={...e.location,y:e.location.y+(slot.kind==='fish'?.15:.33)},range=springViewCandidate(head,view,target,8,slot.kind==='fish'?.60:.55);
  if(range===null||!springViewClear(head,target,q=>typeAt(dim,q),slot.kind==='fish'))continue;
  choices.push({slot,e,range})
 }
 choices.sort((a,b)=>a.range-b.range);const found=choices[0];if(!found)return;
 const {slot}=found,key=obsKey(p,slot.kind);if(world.getDynamicProperty(key)!==undefined)return;
 world.setDynamicProperty(key,who(p));if(world.getDynamicProperty(key)===who(p)){stats.observations++;sendReadable(p,'図鑑：'+labels[slot.kind]+'。'+(slot.kind==='fish'?'泉の浅い水を泳ぐ観察用の魚。':'森の草むらで暮らす、警戒心の強い観察用の生き物。'))}
}catch{}}
function summary(p){try{return ['fish','hare'].filter(k=>world.getDynamicProperty(obsKey(p,k))===who(p)).map(k=>'\n'+labels[k]+'：'+regionName+'の'+(k==='fish'?'観察用の魚。近づくと逃げる。':'観察用の小動物。昼に歩き、夜は休む。')).join('')}catch{return ''}}
function setWarn(e,v){try{if(e.getProperty(N+'warning')!==v)e.setProperty(N+'warning',v)}catch{}}
function brake(e){const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}
function stop(s,e){try{if(living(e)){if(s.kind==='fish')brake(e);else stopMotion(e);setWarn(e,false)}}catch{}}
system.runInterval(()=>{
 if(!ready())return;
 const start=Date.now(),dim=d(),ps=players(),day=world.getTimeOfDay()<12000,cached=new Map();
 for(const kind of ['fish','hare']){const es=new Map();for(const p of ps)for(const e of dim.getEntities({type:TYPES[kind],location:p.location,maxDistance:50}))es.set(e.id,e);cached.set(kind,[...es.values()])}
 for(const s of P.slots)try{
  if(!ps.some(p=>near(p,s))){stop(s,active.get(s.id));active.delete(s.id);motion.delete(s.id);mark(s,'inactive');continue}
  const r=read(s);if(!r){active.delete(s.id);mark(s,'record corrupt');continue}
  const es=cached.get(s.kind).filter(e=>{const tags=e.getTags().filter(t=>t.startsWith(tagPrefix+':'));return tags.some(t=>t.startsWith(tagPrefix+':'+s.id+':'))||!tags.length&&allowed(area(s),e.location,.8)});
  const own=es.filter(e=>matches(e,s,r));if(es.length!==own.length||own.length>1){active.delete(s.id);mark(s,'identity conflict');continue}
  const op=spawnDecision(r,own.length,Date.now(),ps.some(p=>distance(p.location,center(s.spawn))<24));
  if(op==='conflict'){active.delete(s.id);mark(s,'identity conflict');continue}
  if(op==='confirm'&&!save(s,{...r,phase:'alive'})){mark(s,'pending');continue}
  if(own.length===1){active.set(s.id,own[0]);if(!health.has(s.id)||health.get(s.id)==='inactive')mark(s,'ready');continue}
  active.delete(s.id);motion.delete(s.id);
  if(op==='unobserved'){mark(s,'unresolved');continue}
  const q=center(s.spawn);if(s.kind==='fish')q.y+=.12;
  if(op!=='spawn'||s.kind==='hare'&&!day||!clear(dim,s,q)||ps.some(p=>distance(p.location,q)<2)||dim.getEntities({location:q,maxDistance:1}).length)continue;
  const pending=prepareSpawn(r);if(!save(s,pending)){mark(s,'reserve failed');continue}
  const e=dim.spawnEntity(TYPES[s.kind],q);e.addTag(tag(s,pending));if(!matches(e,s,pending)||!save(s,{...pending,phase:'alive'})){mark(s,'spawn uncertain');continue}active.set(s.id,e);stats.spawns++;
 }catch{mark(s,'unavailable')}
 for(const p of ps)observe(p);
 const ms=Date.now()-start;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.over40++;
},20);
const OFFSETS=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1],[-2,0],[2,0],[0,-2],[0,2],[-2,-1],[2,1],[-2,1],[2,-1],[-1,-2],[1,2],[-1,2],[1,-2]];
function options(dim,s,p,neighbors,threat,offset){
 const rows=[],x=Math.floor(p.x),z=Math.floor(p.z),a=area(s),started=Date.now();
 // Rotate a bounded candidate slice rather than raycasting every candidate in a tick.
 for(let i=0;i<8&&rows.length<3;i++){if(i&&Date.now()-started>=3)break;const [dx,dz]=OFFSETS[(offset+i)%OFFSETS.length];
  const y=a.get((x+dx)+','+(z+dz));if(y===undefined)continue;
  const q={x:x+dx+.5,y:y+(s.kind==='fish'?.12:0),z:z+dz+.5};
  if(distance(q,p)>2.25||!clear(dim,s,q)||neighbors.some(v=>distance(v,q)<.60)||threat&&distance(q,threat)<distance(p,threat)+.15)continue;
  // All intermediate water/land cells are real, loaded and in the habitat. Hares may climb one safe block.
  if(s.kind==='fish'){const n=Math.ceil(distance(q,p)*4);let ok=true;for(let i=1;i<=n;i++){const f=i/n,k={x:p.x+(q.x-p.x)*f,y:q.y,z:p.z+(q.z-p.z)*f};if(!clear(dim,s,k)){ok=false;break}}if(!ok)continue}
  else if(!hareSweep(a,p,q)||!clearLine(dim,p,q))continue;
  rows.push(q)
 }
 return rows
}
function moveFish(dim,s,e,q){const p=e.location,dx=q.x-p.x,dz=q.z-p.z,n=Math.hypot(dx,dz),speed=Math.min(.065,n/7),v=e.getVelocity(),vx=n>.02?dx/n*speed:0,vz=n>.02?dz/n*speed:0,next={x:p.x+vx*8,y:q.y,z:p.z+vz*8};if(!clear(dim,s,next)){brake(e);return false}e.applyImpulse({x:vx-v.x,y:Math.max(-.06,Math.min(.06,(q.y-p.y)*.12))-v.y,z:vz-v.z});if(n>.02)e.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI});return true}
function moveHare(dim,s,e,goal,recover=false){
 const p=e.location;if(Math.abs(p.y-goal.y)>.3||!bodyClear(dim,goal,.26)||!clearLine(dim,p,goal)||!recover&&!hareSweep(area(s),p,goal)){stop(s,e);return false}
 const v=hareVelocity(p,goal),pred={x:p.x+v.x*8,y:p.y,z:p.z+v.z*8};
 if(!clearLine(dim,p,pred)||!recover&&!hareSweep(area(s),p,pred)){stop(s,e);return false}
 const current=e.getVelocity();e.applyImpulse({x:v.x-current.x,y:0,z:v.z-current.z});faceToward(e,goal);return true
}
function recoverHare(dim,s,e,m){
 const p=e.location;if(Math.abs(e.getVelocity().y)>.07){stop(s,e);return}
 const goal=hareRecoveryCandidates(area(s),p).find(q=>bodyClear(dim,q,.26)&&clearLine(dim,p,q));
 if(!goal){if(m.mode!=='isolated')stats.outside++;m.mode='isolated';stop(s,e);mark(s,'outside habitat blocked');return}
 if(m.mode!=='recover'){stats.outside++;m.mode='recover';m.goal=null}
 if(moveHare(dim,s,e,goal,true)){stats.recoveryMoves++;mark(s,'recovering habitat')}else mark(s,'outside habitat blocked')
}
system.runInterval(()=>{
 if(!active.size)return;const start=Date.now(),dim=d(),ps=players(),now=system.currentTick,day=world.getTimeOfDay()<12000,entries=[...active];
 for(let i=0;i<Math.min(entries.length,6);i++){if(Date.now()-start>7)break;const [id,e]=entries[(cursor+i)%entries.length],s=slots.get(id);try{
  const r=read(s);if(!r||r.phase!=='alive'||!matches(e,s,r)||!living(e)){active.delete(id);continue}
  const p=e.location,neighbors=entries.filter(([k,v])=>k!==id&&slots.get(k).habitat===s.habitat&&living(v)).map(([,v])=>v.location);
  const m=motion.get(id)??{index:0,goal:null,until:0,mode:'idle'};motion.set(id,m);
  if(s.kind==='hare'&&!hareFootprint(area(s),p)){recoverHare(dim,s,e,m);continue}
  if(!allowed(area(s),p,.8)){stop(s,e);mark(s,'outside habitat');continue}
  if(m.mode==='recover'||m.mode==='isolated'){stats.recoveries++;m.mode='idle';m.goal=null;mark(s,'ready')}
  const threat=ps.filter(v=>distance(v.location,p)<(s.kind==='fish'?3.8:5)).sort((a,b)=>distance(a.location,p)-distance(b.location,p))[0]?.location;
  if(s.kind==='hare'&&!day&&!threat){if(m.mode!=='rest')stats.rested++;m.mode='rest';m.goal=null;stop(s,e);continue}
  if(now>=m.until||m.goal&&(distance(p,m.goal)<.25||threat&&distance(m.goal,threat)<distance(p,threat)+.1)){
   const rows=options(dim,s,p,neighbors,threat,m.index);m.goal=rows.length?rows[m.index%rows.length]:null;m.index=(m.index+7)%OFFSETS.length;m.until=now+(m.goal?65:8);
  }
  m.mode=threat?'flee':s.kind==='fish'?'swim':'forage';setWarn(e,!!threat);
  if(!m.goal){stop(s,e);continue}
  const ok=s.kind==='fish'?moveFish(dim,s,e,m.goal):clear(dim,s,m.goal)&&moveHare(dim,s,e,m.goal);
  if(ok){stats.moved++;stats[s.kind==='fish'?'fishMoves':'hareMoves']++;if(threat)stats.flees++;mark(s,'ready')}else{m.goal=null;m.until=now+8;stop(s,e)}
 }catch{mark(s,'motion unavailable')}}
 cursor=(cursor+6)%Math.max(1,entries.length);const ms=Date.now()-start;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++;
},4);
try{world.afterEvents.entityDie.subscribe(ev=>{const e=ev.deadEntity;if(!Object.values(TYPES).includes(e.typeId))return;for(const s of P.slots){const r=read(s);if(r?.phase==='alive'&&matches(e,s,r)){const next=retired(r,Date.now());if(next&&save(s,next)){active.delete(s.id);motion.delete(s.id)}return}}})}catch{}
function status(){return {ready:ready(),stats:{...stats},slots:P.slots.map(s=>({id:s.id,kind:s.kind,state:read(s),health:health.get(s.id)??'unobserved',loc:living(active.get(s.id))?active.get(s.id).location:null,mode:motion.get(s.id)?.mode??null})),active:active.size}}

 return {summary,status};
}

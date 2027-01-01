import {world,system} from '@minecraft/server';
import {EASTWAY_LIFE_PLAN as P} from './eastway_life_plan.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {allowed,center,distance} from './northwood_life_rules.js';
import {ridgeTag,dayActive,ridgeIntent} from './eastway_life_rules.js';
import {bodyClear,clearLine,nextMotion,stopMotion,planWalkSteps,typeAt} from './navigation.js';
import {living} from './combat_targets.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',TYPE=N+'ridge_lizard',K=N+'eastway.life.slot.v1.',DIM=()=>world.getDimension('overworld');
const slots=new Map(P.slots.map(s=>[s.id,s])),areas=new Map(P.slots.map(s=>[s.id,new Map(s.cells.map(([x,y,z])=>[x+','+z,y]))]));
const site=exactSite(P,{key:N+'eastway.life.install.v1',label:'eastway lizard refuges',occupied:d=>world.getAllPlayers().length>0||P.slots.some(s=>d.getEntities({location:center(s.den),maxDistance:3}).length>0),validate:d=>groundTileReady('eastway_05')&&P.slots.every(s=>typeAt(d,center(s.roof))===N+'moss'&&bodyClear(d,center(s.den),.25))});
export const eastwayLifeInstall=()=>groundTileReady('eastway_05')&&site.install();
const KOBS=N+'eastway.life.observed.v1.',who=p=>p.name.normalize('NFC').toLowerCase();
const obsKey=p=>KOBS+encodeURIComponent(who(p));
function observe(p){try{const k=obsKey(p),raw=world.getDynamicProperty(k);if(raw!==undefined)return;
 const e=p.getEntitiesFromViewDirection({maxDistance:8})?.[0]?.entity;if(!e||e.typeId!==TYPE||e.getProperty(N+'sheltered')===true||![...active.values()].some(a=>a.id===e.id))return;
 world.setDynamicProperty(k,who(p));if(world.getDynamicProperty(k)===who(p)){stats.observations++;sendReadable(p,'図鑑：イワセトカゲを見つけた。岩の間に暮らす観察用の生き物。')}
}catch{}}
export function eastwayLifeSummary(p){return world.getDynamicProperty(obsKey(p))===who(p)?'\nイワセトカゲ：東の街道の岩場。昼に活動し、近づくと岩陰へ隠れる。観察専用。':''}
export function eastwayLifePlaceProtected(q,d){return site.ready()&&['overworld','minecraft:overworld'].includes(d?.id)&&P.slots.some(s=>q.x>=480&&q.x<=482&&q.z>=s.den[2]-1&&q.z<=s.den[2]+1&&q.y>=s.den[1]-1&&q.y<=s.roof[1])}
export const eastwayLifeProtected=b=>!!b&&eastwayLifePlaceProtected(b.location,b.dimension);
const read=s=>slotRecord(world.getDynamicProperty(K+s.id)),save=(s,v)=>{const raw=JSON.stringify(v);world.setDynamicProperty(K+s.id,raw);return world.getDynamicProperty(K+s.id)===raw};
const active=new Map(),motion=new Map(),health=new Map(),stats={spawns:0,observations:0,moved:0,retreats:0,sheltered:0,scanMaxMs:0,motionMaxMs:0,over40:0};
const valid=p=>{try{return p.dimension.id===DIM().id&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
const near=(p,s)=>distance(p.location,center(s.spawn))<28;
const match=(e,s,r)=>{try{return e.typeId===TYPE&&e.getTags().includes(ridgeTag(s.id,r))}catch{return false}};
const area=s=>areas.get(s.id),clear=(d,s,q)=>allowed(area(s),q,.65)&&bodyClear(d,q,.23);
function sheltered(e,b){try{if(e.getProperty(N+'sheltered')!==b)e.setProperty(N+'sheltered',b)}catch{}}
function mark(s,v){if(health.get(s.id)!==v){health.set(s.id,v);if(!['ready','inactive'].includes(v))console.log('[lanternmap] eastway life '+s.id+' '+v)}}
function nearbyEntities(d,s){return d.getEntities({type:TYPE,location:center(s.spawn),maxDistance:20}).filter(e=>{try{const tags=e.getTags().filter(t=>t.startsWith('eastwaylife:'));return tags.some(t=>t.startsWith('eastwaylife:'+s.id+':'))||!tags.length&&allowed(area(s),e.location,1)}catch{return false}})}
system.runInterval(()=>{if(!site.ready()||!groundTileReady('eastway_05'))return;const start=Date.now(),d=DIM(),ps=world.getAllPlayers().filter(valid),day=dayActive(world.getTimeOfDay());
 for(const s of P.slots)try{
  if(!ps.some(p=>near(p,s))){const e=active.get(s.id);if(e&&living(e))stopMotion(e);active.delete(s.id);motion.delete(s.id);mark(s,'inactive');continue}
  const r=read(s);if(!r){mark(s,'record corrupt');continue}
  const es=nearbyEntities(d,s),matches=es.filter(e=>match(e,s,r));if(es.some(e=>!match(e,s,r))||matches.length>1){mark(s,'identity conflict');active.delete(s.id);continue}
  const visible=ps.some(p=>distance(p.location,center(s.spawn))<24);
  const op=spawnDecision(r,matches.length,Date.now(),visible);
  if(op==='confirm'&&!save(s,{...r,phase:'alive'})){mark(s,'pending');continue}
  if(matches.length===1){active.set(s.id,matches[0]);mark(s,'ready');continue}
  active.delete(s.id);motion.delete(s.id);if(op==='unobserved'){mark(s,'unresolved');continue}
  const q=center(s.spawn);if(op!=='spawn'||!day||!clear(d,s,q)||ps.some(p=>distance(p.location,q)<2)||d.getEntities({location:q,maxDistance:1}).length)continue;
  const pending=prepareSpawn(r);if(!save(s,pending)){mark(s,'reserve failed');continue}
  const e=d.spawnEntity(TYPE,q);e.addTag(ridgeTag(s.id,pending));if(!match(e,s,pending)||!save(s,{...pending,phase:'alive'})){mark(s,'spawn uncertain');continue}
  active.set(s.id,e);stats.spawns++;mark(s,'ready');
 }catch{mark(s,'unavailable')}
 for(const p of ps)if(P.slots.some(s=>near(p,s)))observe(p);
 const ms=Date.now()-start;stats.scanMaxMs=Math.max(ms,stats.scanMaxMs);if(ms>40)stats.over40++;
},20);
function advance(d,s,e,m,goal,tick){
 const from=e.location;if(distance(from,goal)<.25){stopMotion(e);return true}
 const n=Math.max(1,Math.ceil(distance(from,goal)*4));if(Math.abs(from.y-goal.y)<.2&&clearLine(d,from,goal)&&Array.from({length:n+1},(_,i)=>i/n).every(f=>allowed(area(s),{x:from.x+(goal.x-from.x)*f,y:from.y,z:from.z+(goal.z-from.z)*f},.3))&&nextMotion(e,d,goal).ok){m.goal={...goal};m.job=null;m.path=[];stats.moved++;return true}
 if(!m.goal||distance(m.goal,goal)>.6||m.until<tick){m.goal={...goal};m.path=[];m.until=tick+100;m.job=planWalkSteps(d,from,goal,{maxNodes:100,nodesPerSlice:6,allow:q=>allowed(area(s),q,.65)&&bodyClear(d,q,.23)})}
 if(m.job){const v=m.job.next();if(!v.done){stopMotion(e);return false}m.job=null;m.path=v.value??[]}
 while(m.path.length&&distance(from,m.path[0])<.28)m.path.shift();
 const q=m.path[0];if(!q||!clear(d,s,q)){stopMotion(e);return false}
 if(nextMotion(e,d,q).ok){stats.moved++;return true}stopMotion(e);m.until=0;return false;
}
system.runInterval(()=>{if(!active.size)return;const start=Date.now(),d=DIM(),ps=world.getAllPlayers().filter(valid),tick=system.currentTick,day=dayActive(world.getTimeOfDay());
 for(const [id,e] of active){if(Date.now()-start>7)break;const s=slots.get(id);try{
  const r=read(s);if(r?.phase!=='alive'||!match(e,s,r)||!living(e)){active.delete(id);continue}
  const a=e.location;if(!allowed(area(s),a,1)){const q=s.cells.map(center).filter(q=>distance(q,a)<1.6&&clear(d,s,q)).sort((x,y)=>distance(a,x)-distance(a,y))[0];if(q&&nextMotion(e,d,q).ok){mark(s,'returning');continue}stopMotion(e);mark(s,'outside ridge');continue}
  const m=motion.get(id)??{patrol:0,patrolAt:0,until:0,path:[]};motion.set(id,m);
  if(!m.patrolGoal||distance(a,m.patrolGoal)<.4||tick>=m.patrolAt){const candidates=s.cells.map(center).filter(q=>distance(a,q)>1.8&&distance(a,q)<4.5&&clear(d,s,q));m.patrolGoal=candidates[m.patrol++%Math.max(candidates.length,1)]??null;m.patrolAt=tick+130}
  const player=ps.filter(p=>distance(p.location,a)<4).sort((a,b)=>distance(e.location,a.location)-distance(e.location,b.location))[0];
  const roof=typeAt(d,center(s.roof))===N+'moss'&&clear(d,s,center(s.den));
  const intent=ridgeIntent(s,area(s),a,player?.location??null,day,roof,m.patrolGoal);if(m.mode!==intent.mode){m.mode=intent.mode;if(intent.mode==='sheltered')stats.sheltered++;if(intent.mode==='retreat'||intent.mode==='flee')stats.retreats++}
  sheltered(e,intent.mode==='sheltered');
  if(intent.mode==='sheltered'||intent.mode==='wait'||(intent.mode==='patrol'&&tick%120<35)){stopMotion(e);continue}
  advance(d,s,e,m,intent.goal,tick);
 }catch{mark(s,'motion unavailable')}}
 const ms=Date.now()-start;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++;
},4);
export function eastwayLifeStatus(){return {...site.status(),stats:{...stats},slots:P.slots.map(s=>({id:s.id,state:read(s),health:health.get(s.id)??'unobserved',loc:active.get(s.id)?.location??null,mode:motion.get(s.id)?.mode??null,den:center(s.den),sheltered:active.get(s.id)?.getProperty(N+'sheltered')??false})),active:active.size}}

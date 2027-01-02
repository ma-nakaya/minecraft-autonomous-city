import {world,system} from '@minecraft/server';
import {GROUND_WINDRIDGE as P} from './ground_windridge_plan.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {allowed,center,coord,distance} from './northwood_life_rules.js';
import {bodyClear,nextMotion,stopMotion,typeAt} from './navigation.js';
import {living} from './combat_targets.js';
import {springViewCandidate,springViewClear} from './spring_life_rules.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',TYPE=N+'wind_fawn',KEY=N+'windridge.life.v1.',OBS=N+'windridge.observed.v1.',dim=()=>world.getDimension('overworld');
const ready=()=>groundTileReady(P.id),slots=new Map(P.slots.map(s=>[s.id,s])),areas=new Map(Object.entries(P.habitats).map(([k,rows])=>[k,new Map(rows.map(([x,y,z])=>[x+','+z,y]))]));
const active=new Map(),motion=new Map(),health=new Map(),stats={spawns:0,moves:0,flees:0,rests:0,observations:0,recoveryMoves:0,scanMaxMs:0,motionMaxMs:0,over40:0};
const tag=(s,r)=>'windridge:'+s.id+':'+r.gen;
const read=s=>slotRecord(world.getDynamicProperty(KEY+s.id));
function save(s,r){try{const raw=JSON.stringify(r);world.setDynamicProperty(KEY+s.id,raw);return world.getDynamicProperty(KEY+s.id)===raw}catch{return false}}
const inside=(s,q,tol=.95)=>allowed(areas.get(s.habitat),q,tol);
const clear=(d,s,q)=>inside(s,q,.2)&&bodyClear(d,q,.24);
function match(e,s,r){try{return e.typeId===TYPE&&e.hasTag(tag(s,r))}catch{return false}}
function mark(s,v){if(health.get(s.id)!==v){health.set(s.id,v);if(!['ready','inactive'].includes(v))console.log('[lanternmap] windridge '+s.id+' '+v)}}
function players(){return world.getAllPlayers().filter(p=>{try{return p.dimension.id===dim().id&&groundMode(p)&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&p.location.y<-12&&p.location.x>=316&&p.location.x<=432&&p.location.z>=-370&&p.location.z<=-207}catch{return false}})}
function warning(e,v){try{if(e.getProperty(N+'warning')!==v)e.setProperty(N+'warning',v)}catch{}}
function who(p){return p.name.normalize('NFC').toLowerCase()}
function observe(p){try{
 const key=OBS+encodeURIComponent(who(p));if(world.getDynamicProperty(key)!==undefined)return;
 const head=p.getHeadLocation(),view=p.getViewDirection();
 for(const [id,e] of active){const slot=slots.get(id),r=read(slot);if(!r||!living(e)||!match(e,slot,r)||!inside(slot,e.location))continue;
  const q={...e.location,y:e.location.y+.65};if(springViewCandidate(head,view,q,8,.65)===null||!springViewClear(head,q,k=>typeAt(p.dimension,k),false))continue;
  world.setDynamicProperty(key,who(p));if(world.getDynamicProperty(key)===who(p)){stats.observations++;sendReadable(p,'図鑑：カザシカ。風切りの丘で群れ、小さな音にも耳を向ける草食の生き物。')}return;
 }
 }catch{}}
export function windridgeLifeSummary(p){try{return world.getDynamicProperty(OBS+encodeURIComponent(who(p)))===who(p)?'\nカザシカ：風切りの丘で見かける草食の小動物。':''}catch{return ''}}
system.runInterval(()=>{
 if(!ready())return;const start=Date.now(),d=dim(),ps=players(),es=new Map();
 for(const p of ps)for(const e of d.getEntities({type:TYPE,location:p.location,maxDistance:50}))es.set(e.id,e);
 for(const s of P.slots)try{
  const home=center(s.spawn),local=ps.filter(p=>distance(p.location,home)<28);
  if(!local.length){const e=active.get(s.id);if(living(e)){stopMotion(e);warning(e,false)}active.delete(s.id);motion.delete(s.id);mark(s,'inactive');continue}
  const r=read(s);if(!r){mark(s,'corrupt');active.delete(s.id);continue}
  const candidates=[...es.values()].filter(e=>e.getTags().some(t=>t.startsWith('windridge:'+s.id+':'))||!e.getTags().some(t=>t.startsWith('windridge:'))&&inside(s,e.location));
  const matches=candidates.filter(e=>match(e,s,r));if(matches.length>1||candidates.some(e=>!match(e,s,r))){active.delete(s.id);mark(s,'identity conflict');continue}
  const decision=spawnDecision(r,matches.length,Date.now(),local.some(p=>distance(p.location,home)<20)&&clear(d,s,home));if(decision==='confirm'&&!save(s,{...r,phase:'alive'})){mark(s,'pending save');continue}
  if(matches.length===1){active.set(s.id,matches[0]);mark(s,'ready');continue}
  active.delete(s.id);motion.delete(s.id);
  if(decision!=='spawn'||local.some(p=>distance(p.location,home)<2)||d.getEntities({location:home,maxDistance:1}).length)continue;
  const n=prepareSpawn(r);if(!save(s,n))continue;
  const e=d.spawnEntity(TYPE,home);e.addTag(tag(s,n));if(!match(e,s,n)||!save(s,{...n,phase:'alive'})){mark(s,'spawn uncertain');continue}
  active.set(s.id,e);stats.spawns++;mark(s,'ready')
 }catch{mark(s,'scan unavailable')}
 for(const p of ps)observe(p);
 const ms=Date.now()-start;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.over40++;
},20);
system.runInterval(()=>{
 if(!ready()||!active.size)return;const start=Date.now(),d=dim(),ps=players(),now=system.currentTick;
 for(const [id,e] of active){if(Date.now()-start>7)break;const s=slots.get(id);try{
  const r=read(s);if(!living(e)||r?.phase!=='alive'||!match(e,s,r)){active.delete(id);continue}
  const a=e.location,area=areas.get(s.habitat),m=motion.get(id)??{goal:null,index:0,at:0,previous:null};motion.set(id,m);
  const threat=ps.filter(p=>distance(p.location,a)<4.5).sort((p,q)=>distance(p.location,a)-distance(q.location,a))[0];
  const peers=[...active].filter(([k,v])=>k!==id&&slots.get(k).habitat===s.habitat&&living(v)).map(v=>v[1].location);
  if(!inside(s,a,1.25)){
   const q=[...area].map(([k,y])=>{const [x,z]=k.split(',').map(Number);return{x:x+.5,y,z:z+.5}}).filter(q=>distance(q,a)<1.6&&clear(d,s,q)).sort((x,y)=>distance(x,a)-distance(y,a))[0];
   if(q&&nextMotion(e,d,q).ok)stats.recoveryMoves++;else stopMotion(e);continue
  }
  warning(e,!!threat);
  if(!threat&&world.getTimeOfDay()>12000&&now%120<70){stopMotion(e);stats.rests++;continue}
  if(!m.goal||distance(a,m.goal)<.3||now>=m.at||threat&&distance(m.goal,threat.location)<distance(a,threat.location)+.1){
   const x=Math.floor(a.x),z=Math.floor(a.z);
   const rows=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:x+dx+.5,z:z+dz+.5,y:area.get((x+dx)+','+(z+dz))})).filter(q=>Number.isFinite(q.y)&&Math.abs(q.y-a.y)<=1.25&&clear(d,s,q)&&peers.every(p=>distance(q,p)>=.8));
   if(threat)rows.sort((x,y)=>distance(y,threat.location)-distance(x,threat.location));else rows.sort((x,y)=>(coord(x)===m.previous?1:0)-(coord(y)===m.previous?1:0));
   m.goal=threat?rows.find(q=>distance(q,threat.location)>distance(a,threat.location)+.05):rows[m.index++%Math.min(2,rows.length)];m.previous=coord(a);m.at=now+32;
  }
  if(m.goal&&nextMotion(e,d,m.goal).ok){stats.moves++;if(threat)stats.flees++}else{m.goal=null;stopMotion(e)}
 }catch{mark(s,'motion unavailable')}}
 const ms=Date.now()-start;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++;
},4);
export function windridgeLifeStatus(){return {ready:ready(),stats:{...stats},slots:P.slots.map(s=>({id:s.id,kind:'fawn',state:read(s),health:health.get(s.id)??'unobserved',loc:living(active.get(s.id))?active.get(s.id).location:null})),active:active.size}}

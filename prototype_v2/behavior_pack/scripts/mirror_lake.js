import {world,system} from '@minecraft/server';
import {MIRROR_LAKE as P} from './mirror_lake_plan.js';
import {water,lakeCoord,lakeDistance as ds,lakeCenter,lakeBody,lakeSweep,lakeGoals,underwaterTarget,shellTransition,relicRecord,lakeNaturalFoundation} from './mirror_lake_rules.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,spawnDecision,prepareSpawn,retired} from './east_rules.js';
import {plantRecord,planHarvest,reserveHarvest,claimPhase,finishHarvest} from './northwood_plants_rules.js';
import {springViewCandidate,springViewClear} from './spring_life_rules.js';
import {typeAt} from './navigation.js';
import {living} from './combat_targets.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',K=N+'mirror.lake.v1',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),NODE=N+'lake_shell_ripe',BARE=N+'lake_shell_bare',RELIC=N+'lake_relic',MEM=N+'lake_memory',CENTER={x:299.5,y:-57,z:-303.5};
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(','))),protectedCells=new Set([...cells,...P.guards.filter(a=>a[1]===-56&&water(a[3])).map(a=>a.slice(0,3).join(','))]);
const area=new Map(Object.entries(P.habitats).map(([id,a])=>[id,new Set(a.cells.map(q=>q.join(',')))])),slots=new Map(P.slots.map(s=>[s.id,s])),nodes=new Map(P.shells.map(n=>[lakeCoord(n),n]));const TYPES={minnow:N+'mirror_minnow',ray:N+'mirror_ray'},LABEL={minnow:'ミズキラ',ray:'ユラヒレ'};
function samples(d){return P.samples.map(a=>({x:a.x,z:a.z,depth:a.depth,water:Array.from({length:a.depth},(_,i)=>typeAt(d,{x:a.x,y:-56-i,z:a.z})),floor:typeAt(d,{x:a.x,y:-56-a.depth,z:a.z})}))}
const naturalVariants=new Set();function foundation(q,t){const yes=lakeNaturalFoundation(q,t);if(yes&&q[3]!==t)naturalVariants.add(q.slice(0,3).join(','));return yes}
const site=exactSite(P,{key:K+'.site',label:'mirror lake',prerequisite:()=>groundTileReady('northwood_03'),occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:CENTER,maxDistance:40}).some(e=>cells.has(lakeCoord(e.location))||cells.has(lakeCoord({...e.location,y:e.location.y+1}))),validate:d=>samples(d).every((a,i)=>a.water.every(water)&&a.floor===P.samples[i].floor),batch:30,acceptBefore:foundation,acceptGuard:foundation});
export const mirrorLakeInstall=site.install;
const ready=()=>site.ready()&&groundTileReady('northwood_03');
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const eligible=p=>{try{return !!p&&ready()&&over(p.dimension)&&groundMode(p)&&p.location.y>=-64&&p.location.y<-12&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const nearLake=p=>eligible(p)&&ds(p.location,CENTER)<44;
const save=(key,s)=>{const raw=JSON.stringify(s);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw};
const fishKey=s=>K+'.slot.'+s.id,readFish=s=>slotRecord(world.getDynamicProperty(fishKey(s))),tag=(s,r)=>'mirrorlake:'+s.id+':'+r.gen;
const match=(e,s,r)=>{try{return r&&e.typeId===TYPES[s.kind]&&e.hasTag(tag(s,r))}catch{return false}};
const radius=s=>s.kind==='ray'?.43:.18,height=s=>s.kind==='ray'?.30:.25;
const clear=(d,s,q)=>lakeBody(area.get(s.habitat),q,v=>typeAt(d,v),radius(s),height(s));
const obsKey=(p,kind)=>K+'.observed.'+kind+'.'+encodeURIComponent(owner(p));
let cursor=0;const active=new Map(),motion=new Map(),health=new Map(),stats={spawns:0,moved:0,school:0,flees:0,observations:0,harvests:0,regrows:0,relics:0,scanMaxMs:0,motionMaxMs:0,harvestMaxMs:0,over40:0};
function mark(key,v){if(health.get(key)!==v){health.set(key,v);if(!['ready','inactive','wait','unloaded'].includes(v))console.log('[lanternmap] mirror lake '+key+' '+v)}}
function brake(e){try{if(living(e)){const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}}catch{}}
function lakeIntro(p,d){
 try{const key=K+'.visited.'+encodeURIComponent(owner(p));if(!owner(p)||world.getDynamicProperty(key)!==undefined)return;
 const a=p.location;if(![[0,0],[-2,0],[2,0],[0,-2],[0,2]].some(([x,z])=>water(typeAt(d,{x:a.x+x,y:-56,z:a.z+z}))))return;
 const who=owner(p);world.setDynamicProperty(key,who);if(world.getDynamicProperty(key)===who)sendReadable(p,'水鏡の湖：浅瀬から潜ると、魚の群れと湖底のしんじゅ貝が見つかる。息がなくなる前に水面に戻ろう。');
 }catch{}
}
function seeFish(p,d){try{
 const from=p.getHeadLocation(),view=p.getViewDirection(),who=owner(p);if(!who)return;
 const found=[...active].flatMap(([id,e])=>{const s=slots.get(id),r=readFish(s);if(world.getDynamicProperty(obsKey(p,s.kind))===who||!living(e)||!match(e,s,r)||!clear(d,s,e.location))return [];const target={...e.location,y:e.location.y+.1},range=springViewCandidate(from,view,target,8,s.kind==='ray'?.80:.6);return range!==null&&springViewClear(from,target,q=>typeAt(d,q),true)?[{s,range}]:[]}).sort((a,b)=>a.range-b.range)[0];
 if(found){const k=obsKey(p,found.s.kind);world.setDynamicProperty(k,who);if(world.getDynamicProperty(k)===who){stats.observations++;sendReadable(p,'図鑑：'+LABEL[found.s.kind]+'。'+(found.s.kind==='ray'?'深場をゆったり泳ぐ観察用の生物。':'水鏡の湖で群れを作る小魚。'))}}
 }catch{}}
system.runInterval(()=>{if(!ready())return;const t=Date.now(),d=dim(),ps=world.getAllPlayers().filter(nearLake),cache=new Map();
 for(const kind of Object.keys(TYPES))cache.set(kind,ps.length?d.getEntities({type:TYPES[kind],location:CENTER,maxDistance:45}):[]);
 for(const s of P.slots)try{
  if(!ps.some(p=>ds(p.location,lakeCenter(s.spawn))<28)){brake(active.get(s.id));active.delete(s.id);motion.delete(s.id);mark(s.id,'inactive');continue}
  const r=readFish(s);if(!r){brake(active.get(s.id));active.delete(s.id);mark(s.id,'corrupt record');continue}
  const es=cache.get(s.kind).filter(e=>{const ts=e.getTags().filter(t=>t.startsWith('mirrorlake:'));return ts.some(t=>t.startsWith('mirrorlake:'+s.id+':'))||!ts.length&&clear(d,s,e.location)}),own=es.filter(e=>match(e,s,r));
  if(es.length!==own.length||own.length>1){active.delete(s.id);mark(s.id,'identity conflict');continue}
  const op=spawnDecision(r,own.length,Date.now(),ps.some(p=>ds(p.location,lakeCenter(s.spawn))<23));
  if(op==='conflict'){active.delete(s.id);mark(s.id,'identity conflict');continue}
  if(op==='confirm'&&!save(fishKey(s),{...r,phase:'alive'})){mark(s.id,'pending save');continue}
  if(own.length===1){active.set(s.id,own[0]);mark(s.id,'ready');continue}
  active.delete(s.id);motion.delete(s.id);
  if(op==='unobserved'){mark(s.id,'unresolved');continue}
  const q=lakeCenter(s.spawn);if(op!=='spawn'||!clear(d,s,q)||ps.some(p=>ds(p.location,q)<1.2)||d.getEntities({location:q,maxDistance:1}).length)continue;
  const n=prepareSpawn(r);if(!save(fishKey(s),n))continue;const e=d.spawnEntity(TYPES[s.kind],q);e.addTag(tag(s,n));if(!match(e,s,n)||!save(fishKey(s),{...n,phase:'alive'})){mark(s.id,'spawn uncertain');continue}active.set(s.id,e);stats.spawns++;mark(s.id,'ready')
 }catch{mark(s.id,'scan unavailable')}
 for(const p of ps){lakeIntro(p,d);seeFish(p,d)}const ms=Date.now()-t;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.over40++;
},20);
system.runInterval(()=>{if(!active.size)return;const t=Date.now(),d=dim(),ps=world.getAllPlayers().filter(nearLake),entries=[...active],now=system.currentTick;let planned=false,n=0;
 for(;n<Math.min(entries.length,6)&&Date.now()-t<7;n++){
  const [id,e]=entries[(cursor+n)%entries.length],s=slots.get(id);try{
   const r=readFish(s);if(!r||r.phase!=='alive'||!living(e)||!match(e,s,r)){active.delete(id);continue}
   const a=e.location;if(!clear(d,s,a)){brake(e);mark(id,'outside water habitat');continue}
   const peers=entries.filter(([k,v])=>k!==id&&slots.get(k).habitat===s.habitat&&living(v)),neighbors=peers.map(([,v])=>v.location),leader=peers.filter(([k])=>k<id).sort((x,y)=>x[0].localeCompare(y[0]))[0]?.[1]?.location??null;
   const m=motion.get(id)??{goal:null,until:0,index:0};motion.set(id,m);
   const threat=ps.filter(p=>ds(p.location,a)<(s.kind==='ray'?3.2:3.8)).sort((p,q)=>ds(p.location,a)-ds(q.location,a))[0]?.location;
   if(!m.goal&&now>=m.until||m.goal&&(now>=m.until||ds(a,m.goal)<.2||threat&&ds(m.goal,threat)<ds(a,threat)+.1)){
    if(planned){brake(e);continue}
    const options=lakeGoals(area.get(s.habitat),a,q=>clear(d,s,q),neighbors,threat,leader);m.goal=options.length?options[(threat||leader?0:m.index++%options.length)]:null;m.until=now+(m.goal?50:16);planned=true;
   }
   if(!m.goal){brake(e);continue}
   const dx=m.goal.x-a.x,dy=m.goal.y-a.y,dz=m.goal.z-a.z,l=Math.hypot(dx,dy,dz),speed=Math.min(s.kind==='ray'?.055:.075,l/7),v=e.getVelocity(),vx=l>.02?dx/l*speed:0,vy=l>.02?Math.max(-.045,Math.min(.045,dy/l*speed)):0,vz=l>.02?dz/l*speed:0;
   const next={x:a.x+vx*7,y:a.y+vy*7,z:a.z+vz*7};if(!lakeSweep(a,next,q=>clear(d,s,q))){brake(e);m.goal=null;m.until=now+8;continue}
   e.applyImpulse({x:vx-v.x,y:vy-v.y,z:vz-v.z});if(Math.hypot(dx,dz)>.02)e.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI});stats.moved++;if(threat)stats.flees++;else if(leader)stats.school++;mark(id,'ready');
  }catch{mark(id,'motion unavailable')}
 }
 cursor=(cursor+Math.max(1,n))%Math.max(1,entries.length);const ms=Date.now()-t;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++;
},4);
try{world.afterEvents.entityDie.subscribe(ev=>{const e=ev.deadEntity;if(!Object.values(TYPES).includes(e.typeId))return;for(const s of P.slots){const r=readFish(s);if(r?.phase==='alive'&&match(e,s,r)){const n=retired(r,Date.now());if(n&&save(fishKey(s),n)){active.delete(s.id);motion.delete(s.id)}return}}})}catch{}
const shellKey=n=>K+'.shell.'+n.id,readShell=n=>plantRecord(world.getDynamicProperty(shellKey(n)),n),wetAbove=(d,n)=>water(typeAt(d,{...n,y:n.y+1}));
const center=n=>({x:n.x+.5,y:n.y+.5,z:n.z+.5});
function recoverShell(d,n,s,p){if(!s||s.phase!=='pending'||owner(p)!==s.claim.owner||!wetAbove(d,n))return false;const inv=inventory(p);if(!inv)return false;
 const phase=claimPhase(s.claim,sig(inv,s.claim.slot)),t=typeAt(d,n);if(phase==='ambiguous'||![NODE,BARE].includes(t)||t===NODE&&phase==='after'){mark(n.id,'claim uncertain');return false}
 if(t===NODE){const b=d.getBlock(n);if(!b||b.typeId!==NODE)return false;b.setType(BARE);if(typeAt(d,n)!==BARE||!wetAbove(d,n))return false}
 if(phase==='before'&&!editSlot(inv,{slot:s.claim.slot,item:s.claim.after})){mark(n.id,'inventory uncertain');return false}
 if(claimPhase(s.claim,sig(inv,s.claim.slot))!=='after'||!save(shellKey(n),finishHarvest(s))){mark(n.id,'save uncertain');return false}
 stats.harvests++;mark(n.id,'wait');sendReadable(p,'採取：湖のしんじゅ貝 ×1');return true;
}
system.runInterval(()=>{if(!ready())return;const t=Date.now(),d=dim(),ps=world.getAllPlayers(),near=ps.filter(nearLake),now=Date.now();
 if(!near.length)return;
 for(const n of P.shells)try{if(!near.some(p=>ds(p.location,center(n))<25))continue;const s=readShell(n);if(!s){mark(n.id,'corrupt');continue}if(!wetAbove(d,n)){mark(n.id,'unloaded or water changed');continue}
  if(s.phase==='pending'){const p=ps.find(p=>owner(p)===s.claim.owner);if(p)recoverShell(d,n,s,p);else mark(n.id,'owner wait');continue}
  const op=shellTransition(s,typeAt(d,n),NODE,BARE,now,!d.getEntities({location:center(n),maxDistance:.8}).length);
  if(op==='regrow'){const b=d.getBlock(n);if(b?.typeId===BARE){b.setType(NODE);if(typeAt(d,n)===NODE&&wetAbove(d,n)&&save(shellKey(n),{...s,phase:'ready',due:0})){stats.regrows++;mark(n.id,'ready')}}}
  else if(op==='confirm'){if(save(shellKey(n),{...s,phase:'ready',due:0}))mark(n.id,'ready')}else mark(n.id,op);
 }catch{mark(n.id,'harvest unavailable')}
 const ms=Date.now()-t;stats.harvestMaxMs=Math.max(stats.harvestMaxMs,ms);if(ms>40)stats.over40++
},20);
function claimRelic(p){const who=owner(p),k=K+'.relic.'+encodeURIComponent(who??''),inv=inventory(p);let s=relicRecord(world.getDynamicProperty(k),who);if(!s||!inv){sendReadable(p,'記録を確認できないよ。');return true}
 if(s.phase==='done'){sendReadable(p,'水鏡の記録のかけら：測量士の名前だけ、文字が消えている。');return true}
 if(s.phase==='new'){const slot=Array.from({length:inv.size},(_,i)=>sig(inv,i)).findIndex(x=>x===null);if(slot<0){sendReadable(p,'持ち物に空きが必要だよ。');return true}s={...s,phase:'reserved',slot};if(!save(k,s))return true}
 let item=sig(inv,s.slot);if(s.phase==='reserved'){if(item!==null){sendReadable(p,'持ち物の受け取り場所を空けよう。');return true}s={...s,phase:'pending'};if(!save(k,s)||!editSlot(inv,{slot:s.slot,item:{type:MEM,amount:1}}))return true;item=sig(inv,s.slot)}
 if(item?.type!==MEM||item.amount!==1){sendReadable(p,'記録のかけらの受け取りを確認中。重複して渡さないよ。');return true}
 if(save(k,{v:1,who,phase:'done'})){stats.relics++;sendReadable(p,'【発見】水鏡の記録のかけら。湖底の測量板には、地名と、消えた人の名の跡があった。')}return true
}
function visible(p,n){try{return underwaterTarget(p.getHeadLocation(),n,q=>typeAt(p.dimension,q))}catch{return false}}
const relicAt=b=>b?.typeId===RELIC&&lakeCoord(b.location)===lakeCoord(P.relic);
export function mirrorLakeBlock(b){return !!b&&ready()&&over(b.dimension)&&(nodes.has(lakeCoord(b.location))&&[NODE,BARE].includes(b.typeId)||relicAt(b))}
export function mirrorLakeTap(p,b){if(!mirrorLakeBlock(b)||!eligible(p))return false;const n=nodes.get(lakeCoord(b.location))??P.relic;if(!visible(p,n)||!wetAbove(p.dimension,n))return false;if(relicAt(b))return claimRelic(p);
 try{const d=p.dimension,s=readShell(n),inv=inventory(p);if(!s||!inv){sendReadable(p,'採取の記録を確認できないよ。');return true}
  if(s.phase==='pending'){if(s.claim.owner===owner(p))recoverShell(d,n,s,p);else sendReadable(p,'ほかの人の採取を確認中だよ。');return true}
  if(s.phase!=='ready'||b.typeId!==NODE){sendReadable(p,'しんじゅ貝はまだ育っていないよ。');return true}
  const plan=planHarvest(Array.from({length:inv.size},(_,i)=>sig(inv,i)),owner(p),n.item),next=reserveHarvest(s,plan,Date.now());if(!next){sendReadable(p,'持ち物に空きが必要だよ。');return true}
  if(save(shellKey(n),next)&&!recoverShell(d,n,next,p))sendReadable(p,'採取を確認中。少し待ってね。');return true
 }catch{mark(n.id,'tap unavailable');return true}
}
export function mirrorLakeCue(p){if(!nearLake(p))return null;for(const n of [...P.shells,P.relic])if(ds(p.location,center(n))<5&&visible(p,n)){const t=typeAt(p.dimension,n);if(t===NODE)return 'しんじゅ貝：タップで採取';if(t===BARE)return 'しんじゅ貝：育つまで待とう';if(t===RELIC)return '沈んだ記録板：タップで調べる'}return null}
export function mirrorLakeSummary(p){try{const who=owner(p);if(!who)return '';const labels=['minnow','ray'].filter(k=>world.getDynamicProperty(obsKey(p,k))===who).map(k=>LABEL[k]);const r=relicRecord(world.getDynamicProperty(K+'.relic.'+encodeURIComponent(who)),who);return (labels.length?'\n水鏡の湖で観察：'+labels.join('、'):'')+(world.getDynamicProperty(K+'.visited.'+encodeURIComponent(who))===who&&r?.phase!=='done'?'\n水鏡の湖：浅瀬から湖底を調べよう。':'')+(r?.phase==='done'?'\n水鏡の記録のかけら：湖底の測量板。地名の隣から、人の名前だけ消えていた。':'')}catch{return ''}}
export function mirrorLakeProtected(q,d){return !!q&&over(d)&&(site.ready()||site.read()?.phase==='installing')&&protectedCells.has(lakeCoord(q))}
export function mirrorLakeStatus(){const d=dim();return {site:site.status(),foundationVariants:naturalVariants.size,depth:P.depthCounts,waterColumns:P.waterColumns,samples:samples(d),shells:P.shells.map(n=>({id:n.id,type:typeAt(d,n),state:readShell(n),health:health.get(n.id)??'unobserved'})),relic:typeAt(d,P.relic),stats:{...stats},slots:P.slots.map(s=>({id:s.id,kind:s.kind,state:readFish(s),health:health.get(s.id)??'unobserved',loc:living(active.get(s.id))?active.get(s.id).location:null})),entities:Object.keys(TYPES).flatMap(k=>d.getEntities({type:TYPES[k],location:CENTER,maxDistance:45}).filter(living).map(e=>({type:e.typeId,tag:e.getTags(),loc:e.location,hp:e.getComponent('minecraft:health').currentValue}))) }}

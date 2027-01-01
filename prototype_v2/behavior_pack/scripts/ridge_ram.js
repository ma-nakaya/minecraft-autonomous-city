import {world,system} from '@minecraft/server';
import {RIDGE_RUSH as P} from './ridge_rush_plan.js';
import {initialRush,beginRush,rushStep,rushContact,closeFront} from './ridge_rush_rules.js';
import {slotRecord,spawnDecision,prepareSpawn,retired} from './east_rules.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {bodyClear,canSee,faceToward,nextMotion,stopMotion,typeAt,planWalk} from './navigation.js';
import {combatants,selectCombatant,hitCombatant,living,combatTell} from './combat_targets.js';
import {companionOwnerFor} from './summon_game.js';
import {sendReadable,readableActionBar} from './display_ja.js';
const N='lanternmap:',TYPE=N+'bark_ram',KEY=N+'ridge.ram.v1',dim=()=>world.getDimension('overworld');
const center=a=>({x:a[0]+.5,y:a[1],z:a[2]+.5}),HOME=center(P.spawn),ds=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),cells=new Set(P.cells.map(a=>a[0]+','+a[2]));
const inside=q=>!!q&&Math.abs(q.y+54)<.7&&cells.has(Math.floor(q.x)+','+Math.floor(q.z));
const footprint=q=>[[-.45,-.45],[-.45,.45],[.45,-.45],[.45,.45],[0,0]].every(([x,z])=>inside({...q,x:q.x+x,z:q.z+z}));
const clear=(d,q)=>footprint(q)&&bodyClear(d,q,.45);
const read=()=>slotRecord(world.getDynamicProperty(KEY)),save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
const tag=s=>'springram:'+s.gen,match=(e,s)=>!!s&&e?.typeId===TYPE&&e.hasTag(tag(s));
const valid=p=>{try{return p.dimension.id===dim().id&&groundMode(p)&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const near=p=>valid(p)&&ds(p.location,HOME)<21;
const eligible=p=>valid(p)&&inside(p.location);
const entities=d=>d.getEntities({type:TYPE,location:HOME,maxDistance:25});
let actor=null,health='idle',rush=initialRush(),last=null,lock=null,patrol=0,route=[],routeAt=0,routeGoal=null,grace=0,interrupt=false;const warned=new Set(),stats={spawns:0,tells:0,rushes:0,misses:0,hits:0,companionHits:0,recoveries:0,blocked:0,defeats:0,moves:0,maxMs:0,over40:0};
function mark(v){if(v!==health){health=v;if(!['ready','inactive','idle'].includes(v))console.log('[lanternmap] ridge ram '+v)}}
function pose(e,phase){for(const [k,v] of [['warning',phase==='tell'],['rushing',phase==='rush'],['recovering',phase==='recover']])try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function reset(e){if(living(e)){stopMotion(e);pose(e,'idle')}rush=initialRush();last=null;lock=null;route=[];routeAt=0;interrupt=false}
function scan(){
 if(!groundTileReady('springwood_06'))return;
 const d=dim(),ps=world.getAllPlayers().filter(near),s=read();
 if(!ps.length){reset(actor);actor=null;warned.clear();mark('inactive');return}
 if(!s){reset(actor);actor=null;mark('corrupt');return}
 const es=entities(d),ms=es.filter(e=>match(e,s));if(es.length!==ms.length||ms.length>1){reset(actor);actor=null;mark('identity conflict');return}
 const now=Date.now(),observed=ps.some(eligible)&&P.cells.every(a=>typeAt(d,center(a))!==null&&typeAt(d,{...center(a),y:a[1]-1})!==null),decision=spawnDecision(s,ms.length,now,observed);
 if(decision==='conflict'){reset(actor);actor=null;mark('identity conflict');return}
 if(decision==='confirm'&&!save({...s,phase:'alive'})){mark('pending save');return}
 if(ms.length===1){if(actor?.id!==ms[0].id){reset(actor);actor=ms[0];grace=system.currentTick+20}mark('ready');return}
 reset(actor);actor=null;
 if(decision==='unobserved'){mark('unresolved');return}
 if(decision!=='spawn'||!clear(d,HOME)||ps.some(p=>ds(p.location,HOME)<2.5)||d.getEntities({location:HOME,maxDistance:1.3}).length)return;
 const n=prepareSpawn(s);if(!save(n))return;const e=d.spawnEntity(TYPE,HOME);e.addTag(tag(n));e.nameTag='マキヅノ';if(!match(e,n)||!save({...n,phase:'alive'})){mark('spawn uncertain');return}
 actor=e;grace=system.currentTick+20;stats.spawns++;mark('ready');
}
function move(d,e,goal,now){
 const a=e.location;if(ds(a,goal)<.23){stopMotion(e);return true}
 const n=ds(a,goal),step={x:a.x+(goal.x-a.x)/n*.52,y:a.y,z:a.z+(goal.z-a.z)/n*.52};
 if(clear(d,step)&&canSee(d,a,step)&&nextMotion(e,d,goal).ok){stats.moves++;return false}
 if(now>=routeAt||!routeGoal||ds(goal,routeGoal)>1.4){route=planWalk(d,a,goal,{maxNodes:70,allow:q=>clear(d,q)})??[];routeAt=now+24;routeGoal={...goal}}
 while(route.length&&ds(a,route[0])<.25)route.shift();
 if(route.length&&nextMotion(e,d,route[0]).ok){stats.moves++;return false}stopMotion(e);return false
}
function motion(){
 const e=actor,s=read();if(!living(e)||s?.phase!=='alive'||!match(e,s))return;
 const d=dim(),a=e.location,now=system.currentTick,ps=world.getAllPlayers().filter(eligible);
 if(!clear(d,a)){stopMotion(e);pose(e,'idle');mark('outside or blocked');return}
 if(!ps.length||now<grace){reset(e);return}
 for(const p of ps){if(!warned.has(p.id)){warned.add(p.id);sendReadable(p,'マキヅノの縄張りだ。頭を下げたら横に避けよう。道に戻れば追ってこない。')}}
 const ts=combatants(d,ps).filter(t=>inside(t.pos));
 const pick=selectCombatant(ts,a,lock,now,{acquire:8,retain:11,hear:1.5,memory:50,sight:t=>canSee(d,a,t.pos)});lock=pick.lock;
 if(rush.phase!=='idle'){
  if(rush.phase==='rush'&&last){
   for(const t of ts){if(!rush.hit.includes(t.id)&&rushContact(last,a,t.e.location)&&hitCombatant('bark_ram',d,e,t,5,{reach:1.9,inside,sight:(x,y)=>canSee(d,x,y)})){rush.hit.push(t.id);stats.hits++;if(t.kind==='summon')stats.companionHits++}}
  }
  const ahead=rush.aim?{x:a.x+rush.aim.x*.95,y:a.y,z:a.z+rush.aim.z*.95}:a;
  const good=rush.phase==='recover'||clear(d,ahead);
  const old=rush.phase;
  // Close-range headbutt at a blocked boundary only after the full same telegraph.
  // It never extends the charge beyond the verified floor or follows a sidestepped target.
  if(old==='tell'&&!good&&!interrupt&&now>=rush.until){
   const t=ts.find(q=>q.id===rush.id);
   if(t&&closeFront(a,rush.aim,t.e.location)&&hitCombatant('bark_ram',d,e,t,4,{reach:1.5,inside,sight:(x,y)=>canSee(d,x,y)})){rush.hit.push(t.id);stats.hits++;if(t.kind==='summon')stats.companionHits++}
  }
  const step=rushStep(rush,now,a,good,interrupt);rush=step.r;interrupt=false;
  pose(e,rush.phase);
  if(step.kind==='rush'){
   if(old!=='rush')stats.rushes++;
   last={...a};const v=e.getVelocity();e.applyImpulse({x:rush.aim.x*.26-v.x,y:0,z:rush.aim.z*.26-v.z});faceToward(e,ahead);return
  }
  stopMotion(e);last=null;
  if(old!=='recover'&&rush.phase==='recover'){stats.recoveries++;if(old==='rush'&&!rush.hit.length)stats.misses++;if(!good)stats.blocked++}
  return
 }
 const t=pick.target;
 if(t){const next=beginRush(now,a,t);if(next&&canSee(d,a,t.pos)){rush=next;pose(e,'tell');faceToward(e,t.pos);stopMotion(e);stats.tells++;combatTell('bark_ram');readableActionBar(t.owner,'マキヅノが頭を下げた！ 横へ！');try{t.owner.playSound('mob.ravager.roar',{volume:.6,pitch:1.2})}catch{};return}}
 if(pick.goal&&inside(pick.goal)){move(d,e,pick.goal,now);return}
 if(move(d,e,center(P.patrol[patrol]),now))patrol=(patrol+1)%P.patrol.length
}
function guarded(fn){const t=Date.now();try{fn()}catch{mark('unavailable')}finally{const ms=Date.now()-t;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(()=>guarded(scan),20);system.runInterval(()=>{if(actor)guarded(motion)},4);
const owner=e=>e?.typeId==='minecraft:player'?e:e?companionOwnerFor(e):null;
function qualified(e,src,s){return s?.phase==='alive'&&actor?.id===e.id&&match(e,s)&&inside(e.location)&&eligible(owner(src?.damagingEntity))}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId===TYPE&&!qualified(ev.hurtEntity,ev.damageSource,read()))ev.cancel=true})}catch{}
world.afterEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId===TYPE&&ev.damage>=2&&rush.phase==='tell'&&qualified(ev.hurtEntity,ev.damageSource,read()))interrupt=true});
world.afterEvents.entityDie.subscribe(ev=>{try{const e=ev.deadEntity,s=read();if(e.typeId!==TYPE||!match(e,s)||s.phase!=='alive')return;if(!qualified(e,ev.damageSource,s)){mark('death unverified');return}const n=retired(s,Date.now());if(!n||!save(n)){mark('death pending');return}stats.defeats++;reset(actor);actor=null;const p=owner(ev.damageSource.damagingEntity);sendReadable(p,'マキヅノを倒した。縄張りにはしばらく戻ってこない。')}catch{mark('death unavailable')}});
export function ridgeRamHostiles(d){const s=read(),e=actor;return s?.phase==='alive'&&living(e)&&match(e,s)&&e.dimension.id===d.id&&inside(e.location)?[{e,wildId:tag(s),slot:{species:'bark_ram'}}]:[]}
export function ridgeRamStatus(){const d=dim();return {state:read(),health,rush:{...rush},stats:{...stats},cells:P.cells.length,home:HOME,entities:entities(d).filter(living).map(e=>({tag:e.getTags(),loc:e.location,hp:e.getComponent('minecraft:health')?.currentValue}))}}

import {createBossEntrance,bossEmerging} from './boss_entrance.js';
const wardenEntrance=createBossEntrance('warden');
import {storyTitle} from './story_title.js';
import {world,system} from '@minecraft/server';
import {GROUND_HOLLOW as P} from './ground_hollow_plan.js';
import {groundTileReady} from './ground_tile.js';
import {hollowProgress,hollowCommit,hollowSave,hollowEligible} from './hollow_relay.js';
import {encounterRead,witnessLoss} from './hollow_rules.js';
import {principal} from './exploration_rules.js';
import {living,combatants,currentCombatant,selectCombatant,hitCombatant,combatTell} from './combat_targets.js';
import {bodyClear,clearLine,canSee,nextMotion,stopMotion,faceToward,planWalkSteps,typeAt} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {visibleBlock} from './investigation.js';
import {publishBattle} from './battle_display.js';
import {updateHealthTag} from './entity_health_tag.js';
import {playerAttack} from './summon_game.js';
import {isStaff} from './staff_rules.js';
const N='lanternmap:',K=N+'hollow.encounter.v1',W=N+'hollow_warden',C=N+'hollow_sena',M=N+'hollow_memory_beast',AIR='minecraft:air',STONE=N+'stone',RED='minecraft:redstone_block',METAL=N+'metal',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),center=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),who=p=>principal(p.name),read=()=>encounterRead(world.getDynamicProperty(K));
const over=dim=>['overworld','minecraft:overworld'].includes(dim?.id);
const ready=()=>groundTileReady(P.id),arena=p=>p.x>798.25&&p.x<816.75&&p.z>109.25&&p.z<135.75&&p.y>=-56.2&&p.y<-48,whole=p=>p.x>=778&&p.x<=831&&p.z>=106&&p.z<=143&&p.y>=-60&&p.y<=-48;
const state=(s,phase,extra={})=>({...s,phase,at:Date.now(),...extra}),save=s=>hollowSave(K,s);
let boss=null,captive=null,changed=null,motion={goal:null,route:[],job:null,delay:0},attack={phase:'idle',until:0,lock:null,target:null},health='idle',lastScan=0,stats={spawns:0,walks:0,tells:0,hits:0,playerHits:0,playerDamage:0,staffAttacks:0,transformations:0,escapes:0,retired:0,maxMs:0,over40:0};
const tag=(kind,gen)=>'hollow:'+kind+':'+gen,match=(e,type,kind,s)=>{try{return living(e)&&e.typeId===type&&e.hasTag(tag(kind,s.gen))}catch{return false}};
function actual(type,kind,s){const dim=d(),es=dim.getEntities({type,location:{x:808,y:-54,z:124},maxDistance:40}).filter(e=>e.getTags().some(t=>t.startsWith('hollow:'+kind+':')));const own=es.filter(e=>match(e,type,kind,s));if(es.length!==own.length||own.length>1)throw Error('identity conflict '+kind);return own[0]??null}
function mark(c){if(health!==c){health=c;console.log('[lanternmap] hollow encounter '+c)}}
function prop(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function resetMotion(){motion={goal:null,route:[],job:null,delay:0}}
function resetAttack(){attack={phase:'idle',until:0,lock:null,target:null};resetMotion();if(boss&&living(boss)){prop(boss,'warning',false);prop(boss,'striking',false);prop(boss,'awakening',false);stopMotion(boss)}}
function spawn(type,kind,s,loc,name){if(!bodyClear(d(),loc,.32)||d().getEntities({location:loc,maxDistance:.9}).length)return null;const e=d().spawnEntity(type,loc);e.addTag(tag(kind,s.gen));e.nameTag=name;if(!match(e,type,kind,s))throw Error('spawn not verified');stats.spawns++;return e}
function gateTypes(xs){return xs.map(a=>typeAt(d(),q(a)))}
function openGate(xs){const ts=gateTypes(xs);if(ts.some(t=>t!==METAL&&t!==AIR))return false;for(let i=0;i<xs.length;i++)if(ts[i]===METAL)d().getBlock(q(xs[i])).setType(AIR);return gateTypes(xs).every(t=>t===AIR)}
function device(){const dim=d(),relay=typeAt(dim,q(P.objects.device_relay)),lamp=typeAt(dim,q(P.objects.device_lamp));return {relay,lamp,on:relay===RED&&lamp==='minecraft:lit_redstone_lamp'}}
const ritualPoint={x:809.5,y:-56,z:128.5};
function verifiedRitual(s){return match(boss,W,'warden',s)&&dist(boss.location,ritualPoint)<1.25&&canSee(d(),boss.location,ritualPoint)}
function powerDevice(){const dim=d(),v=device();if(v.relay===RED)return true;if(v.relay!==STONE||v.lamp!=='minecraft:redstone_lamp')return false;dim.getBlock(q(P.objects.device_relay)).setType(RED);return typeAt(dim,q(P.objects.device_relay))===RED}
function resetDevice(){const dim=d(),v=device();if(v.relay===STONE)return true;if(v.relay!==RED)return false;dim.getBlock(q(P.objects.device_relay)).setType(STONE);return typeAt(dim,q(P.objects.device_relay))===STONE}
function move(e,t,allowed=arena){const loc=e.location,dim=d();if(dist(loc,t)<.28){stopMotion(e);resetMotion();return true}
 if(!motion.goal||dist(motion.goal,t)>.6){resetMotion();motion.goal=t}
 // Same-level pursuit is fast but stays on verified real floor and outside walls.
 if(Math.abs(loc.y-t.y)<.2&&clearLine(dim,loc,t)){const dx=t.x-loc.x,dz=t.z-loc.z,n=Math.hypot(dx,dz),speed=Math.min(.21,Math.max(.035,n*.2)),v=e.getVelocity();if(n>.02&&bodyClear(dim,{x:loc.x+dx/n*Math.min(.55,n),y:loc.y,z:loc.z+dz/n*Math.min(.55,n)})){e.applyImpulse({x:dx/n*speed-v.x,y:0,z:dz/n*speed-v.z});faceToward(e,t);stats.walks++;return false}}
 if(motion.job){const x=motion.job.next();if(x.done){motion.job=null;motion.route=x.value??[];if(!motion.route.length)motion.delay=system.currentTick+20}return false}
 if(!motion.route.length){stopMotion(e);if(system.currentTick<motion.delay)return false;motion.job=planWalkSteps(dim,loc,t,{maxNodes:300,nodesPerSlice:10,allow:allowed});return false}
 while(motion.route.length&&dist(loc,motion.route[0])<.10)motion.route.shift();if(!motion.route.length)return false;
 if(!nextMotion(e,dim,motion.route[0]).ok){resetMotion();stopMotion(e)}else stats.walks++;return false
}
function participant(p,s){const ch=hollowProgress(p);return s.members.includes(who(p))&&ch?.phase==='confrontation'&&ch.generation===s.gen}
function join(p,s){const ch=hollowProgress(p);if(!ch||!['relay','confrontation'].includes(ch.phase)||!arena(p.location))return s;if(!s.members.includes(who(p))){const n={...s,members:[...s.members,who(p)]};if(!save(n))return s;s=n}
 if(ch.phase==='relay')hollowCommit(p,'confrontation',s.gen);else if(ch.generation<s.gen)hollowCommit(p,'rebind',s.gen);return s}
function countHit(s){const current=read();if(!current||current.gen!==s.gen||current.phase!=='active')return;save({...current,hits:current.hits+1})}
function staffHeld(p){try{return isStaff(p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId)}catch{return false}}
function attackWarden(p,e){const s=read();if(!s||s.phase!=='active'||!hollowEligible(p)||!participant(p,s)||!arena(p.location)||!match(e,W,'warden',s)||!staffHeld(p))return false;const v=playerAttack(world,p,e,Date.now(),true);if(v.ok)stats.staffAttacks++;return v.ok||v.reason==='cooldown'}
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.target?.typeId!==W)return;const p=ev.player,e=ev.target;ev.cancel=true;system.run(()=>attackWarden(p,e))})}catch{}
function fight(s,players){const e=boss;if(!match(e,W,'warden',s)){if(save(state(s,'retire')))mark('warden unavailable, reset');return}
 const ps=players.filter(p=>participant(p,s)&&arena(p.location));if(e.getProperty(N+'attack_request')===true){e.setProperty(N+'attack_request',false);const candidates=ps.filter(p=>staffHeld(p)&&dist(p.location,e.location)<=3.2&&p.getEntitiesFromViewDirection({maxDistance:3.2}).some(v=>v.entity.id===e.id));if(candidates.length===1)attackWarden(candidates[0],e)}const targets=combatants(d(),ps).filter(t=>arena(t.e.location));
 if(!ps.length){stopMotion(e);if(Date.now()-s.at>15000&&save(state(s,'retire')))mark('abandoned');return}
 updateHealthTag(e,'巡り手の番人');publishBattle('hollow',ps.map(player=>({player,key:String(s.gen),entities:[e],warning:attack.phase==='windup'?'攻撃に気をつけろ':''})));
 const now=system.currentTick,hp=e.getComponent('minecraft:health')?.currentValue??0;
 if(s.hits>=2&&(hp<=26||ps.some(p=>(p.getComponent('minecraft:health')?.currentValue??20)<=6)||Date.now()-s.at>=45000)){if(save(state(s,'awakening'))){resetAttack();prop(e,'awakening',true);for(const p of ps){sendReadable(p,'番人：もう遅い。世界を生まれ変わらせる！');}}return}
 const a=selectCombatant(targets,e.location,attack.lock,now,{acquire:18,retain:24,hear:4,memory:60,sight:t=>canSee(d(),e.location,t.pos)});attack.lock=a.lock;
 if(attack.phase==='windup'){
  if(now<attack.until)return;
  prop(e,'warning',false);prop(e,'striking',true);
  const t=targets.find(t=>t.id===attack.target);if(t&&hitCombatant('hollow',d(),e,t,5,{reach:3.5,inside:arena,sight:(x,y)=>canSee(d(),x,y)})){stats.hits++;countHit(s)}
  attack.phase='recover';attack.until=now+12;attack.target=null;return
 }
 if(attack.phase==='recover'){if(now<attack.until)return;prop(e,'striking',false);attack.phase='idle'}
 if(!a.target){if(a.goal)move(e,a.goal);else stopMotion(e);return}
 const t=a.target;if(dist(e.location,t.pos)<=3.25&&canSee(d(),e.location,t.pos)){stopMotion(e);faceToward(e,t.pos);resetMotion();attack.phase='windup';attack.until=now+11;attack.target=t.id;prop(e,'warning',true);combatTell('hollow');stats.tells++}else move(e,t.pos)
}
function transform(s){
 // Do not remove a real captive before a distinct physical transformed form
 // is verified. Pending scene can resume after restart without duplication.
 if(!device().on)return false;
 if(!changed){changed=actual(M,'changed',s);if(!changed){
   const loc=q(P.prisoner);if(!captive||!match(captive,C,'captive',s)||dist(captive.location,loc)>1)return false;
   // Use adjacent air for the new entity so the original remains intact if spawn fails.
   const spot={x:813.5,y:-56,z:138.5};if(!bodyClear(d(),spot,.28)||d().getEntities({location:spot,maxDistance:.7}).length)return false;
   changed=d().spawnEntity(M,spot);changed.addTag(tag('changed',s.gen));changed.nameTag='名前をなくした生き物';if(!match(changed,M,'changed',s))throw Error('transformed identity');stats.transformations++;
 }}
 if(captive&&match(captive,C,'captive',s)){try{d().spawnParticle(N+'intro_ink',{...captive.location,y:captive.location.y+1});d().spawnParticle(N+'summon_arrive',changed.location)}catch{}captive.remove();captive=null}
 return match(changed,M,'changed',s)&&!actual(C,'captive',s)
}
function visibleWitness(p,e){
 try{const h=p.getHeadLocation(),v=p.getViewDirection(),t={...e.location,y:e.location.y+.65},len=dist(h,t);if(len<.1||len>18)return false;const dot=((t.x-h.x)*v.x+(t.y-h.y)*v.y+(t.z-h.z)*v.z)/len;return dot>.55&&canSee(d(),p.location,e.location)}catch{return false}
}
const aftermathKey=p=>N+'hollow.aftermath.v1.'+encodeURIComponent(who(p));
function aftermathSeen(p,s){try{const raw=world.getDynamicProperty(aftermathKey(p));if(!raw)return false;const v=JSON.parse(raw);return v.v===1&&v.who===who(p)&&v.gen===s.gen}catch{return false}}
function observeAftermath(s,players){
 for(const p of players){const ch=hollowProgress(p);if(!ch||!['relay','confrontation'].includes(ch.phase)||aftermathSeen(p,s)||participant(p,s)&&arena(p.location)||!changed||!visibleWitness(p,changed))continue;
  if(hollowSave(aftermathKey(p),{v:1,who:who(p),gen:s.gen}))sendReadable(p,'名前をなくした生き物がいる。奥の机の記録を調べよう。')
 }
}
function actualLoss(s,players){
 const proof=players.filter(p=>participant(p,s)&&arena(p.location));
 for(const p of proof){const seen=changed&&visibleWitness(p,changed);const next=witnessLoss(s,who(p),{devicePowered:device().on,captiveChanged:match(changed,M,'changed',s)&&!actual(C,'captive',s),seen:!!seen,inArena:true});if(next&&save(next)){s=next;if(hollowProgress(p)?.phase==='confrontation'&&hollowCommit(p,'loss',s.gen)){sendReadable(p,'セナの名前が消え、目の前の生き物へ変わった。');system.runTimeout(()=>{try{if(hollowEligible(p)&&hollowProgress(p)?.phase==='loss')storyTitle(p,'間に合わなかった',{subtitle:'セナを忘れない',fadeInDuration:3,stayDuration:35,fadeOutDuration:8})}catch{}},16)}}}
 return s
}
function scan(s){boss=actual(W,'warden',s);captive=actual(C,'captive',s);changed=actual(M,'changed',s)}
function tick(){
 if(!ready())return;const players=world.getAllPlayers().filter(p=>hollowEligible(p)&&whole(p.location));if(!players.length)return;const start=Date.now();
 try{
  let s=read();if(!s){mark('corrupt');return}
  if(system.currentTick>=lastScan){scan(s);lastScan=system.currentTick+20}
  if(s.phase==='ready'){
   const entrants=players.filter(p=>arena(p.location)&&['relay','confrontation'].includes(hollowProgress(p)?.phase));if(!entrants.length)return;
   const n=state(s,'reserved',{gen:s.gen+1,members:entrants.map(who),proof:[],hits:0});if(save(n)){resetAttack();mark('reserved')}return
  }
  if(s.phase==='reserved'){
   if(!players.some(p=>arena(p.location))){if(Date.now()-s.at>15000)save(state(s,'retire'));return}
   scan(s);if(!boss){boss=spawn(W,'warden',s,q(P.warden),'巡り手の番人');if(boss)wardenEntrance.begin(boss,s.gen,players.filter(p=>arena(p.location)))};if(!captive)captive=spawn(C,'captive',s,q(P.prisoner),'セナ');
   if(match(boss,W,'warden',s)&&!wardenEntrance.complete(boss,s.gen)){updateHealthTag(boss,'巡り手の番人');publishBattle('hollow',players.filter(p=>arena(p.location)).map(player=>({player,key:String(s.gen),entities:[boss],warning:'番人が立ち上がる…'})));return}
    if(match(boss,W,'warden',s)&&match(captive,C,'captive',s)&&save(state(s,'active'))){s=read();for(const p of players)s=join(p,s);for(const p of players.filter(p=>participant(p,s))){sendReadable(p,'セナ：ここから出して！')}mark('active')}else if(Date.now()-s.at>15000)save(state(s,'retire'));return
  }
  if(s.phase==='active'){for(const p of players)s=join(p,s);fight(s,players);return}
  if(s.phase==='awakening'){if(match(boss,W,'warden',s)){updateHealthTag(boss,'巡り手の番人');publishBattle('hollow',players.filter(p=>participant(p,s)&&arena(p.location)).map(player=>({player,key:String(s.gen),entities:[boss],warning:'装置に向かっている'})))}
   if(!match(boss,W,'warden',s)){if(!device().on)save(state(s,'retire'));else if(transform(s))save(state(s,'disaster'));return}
   if(!device().on){if(verifiedRitual(s)){stopMotion(boss);prop(boss,'awakening',true);faceToward(boss,center(P.objects.device_lamp));powerDevice()}else move(boss,ritualPoint);if(Date.now()-s.at>20000&&!device().on)save(state(s,'retire'));return}
   if(transform(s)&&save(state(s,'disaster'))){mark('physical transformation');for(const p of players.filter(p=>participant(p,s)))sendReadable(p,'装置が光った！ セナがいた場所を見よう。')}return
  }
  if(s.phase==='disaster'||s.phase==='escape'){publishBattle('hollow',[])
   if(!device().on||!match(changed,M,'changed',s)||actual(C,'captive',s)){mark('physical evidence missing');return}
   if(boss&&match(boss,W,'warden',s)){prop(boss,'awakening',false);prop(boss,'retreating',true);if(s.phase==='escape'){const pos=boss.location;if(pos.x<816.2)move(boss,{x:816.5,y:-56,z:126.5});else if(pos.x<824.5)move(boss,{x:824.5,y:-56,z:126.5},whole);else {boss.remove();boss=null}}else stopMotion(boss)}
   s=actualLoss(s,players);if(s.phase==='escape')observeAftermath(s,players);
   if(s.phase==='disaster'&&openGate(P.cellGate)&&openGate(P.exitGate)){if(save(state(s,'escape'))){stats.escapes++;mark('escape open');for(const p of players.filter(p=>hollowProgress(p)?.phase==='loss'))sendReadable(p,'非常口が開いた。いったん外へ！')}}return
  }
  if(s.phase==='retire'){wardenEntrance.clear();
   scan(s);if(device().on){if(transform(s))save(state(s,'disaster'));return}
   for(const e of [boss,captive,changed])if(e&&living(e))e.remove();
   boss=captive=changed=null;resetAttack();if(resetDevice()&&save(state(s,'ready',{members:[],proof:[],hits:0})))stats.retired++;return
  }
 }catch(e){mark('blocked '+String(e).slice(0,90))}finally{const ms=Date.now()-start;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}
}
system.runInterval(tick,2);
try{world.afterEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==W)return;const s=read();if(!s||s.phase!=='active'||!match(ev.hurtEntity,W,'warden',s)||ev.damage<=0)return;const attacker=ev.damageSource?.damagingEntity,players=world.getAllPlayers().filter(p=>hollowEligible(p)&&participant(p,s));if(combatants(d(),players).some(t=>t.e.id===attacker?.id&&currentCombatant(t,d()))){stats.playerHits++;stats.playerDamage+=ev.damage;countHit(s)}})}catch{}
export function hollowHostiles(dim){const s=read();return s?.phase==='active'&&over(dim)&&match(boss,W,'warden',s)&&boss.dimension.id===dim.id&&arena(boss.location)?[{e:boss,wildId:tag('warden',s.gen),slot:{species:'hollow_warden'}}]:[]}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==W)return;const s=read();if(s&&['reserved','awakening','disaster','escape','retire'].includes(s.phase)&&match(ev.hurtEntity,W,'warden',s))ev.cancel=true})}catch{}
export function hollowStoryBlock(b){return ready()&&b?.typeId===N+'survey_tag'&&b.location.x===P.objects.research_record[0]&&b.location.y===P.objects.research_record[1]&&b.location.z===P.objects.research_record[2]}
export function hollowStoryTap(p,b){
 if(!hollowStoryBlock(b)||!hollowEligible(p)||!visibleBlock(p,b.location,.35,4))return false;const s=read(),ch=hollowProgress(p);
 if(!s||s.phase!=='escape'||!device().on||!match(changed,M,'changed',s)||!ch){sendReadable(p,'研究所の記録はまだ確認できない。');return true}
 if(['relay','confrontation'].includes(ch.phase)&&(aftermathSeen(p,s)||visibleWitness(p,changed))){
  if(ch.phase==='relay'||ch.generation<s.gen)hollowCommit(p,'aftermath',s.gen);else if(ch.generation===s.gen)hollowCommit(p,'loss',s.gen);sendReadable(p,'セナが忘れられた人から新しい生き物へ変わることが、実験の記録に残っている。')
 }else if(['loss','escape'].includes(ch.phase))sendReadable(p,'この装置は人の名前を奪う。セナの記憶はまだ残っている。非常口へ。');return true
}
system.runInterval(()=>{if(!ready())return;try{const s=read();if(s?.phase!=='escape'||!P.exitGate.every(a=>typeAt(d(),q(a))===AIR))return;for(const p of world.getAllPlayers())if(hollowEligible(p)&&hollowProgress(p)?.phase==='loss'&&dist(p.location,q(P.playerExit))<4&&hollowCommit(p,'escape',s.gen))sendReadable(p,'研究所から脱出した。セナを忘れず、装置を止める方法を探そう。')}catch{}},10);
export function hollowEncounterStatus(){const s=read();return {ready:ready(),state:s,health,stats:{...stats},entrance:{...wardenEntrance.status(),emerging:bossEmerging(boss)},actors:{warden:boss?.location??null,captive:captive?.location??null,changed:changed?.location??null},physical:ready()?{device:device(),cell:gateTypes(P.cellGate),exit:gateTypes(P.exitGate)}:null}}

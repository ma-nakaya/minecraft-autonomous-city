import {createBossEntrance,bossEmerging} from './boss_entrance.js';
const regentEntrance=createBossEntrance('regent');
import {storyTitle} from './story_title.js';
import {grantFinalReward,finalRewardRecord} from './final_reward.js';
import {world,system,EquipmentSlot} from '@minecraft/server';
import {GROUND_FINAL_ENGINE as P} from './ground_final_engine_plan.js';
import {groundTileReady} from './ground_tile.js';
import {recoveryProgress} from './outpost_residents.js';
import {hollowEligible,hollowSave} from './hollow_relay.js';
import {finalKey,finalRead,finalAdvance,shotProof,latchedProof,entryProof,phaseForHP,shieldWindow,preHurtHealth,damageAllowance,finishProof,completionMode,pulseHit,finalEntranceDecision,phaseShiftTicks,finalRecoveryTicks} from './final_rules.js';
import {principal} from './exploration_rules.js';
import {getActiveSummon} from './summon_ledger.js';
import {activeCompanion} from './trial_rules.js';
import {living,combatants,currentCombatant,selectCombatant,hitCombatant,combatTell} from './combat_targets.js';
import {bodyClear,clearLine,canSee,nextMotion,stopMotion,faceToward,planWalkSteps,typeAt} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {visibleBlock} from './investigation.js';
import {publishBattle} from './battle_display.js';
import {updateHealthTag} from './entity_health_tag.js';
import {playerAttack} from './summon_game.js';
import {isStaff} from './staff_rules.js';
const N='lanternmap:',K=N+'final.encounter.v1',GK=N+'final.gate.v1',T=N+'final_regent',AIR='minecraft:air',RED='minecraft:redstone_block',STONE=N+'stone',METAL=N+'metal',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),center=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),who=p=>principal(p.name),read=k=>world.getDynamicProperty(k);
const ready=()=>groundTileReady(P.id),eligible=p=>hollowEligible(p)&&recoveryProgress(p)?.phase==='ready';
const whole=p=>p.x>=896&&p.x<=975.9&&p.z>=116&&p.z<=142&&p.y>=-60&&p.y<=-44;
const arena=p=>p.x>=929&&p.x<=953.9&&p.z>=116&&p.z<=141.9&&p.y>=-56.4&&p.y<=-47;
const entrance=p=>p.x>=914&&p.x<=924.9&&p.z>=119&&p.z<139.9&&p.y>=-57&&p.y<=-50;
const save=s=>hollowSave(K,s);
export function finalProgress(p){try{return ready()&&eligible(p)?finalRead(read(finalKey(p.name)),p.name):null}catch{return null}}
function advance(p,event,gen=0,contributed=false){return hollowSave(finalKey(p.name),finalAdvance(finalProgress(p),event,true,gen,contributed))}
function encounter(){const raw=read(K);if(raw===undefined)return {v:1,gen:0,phase:'ready',at:0,members:[],contributors:[],shield:-1,until:0,death:false};try{const s=JSON.parse(raw);return s.v===1&&Number.isSafeInteger(s.gen)&&s.gen>=0&&['ready','reserved','active','retiring','shutdown','finished'].includes(s.phase)&&Number.isSafeInteger(s.at)&&Array.isArray(s.members)&&Array.isArray(s.contributors)&&s.members.every(w=>principal(w)===w)&&s.contributors.every(w=>s.members.includes(w))&&new Set(s.members).size===s.members.length&&new Set(s.contributors).size===s.contributors.length&&[-1,0,1,2].includes(s.shield)&&Number.isSafeInteger(s.until)&&typeof s.death==='boolean'&&(s.death===['shutdown','finished'].includes(s.phase))?s:null}catch{return null}}
function gateState(){const raw=read(GK);if(raw===undefined)return {v:1,phase:'closed'};try{const s=JSON.parse(raw);return s.v===1&&['closed','pending','open'].includes(s.phase)?s:null}catch{return null}}
const groups=['north','south','shield_a','shield_b','shield_c'],names=['shield_a','shield_b','shield_c'];
const same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2];
const gateTypes=xs=>xs.map(a=>typeAt(d(),q(a)));
function gates(xs,want){const ts=gateTypes(xs);if(ts.some(t=>t!==METAL&&t!==AIR))return false;if(want===METAL&&(world.getAllPlayers().some(p=>p.dimension.id===d().id&&xs.some(a=>dist(p.location,center(a))<1.4))||xs.some(a=>d().getEntities({location:center(a),maxDistance:1.25}).some(living))))return false;for(let i=0;i<xs.length;i++)if(ts[i]!==want)d().getBlock(q(xs[i])).setType(want);return gateTypes(xs).every(t=>t===want)}
function physical(name){try{const dim=d(),wire=dim.getBlock(q(P.objects[name+'_wire'])),target=typeAt(dim,q(P.objects[name+'_target']));return {target,wire:wire?.typeId==='minecraft:redstone_wire'?wire.permutation.getState('redstone_signal'):null,lamp:typeAt(dim,q(P.objects[name+'_lamp'])),relay:typeAt(dim,q(P.objects[name+'_relay']))}}catch{return null}}
function setRelay(a,want,other){const t=typeAt(d(),q(a));if(t===want)return true;if(t!==other)return false;d().getBlock(q(a)).setType(want);return typeAt(d(),q(a))===want}
const latch=(name,on)=>setRelay(P.objects[name+'_relay'],on?RED:STONE,on?STONE:RED);
function plateInfo(){try{const dim=d(),plate=typeAt(dim,q(P.objects.weight_socket)),w=dim.getBlock(q(P.objects.weight_wire));return {plate,plateWire:w?.typeId==='minecraft:redstone_wire'?w.permutation.getState('redstone_signal'):null,plateRelay:typeAt(dim,q(P.objects.weight_relay)),plateLamp:typeAt(dim,q(P.objects.weight_lamp))}}catch{return null}}
function plateHolders(ps){const a=P.objects.weight_socket,at=center(a);return combatants(d(),ps).filter(t=>currentCombatant(t,d())&&t.e.isOnGround&&Math.abs(t.e.location.x-at.x)<=.35&&Math.abs(t.e.location.z-at.z)<=.35&&Math.abs(t.e.location.y-a[1])<=.28)}
function plateRelay(on){if(on&&plateInfo()?.plate!=='minecraft:stone_pressure_plate')return false;return setRelay(P.objects.weight_relay,on?RED:'minecraft:stone_bricks',on?'minecraft:stone_bricks':RED)}
let boss=null,scanAt=0,attack={phase:'idle',until:0,lock:null,target:null},motion={goal:null,route:[],job:null,delay:0},idleAt=0,phaseNotice=-1,threat=null,retargetAt=0,pulseAt=0,phaseShiftUntil=0;
const waitingCompanion=new Map(),shots=new Map(),prior=new Map(),stats={shots:0,latches:0,opens:0,spawns:0,hits:0,pulses:0,damage:0,summonDamage:0,summonHits:0,companionVictims:0,arrowContacts:0,arrowHits:0,arrowDamage:0,retargets:0,shieldBlocks:0,arrowShieldBlocks:0,hurtSourceRejected:0,hurtPhaseRejected:0,hurtPhysicalRejected:0,arrowNoDamage:0,defeats:0,finishes:0,maxMs:0,over40:0};
function shot(name,p){if(!eligible(p)||dist(p.location,center(P.objects[name+'_target']))<3||dist(p.location,center(P.objects[name+'_target']))>24)return;const v=finalProgress(p);if((names.includes(name)?v?.phase==='challenge'&&arena(p.location):v?.phase==='new'&&entrance(p.location)))shots.set(name,{p,until:system.currentTick+18})}
try{world.afterEvents.projectileHitBlock.subscribe(ev=>{if(!ready()||ev.projectile?.typeId!=='minecraft:arrow')return;const tag=groups.find(k=>same(ev.getBlockHit()?.block,P.objects[k+'_target']));if(tag)shot(tag,ev.source??ev.projectile.getComponent('minecraft:projectile')?.owner)})}catch{}
function checkShot(name){const v=physical(name);if(!v)return null;const level=Number.isInteger(v.wire)?v.wire:0,rise=level>=7&&(prior.get(name)??0)<7;prior.set(name,level);
 if(rise)for(const e of d().getEntities({type:'minecraft:arrow',location:center(P.objects[name+'_target']),maxDistance:1.12}))shot(name,e.getComponent('minecraft:projectile')?.owner)
 const a=shots.get(name);if(!a)return null;if(a.until<system.currentTick){shots.delete(name);return null}
 if(!shotProof({...v,eligible:eligible(a.p),nativeArrow:true}))return null;shots.delete(name);stats.shots++;return a.p
}
function entryTick(ps){const near=ps.filter(p=>entrance(p.location)),g=gateState();if(!g)return;const h=plateHolders(near);if(!plateRelay(h.length>0))return;
 for(const name of ['north','south']){if(g.phase==='closed'&&checkShot(name)&&latch(name,true))stats.latches++}
 const v=plateInfo();if(g.phase==='closed'&&entryProof({north:physical('north'),south:physical('south'),...v,holder:h.length>0})){if(!hollowSave(GK,{v:1,phase:'pending'}))return}
 if(gateState()?.phase==='pending'&&gates(P.gate,AIR)&&hollowSave(GK,{v:1,phase:'open'}))stats.opens++;
 if(gateState()?.phase==='open'&&gateTypes(P.gate).every(t=>t===AIR)&&latchedProof(physical('north'))&&latchedProof(physical('south')))for(const p of near)if(finalProgress(p)?.phase==='new'&&advance(p,'entry'))sendReadable(p,'扉が開いた。奥の装置を止めよう。')
}
const tag=gen=>'final:regent:'+gen,identity=(e,s)=>{try{return !!e&&e.typeId===T&&e.hasTag(tag(s.gen))}catch{return false}},matched=(e,s)=>living(e)&&identity(e,s);
function find(s){const es=d().getEntities({type:T,location:q(P.boss),maxDistance:36});const own=es.filter(e=>matched(e,s));if(es.length!==own.length||own.length>1)throw Error('final regent identity conflict');return own[0]??null}
function prop(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function resetMotion(){motion={goal:null,route:[],job:null,delay:0}}
function stopAttack(){waitingCompanion.clear();threat=null;retargetAt=0;pulseAt=0;phaseShiftUntil=0;attack={phase:'idle',until:0,lock:null,target:null};resetMotion();if(living(boss)){stopMotion(boss);for(const k of ['warning','striking','pulse','phase_shift'])prop(boss,k,false)}}
function move(e,t){const loc=e.location,dim=d();if(!arena(t)||dist(loc,t)<.3){stopMotion(e);resetMotion();return}
 if(!motion.goal||dist(motion.goal,t)>.8){resetMotion();motion.goal=t}
 if(Math.abs(loc.y-t.y)<.2&&clearLine(dim,loc,t)){const dx=t.x-loc.x,dz=t.z-loc.z,n=Math.hypot(dx,dz),speed=Math.min(.23,Math.max(.035,n*.2)),v=e.getVelocity();if(n>.02&&bodyClear(dim,{x:loc.x+dx/n*Math.min(.55,n),y:loc.y,z:loc.z+dz/n*Math.min(.55,n)})){e.applyImpulse({x:dx/n*speed-v.x,y:0,z:dz/n*speed-v.z});faceToward(e,t);return}}
 if(motion.job){const x=motion.job.next();if(x.done){motion.job=null;motion.route=x.value??[];if(!motion.route.length)motion.delay=system.currentTick+20}return}
 if(!motion.route.length){stopMotion(e);if(system.currentTick>=motion.delay)motion.job=planWalkSteps(dim,loc,t,{maxNodes:300,nodesPerSlice:10,allow:arena});return}
 while(motion.route.length&&dist(loc,motion.route[0])<.1)motion.route.shift();if(motion.route.length&&!nextMotion(e,dim,motion.route[0]).ok){resetMotion();stopMotion(e)}
}
function playerMember(p,s){if(!s)return false;const v=finalProgress(p);return s.members.includes(who(p))&&v?.phase==='challenge'&&v.generation===s.gen}
function rebind(p,s){const v=finalProgress(p);if(v?.phase==='entry')return advance(p,'challenge',s.gen);if(v?.phase==='challenge'&&v.generation<s.gen)return hollowSave(finalKey(p.name),{...v,generation:s.gen});return v?.generation===s.gen}
function join(ps,s){for(const p of ps.filter(p=>arena(p.location)&&['entry','challenge'].includes(finalProgress(p)?.phase))){if(!s.members.includes(who(p))){const n={...s,members:[...s.members,who(p)]};if(save(n))s=n}if(s.members.includes(who(p)))rebind(p,s)}return s}
const hp=e=>e?.getComponent('minecraft:health')?.currentValue??0;
function shieldOpen(s,e,health=hp(e)){const phase=phaseForHP(health);return phase!==null&&shieldWindow({hp:health,phase,latched:latchedProof(physical(names[phase])),now:Date.now(),until:s.until})&&s.shield===phase}
const staffHeld=p=>isStaff(p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId);
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.target?.typeId!==T)return;const p=ev.player,e=ev.target;ev.cancel=true;system.run(()=>{const s=encounter();if(s?.phase==='active'&&playerMember(p,s)&&arena(p.location)&&staffHeld(p)&&matched(e,s))playerAttack(world,p,e,Date.now(),true)})})}catch{}
function fight(s,ps){
 const e=boss;if(!matched(e,s)){if(save({...s,phase:'retiring',at:Date.now()}))stopAttack();return}
 const players=ps.filter(p=>playerMember(p,s)&&arena(p.location));if(!players.length){stopMotion(e);if(!idleAt)idleAt=Date.now();if(Date.now()-idleAt>15000)save({...s,phase:'retiring',at:Date.now()});return}idleAt=0;
 if(e.getProperty(N+'attack_request')===true){e.setProperty(N+'attack_request',false);const candidates=players.filter(p=>staffHeld(p)&&dist(p.location,e.location)<3.3&&p.getEntitiesFromViewDirection({maxDistance:3.3}).some(v=>v.entity.id===e.id));if(candidates.length===1)playerAttack(world,candidates[0],e,Date.now(),true)}
 const phase=phaseForHP(hp(e));if(phase===null)return;
 if(phaseNotice!==phase){const ticks=phaseShiftTicks(phaseNotice,phase);phaseNotice=phase;if(ticks){stopAttack();phaseShiftUntil=system.currentTick+ticks;prop(e,'phase_shift',true);stats.phaseShifts=(stats.phaseShifts??0)+1;try{d().spawnParticle(N+'opening_glint',{...e.location,y:e.location.y+2});for(const p of players)p.playSound('random.orb',{volume:.75,pitch:.65})}catch{}}for(const p of players)sendReadable(p,'光る導線を弓で狙おう。盾が消えたら攻めるチャンス。')}
 for(const name of names)if(name!==names[phase]||s.shield===phase&&Date.now()>s.until)latch(name,false);
 const shooter=checkShot(names[phase]);if(shooter&&latch(names[phase],true)){const n={...s,shield:phase,until:Date.now()+32000};if(save(n)){s=n;stats.latches++;sendReadable(shooter,'盾を止めた！')}}
 const open=shieldOpen(s,e);prop(e,'shielded',!open);updateHealthTag(e,'巡り手の長 レグナ');publishBattle('final',players.map(player=>({player,key:String(s.gen),entities:[e],warning:phaseShiftUntil>system.currentTick?'盾を構え直している！':attack.phase==='pulse'?'岩陰に隠れよう':open?'盾が消えた':'導線を弓で狙う'})));
 if(phaseShiftUntil>system.currentTick){stopMotion(e);return}if(phaseShiftUntil){phaseShiftUntil=0;prop(e,'phase_shift',false)}
 const ts=combatants(d(),players).filter(t=>arena(t.e.location)),now=system.currentTick;
 const attacker=threat&&now-threat.tick<=35&&now>=retargetAt&&ts.find(t=>t.id===threat.id&&dist(t.pos,e.location)<10&&canSee(d(),e.location,t.pos));
 if(attacker&&attack.phase==='idle'&&attack.lock?.id!==attacker.id){attack.lock={id:attacker.id,last:{...attacker.pos},until:now+70};retargetAt=now+60;stats.retargets++}
 const a=selectCombatant(ts,e.location,attack.lock,now,{acquire:20,retain:26,hear:4,memory:70,sight:t=>canSee(d(),e.location,t.pos)});attack.lock=a.lock;
 if(attack.phase==='windup'||attack.phase==='pulse'){if(now<attack.until)return;const wasPulse=attack.phase==='pulse';prop(e,'warning',false);if(wasPulse){
  prop(e,'pulse',true);for(const t of ts){const equipped=t.kind==='player'?t.e.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Chest)?.typeId:null;const dmg=pulseHit({distance:dist(t.pos,e.location),covered:!canSee(d(),e.location,t.pos),equipped});if(dmg&&hitCombatant('final',d(),e,t,dmg,{reach:12,inside:arena,sight:canSee.bind(null,d())})){stats.hits++;stats.pulses++;if(t.kind==='summon')stats.companionVictims++}}
 }else{prop(e,'striking',true);const t=ts.find(t=>t.id===attack.target);if(t&&hitCombatant('final',d(),e,t,4+phase,{reach:3.5,inside:arena,sight:canSee.bind(null,d())})){stats.hits++;if(t.kind==='summon')stats.companionVictims++}}
 attack.phase='recover';attack.until=now+finalRecoveryTicks(phase,wasPulse);return}
 if(attack.phase==='recover'){if(now<attack.until)return;prop(e,'pulse',false);prop(e,'striking',false);attack.phase='idle'}
 if(a.target){const t=a.target,range=dist(e.location,t.pos);if(range>3.3&&range<12&&phase>0&&now>=pulseAt&&now%3===0){stopMotion(e);attack.phase='pulse';attack.until=now+23;pulseAt=now+110;prop(e,'warning',true);prop(e,'pulse',true);combatTell('final');for(const p of players)sendReadable(p,'強い波が来る。柱の陰へ！')}else if(range<3.3&&canSee(d(),e.location,t.pos)){stopMotion(e);faceToward(e,t.pos);attack.phase='windup';attack.until=now+(phase===0?18:phase===1?16:14);attack.target=t.id;prop(e,'warning',true);combatTell('final')}else move(e,t.pos)}else if(a.goal)move(e,a.goal);else stopMotion(e)
}
function engine(){return {engineRelay:typeAt(d(),q(P.objects.engine_relay)),engineLamp:typeAt(d(),q(P.objects.engine_lamp)),exitTypes:gateTypes(P.exitGate)}}
function finished(s){return finishProof({nativeDeath:s.death,verifiedIdentity:s.death,health:s.death?0:96,...engine()})}
function complete(p,s,witnessed){const v=finalProgress(p);if(!v||!finished(s))return false;const mode=completionMode({eligible:eligible(p),contributed:s.contributors.includes(who(p)),witnessed,physical:true});if(!mode)return false;
 if(v.phase==='entry'&&!advance(p,'challenge',s.gen))return false;
 if(finalProgress(p)?.phase==='challenge'&&finalProgress(p).generation!==s.gen&&!rebind(p,s))return false;
 if(finalProgress(p)?.phase==='challenge'&&advance(p,'finished',s.gen,mode==='battle')){stats.finishes++;sendReadable(p,'装置は止まった。セナたちの記憶を、これからも守っていこう。');system.runTimeout(()=>{try{if(p.isValid&&['finished','memorial'].includes(finalProgress(p)?.phase))storyTitle(p,'失われた世界',{subtitle:'新しい明日へ',fadeInDuration:8,stayDuration:44,fadeOutDuration:12})}catch{}},16);return true}return false
}
let lastFault='';function tick(){if(!ready())return;const ps=world.getAllPlayers().filter(p=>eligible(p)&&whole(p.location));const t=Date.now();try{
 if(ps.some(p=>entrance(p.location)))entryTick(ps);else if(system.currentTick%20===0)plateRelay(false);
 let s=encounter();if(!s)return;if(!ps.length){if(s.phase==='active'||s.phase==='reserved'){if(!idleAt)idleAt=t;if(t-idleAt>15000&&save({...s,phase:'retiring',at:t}))stopAttack()}return}
 if(system.currentTick>=scanAt&&s.phase!=='shutdown'&&s.phase!=='finished'){scanAt=system.currentTick+20;boss=find(s)}
 if(s.phase==='ready'){const entrants=ps.filter(p=>arena(p.location)&&['entry','challenge'].includes(finalProgress(p)?.phase));if(!entrants.length)return;if(save({...s,phase:'reserved',gen:s.gen+1,at:t,members:entrants.map(who),contributors:[],until:0,shield:-1,death:false})){stopAttack();phaseNotice=-1}return}
 if(s.phase==='reserved'){if(!ps.some(p=>arena(p.location))){if(t-s.at>15000)save({...s,phase:'retiring',at:t});return}
  boss=find(s);if(!boss&&bodyClear(d(),q(P.boss),.45)&&!d().getEntities({location:q(P.boss),maxDistance:1.2}).length){boss=d().spawnEntity(T,q(P.boss));boss.addTag(tag(s.gen));if(!matched(boss,s)){boss.remove();boss=null;return}boss.nameTag='巡り手の長 レグナ';prop(boss,'shielded',true);regentEntrance.begin(boss,s.gen,ps.filter(p=>arena(p.location)));stats.spawns++}
  if(matched(boss,s)&&!regentEntrance.complete(boss,s.gen)){updateHealthTag(boss,'巡り手の長 レグナ');publishBattle('final',ps.filter(p=>arena(p.location)).map(player=>({player,key:String(s.gen),entities:[boss],warning:'目を覚ます…'})));return}
   const entrants=ps.filter(p=>arena(p.location)),outside=[];
   for(const p of entrants){
    const a=getActiveSummon(world,p),bound=a.ok&&a.creature?activeCompanion(world,p,Infinity,false):null;
    if(a.ok&&a.creature&&(!bound||!arena(bound.entity.location))){
     outside.push(p);const old=waitingCompanion.get(p.id)??{seen:0,told:0};if(t-old.told>=4000){sendReadable(p,'相棒がまだ外にいる。近くに来るまで待つか、笛で呼び直そう。');old.told=t}waitingCompanion.set(p.id,{seen:t,told:old.told});
    }else if(!a.ok||!a.creature&&t-(waitingCompanion.get(p.id)?.seen??0)<2500)outside.push(p);
   }
   const decision=finalEntranceDecision({elapsed:t-s.at,companionOutside:outside.length>0,entranceDone:matched(boss,s)});
   if(decision==='start'&&gates(P.battleGate,METAL)&&save({...s,phase:'active',at:t})){waitingCompanion.clear();s=join(ps,encounter());for(const p of ps.filter(p=>playerMember(p,s))){sendReadable(p,'レグナ：古い世界を終わらせる。人が消えても命は続く。')}}else if(decision==='retire')save({...s,phase:'retiring',at:t});return}
 if(s.phase==='active'){s=join(ps,s);fight(s,ps);return}
 if(s.phase==='retiring'){regentEntrance.clear();boss=find(s);if(matched(boss,s))boss.remove();boss=null;stopAttack();if(names.every(n=>latch(n,false))&&gates(P.battleGate,AIR)&&save({...s,phase:'ready',at:t,members:[],contributors:[],shield:-1,until:0,death:false}))idleAt=0;return}
 if(s.phase==='shutdown'){publishBattle('final',[]);if(!setRelay(P.objects.engine_relay,METAL,RED))return;if(engine().engineLamp!=='minecraft:redstone_lamp')return;if(!gates(P.exitGate,AIR)||!gates(P.battleGate,AIR))return;if(finished(s)&&save({...s,phase:'finished',at:t})){stats.defeats++;for(const p of ps.filter(p=>arena(p.location)))complete(p,encounter(),true)}return}
 if(s.phase==='finished'){if(!finished(s))return;for(const p of ps.filter(p=>arena(p.location)&&s.contributors.includes(who(p))))complete(p,s,true)}
 }catch(e){const v=String(e).slice(0,100);if(v!==lastFault){lastFault=v;console.warn('[lanternmap] finale paused '+v)}}finally{const ms=Date.now()-t;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(tick,2);
let clampId=null;
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==T)return;if(String(ev.damageSource?.cause)==='projectile'){ev.cancel=true;return}const s=encounter(),e=ev.hurtEntity;const ps=world.getAllPlayers().filter(p=>eligible(p)&&playerMember(p,s??{members:[]}));const a=combatants(d(),ps).find(t=>t.e.id===ev.damageSource?.damagingEntity?.id&&currentCombatant(t,d()));const projected=hp(e),before=preHurtHealth(projected,ev.damage);if(s?.phase!=='active'||!identity(e,s)||!a||!arena(a.e.location)||before===null||!shieldOpen(s,e,before)){ev.cancel=true;stats.shieldBlocks++;if(!a||!arena(a.e.location))stats.hurtSourceRejected++;else if(s?.phase!=='active'||!identity(e,s))stats.hurtPhaseRejected++;else stats.hurtPhysicalRejected++;stats.lastHurtReject={projected,before,amount:ev.damage,cause:String(ev.damageSource?.cause),entity:ev.damageSource?.damagingEntity?.typeId??null,matched:identity(e,s),source:!!a,inside:!!a&&arena(a.e.location),phase:phaseForHP(before),shield:s?.shield,until:s?.until,now:Date.now()};return}
 const amount=damageAllowance(before,ev.damage,true);if(amount<=0){ev.cancel=true;return}if(amount<ev.damage){if(clampId===e.id){ev.cancel=true;return}ev.cancel=true;clampId=e.id;system.run(()=>{try{const current=encounter();if(current?.phase==='active'&&matched(e,current)&&shieldOpen(current,e))e.applyDamage(amount,{cause:'entityAttack',damagingEntity:a.e})}finally{clampId=null}})}
 })}catch{}
// Some Bedrock clients report a real projectile contact without native HP
// loss on scripted boss entities. Each verified arrow impact has exactly one
// authoritative damage transaction; vanilla projectile damage is cancelled above.
const finalArrows=new Map();
try{world.afterEvents.projectileHitEntity.subscribe(ev=>{
 try{if(ev.projectile?.typeId!=='minecraft:arrow')return;const hit=ev.getEntityHit()?.entity;if(hit?.typeId!==T)return;
 const s=encounter(),p=ev.source??ev.projectile.getComponent('minecraft:projectile')?.owner;
 if(!s||s.phase!=='active'||!matched(hit,s)||!p||p.typeId!=='minecraft:player'||!eligible(p)||!playerMember(p,s)||!arena(p.location)||dist(p.location,hit.location)>28)return;
 const id=ev.projectile.id,now=Date.now();if(finalArrows.has(id))return;for(const [k,v] of finalArrows)if(v<now)finalArrows.delete(k);if(finalArrows.size>=512)return;finalArrows.set(id,now+120000);stats.arrowContacts++;
 const arrow=ev.projectile;system.run(()=>{try{if(arrow.isValid)arrow.remove();const current=encounter();if(!current||current.phase!=='active'||current.gen!==s.gen||!matched(hit,current)||!eligible(p)||!playerMember(p,current)||!arena(p.location))return;if(!shieldOpen(current,hit)){stats.shieldBlocks++;stats.arrowShieldBlocks++;stats.lastArrowShieldReject={hp:hp(hit),phase:phaseForHP(hp(hit)),shield:current.shield,until:current.until,now:Date.now(),signal:physical(names[phaseForHP(hp(hit))])};return}
 const before=hp(hit),amount=damageAllowance(before,6,true);if(amount>0){const applied=hit.applyDamage(amount,{cause:'entityAttack',damagingEntity:p}),dealt=Math.max(0,before-hp(hit));if(applied&&dealt>0){stats.arrowHits++;stats.arrowDamage+=dealt}else stats.arrowNoDamage++}
 }catch(err){stats.lastArrowError=String(err).slice(0,200)}})
 }catch(err){stats.lastArrowEventError=String(err).slice(0,200)}
})}catch{}
try{world.afterEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==T||ev.damage<=0)return;const s=encounter();if(s?.phase!=='active'||!matched(ev.hurtEntity,s))return;const a=combatants(d(),world.getAllPlayers().filter(p=>eligible(p)&&playerMember(p,s))).find(t=>t.e.id===ev.damageSource?.damagingEntity?.id&&currentCombatant(t,d()));if(!a)return;stats.damage+=ev.damage;threat={id:a.id,tick:system.currentTick};if(a.kind==='summon'){stats.summonHits++;stats.summonDamage+=ev.damage}const w=who(a.owner);if(!s.contributors.includes(w))save({...s,contributors:[...s.contributors,w]})})}catch{}
try{world.afterEvents.entityDie.subscribe(ev=>{if(ev.deadEntity?.typeId!==T)return;const s=encounter();if(s?.phase!=='active'||!ev.deadEntity.hasTag(tag(s.gen))||s.shield!==2)return;
 const a=combatants(d(),world.getAllPlayers().filter(p=>eligible(p)&&playerMember(p,s))).find(t=>t.e.id===ev.damageSource?.damagingEntity?.id&&currentCombatant(t,d()));if(!a)return;const w=who(a.owner);save({...s,phase:'shutdown',at:Date.now(),death:true,contributors:[...new Set([...s.contributors,w])]});boss=null;stopAttack()})}catch{}
export function finalHostiles(dim){const s=encounter();return s?.phase==='active'&&matched(boss,s)&&boss.dimension.id===dim.id&&arena(boss.location)?[{e:boss,wildId:tag(s.gen),slot:{species:'final_regent'}}]:[]}
export function finalBlock(b){return ready()&&['overworld','minecraft:overworld'].includes(b?.dimension?.id)&&['clue','engine_core','memorial_record','world_map'].some(k=>same(b,P.objects[k]))&&b.typeId===N+'survey_tag'}
export function finalTap(p,b){if(!finalBlock(b)||!eligible(p)||!visibleBlock(p,b.location,.35,4))return false;const mark=same(b,P.objects.engine_core)?'final_record':same(b,P.objects.memorial_record)?'final_memorial':null;if(mark){const key=N+'ground_tile.'+mark+'.v1.'+encodeURIComponent(who(p));world.setDynamicProperty(key,who(p));if(read(key)!==who(p))return false}const s=encounter();if(same(b,P.objects.clue)){sendReadable(p,'ふたつの光を弓でともせ。足場に立つと扉が開く。矢が足りないときは砦の工房へ。近くで光る石を採れる。');return true}if(!s||s.phase!=='finished'||!finished(s)){sendReadable(p,'装置はまだ動いている。');return true}if(same(b,P.objects.memorial_record)||same(b,P.objects.world_map)){complete(p,s,true);if(finalProgress(p)?.phase==='finished'&&advance(p,'memorial',s.gen))sendReadable(p,'セナは新しい命になった。人も相棒も、これからの世界を歩いていく。海の向こうには、まだ知らない土地がある。');if(finalProgress(p)?.phase==='memorial')grantFinalReward(p,s.gen);return true}return true}
export function finalStatus(){return {ready:ready(),gate:gateState(),state:encounter(),boss:living(boss)?{loc:boss.location,hp:hp(boss),emerging:bossEmerging(boss)}:null,physical:ready()?{signals:groups.map(k=>({k,...physical(k)})),plate:plateInfo(),gate:gateTypes(P.gate),battleGate:gateTypes(P.battleGate),engine:engine()}:null,stats:{...stats},phaseShift:{active:phaseShiftUntil>system.currentTick,remaining:Math.max(0,phaseShiftUntil-system.currentTick)},entrance:regentEntrance.status()}}
export function finalProtected(x,dim){return ready()&&['overworld','minecraft:overworld'].includes(dim?.id)&&x.x>=905&&x.x<=970&&x.z>=116&&x.z<=142&&x.y>=-60&&x.y<=-44}

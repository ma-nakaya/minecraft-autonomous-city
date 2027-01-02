import {world,system,EquipmentSlot} from '@minecraft/server';
import {GROUND_GUARD_OUTPOST as P} from './ground_guard_outpost_plan.js';
import {groundTileReady} from './ground_tile.js';
import {hollowProgress} from './hollow_relay.js';
import {recoveryKey,recoveryRead,recoveryAdvance,RECOVERY_COAT} from './recovery_rules.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {bodyClear,canSee,clearLine,nextMotion,stopMotion,faceToward,planWalkSteps} from './navigation.js';
import {living} from './combat_targets.js';
import {groundMode} from './ocean.js';
import {sendReadable} from './display_ja.js';
import {tradeAtCounter} from './trade_venue.js';
import {openWestShop} from './economy.js';
const N='lanternmap:',T=N+'outpost_resident',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const ready=()=>groundTileReady(P.id),valid=p=>{try{return living(p)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&['overworld','minecraft:overworld'].includes(p.dimension.id)}catch{return false}};
const read=k=>world.getDynamicProperty(k);
function save(k,s){if(!k||!s)return false;try{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return read(k)===raw}catch{return false}}
export function recoveryProgress(p){try{return ready()&&hollowProgress(p)?.phase==='escape'?recoveryRead(read(recoveryKey(p.name)),p.name):null}catch{return null}}
export function recoveryCommit(p,op){return save(recoveryKey(p.name),recoveryAdvance(recoveryProgress(p),op,true))}
const defs=[['mira','ミラ',0,P.miraHome,P.mira],['gal','ガル',1,P.smithHome,P.smith],['trade','ノア',2,P.traderHome,P.trader]];
const actors=defs.map(([id,name,variant,home,work])=>({id,name,variant,home:q(home),work:q(work),e:null,route:[],job:null,talk:0,goal:null,retry:0,walks:0}));
const key=a=>N+'outpost.actor.v1.'+a.id,tag=(a,r)=>'outpost:'+a.id+':'+r.gen;
const match=(a,e,r)=>{try{return !!r&&living(e)&&e.typeId===T&&e.hasTag(tag(a,r))}catch{return false}};
const reset=a=>{a.route=[];a.job=null;a.goal=null;a.retry=0};
const sync=(e,k,v)=>{try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}};
function scan(){if(!ready())return;const dim=d(),ps=world.getAllPlayers().filter(valid);
 for(const a of actors)try{
  if(!ps.some(p=>dist(p.location,a.home)<35)){if(a.e&&living(a.e))stopMotion(a.e);a.e=null;reset(a);continue}
  const r=slotRecord(read(key(a)));if(!r)continue;const all=dim.getEntities({type:T,location:a.home,maxDistance:45}).filter(e=>e.getTags().some(t=>t.startsWith('outpost:'+a.id+':'))),es=all.filter(e=>match(a,e,r));
  if(es.length!==all.length||es.length>1){a.e=null;continue}const op=spawnDecision(r,es.length,Date.now(),true);
  if(op==='confirm'&&!save(key(a),{...r,phase:'alive'}))continue;
  if(es.length===1){if(a.e?.id!==es[0].id)sync(es[0],'talk_request',false);a.e=es[0];continue}
  a.e=null;if(op!=='spawn'||!bodyClear(dim,a.home)||ps.some(p=>dist(p.location,a.home)<1.5)||dim.getEntities({location:a.home,maxDistance:.9}).length)continue;
  const n=prepareSpawn(r);if(!save(key(a),n))continue;const e=dim.spawnEntity(T,a.home);e.addTag(tag(a,n));e.nameTag=a.name;e.setProperty(N+'variant',a.variant);if(match(a,e,n)&&save(key(a),{...n,phase:'alive'}))a.e=e
 }catch{}
}
function walk(a,target){const e=a.e,loc=e.location;if(dist(loc,target)<.15){reset(a);stopMotion(e);return true}
 if(!a.goal||dist(a.goal,target)>.3){reset(a);a.goal=target}
 if(world.getAllPlayers().some(p=>valid(p)&&dist(p.location,loc)<.9&&dist(p.location,target)<dist(loc,target))){stopMotion(e);return false}
 if(Math.abs(loc.y-target.y)<.2&&clearLine(d(),loc,target)&&nextMotion(e,d(),target).ok){a.walks++;return false}
 if(a.job){const x=a.job.next();if(x.done){a.job=null;a.route=x.value??[];if(!a.route.length)a.retry=system.currentTick+40}return false}
 if(!a.route.length){stopMotion(e);if(system.currentTick<a.retry)return false;a.job=planWalkSteps(d(),loc,target,{maxNodes:220,nodesPerSlice:10,allow:p=>p.x>=840&&p.x<=877&&p.z>=115&&p.z<=146&&p.y>=-61&&p.y<=-50});return false}
 while(a.route.length&&dist(loc,a.route[0])<.1)a.route.shift();if(a.route.length&&nextMotion(e,d(),a.route[0]).ok)a.walks++;else reset(a);return false
}
function coat(p){try{return p.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Chest)?.typeId===RECOVERY_COAT}catch{return false}}
export function outpostTap(p,e){try{
 if(e?.typeId!==T||!valid(p))return false;const a=actors.find(a=>a.e?.id===e.id&&match(a,e,slotRecord(read(key(a)))));if(!a||dist(p.location,e.location)>4||!canSee(d(),p.location,e.location))return false;
 if(Date.now()<a.talk)return true;a.talk=Date.now()+1800;stopMotion(e);reset(a);faceToward(e,p.location);const s=recoveryProgress(p);
 if(a.id==='mira'){
  if(s?.phase==='new'&&recoveryCommit(p,'heard'))sendReadable(p,'ミラ：巡り手の装置を見たのね。私は召喚獣を恐れていた。でも、あの子も人だったなら放っておけない。まず装備を整え、砦の外の斥候を追い払おう。')
  else if(s?.phase==='trained'&&recoveryCommit(p,'ready'))sendReadable(p,'ミラ：ありがとう。巡り手の本拠地へ向かう道を開く。人も、相棒も、見捨てないで。')
  else sendReadable(p,'ミラ：ここは道守りの砦。東の見張りは危険だ。')
 }else if(a.id==='gal'){
  if(s&&s.phase!=='new'&&coat(p)&&!s.gear&&recoveryCommit(p,'gear'))sendReadable(p,'ガル：道守りのコートを着たな。装置の強い光から自分を守れる。')
  else sendReadable(p,'ガル：ここの作業台で道守りのコートを作れる。樹液を手に持って作業台をタップ。樹液3、落ち枝4、建材1。近くの森で素材を集められる。防具として装備してみよう。矢は工房周辺の光る石と落ち枝で作れる。光る石を手に持ち作業台をタップ。')
 }else{
  if(tradeAtCounter(p))openWestShop(p);else sendReadable(p,'ノア：共同商店の出張所へようこそ。受付の前で買い物ができるよ。')
 }return true
 }catch{return false}}
function tick(){for(const a of actors)try{const e=a.e;if(!match(a,e,slotRecord(read(key(a)))))continue;
 if(e.getProperty(N+'talk_request')===true){e.setProperty(N+'talk_request',false);const candidates=world.getAllPlayers().filter(p=>valid(p)&&dist(p.location,e.location)<4&&p.getEntitiesFromViewDirection({maxDistance:4}).some(v=>v.entity.id===e.id));if(candidates.length===1)outpostTap(candidates[0],e)}
 if(Date.now()<a.talk){stopMotion(e);sync(e,'talking',true);sync(e,'working',false);continue}
 sync(e,'talking',false);const night=world.getTimeOfDay()>=12000,arrived=walk(a,night?a.home:a.work);sync(e,'working',arrived&&!night)
 }catch{}}
system.runInterval(scan,20);system.runInterval(tick,4);
try{world.beforeEvents.playerInteractWithEntity.subscribe(ev=>{if(ev.target?.typeId!==T)return;const p=ev.player,e=ev.target;ev.cancel=true;system.run(()=>outpostTap(p,e))})}catch{}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==T)return;ev.cancel=true;const p=ev.damageSource?.damagingEntity,e=ev.hurtEntity;if(p?.typeId==='minecraft:player')system.run(()=>outpostTap(p,e))})}catch{}
export function outpostStatus(){return {ready:ready(),actors:actors.map(a=>({id:a.id,record:slotRecord(read(key(a))),loc:a.e?.location??null,walks:a.walks}))}}

import {world,system} from '@minecraft/server';
import {SPRING_KEEPER as P,NOTICE_KEY,WORK_KEY,noticeRead,noticeNext,workRead,workNext,keeperTask} from './spring_keeper_rules.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {bodyClear,canSee,clearLine,nextMotion,stopMotion,planWalkSteps,typeAt,faceToward} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {visibleBlock} from './investigation.js';
import {chapterSpringAvailable,chapterSpringRequest,chapterSpringRead,groundChapterProgress} from './ground_chapter.js';
import {springPumpStatus} from './spring_pump.js';
import {pumpPhysical} from './spring_pump_rules.js';
import {living} from './combat_targets.js';
import {eligibleBeat} from './narrator_rules.js';
import {narratorActive,narratorAsk,narratorCanDeliver,narratorDeliver,narratorStatus} from './narrator_gate.js';
const N='lanternmap:',TYPE=N+'spring_keeper',AK=N+'spring.keeper.actor.v1',A='minecraft:air',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),at=a=>({x:a[0]+.5,y:a[1],z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],over=dim=>['overworld','minecraft:overworld'].includes(dim?.id);
const readNotice=()=>noticeRead(world.getDynamicProperty(NOTICE_KEY));
const readActor=()=>slotRecord(world.getDynamicProperty(AK)),read=()=>workRead(world.getDynamicProperty(WORK_KEY));
function save(key,v){const raw=JSON.stringify(v);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}
const tag=r=> 'springkeeper:io:'+r.gen,actorMatch=(e,r)=>{try{return !!r&&e?.typeId===TYPE&&e.hasTag(tag(r))}catch{return false}};
const valid=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
let nextSceneCheck=0;
let actor=null,health='idle',mode='idle',route=[],job=null,goal=null,replan=0,talkUntil=0,noticeAt=null,inspectAt=0,stats={spawns:0,walks:0,inspections:0,notices:0,scanMaxMs:0,motionMaxMs:0,over40:0};const taps=new Map();
function mark(v){if(v!==health){health=v;console.log('[lanternmap] spring keeper '+v)}}
function sync(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function resetRoute(){route=[];job=null;goal=null;replan=0}
function scan(){if(!groundTileReady('springwood_06'))return;const start=Date.now(),dim=d(),ps=world.getAllPlayers().filter(valid),near=ps.some(p=>dist(p.location,at(P.home))<30);
 try{
  if(!near){if(actor&&living(actor))stopMotion(actor);actor=null;resetRoute();mark('inactive');return}
  const r=readActor();if(!r){mark('actor corrupt');return}
  const all=dim.getEntities({type:TYPE,location:at(P.home),maxDistance:35}),es=all.filter(e=>actorMatch(e,r));
  if(all.length!==es.length||es.length>1){actor=null;mark('identity conflict');return}
  const op=spawnDecision(r,es.length,Date.now(),true);if(op==='conflict'){actor=null;mark('identity conflict');return}
  if(op==='confirm'&&!save(AK,{...r,phase:'alive'})){mark('actor pending');return}
  if(es.length===1){actor=es[0];actor.nameTag='水番イオ';return}
  actor=null;resetRoute();if(op==='unobserved'){mark('actor unresolved');return}
  const pos=at(P.home);if(op!=='spawn'||!bodyClear(dim,pos)||ps.some(p=>dist(p.location,pos)<2)||dim.getEntities({location:pos,maxDistance:1}).length)return;
  const pending=prepareSpawn(r);if(!save(AK,pending))return;const e=dim.spawnEntity(TYPE,pos);e.addTag(tag(pending));e.nameTag='水番イオ';if(!actorMatch(e,pending)||!save(AK,{...pending,phase:'alive'})){mark('spawn uncertain');return}
  actor=e;stats.spawns++;mark('ready');
 }catch{mark('scan unavailable')}finally{const ms=Date.now()-start;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.over40++}}
const inside=p=>p.x>=605&&p.x<615&&p.z>=66&&p.z<75&&Math.abs(p.y+57)<.65;
function walk(e,target,tick){const a=e.location;if(dist(a,target)<.38){stopMotion(e);resetRoute();return true}
 if(world.getAllPlayers().some(p=>over(p.dimension)&&dist(p.location,a)<1.0&&dist(p.location,target)<dist(a,target))){stopMotion(e);return false}
 if(!goal||dist(goal,target)>.2){resetRoute();goal=target}
 if(Math.abs(a.y-target.y)<.2&&clearLine(d(),a,target)&&nextMotion(e,d(),target).ok){stats.walks++;return false}
 if(job){const r=job.next();if(r.done){job=null;route=r.value??[];if(!route.length)replan=tick+40}return false}
 if(!route.length){stopMotion(e);if(tick<replan)return false;replan=tick+40;job=planWalkSteps(d(),a,target,{maxNodes:160,nodesPerSlice:10,allow:inside});return false}
 while(route.length&&dist(a,route[0])<.20)route.shift();if(!route.length)return false;if(!nextMotion(e,d(),route[0]).ok){resetRoute();stopMotion(e);mark('route blocked')}else stats.walks++;return false;
}

const support=()=>typeAt(d(),q(P.support))===N+'home_cargo_shelf';
function reserveNotice(p,r){
 if(!support()){sendReadable(p,'イオ：書付の棚を確認できない。');return false}
 let s=readNotice(),physical=typeAt(d(),q(P.note));if(s===undefined){mark('notice corrupt');return false}
 if(s&&s.phase!=='complete'&&s.gen!==r.gen){const n=physical===N+'survey_tag'?noticeNext(s,s.gen,'confirm',physical):noticeNext(s,r.gen,'recover',physical);if(!n||!save(NOTICE_KEY,n))return false;s=n}
 if(!s){const n=noticeNext(s,r.gen,'request',physical);if(!n||!save(NOTICE_KEY,n))return false;s=n}
 if(s.phase==='complete'&&physical!==N+'survey_tag'){mark('notice missing');return false}
 if(!chapterSpringRequest(p))return false;
 sendReadable(p,'イオ：私は渡り商会の水番だよ。荷物の記録を見せてくれてありがとう。消えた持ち主のことを、放っておけないんだ。');
 sendReadable(p,s.phase==='complete'?'イオ：棚の上に書付を残したよ。読んでみて。':'イオ：分かったことを書き付けて、棚に置くよ。少し待ってね。');return true;
}
function writeNotice(e,r){let s=readNotice();if(!s||s.gen!==r.gen||s.phase==='complete'||!support()||dist(e.location,at(P.desk))>.5)return;
 const b=d().getBlock(q(P.note));if(!b||![A,N+'survey_tag'].includes(b.typeId)){mark('notice conflict');return}
 if(s.phase==='pending'){const n=noticeNext(s,r.gen,'place',b.typeId);if(!n||!save(NOTICE_KEY,n)){mark('notice reserve');return}s=n}
 if(b.typeId===A){if(d().getEntities({location:{...at(P.note),y:P.note[1]+.5},maxDistance:1}).length){mark('notice occupied');return}b.setType(N+'survey_tag')}
 const n=noticeNext(s,r.gen,'confirm',typeAt(d(),q(P.note)));if(n&&save(NOTICE_KEY,n)){stats.notices++;mark('ready')}
}
const sceneWho=p=>p.name.normalize('NFC').toLowerCase(),SCENE_LINES=Object.freeze({
 'offer-note':'イオ：水が戻ったね。消えた人のこと、今なら話せるよ。近くで話を聞いてくれる？',
 'warn-dispatch':'イオ：あの書付の使いは南東の見張り所にいる。次の人が消える前に、荷札を確かめてほしい。',
 'cache-ready':'イオ：見張り所の危険は去ったようだね。まだ読んでいない荷札があるなら、取りに行ってみて。'
});
function sceneFacts(p,e,s,notice){
 const c=groundChapterProgress(p),day=world.getTimeOfDay()<12000,visible=dist(p.location,e.location)<=8&&canSee(d(),e.location,p.location);
 const native=springPumpStatus();
 return {available:!!c?.workshop&&c.road==='read'&&c.springAvailable===true,pumpReceipt:c?.springPump===true,pumpFlow:native.install?.phase==='complete'&&pumpPhysical(native.physical)==='flowing',inspected:s?.inspected==='flowing',day,inSight:visible,inside:inside(p.location),spring:c?.spring,noteVerified:notice?.phase==='complete'&&support()&&typeAt(d(),q(P.note))===N+'survey_tag',dispatchAvailable:c?.dispatchAvailable===true,dispatchCleared:c?.dispatchCleared,dispatch:c?.dispatch,tick:system.currentTick};
}
function sceneTask(e,r,s,notice){
 if(world.getTimeOfDay()>=12000||notice&&notice.phase!=='complete')return false;
 const now=system.currentTick,a=narratorActive();
 if(a?.phase==='pending'||!a&&now<nextSceneCheck)return false;
 const ps=world.getAllPlayers().filter(p=>valid(p)&&inside(p.location)&&dist(p.location,e.location)<=8).sort((p,q)=>dist(p.location,e.location)-dist(q.location,e.location));
 if(!a){
  nextSceneCheck=now+40;
  for(const p of ps){const f=sceneFacts(p,e,s,notice);if(eligibleBeat(f)&&narratorAsk(sceneWho(p),r.gen,f))break}
  return false
 }
 if(a.phase!=='approved')return false;
 const p=ps.find(v=>sceneWho(v)===a.who);if(!p)return false;
 const f=sceneFacts(p,e,s,notice);if(!narratorCanDeliver(sceneWho(p),r.gen,f))return false;
 if(mode!=='narrator'){mode='narrator';noticeAt=null;resetRoute()}
 // Actual NPC approach: use a clear nearby standing point, not a teleport or player movement.
 if(dist(p.location,e.location)>3.0){
  const loc=p.location,rows=[];
  for(let x=Math.floor(loc.x)-2;x<=Math.floor(loc.x)+2;x++)for(let z=Math.floor(loc.z)-2;z<=Math.floor(loc.z)+2;z++){
   const q={x:x+.5,y:loc.y,z:z+.5},len=dist(q,loc);if(len>=1.4&&len<=2.4&&inside(q)&&bodyClear(d(),q)&&canSee(d(),q,loc))rows.push(q)
  }
  const target=rows.sort((a,b)=>dist(a,e.location)-dist(b,e.location))[0];
  if(!target){stopMotion(e);return true}
  walk(e,target,now);sync(e,'working',false);sync(e,'resting',false);return true
 }
 stopMotion(e);faceToward(e,p.location);
 const beat=narratorDeliver(sceneWho(p),r.gen,f);if(!beat)return false;
 talkUntil=Date.now()+4500;resetRoute();sync(e,'talking',true);sync(e,'working',false);sync(e,'resting',false);sendReadable(p,SCENE_LINES[beat]);return true
}
function tick(){if(!actor||!living(actor))return;const start=Date.now();try{
 const r=readActor(),s=read(),e=actor,n=readNotice();if(!r||!s||n===undefined||!actorMatch(e,r)){stopMotion(e);mark('state corrupt');return}
 if(Date.now()<talkUntil){noticeAt=null;stopMotion(e);sync(e,'talking',true);sync(e,'working',false);sync(e,'resting',false);return}sync(e,'talking',false);
 if(sceneTask(e,r,s,n))return;
 const task=keeperTask(world.getTimeOfDay()>=12000,n,system.currentTick);if(task!==mode){mode=task;noticeAt=null;resetRoute()}
 const target=at(task==='notice'||task==='desk'?P.desk:task==='rest'?P.rest:P.lookout);
 if(!walk(e,target,system.currentTick)){noticeAt=null;sync(e,'working',false);sync(e,'resting',false);return}
 sync(e,'working',task==='notice'||task==='desk');sync(e,'resting',task==='rest');
 if(task==='lookout'&&system.currentTick>=inspectAt){inspectAt=system.currentTick+40;faceToward(e,{x:618.5,y:-55,z:65.5});const status=springPumpStatus(),physical=pumpPhysical(status.physical),v=workNext(s,physical);if(status.install?.phase==='complete'&&v&&save(WORK_KEY,v)){stats.inspections++;mark('ready')}}
 if(task==='notice'){faceToward(e,at(P.note));noticeAt??=system.currentTick;if(system.currentTick-noticeAt>=30)writeNotice(e,r)}
 if(task==='desk')faceToward(e,at(P.support));
 }catch{mark('motion unavailable');try{stopMotion(actor)}catch{}}finally{const ms=Date.now()-start;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(scan,20);system.runInterval(tick,4);
export function springKeeperTap(p,e){try{if(!valid(p)||!actor||e.id!==actor.id||!actorMatch(e,readActor())||dist(e.location,p.location)>4||!canSee(d(),p.location,e.location))return false;const t=Date.now();if((taps.get(p.id)??0)>t)return true;taps.set(p.id,t+1500);for(const [k,v] of taps)if(v+15000<t)taps.delete(k);
 talkUntil=t+5000;resetRoute();faceToward(e,p.location);sendReadable(p,'イオ：泉の森へようこそ。水くみ小屋を守っているよ。');const c=groundChapterProgress(p),s=read(),v=pumpPhysical(springPumpStatus().physical);
 if(s?.inspected===v&&v==='flowing')sendReadable(p,'イオ：水が流れるようになったのを確かめたよ。');else if(v==='initial')sendReadable(p,'イオ：水くみ設備の栓が詰まっている。電源を入れて、踏み板に乗ってみて。');
 if(chapterSpringAvailable(p)&&c?.springPump&&c.spring!=='read'){if(!reserveNotice(p,readActor()))sendReadable(p,'イオ：記録を確かめられない。少し待ってもう一度話そう。')}else if(chapterSpringAvailable(p)&&!c?.springPump)sendReadable(p,'イオ：まず水くみ設備を直して、奥の箱で証を受け取ろう。');return true;
 }catch{return false}}
export function springKeeperBlock(b){return groundTileReady('springwood_06')&&over(b?.dimension)&&(same(b,P.support)&&b.typeId===N+'home_cargo_shelf'||same(b,P.note)&&b.typeId===N+'survey_tag')}
export function springKeeperNote(p,b){if(!springKeeperBlock(b)||!valid(p)||!visibleBlock(p,b.location,.35,4))return false;if(same(b,P.support)){if(!actor||!springKeeperTap(p,actor))sendReadable(p,'イオが近くに来たら、話しかけよう。');return true}if(readNotice()?.phase!=='complete'||!support()||!chapterSpringRead(p)){sendReadable(p,'先にイオに荷物の記録を見せよう。');return true}sendReadable(p,'イオの書付：渡り商会は持ち主が分からなくなった荷物を買い取る。でも、巡り手はわざと人の名前を消している。南東の石造りの見張り所に、次の荷を運ぶ使いがいる。これ以上、消える人を出させないで。');return true}
export function springKeeperPlaceProtected(x,dim){return groundTileReady('springwood_06')&&over(dim)&&[P.note,P.support].some(a=>x.x===a[0]&&x.y===a[1]&&x.z===a[2])}
export const springKeeperProtected=b=>!!b&&springKeeperPlaceProtected(b.location,b.dimension);
export function springKeeperStatus(){return {ready:groundTileReady('springwood_06'),actor:readActor(),work:read(),healthMode:health,mode,loc:actor?.location??null,stats:{...stats},notice:readNotice(),noticeBlock:typeAt(d(),q(P.note)),support:support(),narrator:narratorStatus()}}

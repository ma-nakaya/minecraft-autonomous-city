import {world,system} from '@minecraft/server';
import {RIDGE_KEEPER_PLAN as P} from './ridge_keeper_plan.js';
import {exactSite} from './exact_site.js';
import {keeperRead,powerRead,reserveLight,confirmLight,keeperTask,ROAD_NOTICE_KEY,ROAD_NOTICE,ROAD_SUPPORT,roadNoticeRead,roadNoticeNext} from './ridge_keeper_rules.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {bodyClear,canSee,clearLine,nextMotion,stopMotion,planWalkSteps,typeAt,faceToward} from './navigation.js';
import {sendReadable} from './display_ja.js';
import {visibleBlock} from './investigation.js';
import {chapterRoadRequest,chapterRoadRead,groundChapterProgress} from './ground_chapter.js';
import {living} from './combat_targets.js';
const ROAD_DESK=[469,-54,106];
const N='lanternmap:',TYPE=N+'ridge_keeper',AK=N+'ridge.keeper.actor.v1',WK=N+'ridge.keeper.work.v1',IK=N+'ridge.keeper.install.v1',A='minecraft:air',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),at=a=>({x:a[0]+.5,y:a[1],z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],over=dim=>['overworld','minecraft:overworld'].includes(dim?.id);
function signal(dim=d()){try{const l=dim.getBlock(q(P.lever)),w=dim.getBlock(q(P.wire)),lamp=typeAt(dim,q(P.lamp));if(l?.typeId!=='minecraft:lever'||w?.typeId!=='minecraft:redstone_wire')return null;return powerRead(l.permutation.getState('open_bit'),w.permutation.getState('redstone_signal'),lamp)}catch{return null}}
const site=exactSite(P,{key:IK,label:'ridge keeper shelter',occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:at(P.home),maxDistance:10}).length>0,validate:dim=>groundTileReady('eastway_05')&&signal(dim)?.ready&&signal(dim).lever===false&&typeAt(dim,q(P.note))===A});
export const ridgeKeeperInstall=()=>groundTileReady('eastway_05')&&site.install();
const readNotice=()=>roadNoticeRead(world.getDynamicProperty(ROAD_NOTICE_KEY));
const readActor=()=>slotRecord(world.getDynamicProperty(AK)),read=()=>keeperRead(world.getDynamicProperty(WK));
function save(key,v){const raw=JSON.stringify(v);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}
const tag=r=> 'ridgekeeper:ruu:'+r.gen,actorMatch=(e,r)=>{try{return !!r&&e?.typeId===TYPE&&e.hasTag(tag(r))}catch{return false}};
const valid=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
let actor=null,health='idle',mode='idle',route=[],job=null,goal=null,replan=0,talkUntil=0,noticeAt=null,stats={spawns:0,walks:0,lightOps:0,notes:0,roadNotices:0,scanMaxMs:0,motionMaxMs:0,over40:0};const taps=new Map();
function mark(v){if(v!==health){health=v;console.log('[lanternmap] ridge keeper '+v)}}
function sync(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function resetRoute(){route=[];job=null;goal=null;replan=0}
function scan(){if(!site.ready())return;const start=Date.now(),dim=d(),ps=world.getAllPlayers().filter(valid),near=ps.some(p=>dist(p.location,at(P.home))<30);
 try{
  if(!near){if(actor&&living(actor))stopMotion(actor);actor=null;resetRoute();mark('inactive');return}
  const r=readActor();if(!r){mark('actor corrupt');return}
  const all=dim.getEntities({type:TYPE,location:at(P.home),maxDistance:35}),es=all.filter(e=>actorMatch(e,r));
  if(all.length!==es.length||es.length>1){actor=null;mark('identity conflict');return}
  const op=spawnDecision(r,es.length,Date.now(),true);
  if(op==='confirm'&&!save(AK,{...r,phase:'alive'})){mark('actor pending');return}
  if(es.length===1){actor=es[0];actor.nameTag='路番ルゥ';return}
  actor=null;resetRoute();if(op==='unobserved'){mark('actor unresolved');return}
  const pos=at(P.home);if(op!=='spawn'||!bodyClear(dim,pos)||ps.some(p=>dist(p.location,pos)<2)||dim.getEntities({location:pos,maxDistance:1}).length)return;
  const pending=prepareSpawn(r);if(!save(AK,pending))return;const e=dim.spawnEntity(TYPE,pos);e.addTag(tag(pending));e.nameTag='路番ルゥ';if(!actorMatch(e,pending)||!save(AK,{...pending,phase:'alive'})){mark('spawn uncertain');return}
  actor=e;stats.spawns++;mark('ready');
 }catch{mark('scan unavailable')}finally{const ms=Date.now()-start;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.over40++}}
const inside=p=>p.x>=466&&p.x<478&&p.z>=101&&p.z<112&&Math.abs(p.y+54)<.65;
function walk(e,target,tick){const a=e.location;if(dist(a,target)<.38){stopMotion(e);resetRoute();return true}
 if(!goal||dist(goal,target)>.2){resetRoute();goal=target}
 if(Math.abs(a.y-target.y)<.2&&clearLine(d(),a,target)&&nextMotion(e,d(),target).ok){stats.walks++;return false}
 if(job){const r=job.next();if(r.done){job=null;route=r.value??[];if(!route.length)replan=tick+40}return false}
 if(!route.length){stopMotion(e);if(tick<replan)return false;replan=tick+40;job=planWalkSteps(d(),a,target,{maxNodes:160,nodesPerSlice:10,allow:inside});return false}
 while(route.length&&dist(a,route[0])<.20)route.shift();if(!route.length)return false;if(!nextMotion(e,d(),route[0]).ok){resetRoute();stopMotion(e);mark('route blocked')}else stats.walks++;return false;
}
function seeSmall(a,b){const from={...a,y:a.y+1.5},to={...b,y:b.y+.3},n=Math.max(1,Math.ceil(dist(from,to)*4));for(let i=1;i<n;i++){const t=i/n;if(typeAt(d(),{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t})!==A)return false}return true}
function inspect(e,s){if(s.seen)return;const animal=d().getEntities({type:N+'ridge_lizard',location:e.location,maxDistance:14}).find(x=>living(x)&&x.getProperty(N+'sheltered')!==true&&seeSmall(e.location,x.location)&&x.getTags().some(t=>/^eastwaylife:ridge_[ab]:[1-9]\d*$/.test(t)));if(!animal)return;const t=animal.getTags().find(t=>/^eastwaylife:ridge_[ab]:[1-9]\d*$/.test(t));faceToward(e,animal.location);save(WK,{...s,seen:{tag:t}})}
function operate(e,s,r,desired){const v=signal();if(!v){mark('circuit unavailable');return}if(!s.pending){if(v.ready&&v.lever===desired)return;if(!v.ready){mark('power transition');return}const next=reserveLight(s,r.gen,desired);if(!next||!save(WK,next)){mark('reserve failed');return}s=next}
 if(s.pending.gen!==r.gen){mark('work identity conflict');return}
 if(v.lever!==s.pending.desired){const b=d().getBlock(q(P.lever));b.setPermutation(b.permutation.withState('open_bit',s.pending.desired));if(b.permutation.getState('open_bit')!==s.pending.desired){mark('lever uncertain');return}}
 const n=confirmLight(s,r.gen,signal());if(n&&save(WK,n)){stats.lightOps++;mark('ready')}else mark('power wait');
}
function note(e,s){if(!s.seen||s.note==='complete')return;const b=d().getBlock(q(P.note));if(!b||![A,N+'survey_tag'].includes(b.typeId)){mark('note conflict');return}
 if(s.note==='none'){if(b.typeId!==A||!save(WK,{...s,note:'pending'})){mark('note reserve');return}s={...s,note:'pending'}}
 if(b.typeId===A){if(d().getEntities({location:at(P.note),maxDistance:.7}).some(x=>x.id!==e.id)){mark('note occupied');return}b.setType(N+'survey_tag')}
 if(typeAt(d(),q(P.note))===N+'survey_tag'&&save(WK,{...s,note:'complete'})){stats.notes++;mark('ready')}
}
function noticeSupport(){return typeAt(d(),q(ROAD_SUPPORT))===N+'home_bookshelf'}
function requestNotice(p,r){
 if(!chapterRoadRequest(p))return false;
 let s=readNotice();const physical=typeAt(d(),q(ROAD_NOTICE));
 if(!noticeSupport()||!s&&s!==null){sendReadable(p,'ルゥ：書付を置く場所か記録を確認できない。');return false}
 if(s&&s.gen!==r.gen&&s.phase!=='complete'){
  const next=physical===N+'survey_tag'?roadNoticeNext(s,s.gen,'confirm',physical):roadNoticeNext(s,r.gen,'recover',physical);
  if(!next||!save(ROAD_NOTICE_KEY,next)){sendReadable(p,'ルゥ：引継ぎの記録を確認できない。');return false}s=next
 }
 if(!s){const next=roadNoticeNext(s,r.gen,'request',physical);if(!next||!save(ROAD_NOTICE_KEY,next)){sendReadable(p,'ルゥ：書付の準備を確認できない。');return false}}
 sendReadable(p,'ルゥ：水路の記録を見せてくれてありがとう。私たち道守りは、人が忘れられて消えていくのを止めたい。このことを書き残すよ。');if(readNotice()?.phase==='complete')sendReadable(p,'ルゥ：本棚の上の書付を見て。');else sendReadable(p,'ルゥ：机に向かって書いて、本棚の上に置く。少し待ってね。');return true
}
function writeNotice(e,r){
 let s=readNotice();if(!s||s.gen!==r.gen||s.phase==='complete'||!noticeSupport()||dist(e.location,at(P.desk))>.5)return;
 const b=d().getBlock(q(ROAD_NOTICE));if(!b||![A,N+'survey_tag'].includes(b.typeId)){mark('road notice conflict');return}
 if(s.phase==='pending'){const next=roadNoticeNext(s,r.gen,'place',b.typeId);if(!next||!save(ROAD_NOTICE_KEY,next)){mark('road notice reserve');return}s=next}
 if(b.typeId===A){if(d().getEntities({location:at(ROAD_NOTICE),maxDistance:.75}).some(x=>x.id!==e.id)){mark('road notice occupied');return}b.setType(N+'survey_tag')}
 const next=roadNoticeNext(s,r.gen,'confirm',typeAt(d(),q(ROAD_NOTICE)));if(next&&save(ROAD_NOTICE_KEY,next)){stats.roadNotices++;mark('ready')}
}
function tick(){if(!actor||!living(actor))return;const start=Date.now();try{
 const r=readActor(),s=read(),e=actor,v=signal();if(!r||!s||!actorMatch(e,r)){stopMotion(e);mark('state corrupt');return}
 if(Date.now()<talkUntil){noticeAt=null;stopMotion(e);sync(e,'talking',true);sync(e,'working',false);sync(e,'resting',false);return}sync(e,'talking',false);
 let task=keeperTask(s,world.getTimeOfDay()>=12000,v,system.currentTick);const notice=readNotice();if(task!=='lamp'&&task!=='wait'&&notice&&notice.gen===r.gen&&notice.phase!=='complete')task='roadNotice';if(task!==mode){mode=task;noticeAt=null;resetRoute()}
 if(task==='wait'){stopMotion(e);mark('circuit unavailable');return}
 const target=task==='lamp'?at(P.switch):task==='note'||task==='desk'||task==='roadNotice'?at(P.desk):task==='rest'?at(P.home):at(P.lookout);
 if(!walk(e,target,system.currentTick)){noticeAt=null;sync(e,'working',false);sync(e,'resting',false);return}
 sync(e,'working',task==='lamp'||task==='note'||task==='roadNotice');sync(e,'resting',task==='rest');
 if(task==='lamp'){faceToward(e,at(P.lever));operate(e,s,r,world.getTimeOfDay()>=12000)}
 if(task==='lookout'){faceToward(e,{x:477.5,y:-54,z:94.5});inspect(e,s);mark('ready')}
 if(task==='note'){faceToward(e,at(P.note));note(e,s)}
 if(task==='roadNotice'){faceToward(e,at(ROAD_NOTICE));noticeAt??=system.currentTick;if(system.currentTick-noticeAt>=30)writeNotice(e,r)}
 }catch{mark('motion unavailable');try{stopMotion(actor)}catch{}}finally{const ms=Date.now()-start;stats.motionMaxMs=Math.max(stats.motionMaxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(scan,20);system.runInterval(tick,4);
export function ridgeKeeperTap(p,e){try{if(!valid(p)||!actor||e.id!==actor.id||!actorMatch(e,readActor())||dist(e.location,p.location)>4||!canSee(d(),p.location,e.location))return false;const t=Date.now();if((taps.get(p.id)??0)>t)return true;taps.set(p.id,t+1500);for(const [k,v] of taps)if(v+15000<t)taps.delete(k);talkUntil=t+5000;resetRoute();faceToward(e,p.location);const s=read(),v=signal();sendReadable(p,'ルゥ：ここは街道の休憩所。私は道の灯りと岩場の様子を見守っている。');if(s&&s.light!==null&&v?.ready&&v.lever===s.light)sendReadable(p,s.light?'ルゥ：さっき、道の灯りを入れたよ。':'ルゥ：明るいから、道の灯りは切っておいたよ。');if(s?.note==='complete'&&typeAt(d(),q(P.note))===N+'survey_tag')sendReadable(p,'ルゥ：岩場で見たトカゲの記録を机に書いた。見ていってね。');const chapter=groundChapterProgress(p);if(chapter?.reed&&chapter.phase==='witness'&&chapter.road!=='read')requestNotice(p,readActor());return true}catch{return false}}
export function ridgeKeeperBlock(b){return site.ready()&&over(b?.dimension)&&(same(b,ROAD_DESK)&&b.typeId===N+'home_map_desk'||(same(b,P.note)||same(b,ROAD_NOTICE))&&b.typeId===N+'survey_tag')}
export function ridgeKeeperNote(p,b){if(!ridgeKeeperBlock(b)||!valid(p)||!visibleBlock(p,b.location,.35,4))return false;if(same(b,ROAD_DESK)){if(!actor||!ridgeKeeperTap(p,actor))sendReadable(p,'ルゥが机の近くに来てから、水路の記録を見せよう。');return true}if(same(b,ROAD_NOTICE)){if(readNotice()?.phase!=='complete'||!noticeSupport()||!chapterRoadRead(p)){sendReadable(p,'先にルゥに水路の記録を見せよう。');return true}sendReadable(p,'道守りの書付：人の記録まで消す「巡り手」の計画には従わない。西の旧荷物工房に残された荷物を探し、仕組みを止める証拠を集めよう。');return true}if(read()?.note!=='complete')return false;sendReadable(p,'路番ルゥの記録：東の岩場で、苔色のトカゲが実際に活動していた。岩陰に入るところも見守ろう。捕まえる生き物ではない。');return true}
export function ridgeKeeperPlaceProtected(x,dim){return site.ready()&&over(dim)&&[...P.edits,...P.guards,ROAD_NOTICE,ROAD_SUPPORT].some(q=>x.x===q[0]&&x.y===q[1]&&x.z===q[2])}
export const ridgeKeeperProtected=b=>!!b&&ridgeKeeperPlaceProtected(b.location,b.dimension);
export function ridgeKeeperStatus(){return {...site.status(),actor:readActor(),work:read(),signal:signal(),healthMode:health,mode,loc:actor?.location??null,stats:{...stats},notice:readNotice(),noticeBlock:typeAt(d(),q(ROAD_NOTICE)),note:typeAt(d(),q(P.note))}}

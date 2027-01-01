import {harvestPartnerRequest,harvestPartnerState,cancelHarvestPartner,harvestPartnerStatus} from './summon_game.js';
import {chapterWitnessAvailable,chapterWitness} from './ground_chapter.js';
import {world,system} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
import {planTrade,inventoryPhase,exchangeWrites} from './market_rules.js';
import {visibleBlock} from './investigation.js';
import {groundTileReady} from './ground_tile.js';
import {VILLAGE_ZONE as Z,ROLES,MEAL_POINTS,villageRouteTarget,villageWorkTarget,villageWaypointReady,actorRecord,villageState,villageOps as ops,villageTask} from './village_rules.js';
import {bodyClear,clearLine,typeAt,planWalkSteps,nextMotion,stopMotion,canSee,horizontal,faceToward} from './navigation.js';
import {sendReadable,ReadableForm} from './display_ja.js';
const N='lanternmap:',TYPE=N+'village_resident',KEY=N+'windgrain.food.v1',TAG='village:windgrain:',d=()=>world.getDimension('overworld');
const region=p=>p.x>=240&&p.x<336&&p.z>=-104&&p.z<24&&p.y>=-61&&p.y<-45;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),at=(x,z)=>({x:x+.5,y:-54,z:z+.5});
const COUNTER={x:278,y:-54,z:-81},PARTNER_AT={x:302.5,y:-54,z:-38.5};let serviceUntil=0,partnerJob=null;const partnerMetrics={requests:0,arrivals:0,commits:0,cancelled:0};
const homes={runa:ROLES[0].home,toma:at(300,-70)},rests={runa:ROLES[0].rest,toma:at(300,-71)};
const actors=new Map(ROLES.map(r=>[r.id,{r,entity:null,health:'idle',mode:'idle',route:[],planning:null,replan:0,workSince:0,talkUntil:0}]));
const players=()=>world.getAllPlayers().filter(p=>['overworld','minecraft:overworld'].includes(p.dimension.id)&&region(p.location));
const actorKey=id=>N+'windgrain.resident.'+id+'.v1';
const readActor=id=>{try{return actorRecord(world.getDynamicProperty(actorKey(id)))}catch{return null}};
const read=()=>{try{return villageState(world.getDynamicProperty(KEY))}catch{return null}};
const save=(key,v)=>{try{const raw=JSON.stringify(v);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}catch{return false}};
const pos=e=>{try{return e?.isValid===false?null:e?.location??null}catch{return null}};
const tag=(id,s)=>TAG+id+':'+s.gen;
let stockHealth='idle',scanAt=-100,stockAt=-100,forms=0;const materialMetrics={woodPick:0,woodProcess:0,partsDeliver:0,repairPick:0,repair:0,particles:0};const mealMetrics={carryObserved:0,eatAnimations:0,eatCommits:0,eatAnimationErrors:0};
const taps=new Map(),openForms=new Set();
function state(a,s){if(a.health!==s){a.health=s;console.log('[lanternmap] village resident '+a.r.id+' '+s)}}
function stockState(s){if(stockHealth!==s){stockHealth=s;console.log('[lanternmap] village stock '+s)}}
function known(a,e,s=readActor(a.r.id)){try{return !!s&&e?.typeId===TYPE&&e.hasTag(tag(a.r.id,s))}catch{return false}}
function sync(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function clearRoute(a){a.route=[];a.planning=null;a.goal=null;a.workSince=0}
function scan(ps){
 const dim=d(),es=dim.getEntities({type:TYPE});
 if(es.some(e=>e.getTags().filter(t=>ROLES.some(r=>t.startsWith(TAG+r.id+':'))).length!==1)){for(const a of actors.values()){if(pos(a.entity))stopMotion(a.entity);a.entity=null;clearRoute(a);state(a,'identity_conflict')}return}
 for(const a of actors.values()){
  const s=readActor(a.r.id),home=homes[a.r.id];if(!s){a.entity=null;state(a,'corrupt');continue}
  const prefix=TAG+a.r.id+':',own=es.filter(e=>e.getTags().some(t=>t.startsWith(prefix))),exact=own.filter(e=>known(a,e,s));
  if(own.length!==exact.length||exact.length>1){a.entity=null;state(a,'identity_conflict');continue}
  if(exact.length===1){if(s.phase==='pending'&&!save(actorKey(a.r.id),{...s,phase:'alive'})){state(a,'uncertain');continue}if(!['alive','pending'].includes(s.phase)){state(a,'identity_conflict');a.entity=null;continue}
   a.entity=exact[0];a.entity.nameTag=a.r.name;sync(a.entity,'variant',a.r.variant);if(!['route_wait','work_wait'].includes(a.health))state(a,'alive');continue}
  a.entity=null;clearRoute(a);
  if(['alive','pending'].includes(s.phase)){state(a,'unobserved');continue}
  if(s.phase==='cooldown'&&Date.now()<s.due)continue;
  if(!ps.some(p=>dist(p.location,home)<50)||!bodyClear(dim,home)||dim.getEntities({location:home,maxDistance:.9}).length)continue;
  const pending={v:1,gen:s.gen+(s.phase==='cooldown'?1:0),phase:'pending',due:0};
  if(!save(actorKey(a.r.id),pending)){state(a,'save_failed');continue}
  try{const e=dim.spawnEntity(TYPE,home);e.addTag(tag(a.r.id,pending));e.nameTag=a.r.name;sync(e,'variant',a.r.variant);if(!known(a,e,pending)||!save(actorKey(a.r.id),{...pending,phase:'alive'}))throw Error('identity');a.entity=e;state(a,'alive')}catch{state(a,'spawn_uncertain')}
 }
}
const point=c=>({x:c.x+.5,y:c.y+.5,z:c.z+.5});
function occupied(dim,c){return dim.getEntities({location:point(c),maxDistance:2.2}).some(e=>{const p=e.location;return Math.abs(p.x-c.x-.5)<.8&&Math.abs(p.z-c.z-.5)<.8&&p.y<c.y+1&&p.y+1.8>c.y})}
function floorState(dim,s){const v=ops.physical(s.stock).map(c=>typeAt(dim,{...c.pos,y:c.pos.y-1}));if(v.some(x=>!x))return 'unloaded';return v.every(x=>[N+'path',N+'ground',N+'moss',N+'stone'].includes(x))?'ready':'floor_changed'}
function finish(s){
 if(s?.pending?.op==='trade'&&s.pending.exchange.stage!=='inventory_done'){stockState('trade_pending');return false}
 const dim=d();if(!s){stockState('corrupt');return false}const floor=floorState(dim,s);if(floor!=='ready'){stockState(floor);return false}
 let phase=ops.compare(s,p=>typeAt(dim,p));if(phase==='committable'){const n=ops.commit(s);if(n&&save(KEY,n)){stockState('ready');console.log('[lanternmap] village committed '+s.pending.op+' '+n.seq);return true}stockState('save_failed');return false}
 if(!['reserved','partial'].includes(phase)){stockState(phase);return false}
 const before=ops.physical(s.stock),after=ops.physical(s.pending.next),delta=after.filter((v,i)=>v.type!==before[i].type&&typeAt(dim,v.pos)!==v.type);
 if(delta.some(v=>occupied(dim,v.pos))){stockState('occupied');return false}
 try{for(const v of delta){const i=after.indexOf(v),b=dim.getBlock(v.pos);if(!b||b.typeId!==before[i].type)throw Error('changed');b.setType(v.type);if(typeAt(dim,v.pos)!==v.type)throw Error('readback')}if(ops.compare(s,p=>typeAt(dim,p))!=='committable')throw Error('postcondition');return finish(s)}catch{stockState('changed');return false}
}
function work(op,id,tick,evidence=''){if(op==='woodProcess'&&typeAt(d(),Z.bench)!==N+'field_bench'){stockState('bench_changed');return false}const s=read();if(!s){stockState('corrupt');return false}const floor=floorState(d(),s);if(floor!=='ready'){stockState(floor);return false}if(s.pending)return s.pending.op===op&&s.pending.resident===id&&finish(s);
 if(ops.compare(s,p=>typeAt(d(),p))!=='ready'||!ops.allowed(s,op,id,tick))return false;
 const next=ops.reserve(s,op,id,op+'-'+(s.seq+1)+(evidence?'-'+evidence:''),tick);return !!next&&save(KEY,next)&&finish(next)
}
function stockTick(tick){const s=read();if(!s){stockState('corrupt');return}const floor=floorState(d(),s);if(floor!=='ready'){stockState(floor);return}
 if(s.pending){
  if(s.pending.op==='trade'){const p=world.getAllPlayers().find(p=>owner(p)===s.pending.exchange.owner);if(s.pending.exchange.stage==='inventory_done')finish(s);else if(p)finishLocalInventory(s,p);else stockState('trade_pending');return}
  if(s.pending.resident==='system'||s.pending.op==='partnerHarvest'||ops.compare(s,p=>typeAt(d(),p))==='committable')finish(s);return}
 const status=ops.compare(s,p=>typeAt(d(),p));stockState(status);if(status!=='ready')return;if(!s.stock.installed)work('install','system',tick);else if(ops.allowed(s,'regrow','system',tick))work('regrow','system',tick);
}
function move(a,goal,now){
 const e=a.entity,p=pos(e),dim=d();if(!p)return false;
 if(dist(p,goal)<.42){stopMotion(e);clearRoute(a);return true}
 const target=villageRouteTarget(p,goal),key=target.x+':'+target.z;
 if(a.goal!==key){clearRoute(a);a.goal=key;a.replan=0}
 if(a.planning){const step=a.planning.next();if(step.done){a.planning=null;a.route=step.value??[];if(!a.route.length){a.replan=now+40;state(a,'route_wait')}}return false}
 if(!a.route.length){stopMotion(e);if(now<a.replan)return false;a.replan=now+40;a.planning=planWalkSteps(dim,p,target,{maxNodes:720,nodesPerSlice:12,allow:region});return false}
 if(villageWaypointReady(p,a.route,(x,y)=>clearLine(dim,x,y)))a.route.shift();if(!a.route.length)return false;
 if(!nextMotion(e,dim,a.route[0]).ok){clearRoute(a);a.replan=now+30;stopMotion(e);state(a,'route_wait')}
 return false
}
function finishPartner(cancelled=false){if(!partnerJob)return;const j=partnerJob;partnerJob=null;cancelHarvestPartner(j.cid);if(cancelled){partnerMetrics.cancelled++;try{sendReadable(j.p,'収穫の手伝いは中断したよ。トマはいつもの仕事に戻る。')}catch{}}}
function partnerCompleted(){if(!partnerJob)return;partnerMetrics.commits++;try{sendReadable(partnerJob.p,'メテとトマが穀物を収穫した！ トマが宿へ運ぶよ。')}catch{}finishPartner()}
function partnerState(){if(!partnerJob)return null;const j=partnerJob,s=read();if(j.eventId&&s?.events?.some(e=>e.id===j.eventId&&e.op==='partnerHarvest')){partnerCompleted();return null}
 if(j.eventId&&s?.pending?.id===j.eventId)return 'pending';
 const status=harvestPartnerState(world,j.p,j.cid,PARTNER_AT);if(status==='cancel'||typeAt(d(),Z.crop)!==N+'grain_ripe'){finishPartner(true);return null}if(status!=='arrived')j.at=0;return status}
export function villagePartnerBlock(b){try{return groundTileReady('windgrain_02')&&b?.location?.x===Z.crop.x&&b.location.y===Z.crop.y&&b.location.z===Z.crop.z&&[N+'grain_ripe',N+'grain_bed'].includes(b.typeId)&&['overworld','minecraft:overworld'].includes(b.dimension.id)}catch{return false}}
export function villagePartnerTap(p,b){try{if(!villagePartnerBlock(b)||!region(p.location)||!visibleBlock(p,Z.crop,.35,4)||!['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))return false;
 const tod=world.getTimeOfDay(),tick=world.getDynamicProperty(N+'sim_clock'),s=read();if(tod>=13000&&tod<=23000){sendReadable(p,'夜は畑の仕事を休むよ。朝に手伝おう。');return true}
 if(partnerJob&&partnerState()){sendReadable(p,'今は別の収穫の手伝いを待っているよ。');return true}
 if(!s||!Number.isSafeInteger(tick)||ops.compare(s,q=>typeAt(d(),q))!=='ready'||!ops.allowed(s,'partnerHarvest','toma',tick)||b.typeId!==N+'grain_ripe'){sendReadable(p,'収穫できる穀物がまだないか、倉庫がいっぱいだよ。');return true}
 const req=harvestPartnerRequest(world,p,PARTNER_AT);if(req.status!=='ready'){const msg={locked:'Lv3以上のメテを呼んで、結び笛を持って畑をタップしよう。',hungry:'おなかを満たしてから手伝おう。',busy:'相棒は別の作業中だよ。',cooldown:'少し休んでから再び手伝おう。',invalid:'メテと一緒に畑のそばで、笛を持って指示しよう。'};sendReadable(p,msg[req.status]??'手伝いを確認できなかった。');return true}
 partnerJob={p,cid:req.id,at:0};partnerMetrics.requests++;actors.get('toma').workSince=0;sendReadable(p,'メテに収穫を頼んだ。トマが畑に来たら一緒に収穫するよ。');return true;
 }catch{return false}}
function update(a,tick,now,night){
 const e=a.entity,p=pos(e);if(!p||!known(a,e))return;
 const s=read();if(!s){stopMotion(e);return}
 const talk=now<a.talkUntil;sync(e,'talking',talk);sync(e,'carrying',s.stock.mealCarry?.[a.r.id]?4:a.r.id==='toma'?(s.stock.woodCarry?1:(s.stock.partsCarry||s.stock.repairCarry)?2:s.stock.carried>0?3:0):0);
 if(talk){if(a.r.id==='toma'&&partnerJob)partnerJob.at=0;stopMotion(e);sync(e,'working',false);clearRoute(a);return}
 const task=a.r.id==='runa'&&now<serviceUntil&&!night&&!s.pending&&!s.stock.mealCarry?.[a.r.id]?'home':villageTask(a.r.id,s,tick,night);
 const goals={home:homes[a.r.id],rest:rests[a.r.id],harvest:Z.harvest,deliver:Z.deliver,cook:Z.cook,woodPick:Z.woodPick,woodProcess:Z.woodProcess,partsDeliver:Z.partsDeliver,repairPick:Z.repairPick,repair:Z.repair,collect:MEAL_POINTS[a.r.id].collect,eat:MEAL_POINTS[a.r.id].eat};
 if(a.r.id==='toma'&&partnerJob&&task!=='harvest')partnerJob.at=0;
 if(a.mode!==task){a.mode=task;clearRoute(a);if(task==='eat'&&s.stock.mealCarry?.[a.r.id])mealMetrics.carryObserved++}
 const goal=goals[task];if(!goal){stopMotion(e);return}
 if(dist(p,goal)>.42){if(a.r.id==='toma'&&partnerJob)partnerJob.at=0;sync(e,'working',false);a.workSince=0;const routed=villageWorkTarget(task,p,goal);move(a,routed,now);return}
 stopMotion(e);state(a,'alive');const production=['harvest','deliver','cook','collect','eat','woodPick','woodProcess','partsDeliver','repairPick','repair'].includes(task);sync(e,'working',production&&task!=='eat');
 if(!production){sync(e,'civic_work',false);return;}
 if(task==='woodProcess'){if(typeAt(d(),Z.bench)!==N+'field_bench'){sync(e,'working',false);state(a,'work_wait');return}sync(e,'carrying',0);sync(e,'civic_work',true);faceToward(e,point(Z.bench))}else if(task==='repair'){sync(e,'civic_work',true);faceToward(e,point(Z.repairSite))}else sync(e,'civic_work',false);
 if(task==='harvest'&&a.r.id==='toma'&&s.pending?.op==='partnerHarvest'){work('partnerHarvest','toma',tick);return}
 if(task==='harvest'&&a.r.id==='toma'&&partnerJob){
  const phase=partnerState();if(phase){if(phase!=='arrived'){a.workSince=0;partnerJob.at=0;sync(e,'working',false);return}
   if(!partnerJob.at){partnerJob.at=now;partnerMetrics.arrivals++;faceToward(e,point(Z.crop));try{d().spawnParticle(N+'work_fitting_chip',point(Z.crop))}catch{};return}
   if(now-partnerJob.at<32)return;const j=partnerJob;j.eventId='partnerHarvest-'+(s.seq+1)+'-'+j.cid;if(work('partnerHarvest','toma',tick,j.cid)){partnerCompleted();a.workSince=0}else{j.at=now;state(a,'work_wait')}return
  }
 }
 if(!a.workSince){a.workSince=now;if(['woodProcess','repair'].includes(task))try{const site=task==='repair'?Z.repairSite:Z.bench;d().spawnParticle(N+'work_fitting_chip',{...point(site),y:site.y+.9});materialMetrics.particles++}catch{}if(task==='eat'){faceToward(e,{x:275.5,y:-54,z:-78.5});try{e.playAnimation('animation.lanternmap.village.eat',{stopExpression:'query.anim_time > 1.6',blendOutTime:.15});mealMetrics.eatAnimations++}catch{mealMetrics.eatAnimationErrors++}}return}if(now-a.workSince<32)return;
 if(work(task,a.r.id,tick)){if(task==='eat')mealMetrics.eatCommits++;if(Object.hasOwn(materialMetrics,task)&&task!=='particles')materialMetrics[task]++;a.workSince=0}else {a.workSince=now;state(a,'work_wait')}
}
function loop(){
 if(!groundTileReady('windgrain_02'))return;
 const ps=players(),now=system.currentTick;if(!ps.length){finishPartner(true);for(const a of actors.values()){if(pos(a.entity))stopMotion(a.entity);a.entity=null;clearRoute(a)}return}
 const tick=world.getDynamicProperty(N+'sim_clock');if(!Number.isSafeInteger(tick))return;
 if(now-scanAt>=40){scanAt=now;scan(ps)}
 if(now-stockAt>=40){stockAt=now;stockTick(tick)}
 const t=world.getTimeOfDay(),night=t>=13000&&t<=23000;if(night)finishPartner(true);else if(partnerJob)partnerState();
 for(const a of actors.values()){if(pos(a.entity)){if(ps.some(p=>dist(p.location,a.entity.location)<65))update(a,tick,now,night);else {stopMotion(a.entity);clearRoute(a)}}}
 if(now%200===0){const ids=new Set(ps.map(p=>p.id));for(const k of taps.keys())if(!ids.has(k))taps.delete(k);for(const k of openForms)if(!ids.has(k))openForms.delete(k)}
}

export function villageCounter(b){try{return groundTileReady('windgrain_02')&&b?.typeId===N+'market_counter'&&b.location.x===COUNTER.x&&b.location.y===COUNTER.y&&b.location.z===COUNTER.z}catch{return false}}
function counterAccess(p){try{return groundTileReady('windgrain_02')&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&p.dimension.id===d().id&&region(p.location)&&typeAt(d(),COUNTER)===N+'market_counter'&&visibleBlock(p,COUNTER,.35,4)&&world.getAllPlayers().some(q=>q.id===p.id&&owner(q)===owner(p))}catch{return false}}
function hostAvailable(){const a=actors.get('runa');const p=pos(a.entity);return p&&known(a,a.entity)&&dist(p,homes.runa)<1.25}
function finishLocalInventory(s,p,{newTrade=false}={}){
 const x=s?.pending?.exchange;if(s?.pending?.op!=='trade'||!p||owner(p)!==x.owner)return {status:'unavailable'};
 const inv=inventory(p);if(!inv)return {status:'unavailable'};
 if(x.stage==='inventory_done')return {status:finish(s)?'complete':'pending'};
 const phase=inventoryPhase(x,i=>sig(inv,i));
 if(phase==='ambiguous'){stockState('trade_uncertain');return {status:'uncertain'}}
 if(phase==='before'&&!newTrade){if(save(KEY,{...s,pending:null})){stockState('ready');return {status:'cancelled'}}return {status:'pending'}}
 try{
  for(const v of exchangeWrites(x,phase))if(!editSlot(inv,v))throw Error('slot readback');
  if(inventoryPhase(x,i=>sig(inv,i))!=='after')throw Error('inventory comparison');
  const n={...s,pending:{...s.pending,exchange:{...x,stage:'inventory_done'}}};
  if(!save(KEY,n))throw Error('inventory receipt');
  return {status:finish(n)?'complete':'pending'}
 }catch{stockState('trade_uncertain');return {status:'pending'}}
}
export function performVillageTrade(p){
 if(!counterAccess(p)||!hostAvailable()||world.getTimeOfDay()>=13000&&world.getTimeOfDay()<=23000)return {status:'unavailable'};
 const s=read(),tick=world.getDynamicProperty(N+'sim_clock'),dim=d();
 if(!s||!Number.isSafeInteger(tick)||floorState(dim,s)!=='ready')return {status:'unavailable'};
 if(s.pending)return s.pending.op==='trade'&&s.pending.exchange.owner===owner(p)?finishLocalInventory(s,p):{status:'busy'};
 if(ops.compare(s,q=>typeAt(dim,q))!=='ready')return {status:'unavailable'};
 if(!ops.allowed(s,'trade','player',tick))return {status:'stock'};
 const inv=inventory(p),plan=inv&&planTrade(Array.from({length:inv.size},(_,i)=>sig(inv,i)),owner(p));if(!plan)return {status:'inventory'};
 const n=ops.reserveTrade(s,'trade-'+(s.seq+1),tick,plan);if(!n)return {status:'unavailable'};
 const before=ops.physical(s.stock),after=ops.physical(n.pending.next);if(after.some((v,i)=>v.type!==before[i].type&&occupied(dim,v.pos)))return {status:'occupied'};
 if(!save(KEY,n))return {status:'pending'};
 return finishLocalInventory(n,p,{newTrade:true})
}
const resultText={complete:'建材1個を渡して、携帯食1個を受け取った。',busy:'今は別の作業・交換を処理しているよ。',stock:'今は食料がないか、資材置き場がいっぱいだよ。',inventory:'建材1個と携帯食の入る空きが必要だよ。',occupied:'資材置き場のそばに誰かいるので待ってね。',pending:'交換を確認中。繰り返さず、しばらく待ってね。',uncertain:'前の交換を確認できないため保留中。',cancelled:'前の未実行交換を取り消したよ。',unavailable:'ルナが受付にいる時にもう一度来てね。'};
export function villageCounterTap(p,b){
 if(!villageCounter(b)||!counterAccess(p))return false;
 const tod=world.getTimeOfDay();if(tod>=13000&&tod<=23000){sendReadable(p,'夜は宿の受付を休んでいるよ。朝に来てね。');return true}
 serviceUntil=system.currentTick+360;
 if(!hostAvailable()){sendReadable(p,'ルナが戻るまで少し待ってね。受付に来たらもう一度話そう。');return true}
 if(openForms.has(p.id))return true;
 const s=read();if(!s){sendReadable(p,'食料の記録を確認できないよ。');return true}
 openForms.add(p.id);forms++;
 const f=new ReadableForm(ActionFormData).title('ルナの宿・食料交換').body('食料の在庫 '+s.stock.meals+' 個\n建材1個を携帯食1個と交換できるよ。').button('建材1個で携帯食1個').button('閉じる');
 f.show(p).then(r=>{if(!r.canceled&&r.selection===0){const result=performVillageTrade(p);sendReadable(p,resultText[result.status]??'交換を確認できません。')}}).catch(()=>{}).finally(()=>openForms.delete(p.id));return true
}
export function villageChapterTalk(p,e){try{const a=actors.get('runa'),q=pos(e);if(!a||!q||!region(p.location)||!["survival","adventure"].includes(String(p.getGameMode()).toLowerCase())||p.dimension.id!==e.dimension.id||!known(a,e)||e.getProperty(N+"lying")===true||dist(p.location,q)>4.3||!canSee(d(),p.location,q)||!chapterWitnessAvailable(p))return false;return chapterWitness(p)}catch{return false}}
export function villageTap(p,e){try{if(e?.typeId!==TYPE)return false;const a=[...actors.values()].find(x=>known(x,e)),loc=pos(e);if(!a||!loc||!region(p.location)||dist(p.location,loc)>4.3||!canSee(d(),p.location,loc))return false;
 const now=system.currentTick;if((taps.get(p.id)??-100)+12>now)return true;taps.set(p.id,now);
 system.run(()=>{if(!known(a,e)||dist(p.location,e.location)>4.3)return;a.talkUntil=system.currentTick+80;faceToward(e,p.location);const s=read();if(!s){sendReadable(p,a.r.name+'：今は倉庫の記録を確認できないよ。');return}const text=s.stock.mealCarry?.[a.r.id]?'今は食事を食卓へ運んでいるよ。食べ終わったら仕事に戻るね。':a.r.id==='runa'?'宿へようこそ。休むなら食堂のイスを使ってね。':s.stock.woodCarry?'今は受け取った建材を工房で加工するよ。':s.stock.repairCarry?'部材を使って工房の資材棚を組み立てるよ。':s.stock.partsCarry?'加工した部材を資材置き場まで届けるよ。':'この里の畑を育て、宿へ運んでいるよ。建材を工房で加工する仕事もしているよ。';sendReadable(p,a.r.name+'：'+text+'（食料 '+s.stock.meals+' / 穀物 '+s.stock.grain+'）');
 if(openForms.has(p.id))return;openForms.add(p.id);forms++;
 const f=new ReadableForm(ActionFormData).title(a.r.name).body(text).button(a.r.id==='runa'?'休み方':'畑について').button('今の在庫').button(a.r.id==='runa'?'食料を交換する':'閉じる');const story=a.r.id==='runa'&&chapterWitnessAvailable(p);if(story)f.button('古い書付を見せる');
 f.show(p).then(r=>{if(r.canceled||!known(a,e)||!pos(e)||dist(p.location,e.location)>4.3)return;const current=read();if(r.selection===0)sendReadable(p,a.r.name==='ルナ'?'食堂のイスをタップして、5秒ほど休んでね。':'畑の穀物を収穫して宿へ届けるよ。');if(r.selection===1&&current)sendReadable(p,'穀物 '+current.stock.grain+' / 食料 '+current.stock.meals+' / 運搬中 '+current.stock.carried+' / 建材 '+current.stock.wood+' / 加工部材 '+current.stock.parts+' / 資材棚 '+(current.stock.repairDone?'完成':'未完成'));if(r.selection===3&&story){villageChapterTalk(p,e);return}if(r.selection===2&&a.r.id==='runa')system.runTimeout(()=>{try{const b=d().getBlock(COUNTER);if(!villageCounterTap(p,b))sendReadable(p,'受付の前で話そう。')}catch{}},2)}).catch(()=>{}).finally(()=>openForms.delete(p.id))});return true
 }catch{return false}}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId===TYPE&&ev.damageSource?.damagingEntity?.typeId==='minecraft:player'){ev.cancel=true;if(ev.damageSource.cause==='entityAttack')villageTap(ev.damageSource.damagingEntity,ev.hurtEntity)}})}catch{}
try{world.afterEvents.entityHitEntity.subscribe(ev=>villageTap(ev.damagingEntity,ev.hitEntity))}catch{}
try{world.afterEvents.playerSwingStart.subscribe(ev=>{const p=ev.player,e=p.getEntitiesFromViewDirection({maxDistance:4})?.[0]?.entity;if(e?.typeId===TYPE)villageTap(p,e)})}catch{}
try{world.afterEvents.entityDie.subscribe(ev=>{for(const a of actors.values()){const s=readActor(a.r.id);if(s?.phase==='alive'&&known(a,ev.deadEntity,s)&&save(actorKey(a.r.id),{...s,phase:'cooldown',due:Date.now()+60000})){a.entity=null;clearRoute(a);state(a,'dead')}}})}catch{}
system.runInterval(()=>{try{loop()}catch(e){if(stockHealth!=='runtime_error'){stockState('runtime_error');console.warn('[lanternmap] village runtime fault '+String(e).slice(0,120))}}},4)
export function villageStatus(){return {health:stockHealth,food:read(),forms,partnerMetrics:{...partnerMetrics},partnerJob:partnerJob?{cid:partnerJob.cid,at:partnerJob.at}:null,partnerWork:harvestPartnerStatus(),mealMetrics:{...mealMetrics},materialMetrics:{...materialMetrics},actors:[...actors.values()].map(a=>({id:a.r.id,record:readActor(a.r.id),health:a.health,mode:a.mode,loc:pos(a.entity)}))}}

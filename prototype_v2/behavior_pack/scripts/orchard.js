import {world,system} from '@minecraft/server';
import {ORCHARD_PLAN as P} from './orchard_plan.js';
import {FRUIT,RIPE,BARE,FULL,EMPTY,CAP,GIFT_WAIT,freshOrchard,readOrchard,reserveOrchard,orchardPhysical,confirmOrchard,giftPlan,claimFor,claimPhase,finishGift,basketType} from './orchard_rules.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision} from './east_rules.js';
import {typeAt,bodyClear,clearLine,nextMotion,stopMotion,planWalkSteps,faceToward,canSee} from './navigation.js';
import {living} from './combat_targets.js';
import {visibleBlock} from './investigation.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
import {sendReadable} from './display_ja.js';
import {orchardWorkTask,orchardWorkCarry,orchardWorkPerform,orchardWorkDialogue} from './orchard_work.js';
const N='lanternmap:',TYPE=N+'orchard_keeper',K=N+'orchard.v1',AK=K+'.actor',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),at=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5}),same=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const nodeMap=new Map(P.nodes.map(n=>[n.id,n])),cells=[...P.edits,...P.guards].map(pos);
const site=exactSite(P,{key:K+'.site',label:'springwood orchard',prerequisite:()=>groundTileReady('springwood_06'),occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:at(P.home),maxDistance:16}).some(e=>cells.some(q=>Math.floor(e.location.x)===q.x&&Math.floor(e.location.z)===q.z&&Math.abs(e.location.y-q.y)<2))});
export const orchardInstall=site.install;
const read=()=>readOrchard(world.getDynamicProperty(K+'.stock')),readActor=()=>slotRecord(world.getDynamicProperty(AK)),tag=s=>'orchard:haru:'+s.gen;
function save(k,s){const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
const saveStock=s=>save(K+'.stock',s),matches=(e,s)=>{try{return !!e&&e.typeId===TYPE&&e.hasTag(tag(s))}catch{return false}};
function elig(p){try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}}
let actor=null,health='idle',mode='idle',route=[],job=null,goal=null,replan=0,workSince=null,talkUntil=0,localVisitor=false;const taps=new Map(),stats={spawns:0,walks:0,work:0,harvests:0,deliveries:0,regrows:0,gifts:0,maxMs:0,over40:0};
function mark(s){if(s!==health){health=s;console.log('[lanternmap] orchard '+s)}}
function sync(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function resetRoute(){route=[];job=null;goal=null;replan=0;workSince=null}
function phasePos(n){return n==='basket'?pos(P.basket):pos(nodeMap.get(n).pos)}
function floorOkay(d,q){return [N+'path',N+'ground',N+'moss',N+'stone'].includes(typeAt(d,{...q,y:q.y-1}))}
function physicalOccupied(d,q){return d.getEntities({location:{x:q.x+.5,y:q.y+.5,z:q.z+.5},maxDistance:1.5}).some(e=>{const a=e.location;return Math.abs(a.x-q.x-.5)<.8&&Math.abs(a.z-q.z-.5)<.8&&a.y<q.y+1&&a.y+1.8>q.y})}
function init(d){let s=read();if(s!==undefined)return s;if(!site.ready()||typeAt(d,pos(P.basket))!==EMPTY||!floorOkay(d,pos(P.basket))||P.nodes.some(n=>typeAt(d,pos(n.pos))!==RIPE||!floorOkay(d,pos(n.pos))))return undefined;s=freshOrchard();return saveStock(s)?s:null}
function finishPhysical(d,s){const f=orchardPhysical(s);if(!f)return false;const q=phasePos(f.node),t=typeAt(d,q);if(!floorOkay(d,q)||![f.before,f.after].includes(t)){mark('physical conflict or unloaded');return false}
 if(t!==f.after){if(physicalOccupied(d,q)){mark('physical occupied');return false}const b=d.getBlock(q);if(!b||b.typeId!==f.before)return false;b.setType(f.after)}
 const next=confirmOrchard(s,typeAt(d,q));if(!next||!saveStock(next)){mark('physical confirmation pending');return false}
 const k=s.pending.kind;if(k==='harvest')stats.harvests++;if(k==='deliver')stats.deliveries++;if(k==='regrow')stats.regrows++;mark('ready');return true}
function start(d,s,op,now){const n=reserveOrchard(s,op,now);if(!n)return false;const f=orchardPhysical(n),q=phasePos(f.node);if(!floorOkay(d,q)||typeAt(d,q)!==f.before||physicalOccupied(d,q)&&f.before!==f.after)return false;if(!saveStock(n))return false;return finishPhysical(d,n)}
function give(p,notify=false){const s=read(),who=owner(p),c=claimFor(s,who),inv=inventory(p);if(!s||!c||!inv)return false;const ph=claimPhase(c,sig(inv,c.slot));if(ph==='unknown'){if(notify)sendReadable(p,'ハル：前の果実を渡した記録を確認できない。持ち物を確認してね。');return false}
 if(ph==='before'&&!editSlot(inv,{slot:c.slot,item:c.after}))return false;const n=finishGift(read(),who,sig(inv,c.slot));if(!n||!saveStock(n))return false;stats.gifts++;sendReadable(p,'ハル：森ベリーをどうぞ。おなかがすいたら食べてね。');return true}
const nearby=()=>world.getAllPlayers().filter(p=>elig(p)&&dist(p.location,at(P.home))<30);
function scan(){if(!site.ready())return;const startAt=Date.now(),d=dim(),ps=nearby();try{
 localVisitor=ps.some(p=>dist(p.location,at(P.home))<12);const s=init(d);if(s===null){mark('stock corrupt');return}if(s===undefined)return;
 if(s.pending)finishPhysical(d,s);
 if(!ps.length){if(actor&&living(actor)){stopMotion(actor);sync(actor,'working',false);sync(actor,'civic_work',false);sync(actor,'talking',false)}actor=null;resetRoute();mark('inactive');return}
 for(const p of ps)if(claimFor(read(),owner(p)))give(p);
 const r=readActor();if(!r){mark('actor corrupt');return}const all=d.getEntities({type:TYPE,location:at(P.home),maxDistance:30}),es=all.filter(e=>matches(e,r));if(es.length!==all.length||es.length>1){actor=null;mark('identity conflict');return}
 const op=spawnDecision(r,es.length,Date.now(),true);if(op==='conflict'){actor=null;mark('identity conflict');return}
 if(op==='confirm'&&!save(AK,{...r,phase:'alive'})){mark('actor pending');return}
 if(es.length===1){actor=es[0];actor.nameTag='果樹園のハル';return}
 actor=null;resetRoute();if(op==='unobserved'){mark('actor unresolved');return}const q=at(P.home);if(op!=='spawn'||!bodyClear(d,q)||ps.some(p=>dist(p.location,q)<1.7)||d.getEntities({location:q,maxDistance:1.2}).length)return;
 const pending=prepareSpawn(r);if(!save(AK,pending))return;const e=d.spawnEntity(TYPE,q);e.addTag(tag(pending));e.nameTag='果樹園のハル';if(!matches(e,pending)||!save(AK,{...pending,phase:'alive'})){mark('spawn uncertain');return}actor=e;stats.spawns++;mark('ready')
 }catch{mark('scan unavailable')}finally{const ms=Date.now()-startAt;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}}
const inside=q=>q.x>=P.zone[0]+.3&&q.x<=P.zone[1]+.7&&q.z>=P.zone[2]+.3&&q.z<=122.7&&Math.abs(q.y+56)<.3;
function walk(e,to,tick,tolerance=.4){const a=e.location;if(dist(a,to)<tolerance){stopMotion(e);return true}workSince=null;
 if(!goal||dist(goal,to)>.2){resetRoute();goal=to}
 if(world.getAllPlayers().some(p=>over(p.dimension)&&dist(p.location,a)<1&&dist(p.location,to)<dist(a,to))){stopMotion(e);return false}
 if(Math.abs(a.y-to.y)<.2&&clearLine(dim(),a,to)&&nextMotion(e,dim(),to).ok){stats.walks++;return false}
 if(job){const n=job.next();if(n.done){job=null;route=n.value??[];if(!route.length)replan=tick+40}return false}
 while(route.length&&dist(a,route[0])<(tolerance<.2?.095:.25))route.shift();
 if(!route.length){stopMotion(e);if(tick>=replan){replan=tick+40;job=planWalkSteps(dim(),a,to,{maxNodes:110,nodesPerSlice:8,allow:inside})}return false}
 if(!nextMotion(e,dim(),route[0]).ok){resetRoute();stopMotion(e);mark('route blocked')}else stats.walks++;return false}
function motion(){if(!actor||!living(actor))return;const t0=Date.now();try{
 const s=read(),e=actor,d=dim(),now=Date.now(),tick=system.currentTick;if(!s||!matches(e,readActor())){stopMotion(e);return}sync(e,'carrying',s.carry?3:orchardWorkCarry());
 if(s.pending){sync(e,'civic_work',false);sync(e,'working',false);stopMotion(e);return}if(now<talkUntil){mode='talk';sync(e,'civic_work',false);sync(e,'working',false);stopMotion(e);sync(e,'talking',true);return}sync(e,'talking',false);
 const due=P.nodes.find(n=>s.nodes[n.id].due>0&&s.nodes[n.id].due<=now);
 if(due&&start(d,s,{kind:'regrow',node:due.id},now)){sync(e,'civic_work',false);sync(e,'working',false);return}if(read()?.pending){sync(e,'civic_work',false);sync(e,'working',false);stopMotion(e);return}
 const day=world.getTimeOfDay()<12000&&world.getTimeOfDay()>=0;
 let target=null,work=null,look=null;
 const construction=orchardWorkTask({worker:e,stock:s,visitor:localVisitor,day});
 if(s.carry){mode='delivery';target=at(P.delivery);work={kind:'deliver'};look=at(P.basket)}
 else if(construction){mode='construction';target=construction.target;look=construction.look;work={kind:'construction',task:construction}}
 else if(day&&s.stock<CAP){const n=P.nodes.find(n=>s.nodes[n.id].due===0&&typeAt(d,pos(n.pos))===RIPE);if(n){mode='harvest';target=at(n.stance);look=at(n.pos);work={kind:'harvest',node:n.id}}}
 if(!target){mode='rest';target=at(P.home)}
 if(!walk(e,target,tick,work?.kind==='construction'?.15:.4)){sync(e,'civic_work',false);sync(e,'working',false);return}if(!work){sync(e,'civic_work',false);sync(e,'working',false);workSince=null;return}faceToward(e,look);sync(e,'working',true);sync(e,'civic_work',work.kind==='construction');if(workSince===null)workSince=tick;if(tick-workSince<32)return;stats.work++;if(work.kind==='construction'){sync(e,'civic_work',true);if(orchardWorkPerform(e,work.task)){resetRoute();sync(e,'working',false)}else workSince=tick;return}if(start(d,s,work,now)){resetRoute();sync(e,'working',false)} 
 }catch{mark('motion unavailable')}finally{const ms=Date.now()-t0;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(scan,40);system.runInterval(motion,4);
export function orchardBlock(b){return site.ready()&&over(b?.dimension)&&(same(b.location,pos(P.basket))&&[EMPTY,FULL].includes(b.typeId)||P.nodes.some(n=>same(b.location,pos(n.pos))&&[RIPE,BARE].includes(b.typeId)))}
export function orchardProtected(q,d){return !!q&&over(d)&&(site.ready()||site.read()?.phase==='installing')&&cells.some(c=>same(q,c))}
export function orchardTap(p,b){if(!orchardBlock(b)||!elig(p)||!visibleBlock(p,b.location,.35,4))return false;try{
 if(!same(b.location,pos(P.basket))){sendReadable(p,'ハルが世話をしている森ベリーの株だ。実が熟すと収穫してかごに運ぶよ。');return true}
 const s=read(),who=owner(p),now=Date.now(),inv=inventory(p);if(!s||!inv){sendReadable(p,'果実かごの記録を確認できません。');return true}
 if(claimFor(s,who)){give(p,true);return true}
 if(s.cooldowns['p:'+who]>now){sendReadable(p,'ハル：次に果実を分けるまで、もう少し待ってね。');return true}
 if(s.pending||!s.stock||typeAt(p.dimension,pos(P.basket))!==basketType(s.stock)){sendReadable(p,'ハル：今は果実がありません。収穫を待ってね。');return true}
 const claim=giftPlan(Array.from({length:inv.size},(_,i)=>sig(inv,i)),who,now);if(!claim){sendReadable(p,'持ち物に空きが必要です。');return true}
 if(start(p.dimension,s,{kind:'gift',claim},now))give(p);else sendReadable(p,'果実の記録を確認しています。もう一度タップしてね。');return true
 }catch{return false}}
export function orchardKeeperTap(p,e){try{if(!elig(p)||!actor||e.id!==actor.id||!matches(e,readActor())||dist(e.location,p.location)>4||!canSee(dim(),p.location,e.location))return false;const now=Date.now();if((taps.get(p.id)??0)>now)return true;taps.set(p.id,now+1500);for(const [k,v] of taps)if(v+15000<now)taps.delete(k);talkUntil=now+4500;resetRoute();stopMotion(e);faceToward(e,p.location);sendReadable(p,'ハル：ここは森の果樹園。熟した実を集めているよ。かごに実があれば、旅の途中にひとつ持っていってね。'+orchardWorkDialogue());return true}catch{return false}}
export function orchardCue(p){if(!site.ready()||!elig(p)||dist(p.location,at(P.home))>5)return null;const d=p.dimension,b=d.getBlock(pos(P.basket));return orchardBlock(b)&&visibleBlock(p,pos(P.basket),.35,4)?'果実かご：タップで森ベリーを分けてもらう':null}
export function orchardStatus(){const d=dim(),s=read();return {site:site.status(),actor:readActor(),state:s?{nodes:s.nodes,stock:s.stock,carry:s.carry,harvested:s.harvested,allocated:s.allocated,granted:s.granted,pending:s.pending?.kind??null,claims:Object.keys(s.claims).length,cooldowns:Object.keys(s.cooldowns).length}:null,health,mode,loc:actor?.location??null,carrying:actor?.getProperty(N+'carrying')??null,route:{goal,waypoints:route.slice(0,4),planning:!!job},stats:{...stats},basket:typeAt(d,pos(P.basket)),nodes:P.nodes.map(n=>({id:n.id,type:typeAt(d,pos(n.pos))}))}}

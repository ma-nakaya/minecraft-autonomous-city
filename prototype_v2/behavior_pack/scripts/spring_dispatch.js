import {world,system} from '@minecraft/server';
import {SPRING_DISPATCH as P} from './spring_dispatch_plan.js';
import {SITE_KEY,STATE_KEY,dispatchRead,dispatchNext,dispatchReceipt,receiptKey,claimDispatch,inDispatch,spawnTag} from './spring_dispatch_rules.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {chapterKey,chapterRead} from './ground_chapter_rules.js';
import {groundChapterProgress} from './ground_chapter.js';
import {bodyClear,canSee,nextMotion,stopMotion,faceToward,typeAt} from './navigation.js';
import {combatants,hitCombatant,living,selectCombatant} from './combat_targets.js';
import {companionOwnerFor} from './summon_game.js';
import {publishBattle} from './battle_display.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {visibleBlock} from './investigation.js';
const N='lanternmap:',TYPE=N+'spring_dispatcher',dim=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),pos=a=>({x:a[0]+.5,y:a[1],z:a[2]+.5}),SPAWN=pos(P.spawn),EXIT=pos(P.exit),ds=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const site=exactSite(P,{key:SITE_KEY,label:'spring dispatch site',prerequisite:()=>groundTileReady('springwood_06'),occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:pos(P.cache),maxDistance:3}).length>0,validate:d=>typeAt(d,q(P.cache))===N+'cache'&&bodyClear(d,SPAWN)&&bodyClear(d,EXIT)});
export const springDispatchInstall=site.install;
const read=()=>dispatchRead(world.getDynamicProperty(STATE_KEY)),save=(k,v)=>{const raw=JSON.stringify(v);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw};
const transition=(s,event,who=null)=>{const n=dispatchNext(s,event,Date.now(),who);return n&&save(STATE_KEY,n)?n:null};
const actuals=d=>d.getEntities({type:TYPE,location:SPAWN,maxDistance:30}),valid=p=>{try{return p&&groundMode(p)&&over(p.dimension)&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const story=p=>valid(p)&&chapterRead(world.getDynamicProperty(chapterKey(p.name)),p.name)?.spring==='read',eligible=p=>story(p)&&inDispatch(p.location);
const exact=(d,a)=>inDispatch(a)&&bodyClear(d,a)&&P.mask.some(([x,z])=>Math.floor(a.x)===x&&Math.floor(a.z)===z);
const observed=d=>[P.spawn,P.exit,P.patrol[0]].every(a=>typeAt(d,q(a))!==null&&typeAt(d,{...q(a),y:a[1]-1})!==null);
let actor=null,mode='idle',emptyAt=0,missingAt=0,attack=null,hitAt=0,lock=null,patrol=0,grace=0;const warned=new Set(),stats={spawns:0,walks:0,attacks:0,retreats:0,resets:0,clears:0,claims:0,maxMs:0,over40:0};
function mark(s){if(s!==mode){mode=s;console.log('[lanternmap] spring dispatch '+s)}}
const match=(e,s)=>e?.typeId===TYPE&&e.hasTag(spawnTag(s.gen));
function finishRetire(s,e){if(e){actor=null;stopMotion(e);e.remove();return}if(transition(s,'reset')){stats.resets++;actor=null;mark('ready')}}
function clear(s,e){if(e){actor=null;stopMotion(e);e.remove();return}if(transition(s,'clear')){stats.clears++;actor=null;mark('cleared')}}
function scan(){if(!site.ready())return;const d=dim(),ps=world.getAllPlayers().filter(valid),near=ps.filter(p=>ds(p.location,SPAWN)<27||ds(p.location,pos(P.cache))<8);if(!near.length){if(actor&&living(actor))stopMotion(actor);actor=null;attack=null;return}
 const s=read();if(!s){mark('corrupt');return}if(!observed(d)){mark('unloaded');return}
 const es=actuals(d),matches=es.filter(e=>match(e,s));if(es.length!==matches.length||matches.length>1){actor=null;mark('identity conflict');return}const e=matches[0],now=Date.now(),candidates=near.filter(eligible);
 if(s.phase==='cleared'){actor=null;if(e){mark('unexpected entity');return}mark('cleared');return}
 if(s.phase==='routed'){actor=e??null;if(!e)clear(s,null);else if(ds(e.location,EXIT)<.45)clear(s,e);else mark('routed');return}
 if(s.phase==='retiring'){actor=null;finishRetire(s,e);return}
 if(s.phase==='reserved'){if(e&&transition(s,'confirm')){actor=e;grace=now+1800;mark('active')}else if(!e&&now-s.at>6000)transition(s,'retire');return}
 if(s.phase==='ready'){actor=null;if(e){mark('unexpected entity');return}if(now<s.at||!candidates.some(p=>ds(p.location,SPAWN)>=3&&ds(p.location,SPAWN)<=9)||!exact(d,SPAWN)||d.getEntities({location:SPAWN,maxDistance:1.5}).length)return;
  const n=transition(s,'reserve');if(!n)return;const ent=d.spawnEntity(TYPE,SPAWN);ent.addTag(spawnTag(n.gen));ent.nameTag='巡り手の使い';if(!match(ent,n)){ent.remove();return}if(!transition(n,'confirm'))return;actor=ent;warned.clear();grace=now+1800;attack=null;lock=null;emptyAt=missingAt=0;stats.spawns++;mark('active');return}
 if(!e){actor=null;if(!missingAt)missingAt=now;if(now-missingAt>6000)transition(s,'retire');return}missingAt=0;actor=e;
 if(!inDispatch(e.location)){if(transition(s,'retire'))finishRetire(s,e);return}
 if(candidates.length)emptyAt=0;else if(!emptyAt)emptyAt=now;
 if(emptyAt&&now-emptyAt>7000){if(transition(s,'retire'))finishRetire(s,e);return}
 for(const p of candidates){if(!warned.has(p.id)){warned.add(p.id);sendReadable(p,'巡り手の使い：その名前を追うのはやめろ。荷物は渡さない！ 西の道へ退けば逃げられる。');try{p.playSound('mob.illager.cast_spell',{volume:.6,pitch:.8})}catch{}}}
 mark('active')
}
function move(e,target){const d=dim(),a=e.location,n=ds(a,target);if(n<.3){stopMotion(e);return true}const step={x:a.x+(target.x-a.x)/n*Math.min(.5,n),y:a.y,z:a.z+(target.z-a.z)/n*Math.min(.5,n)};if(exact(d,step)&&nextMotion(e,d,target).ok){stats.walks++;return false}stopMotion(e);return false}
function prop(e,key,v){try{if(e.getProperty(N+key)!==v)e.setProperty(N+key,v)}catch{}}
function motion(){const s=read(),e=actor,d=dim(),now=Date.now();if(!s||!living(e)||!match(e,s)||!inDispatch(e.location)||!['active','routed'].includes(s.phase)){publishBattle('dispatch',[]);return}
 if(s.phase==='routed'){publishBattle('dispatch',[]);prop(e,'warning',false);prop(e,'retreating',true);move(e,EXIT);return}
 const ps=world.getAllPlayers().filter(eligible);publishBattle('dispatch',ps.map(p=>({player:p,key:'spring-'+s.gen,entities:[e],warning:attack?'攻撃に注意':''})));
 if(now<grace){stopMotion(e);return}
 const ts=combatants(d,ps).filter(t=>inDispatch(t.pos));const selected=selectCombatant(ts,e.location,lock,now,{acquire:9,retain:12,hear:1,memory:1800,sight:t=>canSee(d,e.location,t.pos)});lock=selected.lock;
 if(attack){stopMotion(e);if(now<attack.until)return;const t=ts.find(t=>t.id===attack.id);attack=null;hitAt=now;prop(e,'warning',false);if(t&&hitCombatant('spring_dispatcher',d,e,t,3,{reach:2.25,inside:inDispatch,sight:(x,y)=>canSee(d,x,y)}))stats.attacks++;return}
 const t=selected.target;if(t&&ds(e.location,t.pos)<=2.15){stopMotion(e);faceToward(e,t.pos);if(now-hitAt>=2000){attack={id:t.id,until:now+650};prop(e,'warning',true);readableActionBar(t.owner,'巡り手の使いが腕を振り上げた！')}return}
 if(selected.goal){move(e,selected.goal);return}
 if(move(e,pos(P.patrol[patrol])))patrol=(patrol+1)%P.patrol.length;
}
function guarded(fn){const start=Date.now();try{fn()}catch{mark('unavailable')}finally{const ms=Date.now()-start;stats.maxMs=Math.max(stats.maxMs,ms);if(ms>40)stats.over40++}}
system.runInterval(()=>guarded(scan),20);system.runInterval(()=>guarded(motion),4);
const owner=e=>e?.typeId==='minecraft:player'?e:e?companionOwnerFor(e):null;
function qualified(e,source,s){const p=owner(source?.damagingEntity);return s?.phase==='active'&&actor?.id===e.id&&match(e,s)&&eligible(p)&&inDispatch(e.location)&&nowAllowed()?p:null}
function nowAllowed(){return Date.now()>=grace}
try{world.beforeEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId===TYPE&&!qualified(ev.hurtEntity,ev.damageSource,read()))ev.cancel=true})}catch{console.log('[lanternmap] spring dispatch hurt guard unavailable')}
function rout(s,p,e){if(!transition(s,'rout',p.name))return;stats.retreats++;attack=null;lock=null;prop(e,'warning',false);sendReadable(p,'巡り手の使いは荷物を残して逃げ出した！ 南の石造りの見張り所にある箱を調べよう。')}
world.afterEvents.entityHurt.subscribe(ev=>{try{const e=ev.hurtEntity,s=read();if(e?.typeId!==TYPE||!(ev.damage>0))return;const p=qualified(e,ev.damageSource,s);if(p&&e.getComponent('minecraft:health').currentValue<=4)rout(s,p,e)}catch{}});
world.afterEvents.entityDie.subscribe(ev=>{try{const e=ev.deadEntity,s=read();if(e?.typeId!==TYPE||!match(e,s))return;const p=owner(ev.damageSource?.damagingEntity);if(s.phase==='active'&&eligible(p)&&actor?.id===e.id)rout(s,p,e);else if(s.phase==='active')transition(s,'retire');actor=null}catch{}});
export function springDispatchHostiles(d){const s=read(),e=actor;return s?.phase==='active'&&Date.now()>=grace&&living(e)&&match(e,s)&&e.dimension.id===d.id&&inDispatch(e.location)?[{e,wildId:spawnTag(s.gen),slot:{species:'spring_dispatcher'}}]:[]}
export function springDispatchBlock(b){return site.ready()&&over(b?.dimension)&&same(b,P.cache)&&b.typeId===N+'cache'}
export function springDispatchTap(p,b){if(!springDispatchBlock(b)||!valid(p)||!visibleBlock(p,b.location,.35,4))return false;const s=read(),c=groundChapterProgress(p),k=receiptKey(p.name),r=k&&dispatchReceipt(world.getDynamicProperty(k),p.name);
 if(c?.spring!=='read'){sendReadable(p,'水番イオから話を聞いてから、ここへ来よう。');return true}
 if(s?.phase!=='cleared'){sendReadable(p,'巡り手の荷物だ。北の高台で見張る使いをしりぞけよう。');return true}
 if(r?.phase!=='read'){const n=claimDispatch(r,s,c,b.typeId);if(!n||!save(k,n)){sendReadable(p,'記録を確かめられない。もう一度調べよう。');return true}stats.claims++}
 sendReadable(p,'巡り手の荷札：次の土地へ運ぶ名は「セナ」。人の名を消す道具も移送する。名前を取り戻す手がかりだ。');return true;
}
export function springDispatchPlaceProtected(x,d){return site.ready()&&over(d)&&[...P.edits,...P.guards].some(a=>x.x===a[0]&&x.y===a[1]&&x.z===a[2])}
export const springDispatchProtected=b=>!!b&&springDispatchPlaceProtected(b.location,b.dimension);
export function springDispatchStatus(){const d=dim();return {...site.status(),state:read(),mode,loc:living(actor)?actor.location:null,stats:{...stats},cache:typeAt(d,q(P.cache)),entities:actuals(d).filter(living).map(e=>({tag:e.getTags(),loc:e.location,hp:e.getComponent('minecraft:health')?.currentValue}))}}

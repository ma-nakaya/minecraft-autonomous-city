import {collectTrace} from './family_clue.js';
import {world,system} from '@minecraft/server';
import {ERASURE_SCENE_PLAN as P} from './erasure_scene_plan.js';
import {exactSite} from './exact_site.js';
import {annexReady} from './basin_annex.js';
import {bodyClear,canSee,faceToward,nextMotion,stopMotion,typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {sceneState,seenKey,sceneReceipt,viewContains,signalState} from './erasure_scene_rules.js';
const N='lanternmap:',TYPE=N+'masked_visitor',KEY=N+'erasure.scene.v1',A=N+'survey_tag',F=N+'faded_tag',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),route=P.route.map(pos),center=pos([45,51,-11]),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const cells=new Set(P.edits.map(q=>q.slice(0,3).join(','))),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2];
function signal(d){try{const l=d.getBlock(pos(P.lever)),w=d.getBlock(pos(P.wire)),lamp=typeAt(d,pos(P.lamp)),tag=typeAt(d,pos(P.tag));if(l?.typeId!=='minecraft:lever'||w?.typeId!=='minecraft:redstone_wire'||typeAt(d,pos(P.switch))!==N+'cistern_intake')return null;return signalState(l.permutation.getState('open_bit'),w.permutation.getState('redstone_signal'),lamp,tag)}catch{return null}}
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:center,maxDistance:20}).some(e=>{const p=e.location;return [-1,0,1,2].some(i=>cells.has([Math.floor(p.x),Math.floor(p.y+i),Math.floor(p.z)].join(',')))});
const site=exactSite(P,{key:N+'erasure.scene.install.v1',label:'erasure scene',prerequisite:annexReady,occupied,validate:d=>{const s=signal(d);return s?.mode==='off'&&s.tag===A}});
export const erasureInstall=site.install,erasureReady=site.ready;
const read=()=>sceneState(world.getDynamicProperty(KEY)),save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
const actors=d=>d.getEntities({type:TYPE,location:center,maxDistance:24});
let health='idle',nextTry=0,actedThisBoot=false;
function mark(v){if(v!==health){health=v;console.log('[lanternmap] erasure scene '+v)}}
function candidates(){return world.getAllPlayers().filter(p=>over(p.dimension)&&dist(p.location,center)<18)}
function visible(p,e){try{return dist(p.location,e.location)<=12&&canSee(p.dimension,p.location,e.location)&&viewContains(p.location,p.getViewDirection(),e.location)}catch{return false}}
function record(p,kind){const k=seenKey(p.name);if(!k)return false;const old=sceneReceipt(world.getDynamicProperty(k),p.name);if(!old)return false;if(old[kind])return true;const raw=JSON.stringify({...old,[kind]:true});world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
function setLever(d,on){const l=d.getBlock(pos(P.lever));if(l?.typeId!=='minecraft:lever')return false;l.setPermutation(l.permutation.withState('open_bit',on));return l.permutation.getState('open_bit')===on}
function loaded(d){return route.every(q=>typeAt(d,q)!==null&&typeAt(d,{...q,y:q.y+1})!==null)&&signal(d)!==null}
function transition(s,phase,extra={}){return save({...s,phase,...extra})}
function fail(s,e,why){if(e){stopMotion(e);try{e.setProperty(N+'working',false)}catch{}}if(transition(s,'blocked'))mark(why)}
function go(d,e,wp){if(dist(e.location,wp)<.12){stopMotion(e);return 'arrived'};return nextMotion(e,d,wp).ok?'moving':'waiting'}
function update(){
 if(!site.ready())return;
 const ps=candidates();if(!ps.length)return;
 const d=dim();if(!loaded(d)){mark('unloaded or altered');return}
 const s=read(),sig=signal(d),es=actors(d);if(!s){mark('corrupt');return}if(es.length>1){mark('multiple visitors');return}
 const e=es[0];
 if(s.phase==='done'||s.phase==='blocked'){
  if(e&&e.hasTag(N+'erasure.scene')&&!ps.some(p=>visible(p,e)))e.remove();
  if(s.phase==='blocked'&&!e&&sig.mode==='off'&&sig.tag===A){nextTry=Date.now()+30000;transition(s,'new',{step:0,deadline:0})}
  mark(s.phase);return
 }
 if(s.phase==='new'){
  if(e){mark('unexpected visitor');return}
  if(Date.now()<nextTry||sig.mode!=='off'||sig.tag!==A||!ps.some(p=>dist(p.location,center)<10&&canSee(d,p.location,route[0])))return;
  if(!bodyClear(d,route[0])||d.getEntities({location:route[0],maxDistance:1}).length)return;
  if(!save({v:1,phase:'reserved',step:1,deadline:Date.now()+45000}))return;
  const actor=d.spawnEntity(TYPE,route[0]);actor.nameTag='???';actor.addTag(N+'erasure.scene');
  mark('visitor arrived');return
 }
 if(s.phase==='reserved'){
  if(!e){if(Date.now()>s.deadline&&sig.mode==='off'&&sig.tag===A){nextTry=Date.now()+30000;transition(s,'new',{step:0,deadline:0})}return}
  if(!e.hasTag(N+'erasure.scene')){mark('unverified visitor');return}
  transition(s,'approach');return
 }
 if(!e||!e.hasTag(N+'erasure.scene')){if(s.phase==='retreat'&&sig.tag===F){transition(s,'done');return}if(Date.now()>s.deadline)fail(s,null,'visitor missing');return}
 if(Date.now()>s.deadline){fail(s,e,'scene deadline');return}
 if(s.phase==='approach'){
  if(sig.mode!=='off'||sig.tag!==A){fail(s,e,'apparatus changed');return}
  if(go(d,e,route[s.step])==='arrived'){
   if(s.step===2){faceToward(e,pos(P.lever));e.setProperty(N+'working',true);transition(s,'working',{workAt:Date.now()+1800})}
   else transition(s,'approach',{step:s.step+1})
  }return
 }
 if(s.phase==='working'){
  if(dist(e.location,route[2])>.6||sig.mode!=='off'||sig.tag!==A){fail(s,e,'operation interrupted');return}
  if(Date.now()<s.workAt)return;
  if(!transition(s,'energizing'))return;
  if(setLever(d,true))actedThisBoot=true;
  return
 }
 if(s.phase==='energizing'){
  // Never infer a witnessed event from a persisted state after restart.
  if(sig.mode==='off'&&sig.tag===A){if(dist(e.location,route[2])<.6&&setLever(d,true))actedThisBoot=true;return}
  if(sig.mode!=='on')return;
  if(sig.tag===A){const b=d.getBlock(pos(P.tag));b.setType(F);if(typeAt(d,pos(P.tag))!==F)return;
   if(actedThisBoot)for(const p of ps)if(visible(p,e)&&visibleBlock(p,pos(P.tag),.5,12)&&record(p,'witnessed'))sendReadable(p,'仮面の人が装置を動かした。札の名前が消えた！ スイッチで止めよう。')
  }else if(sig.tag!==F){fail(s,e,'tag altered');return}
  actedThisBoot=false;e.setProperty(N+'working',false);transition(s,'retreat',{step:3,deadline:Date.now()+60000});return
 }
 if(s.phase==='retreat'){
  if(go(d,e,route[s.step])==='arrived'){
   if(s.step<route.length-1)transition(s,'retreat',{step:s.step+1});
   else if(!ps.some(p=>visible(p,e))){e.remove();transition(s,'done');mark('escaped')}
  }
 }
}
system.runInterval(()=>{try{update()}catch(e){mark('check failed '+String(e).slice(0,70))}},4);
export function erasureBlock(b){if(!site.ready()||!over(b?.dimension))return false;return same(b,P.switch)&&b.typeId===N+'cistern_intake'||same(b,P.lever)&&b.typeId==='minecraft:lever'||same(b,P.tag)&&[A,F].includes(b.typeId)}
export function erasureProtected(b){return site.ready()&&over(b?.dimension)&&cells.has([b.location.x,b.location.y,b.location.z].join(','))}
export function erasurePlaceProtected(q,d){return site.ready()&&over(d)&&q.x>=43&&q.x<=47&&q.z>=-12&&q.z<=-11&&q.y>=50&&q.y<=53}
export function erasureTap(p,b){
 if(!erasureBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 const s=read(),v=signal(p.dimension);if(!s||!v)return false;
 if(same(b,P.tag)){if(v.tag===F){if(record(p,'discovered')){sendReadable(p,'札の名前が消えている。何者かがここで装置を使った痕跡だ。');collectTrace(p)}}else sendReadable(p,'この札には作業員の名前が書かれている。');return true}
 if(!['retreat','done','blocked'].includes(s.phase)||v.tag!==F&&s.phase!=='blocked'){sendReadable(p,'まだ装置を止める必要はない。');return true}
 if(v.mode==='on'){if(!setLever(p.dimension,false))return false;sendReadable(p,'電源を切った。灯が消えるか確認しよう。');return true}
 if(v.mode==='off'){if(v.tag===F&&record(p,'inspectedOff'))sendReadable(p,'装置は止まっている。消えた名前は戻っていない。');return true}
 return true
}
export function erasureCue(p){if(!site.ready()||!over(p.dimension)||dist(p.location,center)>9)return null;const s=read(),v=signal(p.dimension);if(!s||!v)return null;if(v.tag===F&&v.mode==='on')return '装置を止めよう：スイッチをタップ';if(v.tag===F&&visibleBlock(p,pos(P.tag),.35,4))return '名前が消えた札：タップ';return null}
export function erasureSummary(p){const k=seenKey(p.name),r=k?sceneReceipt(world.getDynamicProperty(k),p.name):null;return r?.witnessed?'\n天空の谷：仮面の人物が装置で名前を消す場面を目撃。':r?.discovered?'\n天空の谷：名前が消えた札を発見。':''}
export function erasureStatus(){const d=dim();return {...site.status(),state:read(),signal:signal(d),health,actors:actors(d).map(e=>({loc:e.location,tag:e.hasTag(N+'erasure.scene')}))}}

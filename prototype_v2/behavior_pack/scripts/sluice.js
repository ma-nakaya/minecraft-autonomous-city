import {sluiceSummonTypes} from './summon_catalog.js';
import {sendReadable} from './display_ja.js';
import {world,system,BlockVolume,ItemStack} from '@minecraft/server';
import {SLUICE_PLAN as P,SLUICE_SHA as SHA} from './sluice_plan.js';
import {eastReady} from './east.js';
import {groundMode} from './ocean.js';
import {journal} from './coast_rules.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {companionOwnerFor,holdSummonOnPlate} from './summon_game.js';
import {NS,AIR,WATER,TYPES,water,key,readState,reserve,finish,stateCells,allowedTransition,equivalent,movementIndex,plateOccupied,receipt} from './sluice_rules.js';
const INSTALL=NS+'region.waterworks.v1',MECH=NS+'waterworks.mechanism.v1',REWARD=NS+'waterworks.reward.v1.',count=P.volumes.length,dim=()=>world.getDimension('overworld'),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const read=()=>journal(world.getDynamicProperty(INSTALL),SHA,count);
const mechanism=()=>readState(world.getDynamicProperty(MECH),P.rail.length);
const save=(k,s)=>{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw};
export const sluiceReady=()=>read()?.phase==='complete';
let task=null,health='idle',mhealth='idle',pressed=0,lastError=null;
function report(m,d=''){if(health!==m||m==='complete'){health=m;console.log('[lanternmap] sluice '+m+' '+d)}}
function mechReport(m){if(mhealth!==m){mhealth=m;console.log('[lanternmap] sluice mechanism '+m)}}
const vol=a=>new BlockVolume({x:a[0],y:a[1],z:a[2]},{x:a[3],y:a[4],z:a[5]});
const only=(d,a,types)=>!d.containsBlock(vol(a),{excludeTypes:types},false);
export function sluiceStatus(){const s=read();return {phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:count,columns:P.columns,blocks:P.blocks,digest:SHA,task:task?.phase??null,checked:task?.check??null,health}}
export function beginSluiceInstall(){
 if(!eastReady()||world.getAllPlayers().length||task)return false;const s=read();if(s===undefined){report('corrupt');return false}if(s?.phase==='complete')return true;
 task={phase:'preflight',check:0,resume:s?.cursor??0,existing:!!s};report('preflight');return true
}
system.runInterval(()=>{
 if(!task)return;if(world.getAllPlayers().length){task=null;report('occupied');return}
 const d=dim(),start=Date.now();let n=0;
 try{while(task&&n++<24&&Date.now()-start<7){
  if(task.phase==='preflight'){const i=task.check;if(i===count){if(!task.existing&&!save(INSTALL,{v:1,digest:SHA,phase:'installing',cursor:0}))throw Error('reserve');task.phase='install';report('install');continue}
   const a=P.volumes[i],types=!task.existing||i>task.resume?[AIR]:i<task.resume?[a[6]]:[AIR,a[6]];if(!only(d,a,types)){task=null;report('conflict','preflight '+i);return}task.check++;continue}
  if(task.phase==='install'){const s=read();if(!s||s.phase!=='installing')throw Error('journal');const i=s.cursor;if(i===count){task.phase='verify';task.check=0;report('verify');continue}
   const a=P.volumes[i];if(!only(d,a,[AIR,a[6]])){task=null;report('conflict','write '+i);return}d.fillBlocks(vol(a),a[6]);if(!only(d,a,[a[6]])||!save(INSTALL,{...s,cursor:i+1}))throw Error('readback '+i);continue}
  const i=task.check;if(i===count){const s=read();if(!save(INSTALL,{...s,phase:'complete'}))throw Error('complete');task=null;report('complete',count+' volumes');return}
  const a=P.volumes[i];if(!only(d,a,[a[6]])){task=null;report('conflict','verify '+i);return}task.check++
 }}catch(e){task=null;report('blocked',String(e).slice(0,140))}
},1);
const pos=a=>({x:a[0],y:a[1],z:a[2]}),center=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const eligible=p=>{try{return sluiceReady()&&over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const nearSite=p=>p.location.x>=161&&p.location.x<=203&&p.location.z>=-198&&p.location.z<=-153&&p.location.y<-35;
const at=(d,a)=>typeAt(d,pos(a));
function observed(d,s){const m=new Map();for(const [k,x] of stateCells(P,s))m.set(k,at(d,x.pos));return m}
function wallsIntact(d){const a=P.tankWalls.map(([x,y,z,t])=>[typeAt(d,{x,y,z}),t]);return a.some(([v])=>v===null)?null:a.every(([v,t])=>v===t)}
function unobserved(d,s){return !s?false: wallsIntact(d)===null||[...observed(d,s).values()].some(t=>t===null)||P.plates.some(q=>typeAt(d,q)===null)}
function insideRoom(p){return p.location.x>=182.2&&p.location.x<=196&&p.location.z>=-183&&p.location.z<=-169&&p.location.y<-40}
function roomOccupied(d){return world.getAllPlayers().some(p=>over(p.dimension)&&insideRoom(p))||d.getEntities({location:{x:189,y:-50,z:-176},maxDistance:12}).some(e=>e.typeId!=='minecraft:item'&&insideRoom(e))}
function occupied(d,a){const q=center(a);return world.getAllPlayers().some(p=>over(p.dimension)&&Math.abs(p.location.x-q.x)<.9&&Math.abs(p.location.z-q.z)<.9&&p.location.y<=q.y+1&&p.location.y+1.8>q.y-.5)||d.getEntities({location:q,maxDistance:1.2}).some(e=>e.typeId!=='minecraft:item')}
function verify(d,s){return !!s&&wallsIntact(d)&&allowedTransition(P,s,observed(d,s))&&P.plates.every(q=>[TYPES.off,TYPES.on].includes(typeAt(d,q)))}
function set(d,a,t){const b=d.getBlock(pos(a));if(!b)throw Error('unloaded '+key(a));if(!equivalent(b.typeId,t)||(t===WATER&&b.typeId!==WATER))b.setType(t);return equivalent(at(d,a),t)}
function recover(d,s){
 if(!s?.pending)return false;
 if(!verify(d,s)){mechReport('quarantine');return false}
 const to=finish(s,P.rail.length),op=s.pending.kind,oldCells=stateCells(P,s),newCells=stateCells(P,to);
 const dst=P.rail[to.crate],src=P.rail[s.crate];
 // Never close a gate around a player or place a crate in them. Recheck during recovery too.
 if(op==='reset'&&roomOccupied(d)){mechReport('waiting_room');return false}
 if(!equivalent(at(d,dst),TYPES.weight)&&occupied(d,dst)){mechReport('waiting_weight');return false}
 for(const [k,x] of newCells)if(x.type===TYPES.door&&at(d,x.pos)!==TYPES.door&&occupied(d,x.pos)){mechReport('waiting_gate');return false}
 if(op==='fill'&&P.tank.some(a=>occupied(d,a))){mechReport('waiting_basin');return false}
 try{
  // Put destination before clearing the source; a journaled two-weight intermediate is recoverable.
  if(s.crate!==to.crate){
   if(!set(d,dst,TYPES.weight)||!set(d,src,AIR))throw Error('weight readback');
  }
  if(op==='reset'){
   // Drain the contained tank before closing. It cannot flood the path.
   for(const a of P.tank)if(!set(d,a,AIR))throw Error('drain');
  }
  if(op==='fill')for(const a of P.tank)if(!set(d,a,WATER))throw Error('water');
  for(const [k,x] of newCells){
   if(P.rail.some(a=>key(a)===k)||P.tank.some(a=>key(a)===k))continue;
   if(!set(d,x.pos,x.type))throw Error('device readback '+k)
  }
  if(!verify(d,to)||!save(MECH,to))throw Error('commit readback');
  pressed=0;mechReport(to.stage);console.log('[lanternmap] sluice committed '+op+' '+to.seq);return true
 }catch(e){if(lastError!==String(e)){lastError=String(e);console.warn('[lanternmap] sluice pending '+lastError)}mechReport('pending');return false}
}
function start(d,s,op){
 if(!verify(d,s)) {mechReport('quarantine');return false}
 const p=reserve(s,op,P.rail.length);if(!p||!save(MECH,p))return false;
 return recover(d,p)
}
function activeActors(d,ps){
 const out=ps.map(p=>p.location);
 for(const t of sluiceSummonTypes){
  for(const e of d.getEntities({type:t,location:{x:177,y:-51,z:-176},maxDistance:13})){
   const owner=companionOwnerFor(e);if(owner&&ps.some(p=>p.id===owner.id))out.push(e.location)
  }
 }return out
}
system.runInterval(()=>{
 if(!sluiceReady())return;const ps=world.getAllPlayers().filter(p=>eligible(p)&&nearSite(p));if(!ps.length){pressed=0;return}
 const d=dim(),s=mechanism();try{
  if(unobserved(d,s)){mechReport('unobserved');pressed=0;return}if(!s||!verify(d,s)){mechReport('quarantine');pressed=0;return}
  if(s.pending){recover(d,s);return}
  const positions=activeActors(d,ps),flags=P.plates.map(q=>plateOccupied(q,P.rail[s.crate],positions));
  for(let i=0;i<P.plates.length;i++){const q=P.plates[i],t=typeAt(d,q),want=flags[i]?TYPES.on:TYPES.off;if(t!==want&&[TYPES.on,TYPES.off].includes(t)){const b=d.getBlock(q);if(b)b.setType(want);}}
  if(s.stage==='locked'&&flags.every(Boolean)&&P.plates.every(q=>typeAt(d,q)===TYPES.on)){pressed+=10;if(pressed>=20)start(d,s,{kind:'prime'})}else pressed=0
 }catch(e){if(lastError!==String(e)){lastError=String(e);console.warn('[lanternmap] sluice tick '+lastError)}mechReport('blocked')}
},10);
const same=(b,q)=>b?.location?.x===q.x&&b.location.y===q.y&&b.location.z===q.z;
const fix=b=>Object.entries(P.fixtures).find(([k,q])=>same(b,q)&&[q.block,...(k==='valve'?[TYPES.valveOn]:[])].includes(b.typeId));
const pad=b=>P.plates.find(q=>same(b,q)&&[TYPES.off,TYPES.on].includes(b.typeId));
const rail=b=>b?.typeId===TYPES.weight&&P.rail.some(a=>same(b,pos(a)));
export const sluiceBlock=b=>!!fix(b)||!!pad(b)||!!rail(b);
const who=p=>p.name.normalize('NFC').toLowerCase();
function claim(p,s){
 if(!s||s.stage!=='flowing'||s.pending||!verify(p.dimension,s)){sendReadable(p,'水が通ってから奥の記録を調べよう。');return true}
 const name=who(p),k=REWARD+encodeURIComponent(name),r=receipt(world.getDynamicProperty(k),name),inv=p.getComponent('minecraft:inventory')?.container;
 if(!r||r.phase==='pending'){sendReadable(p,'報酬記録を確認できません。再付与はしません。');return true}
 if(r.phase==='done'){sendReadable(p,'水返しの証は受領済み。');return true}
 if(!inv||!Array.from({length:inv.size},(_,i)=>inv.getItem(i)).some(v=>!v)){sendReadable(p,'持ち物に空きを作ろう。');return true}
 if(!save(k,{...r,phase:'pending'}))return false;
 if(inv.addItem(new ItemStack(TYPES.reward,1))||!save(k,{...r,phase:'done'})){sendReadable(p,'報酬付与を確認できません。再付与はしません。');return true}
 sendReadable(p,'【水返しの証】古い水路は荷継ぎ場へ水を戻すための仕組み。あなたの探索記録に残した。 次は北の森。工房の西口を出て、建物の南側の小道を東へ進もう。');console.log('[lanternmap] sluice reward claimed');return true
}
export function sluiceTap(p,b){
 if(!eligible(p)||!visibleBlock(p,b.location,.35,4.5))return false;
 const d=p.dimension,s=mechanism();try{
  if(!s||!verify(d,s)){sendReadable(p,'設備に異常があります。無理に動かさないでね。');return true}
  if(s.pending){sendReadable(p,'装置の動作確認中。少し待ってね。');return true}
  if(rail(b)){
   if(!same(b,pos(P.rail[s.crate])))return false;
   const i=movementIndex(s,P.rail,p.location,p.isSneaking);if(i===null){sendReadable(p,'軌条の方向からタップで押す。しゃがんで離れた位置からタップで引く。');return true}
   if(occupied(d,P.rail[i])){sendReadable(p,'重りの移動先に人や生物がいる。');return true}
   if(!start(d,s,{kind:'move',from:s.crate,to:i})){sendReadable(p,'重りの移動を確認中。');return true}sendReadable(p,'重りが軌条を移動した。');return true
  }
  const q=pad(b);if(q){
   const result=holdSummonOnPlate(world,p,{x:q.x+.5,y:q.y+1,z:q.z+.5});
   sendReadable(p,result?'召喚獣にこの荷重盤で待つよう頼んだ（45秒）。':'重り、仲間、または自分が盤に乗ると作動する。二つを同時に押そう。');return true
  }
  const f=fix(b)?.[0];if(f==='sign'){sendReadable(p,'【水返しの工房】二枚の荷重盤を同時に押して導水室を開け、導水弁を操作して水を通そう。重りは軌条方向からタップ、引くならしゃがんで少し離れる。仲間や召喚獣も使える。復旧盤で再挑戦。');return true}
  if(f==='reset'){
   if(!p.isSneaking){sendReadable(p,'しゃがんでタップすると装置を初期状態に戻せる。奥に人がいると復旧できない。');return true}
   if(roomOccupied(d)||occupied(d,P.rail[0])&&s.crate!==0){sendReadable(p,'奥の部屋や重りの移動先に誰かいる。安全になってから復旧してね。');return true}
   if(start(d,s,{kind:'reset'}))sendReadable(p,'水を抜き、隔門と重りを初期状態に戻した。個人報酬は残る。');return true
  }
  if(f==='valve'){
   if(s.stage!=='primed'){sendReadable(p,s.stage==='flowing'?'水はすでに通っている。':'二つの荷重盤で導水室を開けよう。');return true}
   if(P.tank.some(a=>occupied(d,a))){sendReadable(p,'水槽の中に誰かいる。出てから通水しよう。');return true}
   if(start(d,s,{kind:'fill'}))sendReadable(p,'水が通り、もう一つの門が開いた。');return true
  }
  if(f==='archive')return claim(p,s)
 }catch(e){if(lastError!==String(e)){lastError=String(e);console.warn('[lanternmap] sluice interaction '+lastError)}sendReadable(p,'装置の状態を確認できません。');return true}
 return false
}
export function sluiceCue(p){if(!eligible(p)||!nearSite(p))return null;const s=mechanism();if(!s)return '水返しの工房：記録確認不能';const coords=[...Object.values(P.fixtures),...P.plates,pos(P.rail[s.crate])];
 for(const q of coords)if(dist(p.location,{x:q.x+.5,y:q.y+.5,z:q.z+.5})<4.5&&visibleBlock(p,q,.35,4.5))return '水返しの工房：タップで調べる';return null}
export function sluiceProgress(p){try{return receipt(world.getDynamicProperty(REWARD+encodeURIComponent(who(p))),who(p))}catch{return null}}
export function sluiceSummary(p){if(!sluiceReady())return '';const r=receipt(world.getDynamicProperty(REWARD+encodeURIComponent(who(p))),who(p));return '\n水返しの工房：霞野の東街道をさらに東へ（X=170 Z=-174）。荷重盤/重り・導水弁・隔門。'+(r?.phase==='done'?' 水返しの証：受領済み':'') }
export function sluiceMechStatus(){const s=mechanism(),d=dim();return {state:s,health:mhealth,pressed,rails:P.rail.map(a=>at(d,a)),plates:P.plates.map(q=>typeAt(d,q)),doors:[P.door1.map(a=>at(d,a)),P.door2.map(a=>at(d,a))],water:P.tank.filter(a=>water(at(d,a))).length,tank:P.tank.length,walls:wallsIntact(d),indicators:P.indicators.map(a=>at(d,a)),valve:typeAt(d,P.fixtures.valve)}}


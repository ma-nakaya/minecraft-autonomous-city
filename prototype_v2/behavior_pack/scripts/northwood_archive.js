import {ROUTE_WIRE_CAPS as RWC} from './route_wire_caps_plan.js';
import {secondaryGuard} from './secondary_guard_rules.js';
import {chapterArchive} from './ground_chapter.js';
import {world,system} from '@minecraft/server';
import {ARCHIVE_PLAN as P,ARCHIVE_SHA as SHA} from './northwood_archive_plan.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {companionOwnerFor,holdSummonOnPlate} from './summon_game.js';
import {getActiveSummon} from './summon_ledger.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
import {AIR,METAL,DARK,LIT,OFF,ON,installRecord,initialInstall,expectedEdit,gateRecord,gatePhysical,gateRequest,platePressed,chart,chartRecord,currentArchivePower,archiveHintCode,archiveHintText} from './northwood_archive_rules.js';
const N='lanternmap:',KEY=N+'northwood.archive.install.v1',GATE=N+'northwood.archive.gate.v1',RECEIPT=N+'northwood.archive.chart.v1.',dim=()=>world.getDimension('overworld');
const pos=a=>({x:a[0],y:a[1],z:a[2]}),center=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const read=()=>installRecord(world.getDynamicProperty(KEY)),gate=()=>gateRecord(world.getDynamicProperty(GATE));
const save=(k,s)=>{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw};
const block=(d,q)=>typeAt(d,pos(q));
let task=null,health='idle',ghealth='idle',writes=0,maxMs=0;
let seenPower={level:null,positive:0,zero:0,tick:0};
system.beforeEvents.startup.subscribe(ev=>{
 const registry=ev.blockComponentRegistry;

 registry.registerCustomComponent(N+'northwood_redstone',{onRedstoneUpdate:event=>{
  if(!same(event.block,P.lens))return;
  const level=event.powerLevel;
  if(Number.isFinite(level))seenPower={level,positive:seenPower.positive+(level>0?1:0),zero:seenPower.zero+(level===0?1:0),tick:system.currentTick};
 }});
});
function mark(s){if(s!==health){health=s;console.log('[lanternmap] northwood archive install '+s)}}
function gmark(s){if(s!==ghealth){ghealth=s;console.log('[lanternmap] northwood archive gate '+s)}}
const ready=()=>groundTileReady('northwood_03')&&read()?.phase==='complete';
function occupied(d){return world.getAllPlayers().length>0||d.getEntities({location:{x:272,y:-54,z:-323},maxDistance:8}).some(e=>e.typeId!=='minecraft:item')}
export function archiveInstall(){if(!groundTileReady('northwood_03')||task||occupied(dim()))return false;const s=read();if(s===undefined){mark('corrupt');return false}if(s?.phase==='complete')return true;task={phase:'survey',i:0,record:s};mark('survey');return true}
system.runInterval(()=>{if(!task)return;const d=dim(),start=Date.now();try{if(occupied(d)){task=null;mark('occupied');return}
 for(let k=0;k<16&&task&&Date.now()-start<7;k++){
  const i=task.i;
  if(task.phase==='survey'){
   if(i<P.guards.length){const q=P.guards[i],t=block(d,q);if(t!==q[3])throw Error(t===null?'unloaded':'guard conflict');task.i++;continue}
   const n=i-P.guards.length;if(n>=P.edits.length){const s=task.record??initialInstall();if(!task.record&&!save(KEY,s))throw Error('reserve');task={phase:'write',i:s.cursor,record:s};mark('write');continue}
   const q=P.edits[n],t=block(d,q);if(!expectedEdit(task.record,n).includes(t))throw Error(t===null?'unloaded':'edit conflict '+n);task.i++;continue
  }
  if(task.phase==='write'){
   const s=read();if(!s||s.phase!=='installing'||s.cursor!==i)throw Error('cursor');
   if(i>=P.edits.length){task={phase:'verify',i:0,record:s};mark('verify');continue}
   const q=P.edits[i],b=d.getBlock(pos(q));if(!b||![q[3],q[4]].includes(b.typeId))throw Error('write conflict');
   if(b.typeId!==q[4]){b.setType(q[4]);writes++}if(block(d,q)!==q[4]||!save(KEY,{...s,cursor:i+1}))throw Error('readback');task.i++;continue
  }
  const q=[...P.edits.map(v=>[...v.slice(0,3),v[4]]),...P.guards][i];
  if(!q){const s=read();if(!save(KEY,{...s,phase:'complete'}))throw Error('save complete');task=null;mark('complete');return}
  if(block(d,q)!==q[3])throw Error('verify conflict');task.i++
 }
 }catch(e){task=null;mark('blocked '+String(e).slice(0,90))}finally{maxMs=Math.max(maxMs,Date.now()-start)}
},4);
const eligible=p=>{try{return ready()&&p.dimension.id===dim().id&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const near=p=>dist(p.location,center(P.plate))<12;
function redstonePower(d,q){try{const n=d.getBlock(pos(q))?.getRedstonePower();return Number.isFinite(n)?n:null}catch{return null}}
function current(d){return {g:P.gate.map(q=>block(d,q)),lens:block(d,P.lens),plate:block(d,P.plate),source:block(d,P.source),platePower:block(d,P.source)==="minecraft:redstone_block"?15:0,wire:P.wire.map(q=>block(d,q)),lensPower:redstonePower(d,P.lens)}}
const validPlate=t=>[OFF,ON].includes(t);
const intact=now=>validPlate(now.plate)&&['minecraft:redstone_block','minecraft:stone_bricks'].includes(now.source)&&now.wire.every(t=>t==='minecraft:redstone_wire');
function power(now){return currentArchivePower(now.lensPower,seenPower,system.currentTick)}
function hint(p,s,now){
 const inv=inventory(p),held=inv?.getItem(p.selectedSlotIndex)?.typeId,hasLamp=inv?Array.from({length:inv.size},(_,i)=>sig(inv,i)).some(v=>v?.type===N+'scent_lantern'):null;
 const code=archiveHintCode({phase:s?.phase,pressed:pressed(p.dimension),platePower:now.platePower,power:power(now),held,hasLamp});
 return archiveHintText[code];
}
function syncPlate(d){const b=d.getBlock(pos(P.plate)),source=d.getBlock(pos(P.source));if(!b||!validPlate(b.typeId)||!source||!['minecraft:redstone_block','minecraft:stone_bricks'].includes(source.typeId))return false;const on=pressed(d),base=on?ON:OFF,emit=on?'minecraft:redstone_block':'minecraft:stone_bricks';if(b.typeId!==base)b.setType(base);if(source.typeId!==emit)source.setType(emit);return block(d,P.plate)===base&&block(d,P.source)===emit}
let lastNear=false;
system.runInterval(()=>{if(!ready())return;const nearby=world.getAllPlayers().some(p=>eligible(p)&&near(p));if(!nearby&&!lastNear)return;lastNear=nearby;try{syncPlate(dim())}catch{}},4);

function pressed(d){const ps=world.getAllPlayers().filter(p=>eligible(p)&&near(p)),pts=ps.map(p=>p.location),q=pos(P.plate);
 for(const e of d.getEntities({location:center(P.plate),maxDistance:2})){const p=companionOwnerFor(e);if(p&&ps.some(x=>x.id===p.id))pts.push(e.location)}
 return platePressed(q,pts)
}
const dynamicKeys=new Set([P.plate,P.source,P.lens,...P.gate].map(q=>q.join(',')));
function structureSafe(d){return P.edits.every(q=>dynamicKeys.has(q.slice(0,3).join(','))||block(d,q)===q[4])&&P.guards.every(q=>secondaryGuard(RWC,world.getDynamicProperty(N+'route.wire.caps.v1'),'northwood_archive_plan',q,block(d,q)))}
export function archiveProtected(b){return !!b&&ready()&&b.dimension.id===dim().id&&P.edits.some(q=>same(b,q))}
function finishGate(d,s){
 const now=current(d);
 if(!s||s.phase!=='opening'||!gatePhysical(s,now.g,now.lens)||!intact(now)||!structureSafe(d)){gmark('quarantine');return false}
 try{for(const q of P.gate){const b=d.getBlock(pos(q));if(!b||![METAL,AIR].includes(b.typeId))return false;if(b.typeId===METAL)b.setType(AIR);if(block(d,q)!==AIR)return false}
  const l=d.getBlock(pos(P.lens));if(!l||![DARK,LIT].includes(l.typeId))return false;if(l.typeId===DARK)l.setType(LIT);
  if(block(d,P.lens)!==LIT||!save(GATE,{v:1,phase:'open'}))return false;gmark('open');return true
 }catch{gmark('uncertain');return false}
}
system.runInterval(()=>{if(!ready()||!world.getAllPlayers().some(p=>eligible(p)&&near(p)))return;try{const d=dim(),s=gate(),now=current(d);
 if(now.g.some(x=>x===null)||now.lens===null||now.plate===null){gmark('unloaded');return}
 if(!gatePhysical(s,now.g,now.lens)||!intact(now)){gmark('quarantine');return}
 if(s.phase==='opening')finishGate(d,s);else gmark(s.phase)
 }catch{gmark('fault')}},20);
function claim(p){
 const d=p.dimension,s=gate(),now=current(d);
 if(s?.phase!=='open'||!gatePhysical(s,now.g,now.lens)){sendReadable(p,gatePhysical(s,now.g,now.lens)&&intact(now)?hint(p,s,now):archiveHintText.uncertain);return true}
 if(!chapterArchive(p)){sendReadable(p,'航路の記録を確認できないよ。');return true}
 const who=owner(p),k=RECEIPT+encodeURIComponent(who),r=chartRecord(world.getDynamicProperty(k),who);
 if(!r){sendReadable(p,'航路図の記録を確認できないよ。');return true}
 if(r.phase==='done'){sendReadable(p,'【北方の航路図】北の湖から森を越えた街道が描かれている。地図にない集落の記録だ。');return true}
 const inv=inventory(p);if(!inv)return true;
 let q=r;const newClaim=r.phase==='new';
 if(r.phase==='new'){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'持ち物に空きを作ってね。');return true}
  q={...r,phase:'pending',slot};if(!save(k,q))return true}
 const item=sig(inv,q.slot);if(item!==null&&(item.type!==chart||item.amount!==1)){sendReadable(p,'航路図の受取りを確認できないため保留したよ。');return true}
 if(item===null&&!newClaim){sendReadable(p,'受取記録を確認中。航路図の内容は手帳から確認できる。');return true}
 if(item===null&&!editSlot(inv,{slot:q.slot,item:{type:chart,amount:1}}))return true;
 const v=sig(inv,q.slot);if(v?.type!==chart||v.amount!==1||!save(k,{v:1,who,phase:'done'}))return true;
 sendReadable(p,'【発見】北方の航路図。森を越えた先に、地図から消えた集落の記録が残っていた。');return true
}
export function archiveBlock(b){return ready()&&((same(b,P.plate)&&validPlate(b.typeId))||(same(b,P.lens)&&[DARK,LIT].includes(b.typeId))||([P.clue,P.archive].some(q=>same(b,q))&&b.typeId===N+'survey_tag'))}
export function archiveTap(p,b){if(!eligible(p)||!archiveBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 if(same(b,P.clue)){sendReadable(p,'【測量所の記録】重さ板から赤い線をたどってレンズへ。板を押したまま香りランプを手に持ち、レンズをタップする。ひとりなら召喚獣に板を任せよう。');return true}
 if(same(b,P.plate)){const q=pos(P.plate),ok=holdSummonOnPlate(world,p,{x:q.x+.5,y:q.y+1,z:q.z+.5});const active=getActiveSummon(world,p);sendReadable(p,ok?'仲間に重さ板で45秒待つよう頼んだ。赤い線の先のレンズへ。':active.ok&&!active.creature?'召喚の笛を振って仲間を呼び、重さ板をタップしよう。もう一人が乗ってもいいよ。':'仲間を板の近くへ連れてきて、もう一度タップしよう。もう一人が乗ってもいいよ。');return true}
 if(same(b,P.archive))return claim(p);
 if(same(b,P.lens)){const d=p.dimension,s=gate(),now=current(d);if(!s||!gatePhysical(s,now.g,now.lens)||!intact(now)){gmark('quarantine');sendReadable(p,'装置の状態を確認できないよ。');return true}
  if(s.phase==='open'){sendReadable(p,'灯がともり、奥の記録室が開いている。');return true}
  if(s.phase==='opening'){finishGate(d,s);return true}
  const held=inventory(p)?.getItem(p.selectedSlotIndex)?.typeId,next=gateRequest(s,now.g,now.lens,pressed(d)&&now.platePower>0,held,power(now));
  if(!next){sendReadable(p,hint(p,s,now));return true}
  if(!structureSafe(d)){gmark('quarantine');sendReadable(p,'装置の一部が変わっている。確認が必要だ。');return true}
  if(save(GATE,next)&&finishGate(d,next)){sendReadable(p,'灯がともり、測量所の記録室が開いた。');return true}return true
 }return false
}
export function archiveCue(p){if(!eligible(p))return null;for(const [q,label] of [[P.clue,'測量所の記録'],[P.plate,'重さ板'],[P.lens,'古い灯のレンズ'],[P.archive,'北方の航路図']])if(dist(p.location,center(q))<4&&archiveBlock(p.dimension.getBlock(pos(q)))&&visibleBlock(p,pos(q),.35,4)){if(same({location:pos(q)},P.lens)){const phase=gate()?.phase;if(phase==='open')return '灯のレンズ：門は開いた';if(phase==='locked'){const held=inventory(p)?.getItem(p.selectedSlotIndex)?.typeId;return held!==N+'scent_lantern'?'灯のレンズ：香りランプを持つ':block(p.dimension,P.source)!=='minecraft:redstone_block'?'灯のレンズ：重さ板を押す':'灯のレンズ：タップ'}}return label+'：タップ'}return null}
export function archiveSummary(p){try{if(!ready())return '';const r=chartRecord(world.getDynamicProperty(RECEIPT+encodeURIComponent(owner(p))),owner(p));return ['done','pending'].includes(r?.phase)?'\n北の測量所：北方の航路図を発見済み。森の先の集落を探そう。':'\n北の森：古い測量所には、地図にない道の記録が残っている。'}catch{return ''}}
export function archiveStatus(){return {install:read()===undefined?'corrupt':read(),health,writes,maxMs,digest:SHA,gate:gate(),gateHealth:ghealth,physical:current(dim()),signal:seenPower,wirePower:P.wire.map(q=>redstonePower(dim(),q))}}

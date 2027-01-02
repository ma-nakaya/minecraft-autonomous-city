import {holdSummonOnPlate,summonHoldingPlate} from './summon_game.js';
import {tradeInventory,inventorySignature,writeInventorySlot} from './trade_inventory.js';
import {world,system,ItemStack} from '@minecraft/server';
import {TOWA_WATERWORK as P,TOWA_WATERWORK_KEY as K} from './towa_waterwork_plan.js';
import {exactSite} from './exact_site.js';
import {tutorialReady,tutorialProgress} from './tutorial.js';
import {typeAt,canSee} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {waterworkGate,waterworkReceipt,validAction,prove,helperProof,readEvidence,gateTransition,WATERWORK_WITNESS_KEY,waterworkWitness} from './towa_waterwork_rules.js';
const N='lanternmap:',G=N+'towa.waterwork.gate.v1',R=N+'towa.waterwork.player.v1.',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),over=dim=>['overworld','minecraft:overworld'].includes(dim?.id),eq=(a,b)=>a?.x===b[0]&&a?.y===b[1]&&a?.z===b[2],who=p=>p.name.normalize('NFC').toLowerCase();
const cells=new Set([...P.edits,...P.guards].map(a=>a.slice(0,3).join(',')));
const [x0,y0,z0,x1,y1,z1]=P.bounds;
const inside=p=>p&&p.x>=x0&&p.x<=x1+1&&p.y>=y0&&p.y<y1+1&&p.z>=z0&&p.z<=z1+1;
const visitor=p=>{try{return p?.typeId==='minecraft:player'&&p.isValid&&over(p.dimension)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const valid=p=>visitor(p)&&inside(p.location);
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:-19,y:66,z:24},maxDistance:15}).some(e=>inside(e.location));
const site=exactSite(P,{key:K,label:'towa waterwork action',prerequisite:tutorialReady,occupied,validate:dim=>typeAt(dim,q(P.target))==='minecraft:target'&&typeAt(dim,q(P.plate))==='minecraft:light_weighted_pressure_plate'&&P.gate.every(a=>typeAt(dim,q(a))===N+'metal')});
export const towaWaterworkInstall=site.install,towaWaterworkReady=site.ready;
export const towaWaterworkProtected=(p,dim)=>p&&over(dim)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
const raw=k=>world.getDynamicProperty(k),save=(k,s)=>{try{const v=JSON.stringify(s);world.setDynamicProperty(k,v);return raw(k)===v}catch{return false}};
const gate=()=>waterworkGate(raw(G)),pk=p=>R+encodeURIComponent(who(p)),receipt=p=>waterworkReceipt(raw(pk(p)),who(p));
export function towaWaterworkProgress(p){try{return site.ready()?receipt(p):null}catch{return null}}
const sig=a=>{try{const b=d().getBlock(q(a));return b?.permutation.getState('redstone_signal')}catch{return null}};
function physical(){const dim=d();return {targetType:typeAt(dim,q(P.target)),plateType:typeAt(dim,q(P.plate)),targetWire:sig(P.targetWire),plate:sig(P.plate),plateWire:sig(P.plateWire),targetLamp:typeAt(dim,q(P.targetLamp)),plateLamp:typeAt(dim,q(P.plateLamp)),gate:P.gate.map(a=>typeAt(dim,q(a))),evidence:typeAt(dim,q(P.evidence))}}
const stats={targetEvents:0,projectileEvents:0,arrows:0,proved:0,helpers:0,opened:0,read:0,rejected:0,maxMs:0};
const shots=new Map();
function remember(p,arrow){
 if(!valid(p)||arrow?.typeId!=='minecraft:arrow')return;
 shots.set(who(p),{who:who(p),arrow:true,tick:system.currentTick});stats.arrows++;
}
function owner(e){try{return e?.getComponent('minecraft:projectile')?.owner}catch{return null}}
try{world.afterEvents.projectileHitBlock.subscribe(ev=>{if(!site.ready()||!over(ev.dimension)||!eq(ev.getBlockHit()?.block?.location,P.target))return;stats.projectileEvents++;remember(ev.source?.typeId==='minecraft:player'?ev.source:owner(ev.projectile),ev.projectile)})}catch{}
try{world.afterEvents.targetBlockHit.subscribe(ev=>{if(!site.ready()||!eq(ev.block?.location,P.target)||!over(ev.block.dimension))return;stats.targetEvents++;
 // The native target event may expose the projectile or the shooter. Only a native arrow with actual owner can reserve proof.
 if(ev.source?.typeId==='minecraft:arrow')remember(owner(ev.source),ev.source);
 else if(valid(ev.source))for(const e of d().getEntities({type:'minecraft:arrow',location:q(P.target),maxDistance:2})){if(owner(e)?.id===ev.source.id){remember(ev.source,e);break}}
})}catch{}
const onPlate=p=>{const a=p.location,b=P.plate;return (Math.floor(a.x)===b[0]&&Math.floor(a.z)===b[2]&&Math.abs(a.y-b[1])<.7)||summonHoldingPlate(world,p,{x:b[0]+.5,y:b[1],z:b[2]+.5})};
function completeGate(g,f){
 if(g.phase==='sealed'){const n=gateTransition(g,f,'reserve');if(!n||!save(G,n))return false;g=n}
 if(g.phase==='opening'){
  if(!f.gate.every(t=>[N+'metal','minecraft:air'].includes(t)))return false;
  for(const a of P.gate){const b=d().getBlock(q(a));if(b?.typeId===N+'metal')b.setType('minecraft:air')}
  const n=gateTransition(g,physical(),'confirm');if(!n||!save(G,n))return false;stats.opened++;
 }return true;
}
system.runInterval(()=>{const start=Date.now();try{
 if(!site.ready())return;const now=system.currentTick,ps=world.getAllPlayers().filter(valid);
 if(!ps.length){shots.clear();return}
 const g=gate(),f=physical();if(!g)return;
 if(g.phase==='opening')completeGate(g,f);
 for(const [k,s] of shots){if(now-s.tick>20){shots.delete(k);continue}const p=ps.find(v=>who(v)===k);if(!p||!validAction(s,f,now))continue;
  const r=receipt(p);if(!r){shots.delete(k);continue}if(r.phase==='new'){const n=prove(r,s,f,now);if(!n||!save(pk(p),n))continue;stats.proved++;sendReadable(p,'二つの信号が重なった！ 奥の装置を調べよう。')}
  for(const mate of ps.filter(v=>v.id!==p.id&&onPlate(v))){const m=helperProof(receipt(mate),{who:who(mate),onPlate:true},s,f,now);if(m&&save(pk(mate),m)){stats.helpers++;sendReadable(mate,'二つの信号が重なった！ 仲間と奥の装置を調べよう。')}}
  completeGate(gate(),physical());shots.delete(k);
 }
 }catch{}finally{stats.maxMs=Math.max(stats.maxMs,Date.now()-start)}},1);
export function towaWaterworkBlock(b){return site.ready()&&over(b?.dimension)&&((eq(b.location,P.evidence)&&b.typeId===N+'survey_tag')||(eq(b.location,P.loan)&&b.typeId===N+'home_cargo_shelf')||(eq(b.location,P.plate)&&b.typeId==='minecraft:light_weighted_pressure_plate'))}
const LOAN=N+'towa.waterwork.loan.v1.';
function loanRead(p){const v=raw(LOAN+encodeURIComponent(who(p)));if(v===undefined)return {v:1,who:who(p),phase:'new',items:[]};try{const s=JSON.parse(v);return s?.v===1&&s.who===who(p)&&['new','pending','done'].includes(s.phase)&&Array.isArray(s.items)&&s.items.length<=2&&s.items.every(x=>Number.isInteger(x.slot)&&x.slot>=0&&x.slot<36&&((x.type==='minecraft:bow'&&x.amount===1)||(x.type==='minecraft:arrow'&&x.amount===8)))&&new Set(s.items.map(x=>x.slot)).size===s.items.length?s:null}catch{return null}}
export function towaLoan(p){const inv=tradeInventory(p),k=LOAN+encodeURIComponent(who(p));let s=loanRead(p);if(!inv||!s)return false;if(s.phase==='done')return true;
 const fresh=s.phase==='new';
 if(fresh){const have=Array.from({length:inv.size},(_,i)=>inventorySignature(inv,i));const types=[['minecraft:bow',1],['minecraft:arrow',8]].filter(([t])=>!have.some(x=>x?.type===t));const empty=have.map((x,i)=>x===null?i:-1).filter(i=>i>=0);if(empty.length<types.length){sendReadable(p,'道具を受け取るため、バッグに空きを作ろう。');return false}
  s={...s,phase:'pending',items:types.map(([type,amount],i)=>({slot:empty[i],type,amount}))};if(!save(k,s))return false;
 }
 // Read every reserved slot first; unexpected contents quarantine without overwriting inventory.
 for(const x of s.items){const q=inventorySignature(inv,x.slot);if(q!==null&&(q.type!==x.type||q.amount!==x.amount))return false}
 for(const x of s.items)if(inventorySignature(inv,x.slot)===null){if(!fresh)return false;if(!writeInventorySlot(inv,{slot:x.slot,item:{type:x.type,amount:x.amount}}))return false}
 for(const x of s.items){const q=inventorySignature(inv,x.slot);if(q?.type!==x.type||q.amount!==x.amount)return false}
 if(!save(k,{...s,phase:'done'}))return false;sendReadable(p,'整備用の弓と矢を受け取った。無くしたら作業台で作れる。');return true;
}
export function towaWaterworkTap(p,b){
 if(!towaWaterworkBlock(b)||!visitor(p)||(!eq(b.location,P.loan)&&!valid(p))||!visibleBlock(p,b.location,.35,4))return false;
 if(eq(b.location,P.plate)){const a=q(P.plate);const ok=holdSummonOnPlate(world,p,{x:a.x+.5,y:a.y,z:a.z+.5});sendReadable(p,ok?'相棒に重さ板の上で45秒待つよう頼んだ。':'重さで反応する板。相棒を近くへ連れて合図するか、仲間や重い物を使おう。');return true}
 if(eq(b.location,P.loan)){if(!towaLoan(p))sendReadable(p,'道具の貸出記録を確認できない。バッグを確認しよう。');else sendReadable(p,'整備用の道具棚。二本の回路は別々の力に反応する。');return true}
 const r=receipt(p);
 if(r?.phase==='read'){sendReadable(p,'古い整備記録：誰かが水路から名前を消す装置へ力を送っていた。谷向こうの旧宿場に同じ印がある。');return true}
 const n=readEvidence(r,gate(),physical());if(!n||!save(pk(p),n)){sendReadable(p,'まだ自分の手で装置を止めていない。');return true}
 stats.read++;sendReadable(p,'古い整備記録：誰かが水路から名前を消す装置へ力を送っていた。谷向こうの旧宿場に同じ印がある。');return true
}
export function towaWaterworkStatus(){return {site:site.status(),physical:physical(),gate:gate(),stats:{...stats}}}

export function towaWaterworkCue(p){try{if(!site.ready()||!visitor(p))return null;for(const [a,title] of [[P.loan,'整備道具の棚：タップ'],[P.evidence,'古い整備記録：タップ'],[P.plate,'重さ板：タップで相棒に合図']])if((a===P.loan||valid(p))&&visibleBlock(p,q(a),.35,3.2))return title;return null}catch{return null}}

export function towaWaterworkCanReport(p){return towaWaterworkProgress(p)?.phase==='read'}
export function towaWaterworkReport(p,nagi){try{if(!towaWaterworkCanReport(p)||!nagi?.isValid||!nagi.getTags().includes(N+'npc.nagi')||nagi.getProperty(N+'lying')!==false||p.dimension.id!==nagi.dimension.id||Math.hypot(p.location.x-nagi.location.x,p.location.y-nagi.location.y,p.location.z-nagi.location.z)>4||!canSee(p.dimension,p.location,nagi.location))return false;const old=raw(WATERWORK_WITNESS_KEY);if(old===undefined){if(!save(WATERWORK_WITNESS_KEY,{v:1,who:who(p),fact:'waterwork-erasure-record'}))return false}else if(!waterworkWitness(old))return false;sendReadable(p,'ナギ：水路の装置に、名前を消す力を送った人がいるんだね。父が消えたのも事故じゃないのかもしれない。谷の向こうの旧宿場で、同じ印を探して。これ以上、誰もいなくなってほしくない。');return true}catch{return false}}
export function towaWaterworkSummary(p){const r=towaWaterworkProgress(p);return r?.phase==='read'?'\n地下水路：誰かが名前を消す装置へ力を送っていた記録。谷の向こうの旧宿場に同じ印。':r?.phase==='proved'?'\n地下水路：格子が開いた。奥に残った記録を調べる。':''}

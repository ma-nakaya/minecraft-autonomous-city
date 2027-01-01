import {world,system} from '@minecraft/server';
import {SPRING_PUMP_PLAN as P} from './spring_pump_plan.js';
import {pumpRead,pumpPhysical,pumpAction,pumpNext,pumpReceipt,PUMP_TIMEOUT} from './spring_pump_rules.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
const N='lanternmap:',K=N+'spring.pump.state.v1',R=N+'spring.pump.player.v1.',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),at=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),over=v=>['overworld','minecraft:overworld'].includes(v?.id);
const water=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
const holder=()=>world.getAllPlayers().some(p=>eligible(p)&&Math.abs(p.location.x-P.plate[0]-.5)<=.32&&Math.abs(p.location.z-P.plate[2]-.5)<=.32&&p.location.y>=P.plate[1]-.08&&p.location.y<=P.plate[1]+.24&&p.isOnGround===true);
const physical=(dim=d())=>{try{
 const plate=dim.getBlock(q(P.plate)),lever=dim.getBlock(q(P.lever)),w=P.wires.map(x=>dim.getBlock(q(x))),piston=dim.getBlock(q(P.piston));
 const leaks=P.leaks.map(x=>typeAt(dim,q(x))),fixed=P.sealed.every(x=>typeAt(dim,q(x))===x[3]);
 return {holder:holder(),leverType:lever?.typeId??null,leverOn:lever?.permutation.getState('open_bit'),plateType:plate?.typeId??null,plate:plate?.permutation.getState('redstone_signal'),wires:w.map(b=>b?.typeId==='minecraft:redstone_wire'?b.permutation.getState('redstone_signal'):null),piston:piston?.typeId??null,facing:piston?.permutation.getState('facing_direction'),relay:typeAt(dim,q(P.relay)),source:typeAt(dim,q(P.source)),before:typeAt(dim,q(P.before)),after:typeAt(dim,q(P.after)),outlet:typeAt(dim,q(P.outlet)),sealed:fixed&&leaks.every(t=>!!t&&!water(t)),leaks:leaks.filter(water).length};
}catch{return null}};
const site=exactSite(P,{key:N+'spring.pump.site.v1',label:'spring pump',prerequisite:()=>groundTileReady('springwood_06'),occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:at(P.piston),maxDistance:9}).length>0,validate:dim=>{const v=physical(dim);return pumpPhysical(v)==='initial'&&v.plate===0&&!v.leverOn&&v.wires.every(x=>x===0)&&v.relay==='minecraft:stone_bricks'}});
export const springPumpInstall=site.install;
const read=()=>pumpRead(world.getDynamicProperty(K)),save=(k,s)=>{try{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}catch{return false}};
const eligible=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
let health='idle',stats={reservations:0,powers:0,pushed:0,released:0,complete:0,rewards:0};const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] spring pump '+s)}};
function freeMotion(dim){return [P.before,P.after].every(a=>!dim.getEntities({location:at(a),maxDistance:.75}).length)}
function setRelay(dim,want,expect){const b=dim.getBlock(q(P.relay));if(b?.typeId!==expect)return false;b.setType(want);return typeAt(dim,q(P.relay))===want}
function observe(){
 try{const s=read(),v=physical(),now=Date.now();if(!s||!v){mark('unobserved');return false}
  const action=pumpAction(s,v,now),dim=d();
  if(action==='uncertain'){mark('physical uncertain');return false}
  if(action==='complete'){mark('complete');return true}
  if(action==='energize'){
   if(!freeMotion(dim)){mark('motion occupied');if(now-s.at>PUMP_TIMEOUT){const n=pumpNext(s,'block',now);if(n)save(K,n)}return false}
   if(setRelay(dim,'minecraft:redstone_block','minecraft:stone_bricks')){stats.powers++;mark('native piston energized')}else mark('relay uncertain');
   return false
  }
  if(action==='deenergize'){
   if(setRelay(dim,'minecraft:stone_bricks','minecraft:redstone_block')){stats.released++;mark('native piston released')}else mark('relay uncertain');
   return false
  }
  const n=pumpNext(s,action,now);
  if(n){if(!save(K,n)){mark('state save uncertain');return false}if(action==='reserve')stats.reservations++;if(action==='pushed')stats.pushed++;if(action==='finish')stats.complete++;mark(n.phase);return n.phase==='complete'}
  if(s.phase==='pushed')mark(v.holder?'step off plate':now-s.at>PUMP_TIMEOUT?'water delayed; check channel':'water flowing');
  else if(s.phase==='powered')mark('waiting native piston');else if(s.phase==='blocked')mark('release plate to retry');else mark('ready');
  return false
 }catch{return false}
}
const ITEM=N+'breathing_elixir';
function reward(p){
 if(read()?.phase!=='complete'||pumpPhysical(physical())!=='flowing'){sendReadable(p,'まだ水が流れていない。踏み板で木の栓を動かし、板から降りよう。');return true}
 const who=owner(p),k=R+encodeURIComponent(who),s=pumpReceipt(world.getDynamicProperty(k),who),inv=inventory(p);if(!s||!inv){sendReadable(p,'受け取り記録を確認できない。');return true}
 if(s.phase==='done'){sendReadable(p,'水くみ設備：あなたの分は受け取り済み。');return true}
 let next=s;
 if(s.phase==='new'){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'持ち物に空きを作ろう。');return true}next={...s,phase:'pending',slot};if(!save(k,next))return true}
 const x=sig(inv,next.slot);
 if(x!==null&&(x.type!==ITEM||x.amount!==1)){sendReadable(p,'持ち物の状態を確認できない。二重に渡さないよ。');return true}
 if(x===null&&!editSlot(inv,{slot:next.slot,item:{type:ITEM,amount:1}}))return true;
 const y=sig(inv,next.slot);if(y?.type!==ITEM||y.amount!==1||!save(k,{v:1,who,phase:'done'}))return true;
 stats.rewards++;sendReadable(p,'水くみ設備が直った！ 水の息の薬を1つ手に入れた。');return true
}
export function springPumpBlock(b){return site.ready()&&over(b?.dimension)&&(same(b,P.control)&&b.typeId===N+'survey_tag'||same(b,P.lever)&&b.typeId==='minecraft:lever'||same(b,P.cache)&&b.typeId===N+'cache')}
export function springPumpTap(p,b){try{if(!eligible(p)||!springPumpBlock(b)||!visibleBlock(p,b.location,.35,4))return false;if(same(b,P.cache))return reward(p);
 const s=read();
 if(s?.phase==='ready'){
  const l=d().getBlock(q(P.lever));if(l?.typeId==='minecraft:lever'&&l.permutation.getState('open_bit')===false){l.setPermutation(l.permutation.withState('open_bit',true));if(l.permutation.getState('open_bit')!==true){sendReadable(p,'電源の状態を確認できない。');return true}}
 }
 observe();const n=read();sendReadable(p,n?.phase==='complete'?'水くみ設備は動いている。出口の箱を調べよう。':n?.phase==='pushed'?'木の栓が動いた！ 踏み板から降りて水を流そう。':n?.phase==='blocked'?'踏み板から降り、もう一度踏もう。':'電源を入れた。踏み板に乗ると栓を押す。栓が動いたら降りて水を流そう。');return true}catch{return false}}
export function springPumpCue(p){try{if(!eligible(p)||!site.ready()||dist(p.location,at(P.piston))>10)return null;
 const s=read();if(s?.phase==='pushed'&&dist(p.location,at(P.plate))<2.4)return '木の栓が動いた。踏み板から降りよう。';
 for(const [a,label] of [[P.control,'水くみ設備の電源'],[P.cache,'水くみ小屋の箱']])if(visibleBlock(p,q(a),.35,4)&&springPumpBlock(p.dimension.getBlock(q(a))))return label+'：タップ';
 return null}catch{return null}}
export function springPumpSummary(p){try{const who=owner(p),s=pumpReceipt(world.getDynamicProperty(R+encodeURIComponent(who)),who);return s?.phase==='done'?'\n泉の森：水くみ設備を直し、水の息の薬を受け取った。':''}catch{return ''}}
const protectedCells=new Set([...P.edits.map(a=>a.slice(0,3).join(',')),...P.guards.map(a=>a.slice(0,3).join(','))]);
export function springPumpPlaceProtected(x,dim){return site.ready()&&over(dim)&&protectedCells.has([x.x,x.y,x.z].join(','))}
export const springPumpProtected=b=>!!b&&springPumpPlaceProtected(b.location,b.dimension);
system.runInterval(()=>{try{if(!site.ready())return;const s=read(),near=world.getAllPlayers().some(p=>eligible(p)&&dist(p.location,at(P.piston))<15);if(near||s?.phase==='powered'||s?.phase==='pushed')observe()}catch{}},5);
export function springPumpStatus(){return {...site.status(),state:read(),physical:physical(),healthMode:health,stats:{...stats}}}

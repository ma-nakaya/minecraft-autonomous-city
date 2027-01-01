import {world,system} from '@minecraft/server';
import {WEST_CART_PLAN as P} from './west_cart_plan.js';
import {cartRead,cartPhysical,cartNext,cartReceipt} from './west_cart_rules.js';
import {exactSite} from './exact_site.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
const N='lanternmap:',K=N+'west.cart.state.v1',R=N+'west.cart.player.v1.',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),at=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),over=v=>['overworld','minecraft:overworld'].includes(v?.id);
const physical=(dim=d())=>{try{const l=dim.getBlock(q(P.lever)),w=dim.getBlock(q(P.wire)),w2=dim.getBlock(q(P.wire2)),b=dim.getBlock(q(P.piston));return {leverType:l?.typeId??null,on:l?.permutation.getState('open_bit'),wireType:w?.typeId??null,signal:w?.permutation.getState('redstone_signal'),signal2:w2?.permutation.getState('redstone_signal'),piston:b?.typeId??null,pistonFacing:b?.permutation.getState('facing_direction'),pistonPower:b?.getRedstonePower(),source:typeAt(dim,q(P.source)),before:typeAt(dim,q(P.before)),after:typeAt(dim,q(P.after))}}catch{return null}};
const site=exactSite(P,{key:N+'west.cart.site.v1',label:'west cart',prerequisite:()=>groundTileReady('eastway_05'),occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:at(P.piston),maxDistance:10}).length>0,validate:dim=>cartPhysical(physical(dim))==='initial'&&physical(dim).on===false&&physical(dim).signal===0&&physical(dim).source==='minecraft:stone_bricks'});
export const cartInstall=site.install;
const read=()=>cartRead(world.getDynamicProperty(K)),save=(k,s)=>{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw};
const eligible=p=>{try{return over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
let health='idle',stats={actuations:0,confirmed:0,loot:0};const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] west cart '+s)}};
function observe(){try{const s=read(),v=physical();if(!s||!v)return false;
 if(s.phase==='open')return cartPhysical(v)==='moved';
 if(s.phase!=='pending')return false;
 // The real wire energizes a guarded output block. Only the native piston can move cargo.
 if(cartPhysical(v)==='initial'&&v.on&&v.signal>0&&v.source==='minecraft:stone_bricks'){
  if(!emptyMotion(d())){mark('motion occupied');return false}
  const b=d().getBlock(q(P.source));if(b?.typeId!=='minecraft:stone_bricks')return false;b.setType('minecraft:redstone_block');if(typeAt(d(),q(P.source))!=='minecraft:redstone_block'){mark('source uncertain');return false}
  mark('native piston energized');return false
 }
 const n=cartNext(s,v);if(n&&save(K,n)){stats.confirmed++;mark('open');return true}
 mark(Date.now()-s.at>3500?'motion unconfirmed':cartPhysical(v)==='unknown'?'waiting for native piston':'pending');return false
}catch{return false}}
function emptyMotion(dim){return [P.before,P.after].every(a=>!dim.getEntities({location:at(a),maxDistance:.9}).length)}
function pull(p){const s=read(),v=physical();if(!s||!v){sendReadable(p,'荷車の仕掛けを確認できない。');return true}
 if(s.phase==='open'){sendReadable(p,cartPhysical(v)==='moved'?'荷台が動いた。奥の荷物を調べよう。':'荷台の状態を確認できない。');return true}
 if(!emptyMotion(d())){sendReadable(p,'荷台から離れて、もう一度操作しよう。');return true}
 if(s.phase==='ready'){const n=cartNext(s,v);if(!n||!save(K,n)){sendReadable(p,'荷車の状態を確認できない。');return true}}
 const x=physical(),pending=read();if(cartPhysical(x)==='initial'&&!x.on){if(!pending||pending.phase!=='pending'||!save(K,{...pending,at:Date.now()}))return true;const b=d().getBlock(q(P.lever));b.setPermutation(b.permutation.withState('open_bit',true));if(b.permutation.getState('open_bit')!==true){mark('lever uncertain');return true}stats.actuations++}
 else if(pending?.phase==='pending'&&Date.now()-pending.at>3500){if(cartPhysical(x)==='initial'&&x.on){const source=d().getBlock(q(P.source));if(source?.typeId==='minecraft:redstone_block'){source.setType('minecraft:stone_bricks');if(typeAt(d(),q(P.source))!=='minecraft:stone_bricks')return true}const b=d().getBlock(q(P.lever));b.setPermutation(b.permutation.withState('open_bit',false));if(b.permutation.getState('open_bit')!==false){mark('lever uncertain');return true}sendReadable(p,'荷台が動かなかった。仕掛けを戻したので、もう一度試そう。');return true}if(cartPhysical(x)==='unknown'){sendReadable(p,'荷台の動きが確認できない。無理に動かさないよ。');return true}}
 sendReadable(p,observe()?'荷台が動いた。':'荷車の巻き上げ機を動かした。荷台の動きを見よう。');return true
}
function loot(p){const v=physical();if(read()?.phase!=='open'||cartPhysical(v)!=='moved'){sendReadable(p,'まず荷車の巻き上げ機を操作しよう。');return true}
 const who=owner(p),k=R+encodeURIComponent(who),s=cartReceipt(world.getDynamicProperty(k),who);if(!s){sendReadable(p,'荷物の記録を確認できない。');return true}
 if(s.phase==='done'){sendReadable(p,'荷物：あなたの分は受け取り済み。');return true}
 const inv=inventory(p),type=N+'material_wood';if(!inv)return true;let next=s,fresh=s.phase==='new';
 if(fresh){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'持ち物に空きを作ろう。');return true}next={...s,phase:'pending',slot};if(!save(k,next))return true}
 const x=sig(inv,next.slot);if(x===null&&!fresh||x!==null&&(x.type!==type||x.amount!==3)){sendReadable(p,'受取り状態を確認中。重複して渡さないよ。');return true}
 if(x===null&&!editSlot(inv,{slot:next.slot,item:{type,amount:3}}))return true;const y=sig(inv,next.slot);if(y?.type!==type||y.amount!==3||!save(k,{v:1,who,phase:'done'}))return true;
 stats.loot++;sendReadable(p,'古い荷車に残った使える落ち枝を3本手に入れた！');return true
}
export function cartBlock(b){return site.ready()&&over(b?.dimension)&&(same(b,P.control)&&b.typeId===N+'survey_tag'||same(b,P.lever)&&b.typeId==='minecraft:lever'||same(b,P.cache)&&b.typeId===N+'cache')}
export function cartTap(p,b){try{if(!eligible(p)||!cartBlock(b)||!visibleBlock(p,b.location,.35,4))return false;return same(b,P.cache)?loot(p):pull(p)}catch{return false}}
export function cartCue(p){try{if(!eligible(p)||!site.ready()||dist(p.location,at(P.piston))>8)return null;for(const [a,label] of [[P.control,'荷車の巻き上げ機'],[P.cache,'残った荷物']]){if(visibleBlock(p,q(a),.35,4)&&cartBlock(p.dimension.getBlock(q(a))))return label+'：タップ'}return null}catch{return null}}
export function cartSummary(p){try{const who=owner(p),s=cartReceipt(world.getDynamicProperty(R+encodeURIComponent(who)),who);return s?.phase==='done'?'\n赤土の街道：古い荷車の残り荷物を回収した。':''}catch{return ''}}
const protectedCells=new Set([...P.edits.map(a=>a.slice(0,3).join(',')),P.after.join(','),[388,-57,119].join(',')]);
export function cartPlaceProtected(x,dim){return site.ready()&&over(dim)&&protectedCells.has([x.x,x.y,x.z].join(','))}
export const cartProtected=b=>!!b&&cartPlaceProtected(b.location,b.dimension);
system.runInterval(()=>{if(site.ready()&&world.getAllPlayers().some(p=>eligible(p)&&dist(p.location,at(P.piston))<16))observe()},5);
export function cartStatus(){return {...site.status(),state:read(),physical:physical(),healthMode:health,stats:{...stats}}}

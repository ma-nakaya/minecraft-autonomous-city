import {world,system,ItemStack,EnchantmentTypes} from '@minecraft/server';
import {VALLEY_WIND as P} from './valley_wind_plan.js';
import {exactSite} from './exact_site.js';
import {valleyGroveReady} from './valley_grove.js';
import {typeAt,bodyClear} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {shutterClosed,windStep,windFinished,windReceipt,WIND_LIMIT,windContact,windResetPad,windGateProof} from './valley_wind_rules.js';
const N='lanternmap:',K=N+'valley.wind.site.v1',R=N+'valley.wind.player.v1.',B=N+'valley_boots',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),at=a=>({x:a[0]+.5,y:a[1]+.5,z:a[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),same=(b,a)=>b?.location?.x===a[0]&&b.location.y===a[1]&&b.location.z===a[2],over=dim=>['minecraft:overworld','overworld'].includes(dim?.id);
const raw=k=>world.getDynamicProperty(k),save=(k,s)=>{try{const v=JSON.stringify(s);world.setDynamicProperty(k,v);return raw(k)===v}catch{return false}},who=p=>p.name.normalize('NFC').toLowerCase(),pk=p=>R+encodeURIComponent(who(p)),receipt=p=>windReceipt(raw(pk(p)),who(p));
const near=p=>p&&dist(p.location,at([40,51,11]))<13;
const eligible=p=>{try{return p.isValid&&p.typeId==='minecraft:player'&&over(p.dimension)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&(p.getComponent('minecraft:health')?.currentValue??0)>0}catch{return false}};
const physical=(dim=d())=>P.pistons.map((a,i)=>{try{const b=dim.getBlock(q(a)),s=dim.getBlock(q(P.sources[i])),head=dim.getBlock(q(P.heads[i])),lamp=dim.getBlock(q(P.lamps[i]));return {piston:b?.typeId,face:b?.permutation.getState('facing_direction'),power:b?.getRedstonePower(),source:s?.typeId,head:head?.typeId,lamp:lamp?.typeId}}catch{return null}});
const open=v=>v?.piston==='minecraft:piston'&&v.face===4&&v.power===0&&v.source==='minecraft:stone_bricks'&&v.head==='minecraft:air';
const valid=v=>v?.piston==='minecraft:piston'&&v.face===4&&['minecraft:stone_bricks','minecraft:redstone_block'].includes(v.source)&&['minecraft:air','minecraft:piston_arm_collision','minecraft:moving_block'].includes(v.head);
const site=exactSite(P,{key:K,label:'valley wind shutters',prerequisite:valleyGroveReady,occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:at([40,51,11]),maxDistance:10}).length>0,validate:dim=>physical(dim).every(open)});
export const valleyWindInstall=site.install;
const protectedCells=new Set([...P.edits,...P.guards].map(a=>a.slice(0,3).join(',')));
export const valleyWindProtected=(p,dim)=>p&&over(dim)&&(site.ready()||site.read()?.phase==='installing')&&protectedCells.has([p.x,p.y,p.z].join(','));
const memory=new Map(),stats={closed:0,opened:0,held:0,failed:0,returnBlocked:0,proved:0,reward:0,maxMs:0};
// Intentionally a trap, not a proximity-open door. The one-block corridor
// cannot safely contain the extended head and a player's body. A real contact
// at the closing moment fails only that player and returns them to a verified
// unoccupied entrance cell, then the actual piston is allowed to extend.
function headPlayers(i){return world.getAllPlayers().filter(p=>p.isValid&&over(p.dimension)&&windContact(p.location,P.heads[i]))}
function failAtHead(p,i){
 if(!eligible(p)||!windContact(p.location,P.heads[i]))return false;
 memory.delete(p.id);
 const dim=p.dimension,landing=windResetPad(q=>bodyClear(dim,q),q=>dim.getEntities({location:q,maxDistance:.9}).some(e=>e.id!==p.id));
 if(!landing){stats.returnBlocked++;return false}
 try{
  p.teleport(landing,{checkForBlocks:true,keepVelocity:false});p.clearVelocity?.();
  if(dist(p.location,landing)>.45||windContact(p.location,P.heads[i])){stats.returnBlocked++;return false}
  stats.failed++;sendReadable(p,'風止めに挟まれた！ 入口からやり直そう。');
  try{dim.spawnParticle(N+'opening_glint',at(P.heads[i]))}catch{}
  return true
 }catch{stats.returnBlocked++;return false}
}
function drive(i,closed,v){
 if(!valid(v))return;
 const t=closed?'minecraft:redstone_block':'minecraft:stone_bricks';if(v.source===t)return;
 if(closed){
  if(!open(v)){stats.held++;return}
  for(const p of headPlayers(i))failAtHead(p,i);
  // A spectator, an unverified landing, or actual animal contact must never be crushed.
  // A safety hold is not a valid crossing during the scheduled closed window.
  if(headPlayers(i).length||[P.heads[i],P.sources[i]].some(cell=>d().getEntities({location:at(cell),maxDistance:2}).some(e=>e.typeId!=='minecraft:player'&&windContact(e.location,cell,.65,2)))){stats.held++;return}
 }
 const b=d().getBlock(q(P.sources[i]));if(b?.typeId!==v.source)return;b.setType(t);
 if(typeAt(d(),q(P.sources[i]))===t)stats[closed?'closed':'opened']++;
}
system.runInterval(()=>{const start=Date.now();try{if(!site.ready())return;const ps=world.getAllPlayers().filter(eligible).filter(near),v=physical(),now=system.currentTick;
 for(const id of memory.keys())if(!ps.some(p=>p.id===id))memory.delete(id);
 // The native gates are open when idle; timing uses server ticks only, proof needs real head/power state.
 for(let i=0;i<2;i++)drive(i,ps.length>0&&shutterClosed(now,i),v[i]);
 const live=physical(),openNow=live.map((v,i)=>windGateProof(open(v),now,i));
 for(const p of ps){const r=receipt(p);if(!r||r.phase!=='new')continue;const s=windStep(memory.get(p.id),p.location,now,openNow);if(!s){memory.delete(p.id);continue}
  memory.set(p.id,s);if(windFinished(s,p.location)){if(save(pk(p),{v:1,who:who(p),phase:'proved'})){stats.proved++;memory.delete(p.id);sendReadable(p,'風止めの通路を抜けた！ 奥の箱を調べよう。')}}
 }
}catch{}finally{stats.maxMs=Math.max(stats.maxMs,Date.now()-start)}},2);
export function valleyWindProgress(p){try{return site.ready()?receipt(p):null}catch{return null}}
function isPrize(it){try{return it?.typeId===B&&it.amount===1&&it.getComponent('minecraft:enchantable')?.getEnchantment('minecraft:feather_falling')?.level===2&&it.getComponent('minecraft:durability')?.damage===0}catch{return false}}
function makePrize(){const i=new ItemStack(B,1),ench=i.getComponent('minecraft:enchantable'),feather=EnchantmentTypes.get('minecraft:feather_falling');if(!ench||!feather||!ench.canAddEnchantment({type:feather,level:2}))return null;ench.addEnchantment({type:feather,level:2});return isPrize(i)?i:null}
function reward(p){const r=receipt(p);if(!r)return false;if(r.phase==='done'){sendReadable(p,'この箱の装備は受け取り済み。');return true}
 if(r.phase==='new'||p.location.z<14.2||p.location.x<40.05||p.location.x>40.95){sendReadable(p,'二つの風止めを、北から通り抜けよう。');return true}
 const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return false;let s=r;const fresh=s.phase==='proved';
 if(fresh){const candidate=Array.from({length:inv.size},(_,i)=>i).find(i=>!inv.getItem(i));if(candidate===undefined){sendReadable(p,'バッグに空きを作ろう。');return true}const gear=makePrize();if(!gear)return false;s={v:1,who:who(p),phase:'pending',slot:candidate};if(!save(pk(p),s)||inv.getItem(candidate))return false;inv.setItem(candidate,gear)}
 const held=inv.getItem(s.slot);if(!isPrize(held)){sendReadable(p,'受け取り記録を確認中。二重受領はしない。');return true}
 if(!save(pk(p),{v:1,who:who(p),phase:'done'}))return false;stats.reward++;sendReadable(p,'谷わたりのくつを手に入れた！ 落下ダメージを軽減する防具。');return true
}
export function valleyWindBlock(b){return site.ready()&&over(b?.dimension)&&(same(b,P.cache)&&b.typeId===N+'cache'||same(b,P.hint)&&b.typeId===N+'survey_tag')}
export function valleyWindTap(p,b){try{if(!eligible(p)||!valleyWindBlock(b)||!visibleBlock(p,b.location,.35,3.4))return false;if(same(b,P.hint)){sendReadable(p,'古い風止め：二つの石のシャッターが交互に動く。すき間を見て、北から通り抜けよう。挟まれると入口に戻る。');return true}return reward(p)}catch{return false}}
export function valleyWindCue(p){try{if(!eligible(p)||!site.ready()||!near(p))return null;const s=memory.get(p.id);if(s?.stage===1)return '風止めを抜けよう：残り'+Math.max(0,Math.ceil((WIND_LIMIT-system.currentTick+s.start)/20))+'秒';for(const [a,t] of [[P.hint,'風止めの記録：タップ'],[P.cache,'古い装備箱：タップ']])if(visibleBlock(p,q(a),.35,3.4))return t;return null}catch{return null}}
export function valleyWindStatus(){return {site:site.status(),physical:physical(),stats:{...stats},tracked:memory.size}}

export function valleyWindAttempt(p){const s=memory.get(p.id);return s?{stage:s.stage,start:s.start,last:s.last,pos:s.pos,open:s.open}:null}

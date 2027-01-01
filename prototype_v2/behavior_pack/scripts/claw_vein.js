import {world,system} from '@minecraft/server';
import {CLAW_VEIN as P} from './claw_vein_plan.js';
import {CLAW_ROCK,CLAW_AIR,clawOpening,clawRockDecision} from './claw_vein_rules.js';
import {mineReady} from './mine_site.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',K=N+'claw.vein.v1',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),same=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z;
export const clawVeinFace=P.face,clawVeinStance=P.stance;
const rocks=[P.face,{...P.face,y:P.face.y+1}],cells=[...P.edits,...P.guards].map(pos),near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
const site=exactSite(P,{key:K+'.site',label:'claw vein',prerequisite:mineReady,occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:P.stance,maxDistance:4}).some(e=>cells.some(q=>Math.floor(e.location.x)===q.x&&Math.floor(e.location.z)===q.z&&Math.abs(e.location.y-q.y)<2))});
export const clawVeinInstall=site.install;
function guards(d){return P.guards.every(q=>typeAt(d,pos(q))===q[3])&&typeAt(d,P.sample)===N+'gather_crystal'&&typeAt(d,{...P.sample,y:P.sample.y+1})===CLAW_AIR}
const read=()=>clawOpening(world.getDynamicProperty(K+'.opening')),save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(K+'.opening',raw);return world.getDynamicProperty(K+'.opening')===raw};
function phase(d){if(!site.ready())return 'unknown';return clawRockDecision(read(),rocks.map(q=>typeAt(d,q)),guards(d))}
export function clawVeinClosed(d){return phase(d)==='closed'}
export function clawVeinStrike(d){if(phase(d)!=='closed')return false;return save({v:1,phase:'pending'})}
let health='idle';function report(s){if(health!==s){health=s;console.log('[lanternmap] claw vein opening '+s)}}
system.runInterval(()=>{try{if(!site.ready())return;const s=read();if(!s){report('corrupt');return}if(s.phase!=='pending')return;const d=dim(),p=phase(d);if(p==='unknown'){report('pending physical conflict or unloaded');return}if(p==='confirm'){if(save({v:1,phase:'open'}))report('open');return}if(p!=='remove')return;
 for(const q of rocks){if(typeAt(d,q)===CLAW_ROCK){const b=d.getBlock(q);if(!b||b.typeId!==CLAW_ROCK)return;b.setType(CLAW_AIR);if(typeAt(d,q)!==CLAW_AIR)return;break}}
 }catch{report('pending unavailable')}},10);
export function clawVeinProtected(q,d){return !!q&&d.id===dim().id&&(site.ready()||site.read()?.phase==='installing')&&cells.some(c=>same(q,c))}
export function clawVeinBlock(b){return !!b&&b.dimension.id===dim().id&&site.ready()&&(rocks.some(q=>same(b.location,q))&&b.typeId===CLAW_ROCK||same(b.location,P.sample)&&b.typeId===N+'gather_crystal'&&phase(b.dimension)==='open')}
export function clawVeinRock(b){return clawVeinBlock(b)&&rocks.some(q=>same(q,b.location))}
export function clawVeinVisible(p,b){return clawVeinBlock(b)&&visibleBlock(p,b.location,.5,4)}
function claimRead(p){const who=owner(p);if(!who)return null;const key=K+'.claim.'+encodeURIComponent(who),raw=world.getDynamicProperty(key);if(raw===undefined)return {key,s:{v:1,who,phase:'new'}};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['pending','done'].includes(s.phase)&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<100?{key,s}:null}catch{return null}}
function claimSave(key,s){const raw=JSON.stringify(s);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw}
export function clawVeinSample(p,b){if(!clawVeinVisible(p,b)||!same(b.location,P.sample)||phase(p.dimension)!=='open')return false;
 const r=claimRead(p),inv=inventory(p);if(!r||!inv){sendReadable(p,'採取の記録を確認できません。');return true}let s=r.s;if(s.phase==='done'){sendReadable(p,'このかくし鉱脈は採取済み。');return true}
 const fresh=s.phase==='new',type=N+'material_crystal';if(fresh){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'持ち物に空きが必要です。');return true}s={...s,phase:'pending',slot};if(!claimSave(r.key,s))return true}
 const item=sig(inv,s.slot);if(!fresh&&item===null||item!==null&&(item.type!==type||item.amount!==1)){sendReadable(p,'採取の記録を確認中。再配布しません。');return true}
 if(item===null&&!editSlot(inv,{slot:s.slot,item:{type,amount:1}}))return true;
 const v=sig(inv,s.slot);if(v?.type===type&&v.amount===1&&claimSave(r.key,{...s,phase:'done'}))sendReadable(p,'かくし鉱脈：結晶のかけら ×1');return true
}
export function clawVeinCue(p){if(!site.ready()||!near(p.location,P.stance,5))return null;const d=p.dimension;if(d.id!==dim().id)return null;const ph=phase(d);if(read()?.phase==='pending'&&near(p.location,P.stance,3))return ph==='unknown'?'岩の状態を確認中。無理に壊さないで。':'岩が崩れるまで待とう。';if(ph==='closed'&&visibleBlock(p,P.face,.5,4))return 'ひびの入った岩：Lv3カゲヅメ・笛でタップ';if(ph==='open'&&visibleBlock(p,P.sample,.5,4))return 'かくし鉱脈：タップで採取';return null}
export function clawVeinStatus(){const d=dim();return {site:site.status(),record:read(),health,phase:phase(d),rocks:rocks.map(q=>typeAt(d,q)),sample:typeAt(d,P.sample),oldSample:typeAt(d,{x:20,y:51,z:-20})}}

import {world} from '@minecraft/server';
import {MINE_PLAN as P} from './mine_plan.js';
import {exactSite} from './exact_site.js';
import {basinStatus} from './sky_basin.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
const N='lanternmap:',R=N+'mine.player.v1.',dim=()=>world.getDimension('overworld');
const key=q=>q.slice(0,3).join(','),pos=q=>({x:q[0],y:q[1],z:q[2]}),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2];
const cells=new Set(P.edits.map(key));
const site=exactSite(P,{key:N+'mine.site.v1',label:'north mine',prerequisite:()=>basinStatus().install?.phase==='complete',occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:{x:38,y:53,z:-28},maxDistance:24}).some(e=>{const p=e.location;for(let i=-1;i<=2;i++)if(cells.has([Math.floor(p.x),Math.floor(p.y+i),Math.floor(p.z)].join(',')))return true;return false})});
export const mineInstall=site.install,mineReady=site.ready,mineStatus=site.status;
function record(p){const who=owner(p),k=R+encodeURIComponent(who),raw=world.getDynamicProperty(k);if(raw===undefined)return {v:1,who,found:false,defeated:[],sample:'new'};try{
 const s=JSON.parse(raw);return s?.v===1&&s.who===who&&typeof s.found==='boolean'&&Array.isArray(s.defeated)&&s.defeated.every(id=>P.slots.some(q=>q.id===id&&q.type==='mine_claw'))&&new Set(s.defeated).size===s.defeated.length&&['new','pending','done'].includes(s.sample)&&(s.sample!=='pending'||Number.isInteger(s.slot)&&s.slot>=0&&s.slot<100)?s:null}catch{return null}}
function save(p,s){const k=R+encodeURIComponent(owner(p)),raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
export function markMineDefeat(p,id){const s=record(p);if(!s||!P.slots.some(q=>q.id===id&&q.type==='mine_claw')||s.defeated.includes(id))return false;return save(p,{...s,defeated:[...s.defeated,id]})}
export function mineProtected(b){return !!b&&mineReady()&&b.dimension.id===dim().id&&cells.has([b.location.x,b.location.y,b.location.z].join(','))}
export function mineBlock(b){return !!b&&mineReady()&&b.dimension.id===dim().id&&((same(b,P.clue)&&b.typeId===N+'survey_tag')||(same(b,P.sample)&&b.typeId===N+'gather_crystal'))}
function sample(p,s){
 const type=N+'material_crystal';if(s.sample==='done'){sendReadable(p,'この鉱脈のサンプルは採取済みだ。');return true}
 const inv=inventory(p);if(!inv)return true;const fresh=s.sample==='new';let q=s;
 if(fresh){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'持ち物に空きが必要だよ。');return true}q={...s,sample:'pending',slot};if(!save(p,q))return true}
 const item=sig(inv,q.slot);if(item===null&&!fresh){sendReadable(p,'採取記録を確認中。再配布は行わない。');return true}
 if(item!==null&&(item.type!==type||item.amount!==1)){sendReadable(p,'採取先の持ち物を確認できない。');return true}
 if(item===null&&!editSlot(inv,{slot:q.slot,item:{type,amount:1}}))return true;
 const v=sig(inv,q.slot);if(v?.type!==type||v.amount!==1||!save(p,{...q,sample:'done'}))return true;
 sendReadable(p,'採取：結晶のかけら ×1');return true;
}
export function mineTap(p,b){if(!mineBlock(b)||!visibleBlock(p,b.location,.35,4))return false;const s=record(p);if(!s){sendReadable(p,'坑道の記録を確認できない。');return true}
 if(same(b,P.sample))return sample(p,s);
 if(!s.found&&!save(p,{...s,found:true}))return true;
 sendReadable(p,'【北の旧坑道】街の石材を切り出していた跡。奥には明かりに反応する生き物と結晶がある。無理に戦わず、別の道を探してもいい。');return true
}
export function mineCue(p){if(!mineReady()||p.location.y<49||p.location.y>56)return null;for(const [q,label] of [[P.clue,'北の旧坑道の記録'],[P.sample,'結晶の鉱脈']]){const pt=pos(q);if(Math.hypot(p.location.x-pt.x-.5,p.location.y-pt.y-.5,p.location.z-pt.z-.5)<4&&visibleBlock(p,pt,.35,4))return label+'：タップ'}return null}
export function mineSummary(p){try{if(!mineReady())return '';const s=record(p);return s?.found?'\n北の旧坑道：発見済み・結晶'+(s.sample==='done'?'採取済み':'未採取')+'・カゲヅメ討伐 '+s.defeated.length:'\n北の旧坑道：谷の北側から岩壁沿いを探そう。'}catch{return ''}}

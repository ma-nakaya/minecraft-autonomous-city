import {chapterCamp} from './ground_chapter.js';
import {world} from '@minecraft/server';
import {CAMP_PLAN as P} from './camp_plan.js';
import {GROUND_NORTHWOOD as G} from './ground_northwood_plan.js';
import {groundTileReady} from './ground_tile.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner,tradeInventory as inventory,inventorySignature as sig,writeInventorySlot as editSlot} from './trade_inventory.js';
const N='lanternmap:',R=N+'camp01.player.v1.',dim=()=>world.getDimension('overworld');
const key=q=>q.slice(0,3).join(','),pos=q=>({x:q[0],y:q[1],z:q[2]}),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2],cells=new Set(P.edits.map(key));
const h=new Map(G.height.map(([x,z,y])=>[x+','+z,y+1]));
function fireState(d){try{const b=d.getBlock(pos(P.fire));return b?.typeId==='minecraft:campfire'&&b.permutation.getState('extinguished')===false}catch{return false}}
const site=exactSite(P,{key:N+'camp01.site.v1',label:'northwood camp',prerequisite:()=>groundTileReady('northwood_03'),occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:{x:247,y:-53,z:-280},maxDistance:35}).some(e=>{const p=e.location;for(let i=-1;i<=2;i++)if(cells.has([Math.floor(p.x),Math.floor(p.y+i),Math.floor(p.z)].join(',')))return true;return false}),validate:fireState});
export const campInstall=site.install,campReady=site.ready;
function view(d){const target={x:236.5,y:-48.5,z:-279.5},out=[];
 for(const [x,z] of [[249,-302],[249,-287],[249,-279],[252,-267],[254,-257]]){const y=h.get(x+','+z),a={x:x+.5,y:y+1.6,z:z+.5},n=Math.ceil(Math.hypot(target.x-a.x,target.y-a.y,target.z-a.z)*4),seen=new Set();let cover=0,unloaded=0;const blockers=[];
  for(let i=1;i<n-2;i++){const t=i/n,q=[Math.floor(a.x+(target.x-a.x)*t),Math.floor(a.y+(target.y-a.y)*t),Math.floor(a.z+(target.z-a.z)*t)],k=key(q);if(k==='236,-49,-280'||seen.has(k))continue;seen.add(k);const b=typeAt(d,pos(q));if(b===null)unloaded++;else if(b!=='minecraft:air'&&b!=='minecraft:water'){if(b===N+'camp_canvas'&&q[0]>=234&&q[0]<=238&&q[2]>=-280&&q[2]<=-277)break;cover++;if(blockers.length<4)blockers.push([q,b])}}
  out.push({x,z,cover,unloaded,visible:cover===0&&unloaded===0,blockers})
 }return out
}
function screenViews(d){return [[249,-299,238,-299],[249,-284,238,-284],[253,-264,264,-264]].map(([x,z,tx,tz])=>{
 const a={x:x+.5,y:h.get(x+','+z)+1.6,z:z+.5},b={x:tx+.5,y:h.get(tx+','+tz)+1.3,z:tz+.5},n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*4),seen=new Set();let cover=0,unloaded=0;
 for(let i=1;i<n;i++){const t=i/n,q=[Math.floor(a.x+(b.x-a.x)*t),Math.floor(a.y+(b.y-a.y)*t),Math.floor(a.z+(b.z-a.z)*t)],k=key(q);if(seen.has(k))continue;seen.add(k);const v=typeAt(d,pos(q));if(v===null)unloaded++;else if(v!=='minecraft:air'&&v!=='minecraft:water')cover++}
 return {from:[x,z],to:[tx,tz],cover,unloaded}
 })}
export function campStatus(){const d=dim();return {...site.status(),fire:fireState(d),views:view(d),screens:screenViews(d),guards:P.guards.length,edits:P.edits.length}}
function record(p){const who=owner(p),raw=world.getDynamicProperty(R+encodeURIComponent(who));if(raw===undefined)return {v:1,who,found:false,loot:'new'};try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&typeof s.found==='boolean'&&['new','pending','done'].includes(s.loot)&&(s.loot!=='pending'||Number.isInteger(s.slot)&&s.slot>=0&&s.slot<100)?s:null}catch{return null}}
function save(p,s){const k=R+encodeURIComponent(owner(p)),raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
export function campBlock(b){return !!b&&campReady()&&b.dimension.id===dim().id&&((same(b,P.clue)&&b.typeId===N+'survey_tag')||(same(b,P.cache)&&b.typeId===N+'cache'))}
export function campProtected(b){return !!b&&campReady()&&b.dimension.id===dim().id&&cells.has([b.location.x,b.location.y,b.location.z].join(','))}
function loot(p,s){if(s.loot==='done'){sendReadable(p,'宝箱：この人の分は受け取り済み。');return true}
 const inv=inventory(p),type=N+'trail_ration';if(!inv)return true;const fresh=s.loot==='new';let q=s;
 if(fresh){const slot=Array.from({length:inv.size},(_,i)=>i).find(i=>sig(inv,i)===null);if(slot===undefined){sendReadable(p,'宝箱：持ち物に空きを作ろう。');return true}q={...s,loot:'pending',slot};if(!save(p,q))return true}
 const item=sig(inv,q.slot);if(item===null&&!fresh){sendReadable(p,'宝箱：受取り状態を確認中。');return true}if(item!==null&&(item.type!==type||item.amount!==2)){sendReadable(p,'宝箱：持ち物の状態を確認できない。');return true}
 if(item===null&&!editSlot(inv,{slot:q.slot,item:{type,amount:2}}))return true;const v=sig(inv,q.slot);if(v?.type!==type||v.amount!==2||!save(p,{...q,loot:'done'}))return true;
 sendReadable(p,'宝箱から携帯食を2個手に入れた！');return true
}
export function campTap(p,b){if(!campBlock(b)||!visibleBlock(p,b.location,.35,4))return false;const s=record(p);if(!s){sendReadable(p,'野営地の記録を確認できない。');return true}if(same(b,P.cache))return loot(p,s);
 if(!s.found&&!save(p,{...s,found:true}))return true;
 sendReadable(p,'【旧街道の野営地】ここでは森を通る人々が荷物を積み替えていた。今はヨルガラが身を寄せている。争わずに街道を進むこともできる。');chapterCamp(p);return true
}
export function campCue(p){if(!campReady()||p.location.y> -12)return null;for(const [q,label] of [[P.clue,'旧街道の記録'],[P.cache,'野営地の宝箱']]){const pt=pos(q);if(Math.hypot(p.location.x-pt.x-.5,p.location.y-pt.y-.5,p.location.z-pt.z-.5)<4&&visibleBlock(p,pt,.35,4))return label+'：タップ'}return null}
export function campSummary(p){try{if(!campReady())return '';const s=record(p);return s?.found?'\n北の森の旧街道：野営地を発見・宝箱'+(s.loot==='done'?'受取済み':'未取得'):'\n北の森の旧街道：林の向こうから煙が見える場所がある。'}catch{return ''}}

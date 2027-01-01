import {world,system,ItemStack} from '@minecraft/server';
import {seenKey,sceneReceipt} from './erasure_scene_rules.js';
import {CLUE_ITEM,OWNER,REPORT,clueKey,clueRead,clueNext,ownedClue} from './family_clue_rules.js';
import {canSee,typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {ERASURE_SCENE_PLAN as P} from './erasure_scene_plan.js';
const N='lanternmap:',over=d=>['overworld','minecraft:overworld'].includes(d?.id),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),pos=q=>({x:q[0],y:q[1],z:q[2]});
export function clueRecord(p){const k=clueKey(p.name);return k?clueRead(world.getDynamicProperty(k),p.name):null}
function save(p,s){const k=clueKey(p.name),raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
function scan(p,s){const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return null;let slot=-1,items=[],foreign=false;for(let i=0;i<inv.size;i++){const it=inv.getItem(i);if(!it&&slot<0)slot=i;if(it?.typeId===CLUE_ITEM){if(ownedClue(it,s.who))items.push(i);else foreign=true}}return {inv,slot,items,foreign}}
function validEvidence(p){const k=seenKey(p.name),s=k?sceneReceipt(world.getDynamicProperty(k),p.name):null;return !!s?.discovered}
function materialize(p,s){
 const v=scan(p,s);if(!v||v.foreign||v.items.length>1)return 'uncertain';
 if(v.items.length===1)return 'present';
 if(v.slot<0)return 'full';
 const it=new ItemStack(CLUE_ITEM,1);it.keepOnDeath=true;it.lockMode='inventory';it.setDynamicProperty(OWNER,s.who);
 if(!ownedClue(it,s.who)||v.inv.getItem(v.slot))return 'uncertain';
 v.inv.setItem(v.slot,it);return ownedClue(v.inv.getItem(v.slot),s.who)?'granted':'uncertain';
}
export function collectTrace(p){
 try{
  if(!over(p.dimension)||!validEvidence(p)||typeAt(p.dimension,pos(P.tag))!==N+'faded_tag'||!visibleBlock(p,pos(P.tag),.35,4))return false;
  const s=clueRecord(p);if(!s)return false;
  const result=materialize(p,s);
  if(result==='full'){sendReadable(p,'持ち物がいっぱい。空きを作ってからもう一度調べよう。');return false}
  if(!['present','granted'].includes(result)){sendReadable(p,'写しの記録を確認できません。');return false}
  if(s.phase==='reported'){sendReadable(p,'ナギに写しは見せた。名前を消した理由と、父の行方はまだ分からない。');return true}
  if(s.phase==='new'&&!save(p,clueNext(s,'collect',true)))return false;
  sendReadable(p,'名前の消えた札の写しを取った。残った印をナギに見せよう。');return true;
 }catch{return false}
}
// Restore only an already collected personal clue when a saved player inventory is lost.
// Never create the first clue remotely. The actual inventory is read before every reissue.
system.runInterval(()=>{for(const p of world.getAllPlayers())try{
 const s=clueRecord(p);if(s&&s.phase!=='new'&&validEvidence(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase()))materialize(p,s)
}catch{}},100);
export function hasTrace(p,held=false){try{const s=clueRecord(p);if(!(s?.phase==='collected'||s?.phase==='reported'&&world.getDynamicProperty(REPORT)!==true)||!validEvidence(p))return false;const v=scan(p,s);return !!v&&!v.foreign&&v.items.length===1&&(!held||v.items[0]===p.selectedSlotIndex)}catch{return false}}
export function tracePresent(p,held=false){try{const s=clueRecord(p);if(!s||s.phase==='new'||!validEvidence(p))return false;const v=scan(p,s);return !!v&&!v.foreign&&v.items.length===1&&(!held||v.items[0]===p.selectedSlotIndex)}catch{return false}}
function nearNagi(p,e){try{return !!e&&e.typeId===N+'resident'&&e.getTags().includes(N+'npc.nagi')&&e.getProperty(N+'lying')===false&&p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=4&&canSee(p.dimension,p.location,e.location)&&p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:4}).filter(x=>x.getTags().includes(N+'npc.nagi')).length===1}catch{return false}}
export function reportTrace(p,e){
 try{
  if(!nearNagi(p,e)||!hasTrace(p))return false;
  const s=clueRecord(p),shared=world.getDynamicProperty(REPORT);if(shared!==undefined&&shared!==true)return false;
  if(s.phase==='collected'&&!save(p,clueNext(s,'report',true)))return false;
  if(shared===undefined){world.setDynamicProperty(REPORT,true);if(world.getDynamicProperty(REPORT)!==true){sendReadable(p,'報告は残したが、ナギの記憶の保存を確認できない。');return true}}
  sendReadable(p,'ナギ：この印、父が旧宿場の荷物に付けていた印だ。名前だけが消えているなんて……。');
  sendReadable(p,'ナギ：谷の作業小屋の奥に父の仕事の記録があるかもしれない。お願い、あの人を探して。写しは持っていて。');
  return true;
 }catch{return false}
}

export function familySummary(p){const s=clueRecord(p);if(s?.phase==='collected')return '\n父の手がかり：札の写しをナギに見せる。';if(s?.phase==='reported')return world.getDynamicProperty(N+'basin.annex.discovery.v1.'+encodeURIComponent(s.who))===s.who?'\n父の手がかり：作業小屋の記録と札の写しを確認した。父の行方は未確認。':'\n父の手がかり：ナギは写しの印に見覚えがあった。谷の作業小屋の奥の記録を調べる。';return ''}
export function familyCue(p){try{if(!hasTrace(p)||!over(p.dimension))return null;const e=p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:12}).find(x=>x.getTags().includes(N+'npc.nagi')&&x.getProperty(N+'lying')===false&&canSee(p.dimension,p.location,x.location));if(e)return 'ナギに写しを見せよう（タップ）';return null}catch{return null}}

let followupTrace=()=>false;
export function setTraceFollowup(fn){if(typeof fn==='function')followupTrace=fn}
function useTrace(p){try{
 if(followupTrace(p))return;
 if(!hasTrace(p,true))return;
 const es=p.dimension.getEntities({type:N+'resident',location:p.location,maxDistance:4}).filter(e=>nearNagi(p,e));
 if(es.length!==1){sendReadable(p,'近くにいるナギに写しを見せよう。');return}
 reportTrace(p,es[0]);
}catch{}}
system.beforeEvents.startup.subscribe(e=>e.itemComponentRegistry.registerCustomComponent(N+'show_trace',{onUse:e=>useTrace(e.source)}));
world.afterEvents.itemUse.subscribe(e=>{if(e.itemStack?.typeId===CLUE_ITEM)useTrace(e.source)});

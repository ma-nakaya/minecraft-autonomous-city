import {groundTileReady} from './ground_tile.js';
import {sendReadable} from './display_ja.js';
import {world,system,ItemStack} from "@minecraft/server";
import {NODES,BENCH,RELIC,HIGHLAND_NODES,OUTPOST_NODES,MEADOW_NODES,HIGHLAND_BENCH,LAMP,REGEN,air,support,sameCell,validNode,freshNode,reserveHarvest,cooldown,nodeTransition,depletedNode,harvestAmount,materialCapacity} from "./forage_rules.js";
import {highlandReady} from "./ecology.js";
import {visibleBlock} from "./investigation.js";
import {typeAt} from "./navigation.js";
const NS="lanternmap:",INIT=NS+"initialized_v2",KEY=NS+"forage.v1.",FOUND=NS+"field_relic_found",over=d=>["minecraft:overworld","overworld"].includes(d?.id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),center=p=>({x:p.x+.5,y:p.y+.5,z:p.z+.5}),dim=()=>world.getDimension("overworld");
const read=id=>{const raw=world.getDynamicProperty(KEY+id);if(raw===undefined)return null;try{const s=JSON.parse(raw);return validNode(s)?s:undefined}catch{return undefined}};
function save(id,s){if(!validNode(s))throw Error("bad forage state");const raw=JSON.stringify(s);world.setDynamicProperty(KEY+id,raw);if(world.getDynamicProperty(KEY+id)!==raw)throw Error("forage state not confirmed")}
const now=()=>world.getDynamicProperty(NS+"sim_clock");
const validFloor=(d,x)=>{const floor=typeAt(d,{...x.pos,y:x.pos.y-1});return support(floor)&&(!x.support||x.support===floor&&air(typeAt(d,{...x.pos,y:x.pos.y+1})))};
function vacant(d,x){const p=center(x.pos);return !world.getAllPlayers().some(e=>e.dimension.id===d.id&&dist(e.location,p)<1.35)&&!d.getEntities({location:p,maxDistance:1.35}).length}
function ensureNode(d,x,tick){
 let s=read(x.id);if(s===undefined||!validFloor(d,x))return;
 const type=typeAt(d,x.pos);if(type!==x.block&&!depletedNode(type,x))return;
 if(!s){if(!air(type))return;s=freshNode();save(x.id,s)}
 const transition=nodeTransition(s,type,typeAt(d,{...x.pos,y:x.pos.y-1}),tick,x);
 if(s.phase==="installing"&&type===x.block){save(x.id,{...s,phase:"ready"});return}
 if(transition==="lost"){save(x.id,{...s,phase:"cooldown",due:tick+REGEN});return}
 if(transition==="cooldown"){save(x.id,cooldown(s));return}
 if(!["install","regrow"].includes(transition)||!depletedNode(type,x)||!vacant(d,x))return;
 if(s.phase==="cooldown"){s={...s,phase:"installing"};save(x.id,s)}
 const b=d.getBlock(x.pos);if(!b||!depletedNode(b.typeId,x)||!validFloor(d,x))return;
 b.setType(x.block);if(typeAt(d,x.pos)===x.block){save(x.id,{...s,phase:"ready"});console.log("[lanternmap] forage ready "+x.id)}
}
function ensureFixture(d,x){
 const k=KEY+x.id,s=world.getDynamicProperty(k),type=typeAt(d,x.pos);
 if(s==="installed"||!validFloor(d,x)||!type)return;
 if(s==="pending"&&type===x.block){world.setDynamicProperty(k,"installed");return}
 if(!air(type)||!vacant(d,x)||s!==undefined&&s!=="pending")return;
 world.setDynamicProperty(k,"pending");const b=d.getBlock(x.pos);if(!b||!air(b.typeId))return;b.setType(x.block);if(typeAt(d,x.pos)===x.block){world.setDynamicProperty(k,"installed");console.log("[lanternmap] forage fixture installed "+x.id)}
}
const fieldNodes=()=>[...NODES,...(highlandReady(world)?HIGHLAND_NODES:[]),...(groundTileReady("guard_outpost_10")?OUTPOST_NODES:[]),...(groundTileReady("east_meadow_01")?MEADOW_NODES:[])];
const errors=new Set();
system.runInterval(()=>{if(world.getDynamicProperty(INIT)!==true)return;try{const t=now(),d=dim(),ps=world.getAllPlayers().filter(p=>over(p.dimension));if(!Number.isSafeInteger(t)||!ps.length)return;
 for(const x of fieldNodes())if(ps.some(p=>dist(p.location,center(x.pos))<32))try{ensureNode(d,x,t)}catch(e){if(!errors.has(x.id)){errors.add(x.id);console.warn("[lanternmap] forage paused "+x.id)}}
 for(const x of [BENCH,RELIC,...(highlandReady(world)?[HIGHLAND_BENCH]:[])])if(ps.some(p=>dist(p.location,center(x.pos))<32))try{ensureFixture(d,x)}catch{}
}catch{}},100);
const identify=b=>b&&fieldNodes().find(x=>sameCell(x.pos,b.location)&&x.block===b.typeId);
export function forageBlock(b){return !!identify(b)||!!(b&&sameCell(b.location,RELIC.pos)&&b.typeId===RELIC.block)}

export function fieldTap(player,b){
 if(world.getDynamicProperty(INIT)!==true||!over(player.dimension)||!forageBlock(b))return false;
 const d=player.dimension,inv=player.getComponent("minecraft:inventory")?.container;if(!inv||!visibleBlock(player,b.location,.35,4))return false;
 if(b.typeId===RELIC.block){
  if(world.getDynamicProperty(KEY+RELIC.id)!=="installed"||!validFloor(d,RELIC))return false;
  if(player.getDynamicProperty(FOUND)===true){sendReadable(player,"夜光碑：旅人のための旧い道標。記録は手帳に残っています。");return true}
  if(inv.getItem(player.selectedSlotIndex)?.typeId!==LAMP){sendReadable(player,"文字が暗くて読めない。旅人の作業台で調査灯を作り、手に持ってここを調べよう。");return true}
  player.setDynamicProperty(FOUND,true);if(player.getDynamicProperty(FOUND)!==true)return false;
  sendReadable(player,"【夜光碑の発見】灯晶で照らすと古い刻印が浮かんだ。『荷を運ぶ者は灯塔を目印に、道が閉じれば南の尾根へ。』この記録を手帳に残した。");try{player.spawnParticle(NS+"opening_glint",center(RELIC.pos))}catch{};logField("relic discovered");return true
 }
 const x=identify(b),s=x&&read(x.id),t=now();if(!x||!s||s.phase!=="ready"||!Number.isSafeInteger(t)||!validFloor(d,x)||typeAt(d,x.pos)!==x.block){sendReadable(player,"まだ採取できない状態です。");return true}
 const qty=harvestAmount(x.item);if(materialCapacity(inv,x.item)<qty){sendReadable(player,"持ち物に空きを作ってから採取しよう。");return true}
 const next=reserveHarvest(s,t);if(!next)return false;
 try{
  // Reservation before depleting the node and granting inventory. An interrupted award is never replayed.
  save(x.id,next);const live=d.getBlock(x.pos);if(!live||live.typeId!==x.block)return false;live.setType(x.depleted??"minecraft:air");const depleted=typeAt(d,x.pos);if(x.depleted?depleted!==x.depleted:!air(depleted))return false;
  const left=inv.addItem(new ItemStack(x.item,qty));save(x.id,cooldown(next));
  if(left){sendReadable(player,"素材は採取したが、持ち物に入らなかった。");return true}
  sendReadable(player,"採取：" + x.label +" ×"+qty+(x.item===NS+"material_wood"?"（落ち枝4個を作業台で建材1個に加工）":x.item===NS+"orchard_berry"?"（手に持って長押しで食べる）":""));try{player.spawnParticle(NS+"opening_glint",center(x.pos))}catch{};logField("harvest "+x.id);return true
 }catch{sendReadable(player,"採取の結果を確認できないため、再付与せず待機します。");return true}
}
function logField(s){console.log("[lanternmap] field "+s)}
export function fieldCue(p){try{if(!over(p.dimension))return null;for(const x of [...fieldNodes(),RELIC]){if(dist(p.location,center(x.pos))>4||typeAt(p.dimension,x.pos)!==x.block||!visibleBlock(p,x.pos,.35,4))continue;return x.label+"：タップして"+(x===RELIC?"調べる":"採取する")}return null}catch{return null}}
export function fieldSummary(p){try{const inv=p.getComponent("minecraft:inventory")?.container;const counts={};for(let i=0;i<inv.size;i++){const s=inv.getItem(i);if(s)counts[s.typeId]=(counts[s.typeId]??0)+s.amount}return "建材 "+(counts[NS+"beam"]??0)+"　落ち枝 "+(counts[NS+"material_wood"]??0)+"　樹脂 "+(counts[NS+"material_resin"]??0)+"　灯晶 "+(counts[NS+"material_crystal"]??0)+"\n調査灯 "+(counts[LAMP]??0)+"\n夜光碑："+(p.getDynamicProperty(FOUND)===true?"記録発見済み":"未発見")+"\n\n落ち枝は宿の西（X=-14 Z=3）・南の果樹園（X=-20 Z=26）。枝の束をタップして採取し、旅人の作業台（X=3 Z=10）で落ち枝4個→建材1個（枝の集まりを1回調べると2本）。建材2個を縦に並べて結び笛、3個をL字に並べて護身杖。樹脂は南の広場、灯晶は尾根道前。3種で調査灯を作る。旧宿場の灯塔近くに、調査灯で読める夜光碑がある。"}catch{return "持ち物を確認できません"}}
export function fieldStatus(){try{const d=dim();return {nodes:NODES.map(x=>({id:x.id,state:read(x.id)??null,type:typeAt(d,x.pos),floor:typeAt(d,{...x.pos,y:x.pos.y-1})})),fixtures:[BENCH,RELIC].map(x=>({id:x.id,state:world.getDynamicProperty(KEY+x.id)??null,type:typeAt(d,x.pos),floor:typeAt(d,{...x.pos,y:x.pos.y-1})}))}}catch{return {error:"unavailable"}}}

export function highlandFieldStatus(){try{const d=dim();return {nodes:HIGHLAND_NODES.map(x=>({id:x.id,state:read(x.id)??null,type:typeAt(d,x.pos),floor:typeAt(d,{...x.pos,y:x.pos.y-1})})),bench:{state:world.getDynamicProperty(KEY+HIGHLAND_BENCH.id)??null,type:typeAt(d,HIGHLAND_BENCH.pos)}}}catch{return {error:"unavailable"}}}

export function outpostFieldStatus(){try{const d=dim();return {nodes:OUTPOST_NODES.map(x=>({id:x.id,state:read(x.id)??null,type:typeAt(d,x.pos),floor:typeAt(d,{...x.pos,y:x.pos.y-1})}))}}catch{return {error:'unavailable'}}}

export function meadowFieldStatus(){try{const d=dim();return {nodes:MEADOW_NODES.map(x=>({id:x.id,state:read(x.id)??null,type:typeAt(d,x.pos),floor:typeAt(d,{...x.pos,y:x.pos.y-1}),head:typeAt(d,{...x.pos,y:x.pos.y+1})}))}}catch{return {error:"unavailable"}}}

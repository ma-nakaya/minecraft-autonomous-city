import {sendReadable} from './display_ja.js';
import {world,system} from "@minecraft/server";
import {RELAY,OFF,ON,LENS,relayStep,canActivate} from "./highland_rules.js";
import {highlandReady} from "./ecology.js";
import {visibleBlock} from "./investigation.js";
import {typeAt} from "./navigation.js";
const N="lanternmap:",KEY=N+"highland.relay.v1",FOUND=N+"highland.relay_seen.v1",d=()=>world.getDimension("overworld");
const over=x=>["minecraft:overworld","overworld"].includes(x?.id),center={x:212.5,y:55.5,z:10.5},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function read(){const v=world.getDynamicProperty(KEY);return v===undefined?null:["installing","off","activating","on"].includes(v)?v:undefined}
function save(v){world.setDynamicProperty(KEY,v);return world.getDynamicProperty(KEY)===v}
const floor=()=>typeAt(d(),{...RELAY,y:RELAY.y-1});
const occupied=()=>world.getAllPlayers().some(p=>over(p.dimension)&&dist(p.location,center)<1.7)||d().getEntities({location:center,maxDistance:1.4}).length>0;
let health="idle";
function step(){
 const s=read(),t=typeAt(d(),RELAY),f=floor(),kind=relayStep(s,t,f,s===null||s==="installing"?occupied():false);
 if(health!==kind){health=kind;console.log("[lanternmap] highland relay "+kind)}
 if(kind==="reserve_install"){if(save("installing"))return step()}
 if(kind==="install"){const b=d().getBlock(RELAY);if(b&&b.typeId===t){b.setType(OFF);if(typeAt(d(),RELAY)===OFF&&save("off"))health="off"}}
 if(kind==="finish_install")save("off");
 if(kind==="activate"){const b=d().getBlock(RELAY);if(b?.typeId===OFF){b.setType(ON);if(typeAt(d(),RELAY)===ON&&save("on"))health="on"}}
 if(kind==="finish_activate")save("on");
 return read();
}
function seen(p){try{return JSON.parse(p.getDynamicProperty(N+"region.wind_discoveries.v1")??"[]")}catch{return null}}
function report(p){if(p.getDynamicProperty(FOUND)!==true){p.setDynamicProperty(FOUND,true);if(p.getDynamicProperty(FOUND)!==true)return false}
 sendReadable(p,"【風見台】風が東を指している。修復した信号は、街道の先に別の谷が続いていることを示す。次の土地への道を探そう。");return true}
export function relayStatus(){return {state:read()===undefined?"corrupt":read(),type:typeAt(d(),RELAY)??null,floor:floor()??null,health}}
export function relayBlock(b){return b&&[OFF,ON].includes(b.typeId)&&b.location.x===RELAY.x&&b.location.y===RELAY.y&&b.location.z===RELAY.z}
export function relayCue(p){if(!highlandReady(world)||!over(p.dimension)||dist(p.location,center)>4||!visibleBlock(p,RELAY,.35,4))return null;const t=typeAt(d(),RELAY);return t===OFF?"風見台：風見のレンズを持ってタップ":t===ON?"風見台：タップで信号を調査":null}
export function relayTap(p,b){
 if(!highlandReady(world)||!relayBlock(b)||!over(p.dimension)||!visibleBlock(p,RELAY,.35,4))return false;
 try{const s=read(),kind=relayStep(s,typeAt(d(),RELAY),floor());
  if(kind==="on")return report(p);
  if(kind!=="off"){sendReadable(p,"風見台の状態を確認中です。");return true}
  if(!canActivate(seen(p),p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId)){sendReadable(p,"観測塔の石板と見晴らし台の記録を確認し、休み場の作業台で落ち枝・樹脂・光る石から風見のレンズを作ろう。");return true}
  if(!save("activating")||step()!=="on"){sendReadable(p,"風見台の復旧を確認中です。");return true}
  try{d().spawnParticle(N+"opening_glint",{x:center.x,y:center.y+1,z:center.z})}catch{}
  console.log("[lanternmap] highland relay activated");return report(p);
 }catch{sendReadable(p,"風見台の状態を確認できません。");return true}
}
system.runInterval(()=>{if(!highlandReady(world)||!world.getAllPlayers().some(p=>over(p.dimension)&&dist(p.location,center)<28))return;try{step()}catch{if(health!=="blocked"){health="blocked";console.warn("[lanternmap] highland relay blocked")}}},100);

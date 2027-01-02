import {sendReadable} from './display_ja.js';
import {world,system,ItemStack,GameMode} from "@minecraft/server";
import {oceanWaterSafe,groundSafe} from './ocean.js';
import {coastWaterSafe} from './coast.js';
import {LAYOUT} from "./layout.js";
import {bodyClear,clearAt,typeAt,horizontal} from "./navigation.js";
const NS="lanternmap:",INIT=NS+"initialized_v2";
const bound=(p)=>p.x>=-46&&p.x<=120&&p.z>=-52&&p.z<=54&&p.y>=48&&p.y<=86;
export function buildCell(p){return p.x>=38&&p.x<=48&&p.z>=-1&&p.z<=1&&p.y===70}
const allowed=new Set([NS+"beam",NS+"stone",NS+"path",NS+"metal"]);
function typeOfBlock(event){return event.permutationBeingPlaced?.type?.id||event.permutationBeingPlaced?.typeId||event.block?.typeId||""}
function active(){return !!world.getDynamicProperty(INIT)}
function saveWorld(raw){world.setDynamicProperty(NS+"history",JSON.stringify(raw.slice(-30)))}
function getWorld(){const raw=world.getDynamicProperty(NS+"history");if(raw===undefined)return [];const r=JSON.parse(raw);if(!Array.isArray(r))throw Error("world history corrupt");return r}
const overworld=(p)=>["minecraft:overworld","overworld"].includes(p.dimension.id);
export function bridgeRoute(dim){
 // Any continuous supported walkable lane across the real gap is enough. The side trails remain.
 for(const z of [-.5,.5,1.5]){
  let clear=true;for(let x=35.5;x<=50.5;x+=1){if(!clearAt(dim,{x,y:71,z})){clear=false;break}}
  if(clear){let west=clearAt(dim,{x:35.5,y:71,z:.5}),east=clearAt(dim,{x:50.5,y:71,z:.5});
    for(let x=24.5;x<=35.5;x+=1)west=west&&clearAt(dim,{x,y:71,z:.5});
    for(let x=50.5;x<=78.5;x+=1)east=east&&clearAt(dim,{x,y:71,z:.5});
    if(west&&east)return {z}
  }
 }
 return null
}
export function layoutWithBridge(dim){
 const route=bridgeRoute(dim);if(!route)return LAYOUT;
 const z=route.z,waypoints={...LAYOUT.waypoints,bridgeWest:{x:35.5,y:71,z:.5},bridgeWestLane:{x:35.5,y:71,z},bridgeEastLane:{x:50.5,y:71,z},bridgeEast:{x:50.5,y:71,z:.5}};
 return {...LAYOUT,waypoints,edges:[...LAYOUT.edges,["west_ridge_street","bridgeWest"],["bridgeWest","bridgeWestLane"],["bridgeWestLane","bridgeEastLane"],["bridgeEastLane","bridgeEast"],["bridgeEast","east_street"]]}
}
let lastBuilder=null;
export function worldFactsFor(entity){
 try{return getWorld().filter(f=>f.site==="bridge"&&horizontal(entity.location,LAYOUT.sites.brokenBridge)<=18).slice(-4)}catch{return []}
}
export function tickWorld(){
 if(!active())return;
 try{const d=world.getDimension("overworld"),route=bridgeRoute(d),bridge=Boolean(route),previous=world.getDynamicProperty(NS+"bridgeOpen");
  if(previous===bridge)return;
  // Unloaded observations never imply demolition or route closure.
  for(let x=24;x<=78;x++){for(let z=-1;z<=1;z++)for(let y=70;y<=72;y++)if(typeAt(d,{x,y,z})===null)return;}
  const facts=getWorld(),id="bridge-"+world.getAbsoluteTime()+"-"+facts.length;
  facts.push({id,time:world.getAbsoluteTime(),site:"bridge",kind:bridge?"bridge_passable":"bridge_not_passable",by:lastBuilder??"unknown",text:bridge?"旧橋の通行可能な路面が確認された":"旧橋の連続した路面が確認できない"});
  saveWorld(facts);world.setDynamicProperty(NS+"bridgeOpen",bridge);lastBuilder=null;
  for(const p of world.getAllPlayers())if(overworld(p)&&horizontal(p.location,LAYOUT.sites.brokenBridge)<=20)sendReadable(p,bridge?"旧橋に通れる道が繋がった。":"旧橋の路面が途切れている。")
 }catch(e){console.log("[lanternmap] bridge observation failed: "+e)}
}
function starter(p){
 if(!active()||!overworld(p))return;
 try{p.setGameMode(GameMode.adventure??GameMode.Adventure)}catch(err){console.log("[lanternmap] game mode not applied: "+err);return}
 if(p.getDynamicProperty(NS+"kit")!==undefined)return;
 try{const inv=p.getComponent("minecraft:inventory")?.container;if(!inv)return;
  // Persist a delivery reservation before giving the physical item. Uncertain delivery is not automatically repeated.
  p.setDynamicProperty(NS+"kit","pending");if(p.getDynamicProperty(NS+"kit")!=="pending")return;const rest=inv.addItem(new ItemStack(NS+"beam",24));p.setDynamicProperty(NS+"kit","issued");if(p.getDynamicProperty(NS+"kit")!=="issued")return;
  sendReadable(p,"住民には近づいてタップすると話しかけられるよ。");
  if(rest)sendReadable(p,"持ち物の空きに入る分だけ建材を受け取った。")
 }catch(e){console.log("[lanternmap] starter kit unverified: "+e)}
}
try{world.afterEvents.playerSpawn.subscribe(ev=>{if(ev.initialSpawn&&active())system.run(()=>starter(ev.player))})}catch(e){console.log("[lanternmap] starter event unavailable")}
export function giveStarterToPlayer(p){starter(p)}
export function giveStarterToPresent(){for(const p of world.getAllPlayers())starter(p)}
// Scope public-world protection to the isolated region and initialized pack only. Missing stable API remains a blocker, not a claim of protection.
try{world.beforeEvents.playerBreakBlock.subscribe(ev=>{if(!active()||!overworld(ev.player)||!bound(ev.block.location))return;if(!buildCell(ev.block.location))ev.cancel=true})}catch(e){console.log("[lanternmap] break protection unavailable: "+e)}
// Stable interaction event: the explicit face of the clicked block is the placement target.
// Adventure mode prevents native placement; the server verifies the chosen cell and consumes material once.
const faces={up:[0,1,0],down:[0,-1,0],north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0]};
function placeBridge(player,target,itemId){
 if(!active()||!overworld(player)||!buildCell(target)||!allowed.has(itemId))return;
 try{
  const d=world.getDimension("overworld"),block=d.getBlock(target),inv=player.getComponent("minecraft:inventory")?.container;
  if(!block||block.typeId!=="minecraft:air"||!inv)return;
  const slot=player.selectedSlotIndex,current=inv.getItem(slot);
  if(!current||current.typeId!==itemId||current.amount<1)return;
  const original=current.clone(),remaining=current.clone();if(current.amount>1)remaining.amount=current.amount-1;
  inv.setItem(slot,current.amount===1?undefined:remaining);
  try{block.setType(itemId)}catch(err){if(block.typeId==="minecraft:air"){inv.setItem(slot,original);sendReadable(player,"建材を置けませんでした。")};return}
  if(block.typeId!==itemId){if(block.typeId==="minecraft:air")inv.setItem(slot,original);return}
  lastBuilder=player.name;tickWorld();
 }catch(err){console.log("[lanternmap] explicit placement uncertain; no automatic retry: "+err)}
}
try{world.beforeEvents.playerInteractWithBlock.subscribe(ev=>{
 if(!active()||!overworld(ev.player)||!bound(ev.block.location)||!ev.itemStack||!allowed.has(ev.itemStack.typeId))return;
 const delta=faces[String(ev.blockFace).toLowerCase()];if(!delta)return;
 ev.cancel=true;
 const p=ev.block.location,target={x:p.x+delta[0],y:p.y+delta[1],z:p.z+delta[2]},player=ev.player,itemId=ev.itemStack.typeId;
 if(!buildCell(target)||ev.isFirstEvent===false)return;
 system.run(()=>placeBridge(player,target,itemId))
})}catch(e){console.log("[lanternmap] explicit building unavailable: "+e)}
try{world.afterEvents.playerPlaceBlock.subscribe(ev=>{if(active()&&overworld(ev.player)&&buildCell(ev.block.location)){lastBuilder=ev.player.name;system.run(tickWorld)}})}catch(e){}
try{world.afterEvents.playerBreakBlock.subscribe(ev=>{if(active()&&overworld(ev.player)&&buildCell(ev.block.location)){lastBuilder=ev.player.name;system.run(tickWorld)}})}catch(e){}

// The valley itself is walkable down to y49. Catch a fall beyond the modeled region, not normal exploration.
const safePositions=new Map();
export function rescueRequired(p){return Number.isFinite(p?.y)&&p.y<47}
system.runInterval(()=>{
 if(!active())return;const d=world.getDimension("overworld"),players=world.getAllPlayers(),live=new Set();
 for(const p of players){try{
  if(!overworld(p))continue;live.add(p.id);
  const mode=String(p.getGameMode()).toLowerCase();if(!["adventure","survival"].includes(mode))continue;
  const loc=p.location;
  if(rescueRequired(loc)&&!coastWaterSafe(p)&&!oceanWaterSafe(p)&&!groundSafe(p)){
   const saved=safePositions.get(p.id),target=saved&&bodyClear(d,saved,.42)?saved:LAYOUT.arrival;
   if(bodyClear(d,target,.42)){p.teleport(target,{keepVelocity:false,checkForBlocks:true});p.clearVelocity?.();sendReadable(p,"§7谷の外に落ちたため、安全な道へ戻りました。§r")}
   continue
  }
  const v=p.getVelocity();if(Math.abs(v.y)>.04||loc.y<68||loc.y>75||!bound(loc)||!bodyClear(d,loc,.45))continue;
  // Only keep a walking surface that has ground around it, not a brink.
  if([[1,0],[-1,0],[0,1],[0,-1]].every(([x,z])=>clearAt(d,{x:loc.x+x,y:loc.y,z:loc.z+z})))safePositions.set(p.id,{x:loc.x,y:Math.round(loc.y),z:loc.z})
 }catch(e){console.warn("[lanternmap] fall recovery failed: "+e)}}
 for(const key of safePositions.keys())if(!live.has(key))safePositions.delete(key)
},5);

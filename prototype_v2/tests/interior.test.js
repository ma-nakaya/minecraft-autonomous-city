import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {INTERIOR_PLAN as P} from "../behavior_pack/scripts/interior_plan.js";
import {INTERIOR_KEY,beginInteriorInstall,tickInteriorInstall,tickWarehouseGate,interiorStatus,interiorChatCommand,handleInteriorChat,interiorDiscoveries} from "../behavior_pack/scripts/interior.js";
const key=p=>[p.x,p.y,p.z].join(",");
const parseKey=k=>{const [x,y,z]=k.split(",").map(Number);return {x,y,z}};
const folder=new URL("../behavior_pack/functions/",import.meta.url);
function lines(name){return fs.readFileSync(new URL(name+".mcfunction",folder),"utf8").split(/\r?\n/).flatMap(l=>l.startsWith("function ")?lines(l.slice(9)):[l])}
function baseline(){
 const m=new Map(),{min,max}=P.bounds;
 for(const l of lines("setup_complete")){
  const a=l.split(" "),t=a[0];
  if(!["fill","setblock"].includes(t))continue;
  const n=t==="fill"?6:3,v=a.slice(1,1+n).map(Number),hi=n===6?v.slice(3):v;
  for(let x=Math.max(min.x,Math.min(v[0],hi[0]));x<=Math.min(max.x,Math.max(v[0],hi[0]));x++)
   for(let y=Math.max(min.y,Math.min(v[1],hi[1]));y<=Math.min(max.y,Math.max(v[1],hi[1]));y++)
    for(let z=Math.max(min.z,Math.min(v[2],hi[2]));z<=Math.min(max.z,Math.max(v[2],hi[2]));z++)m.set(key({x,y,z}),a[n+1]);
 }
 return m;
}
function fixture(){
 const m=baseline(),journal=new Map();let writes=0;
 // The hidden treasure is deployed independently; migration must not touch it.
 m.set("-18,71,8","lanternmap:locked_cache");
 const s={m,journal,actors:[],unloaded:new Set(),failWrite:false,failPersist:false,get writes(){return writes}};
 const world={getDynamicProperty:k=>journal.get(k),setDynamicProperty(k,v){if(s.failPersist&&JSON.parse(v).next>0&&JSON.parse(v).pending===null){s.failPersist=false;throw Error("crash after write")}journal.set(k,v)}};
 const dim={getBlock(p){const k=key(p);if(s.unloaded.has(k)||!m.has(k))return undefined;return {get typeId(){return m.get(k)},setType(t){if(!s.failWrite){writes++;m.set(k,t)}}}},getEntities(){return s.actors},getPlayers(){return s.actors.filter(e=>e.typeId==="minecraft:player")}};
 return {...s,world,dim,get writes(){return writes},set failWrite(v){s.failWrite=v},set failPersist(v){s.failPersist=v}};
}
function run(f,limit=100){
 let r=interiorStatus(f.world);for(let i=0;i<limit;i++){
  if(!["checking","applying","rollback"].includes(r.status))break;
  const before=f.writes;r=tickInteriorInstall(f.world,f.dim);assert.ok(f.writes-before<=16);
 }
 return r;
}
test("exact generated baseline, no cache or anchor modification, routes with physical headspace",()=>{
 const m=baseline(),edits=new Map();
 for(const e of P.edits){
  const k=key(e.p);assert.equal(m.get(k),e.old);assert.notEqual(e.old,e.new);assert.ok(!edits.has(k));edits.set(k,e.new);
  assert.notEqual(k,"-18,71,8");assert.notEqual(k,"-18,70,8");assert.notEqual(k,"-18,72,8");
 }
 for(const e of P.guards){assert.equal(m.get(key(e.p)),e.old);assert.ok(!edits.has(key(e.p)))}
 const get=p=>edits.get(key(p))??m.get(key(p));
 for(const path of P.routes){
  for(const [i,p] of path.entries()){
   assert.match(get({...p,y:p.y-1}),/^lanternmap:/);
   assert.equal(get(p),"minecraft:air");assert.equal(get({...p,y:p.y+1}),"minecraft:air");
   if(i){const a=path[i-1];assert.equal(Math.abs(a.x-p.x)+Math.abs(a.z-p.z),1);assert.ok(Math.abs(a.y-p.y)<=1);if(a.y<p.y)assert.equal(get({...a,y:a.y+2}),"minecraft:air");if(a.y>p.y)assert.equal(get({...p,y:p.y+2}),"minecraft:air")}
  }
 }
 assert.ok(P.routes.some(a=>a.at(-1).y===66));assert.ok(P.routes.some(a=>a.at(-1).y===74));
});
test("start requires no nearby entities, baseline mismatch causes no writes",()=>{
 const f=fixture();f.actors.push({location:{x:-12,y:71,z:15},typeId:"minecraft:player"});
 assert.equal(beginInteriorInstall(f.world,f.dim).reason,"entities_nearby");
 assert.equal(f.writes,0);f.actors.pop();
 const e=P.edits.at(-1);f.m.set(key(e.p),"minecraft:diamond_block");
 beginInteriorInstall(f.world,f.dim);assert.equal(run(f).status,"rejected");assert.equal(f.writes,0);
 assert.equal(f.m.get(key(e.p)),"minecraft:diamond_block");
});
test("unloaded block pauses all changes until checked; bounded one-shot install",()=>{
 const f=fixture(),e=P.edits[0];f.unloaded.add(key(e.p));
 beginInteriorInstall(f.world,f.dim);assert.equal(tickInteriorInstall(f.world,f.dim).paused,"unloaded");
 assert.equal(f.writes,0);f.unloaded.delete(key(e.p));assert.equal(run(f).status,"complete");
 assert.equal(f.writes,P.edits.length);assert.equal(f.m.get("-18,71,8"),"lanternmap:locked_cache");
 for(const e of P.edits)assert.equal(f.m.get(key(e.p)),e.new);
 assert.equal(beginInteriorInstall(f.world,f.dim).status,"complete");tickInteriorInstall(f.world,f.dim);assert.equal(f.writes,P.edits.length);
});
test("foreign edit after preflight is preserved and confirmed writes roll back",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);
 while(interiorStatus(f.world).status==="checking")tickInteriorInstall(f.world,f.dim);
 tickInteriorInstall(f.world,f.dim);assert.equal(f.writes,16);
 const changed=P.edits[20];f.m.set(key(changed.p),"minecraft:emerald_block");
 assert.equal(run(f).status,"rolled_back");assert.equal(f.m.get(key(changed.p)),"minecraft:emerald_block");
 for(const e of P.edits.slice(0,20))assert.equal(f.m.get(key(e.p)),e.old);
});
test("write applied but progress journal interrupted, resume without duplicate writes",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);
 while(interiorStatus(f.world).status==="checking")tickInteriorInstall(f.world,f.dim);
 f.failPersist=true;tickInteriorInstall(f.world,f.dim);assert.equal(f.writes,1);
 assert.equal(JSON.parse(f.journal.get(INTERIOR_KEY)).pending,0);
 assert.equal(run(f).status,"complete");assert.equal(f.writes,P.edits.length);
});
test("unverified setType does not mark complete or overwrite third state",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);
 while(interiorStatus(f.world).status==="checking")tickInteriorInstall(f.world,f.dim);
 f.failWrite=true;assert.equal(tickInteriorInstall(f.world,f.dim).paused,"write_not_verified");
 f.failWrite=false;assert.equal(run(f).status,"rolled_back");assert.equal(f.writes,0);
});
test("rollback will not overwrite a user-modified applied cell",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);
 while(interiorStatus(f.world).status==="checking")tickInteriorInstall(f.world,f.dim);
 tickInteriorInstall(f.world,f.dim);f.m.set(key(P.edits[20].p),"minecraft:diamond_block");
 f.m.set(key(P.edits[10].p),"minecraft:gold_block");
 assert.equal(run(f).status,"review");assert.equal(f.m.get(key(P.edits[10].p)),"minecraft:gold_block");
 assert.equal(f.m.get(key(P.edits[20].p)),"minecraft:diamond_block");
});
test("gate opens as true air for player/NPC and closes only safely; third state never overwritten",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);assert.equal(run(f).status,"complete");
 f.actors.push({typeId:"lanternmap:resident",location:{x:-13,y:71,z:16}});
 assert.equal(tickWarehouseGate(f.world,f.dim).status,"open");
 for(const p of P.gate)assert.equal(f.m.get(key(p)),"minecraft:air");
 f.actors.pop();assert.equal(tickWarehouseGate(f.world,f.dim).status,"closed");
 for(const p of P.gate)assert.equal(f.m.get(key(p)),"lanternmap:warehouse_gate");
 const edited=key(P.gate[0]);f.m.set(edited,"minecraft:gold_block");let before=f.writes;
 assert.equal(tickWarehouseGate(f.world,f.dim).status,"blocked");assert.equal(f.writes,before);
});
test("chat UI is private hint only; never begins construction",()=>{
 const f=fixture();let msg="";
 const player={dimension:{id:"minecraft:overworld"},location:{x:-13,y:71,z:14},sendMessage(x){msg=x}};
 assert.equal(interiorChatCommand("施設：倉庫"),"倉庫");assert.equal(interiorChatCommand("施設: 排水室"),"排水室");
 assert.equal(handleInteriorChat(f.world,player,"施設：倉庫"),true);assert.match(msg,/改装/);assert.equal(f.writes,0);
 beginInteriorInstall(f.world,f.dim);run(f);handleInteriorChat(f.world,player,"施設：排水室");assert.match(msg,/階段/);
});
test("asset collision box covers closed shutter; original geometry and texture namespace",()=>{
 for(const n of ["warehouse_gate","utility_cistern","utility_valve"]){
  const data=JSON.parse(fs.readFileSync(new URL("../behavior_pack/blocks/"+n+".json",import.meta.url),"utf8"))["minecraft:block"];
  const c=data.components;assert.equal(data.description.identifier,"lanternmap:"+n);assert.equal(c["minecraft:geometry"],"geometry.lanternmap."+n);
  const g=JSON.parse(fs.readFileSync(new URL("../resource_pack/models/blocks/"+n+".geo.json",import.meta.url),"utf8"))["minecraft:geometry"][0];
  assert.equal(g.description.identifier,c["minecraft:geometry"]);
  assert.ok(g.bones[0].cubes.length>1);
  assert.match(c["minecraft:material_instances"]["*"].texture,/^lanternmap_/);
  assert.deepEqual(c["minecraft:collision_box"],c["minecraft:selection_box"]);
 }
});

test("manual removal of a closed panel is not treated as an auto-open or silently recreated",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);run(f);
 assert.equal(tickWarehouseGate(f.world,f.dim).status,"closed");
 f.m.set(key(P.gate[2]),"minecraft:air");const before=f.writes;
 assert.equal(tickWarehouseGate(f.world,f.dim).status,"blocked");assert.equal(f.writes,before);
});
test("personal equipment discoveries require physical proximity and block evidence",()=>{
 const f=fixture();beginInteriorInstall(f.world,f.dim);run(f);
 const messages=[],props=new Map(),otherProps=new Map();
 const mk=dp=>({dimension:{...f.dim,id:"minecraft:overworld"},location:{x:-13,y:71,z:14},getDynamicProperty:k=>dp.get(k),setDynamicProperty(k,v){dp.set(k,v)},sendMessage:m=>messages.push(m)});
 const a=mk(props),b=mk(otherProps);
 handleInteriorChat(f.world,a,"施設：点検弁");assert.deepEqual(interiorDiscoveries(a),{valve:false,archive:false});
 a.location={x:-11.5,y:66,z:12.5};handleInteriorChat(f.world,a,"施設：点検弁");assert.deepEqual(interiorDiscoveries(a),{valve:true,archive:false});
 a.location={x:-12.5,y:74,z:8.5};handleInteriorChat(f.world,a,"施設：書庫");assert.deepEqual(interiorDiscoveries(a),{valve:true,archive:true});
 assert.deepEqual(interiorDiscoveries(b),{valve:false,archive:false});
});

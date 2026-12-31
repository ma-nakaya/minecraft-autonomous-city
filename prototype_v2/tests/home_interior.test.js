import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {HOME_INTERIOR_PLAN as P} from "../behavior_pack/scripts/home_interior_plan.js";
import {HOME_INTERIOR_KEY,beginHomeInterior,tickHomeInterior,homeInteriorStatus,inspectHomeFurniture,homeInteriorDiscoveries} from "../behavior_pack/scripts/home_interior.js";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";
import {planWalk} from "../behavior_pack/scripts/navigation.js";
const key=p=>[p.x,p.y,p.z].join(",");
const sets=new Map([...P.edits,...P.guards].map(e=>[key(e.p),e.old]));
function fixture(){
 const m=new Map(sets),journal=new Map();let writes=0,reads=0;
 const f={m,journal,actors:[],players:[],unloaded:new Set(),noWrite:false,interrupt:false,get writes(){return writes},get reads(){return reads}};
 f.world={getAllPlayers:()=>f.players,getDynamicProperty:k=>journal.get(k),setDynamicProperty(k,v){const s=JSON.parse(v);if(f.interrupt&&s.next>0&&s.pending===null){f.interrupt=false;throw Error("write happened");}journal.set(k,v)}};
 f.dim={id:"minecraft:overworld",getBlock(p){reads++;const k=key(p);if(f.unloaded.has(k)||!m.has(k))return undefined;return {get typeId(){return m.get(k)},setType(t){if(!f.noWrite){writes++;m.set(k,t)}}}},getEntities:()=>f.actors,getPlayers:()=>f.players};
 return f;
}
function run(f,limit=150){
 let r=homeInteriorStatus(f.world);
 for(let i=0;i<limit&&["checking","applying","verifying","rollback"].includes(r.status);i++){
  const b=f.writes;r=tickHomeInterior(f.world,f.dim);assert.ok(f.writes-b<=8)
 }
 return r;
}
function preflight(f){beginHomeInterior(f.world,f.dim);let i=0;while(homeInteriorStatus(f.world).status==="checking"&&++i<100)tickHomeInterior(f.world,f.dim);assert.equal(homeInteriorStatus(f.world).status,"applying")}
const folder=new URL("../behavior_pack/functions/",import.meta.url);
function lines(name){return fs.readFileSync(new URL(name+".mcfunction",folder),"utf8").split(/\r?\n/).flatMap(l=>l.startsWith("function ")?lines(l.slice(9)):[l])}
function baseline(){
 const m=new Map(),rows=lines("setup_complete");
 for(const {bounds:{min,max}} of P.rooms)for(const l of rows){
  const a=l.split(" "),t=a[0];if(!["fill","setblock"].includes(t))continue;
  const n=t==="fill"?6:3,v=a.slice(1,1+n).map(Number),hi=n===6?v.slice(3):v;
  for(let x=Math.max(min.x,Math.min(v[0],hi[0]));x<=Math.min(max.x,Math.max(v[0],hi[0]));x++)
   for(let y=Math.max(min.y,Math.min(v[1],hi[1]));y<=Math.min(max.y,Math.max(v[1],hi[1]));y++)
    for(let z=Math.max(min.z,Math.min(v[2],hi[2]));z<=Math.min(max.z,Math.max(v[2],hi[2]));z++)m.set(key({x,y,z}),a[n+1]);
 }
 return m;
}
test("exact setup baseline, safe floor/headspace, separate from beds/cache/warehouse",()=>{
 const m=baseline(),e=new Map(P.edits.map(x=>[key(x.p),x]));
 assert.equal(e.size,P.edits.length);assert.equal(P.rooms.length,4);
 for(const a of P.edits){assert.equal(m.get(key(a.p)),a.old);assert.equal(a.old,"minecraft:air");assert.match(a.new,/^lanternmap:home_/);assert.notEqual(m.get(key({...a.p,y:a.p.y-1})),"minecraft:air");assert.equal(m.get(key({...a.p,y:a.p.y+1})),"minecraft:air")}
 for(const a of P.guards){assert.equal(m.get(key(a.p)),a.old);assert.ok(!e.has(key(a.p)))}
 for(const r of LAYOUT.residents)for(const p of [r.home,r.spawn,r.work,r.bedBlock,r.bedFootBlock])assert.ok(!e.has(key({x:Math.floor(p.x),y:Math.floor(p.y),z:Math.floor(p.z)})));
 for(const p of [{x:-18,y:71,z:8},{x:4,y:71,z:-14},{x:67,y:71,z:-16},{x:18,y:71,z:-17}])assert.ok(!e.has(key(p)));
 assert.ok(P.edits.every(a=>!(a.p.x>=-20&&a.p.x<=-7&&a.p.z>=6&&a.p.z<=15)));
 for(const a of P.edits){const path=new URL("../behavior_pack/blocks/"+a.new.slice(11)+".json",import.meta.url);assert.ok(fs.existsSync(path))}
});
test("nav through each furnished house to resident home and work",()=>{
 const m=baseline();for(const a of P.edits)m.set(key(a.p),a.new);
 const dim={getBlock:p=>m.has(key(p))?{typeId:m.get(key(p))}:undefined};
 const gates=[{x:-11.5,y:71,z:-3.5},{x:12.5,y:71,z:-3.5},{x:12.5,y:71,z:7.5},{x:78.5,y:71,z:-3.5}];
 for(let i=0;i<4;i++){const room=P.rooms[i],r=LAYOUT.residents[i],gate=gates[i];assert.ok(planWalk(dim,gate,r.home,{maxNodes:480}),r.id+" gate->home");assert.ok(planWalk(dim,gate,r.work,{maxNodes:480}),r.id+" gate->work")}
});
test("only isolated staging without players; no write until preflight completes",()=>{
 const f=fixture();f.players.push({id:"P"});assert.equal(beginHomeInterior(f.world,f.dim).reason,"players_present");f.players.pop();
 const a=P.edits.at(-1);f.m.set(key(a.p),"minecraft:diamond_block");beginHomeInterior(f.world,f.dim);assert.equal(run(f).status,"rejected");assert.equal(f.writes,0);assert.equal(f.m.get(key(a.p)),"minecraft:diamond_block");
});
test("unloaded and occupied cells pause; complete only after final verified checks",()=>{
 const f=fixture(),a=P.edits[0];f.unloaded.add(key(a.p));beginHomeInterior(f.world,f.dim);assert.equal(tickHomeInterior(f.world,f.dim).paused,"unloaded");f.unloaded.clear();
 f.actors.push({location:{x:a.p.x+.5,y:a.p.y,z:a.p.z+.5}});assert.equal(tickHomeInterior(f.world,f.dim).paused,"entities_near_cell");f.actors.pop();
 assert.equal(run(f).status,"complete");assert.equal(f.writes,P.edits.length);assert.equal(homeInteriorStatus(f.world).verified,P.edits.length+P.guards.length);assert.equal(beginHomeInterior(f.world,f.dim).status,"complete");tickHomeInterior(f.world,f.dim);assert.equal(f.writes,P.edits.length);
});
test("foreign edit after baseline rolls back only own writes; guard conflict also rolls back",()=>{
 const f=fixture();preflight(f);tickHomeInterior(f.world,f.dim);assert.equal(f.writes,8);
 const a=P.edits[12];f.m.set(key(a.p),"minecraft:emerald_block");assert.equal(run(f).status,"rolled_back");assert.equal(f.m.get(key(a.p)),"minecraft:emerald_block");for(const e of P.edits.slice(0,12))assert.equal(f.m.get(key(e.p)),e.old);
 const g=fixture();preflight(g);while(homeInteriorStatus(g.world).status==="applying")tickHomeInterior(g.world,g.dim);assert.equal(homeInteriorStatus(g.world).status,"verifying");
 const changed=P.guards[20];g.m.set(key(changed.p),"minecraft:gold_block");assert.equal(run(g).status,"rolled_back");assert.equal(g.m.get(key(changed.p)),"minecraft:gold_block");
});
test("pending confirmed write survives a journal interruption exactly once",()=>{
 const f=fixture();preflight(f);f.interrupt=true;tickHomeInterior(f.world,f.dim);assert.equal(f.writes,1);assert.equal(JSON.parse(f.journal.get(HOME_INTERIOR_KEY)).pending,0);assert.equal(run(f).status,"complete");assert.equal(f.writes,P.edits.length);
});
test("unknown rollback cell is never overwritten",()=>{
 const f=fixture();preflight(f);tickHomeInterior(f.world,f.dim);f.m.set(key(P.edits[10].p),"minecraft:diamond_block");f.m.set(key(P.edits[3].p),"minecraft:gold_block");assert.equal(run(f).status,"review");assert.equal(f.m.get(key(P.edits[3].p)),"minecraft:gold_block");
});
test("inspection is physical, per-player, idempotent, and only available after completed install",()=>{
 const f=fixture(),a=P.rooms[0].objects[0],props=new Map();const messages=[];
 const player={dimension:f.dim,location:{x:a.p.x+.5,y:a.p.y,z:a.p.z+1.5},getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),sendMessage:m=>messages.push(m)};
 assert.equal(inspectHomeFurniture(f.world,player,a.p),false);
 beginHomeInterior(f.world,f.dim);assert.equal(run(f).status,"complete");
 // A strictly reached local observation (pretend a safe eye-level adjacent tile from the map).
 for(let z=a.p.z;z<=a.p.z+1;z++)f.m.set(key({x:a.p.x,y:72,z}),"minecraft:air");
 assert.ok(inspectHomeFurniture(f.world,player,a.p));assert.ok(inspectHomeFurniture(f.world,player,a.p));assert.equal(homeInteriorDiscoveries(player).seen,1);assert.equal(messages.length,2);
 const other={...player,getDynamicProperty:()=>undefined};assert.equal(homeInteriorDiscoveries(other).seen,0);
 player.location={x:100,y:71,z:100};assert.equal(inspectHomeFurniture(f.world,player,a.p),false);
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {HABITAT,habitatClear,habitatLine,createCreatureState,decideCreature,tickCreatures,registerCreatureHit} from "../behavior_pack/scripts/creature.js";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";

const ops=fs.readFileSync(new URL("../behavior_pack/functions/setup.mcfunction",import.meta.url),"utf8").split(/\r?\n/).filter(x=>x.startsWith("fill ")||x.startsWith("setblock ")).map(s=>{
 const [op,...a]=s.split(" "),p=a.slice(0,3).map(Number),q=op==="fill"?a.slice(3,6).map(Number):p;
 return {p,q,t:a[op==="fill"?6:3]};
});
function fixture(overrides=new Map()){
 return {id:"overworld",getBlock({x,y,z}){
 const override=overrides.get([x,y,z].join(","));if(override)return {typeId:override};
 for(let i=ops.length-1;i>=0;i--){const o=ops[i];if([x,y,z].every((v,j)=>v>=Math.min(o.p[j],o.q[j])&&v<=Math.max(o.p[j],o.q[j])))return {typeId:o.t};}
 return undefined;
 }};
}
const pos=LAYOUT.creatureSpawn;
test("whole real habitat supports wide entity, modified/unloaded floor stops movement",()=>{
 const d=fixture();
 for(let x=HABITAT.minX;x<=HABITAT.maxX;x++)for(let z=HABITAT.minZ;z<=HABITAT.maxZ;z++)assert.ok(habitatClear(d,{x,y:71,z}),x+","+z);
 assert.ok(habitatClear(d,pos));assert.ok(!habitatLine(d,pos,{x:30,y:71,z:-25}));
 const removed=fixture(new Map([["23,70,-24","minecraft:air"]]));
 assert.ok(!habitatClear(removed,pos));
});
test("patrol, observe, close warning, retreat recover, and no hidden player perception",()=>{
 const d=fixture(),s=createCreatureState(0);
 let q=decideCreature(s,d,pos,[],0,()=>0.5);assert.equal(q.mode,"patrol");assert.ok(q.goal);assert.ok(habitatLine(d,pos,q.goal));
 q=decideCreature(s,d,pos,[{id:"a",pos:{x:15.5,y:71,z:-24.5}}],4);assert.equal(q.mode,"observe");assert.ok(q.goal);assert.ok(q.goal.x<pos.x);
 q=decideCreature(s,d,pos,[{id:"a",pos:{x:21.5,y:71,z:-24.5}}],8);assert.equal(q.mode,"warn");assert.equal(q.alert,true);assert.ok(q.goal.x>pos.x);
 q=decideCreature(s,d,pos,[{id:"a",pos:{x:18.5,y:71,z:-24.5}}],12);assert.equal(q.mode,"retreat");
 q=decideCreature(s,fixture(new Map([["22,72,-22","lanternmap:stone"]])),pos,[{id:"a",pos:{x:22.5,y:71,z:-19.5}}],16);assert.equal(q.mode,"patrol");
});
test("multiple players cannot be approached into a danger radius; hit without nearby player still warns",()=>{
 const d=fixture(),s=createCreatureState(0);
 let q=decideCreature(s,d,pos,[{id:"a",pos:{x:18.5,y:71,z:-24.5}},{id:"b",pos:{x:25.5,y:71,z:-24.5}}],0);
 assert.equal(q.mode,"retreat");if(q.goal)assert.ok(Math.min(Math.hypot(q.goal.x-18.5,q.goal.z+24.5),Math.hypot(q.goal.x-25.5,q.goal.z+24.5))>3.5);
 s.attackAt=100;q=decideCreature(s,d,pos,[],104);assert.equal(q.mode,"warn");assert.equal(q.alert,true);
 q=decideCreature(s,d,pos,[],201);assert.equal(q.alert,false);
});
test("tick adapter emits movement, never teleports, only reacts to same dimension",()=>{
 const dim=fixture(),calls=[];
 const e={id:"one",typeId:"lanternmap:kokuashi",location:pos,getVelocity:()=>({x:0,y:0,z:0}),getProperty:()=>false,setProperty:(...v)=>calls.push(v),applyImpulse:v=>calls.push(v),setRotation:v=>calls.push(v)};
 dim.getEntities=()=>[e];
 tickCreatures(dim,[{id:"p",dimension:{id:"nether"},location:pos}],0);
 assert.ok(!calls.some(c=>Math.hypot(c.x||0,c.z||0)>.01));assert.ok(!calls.some(c=>Array.isArray(c)&&c[1]===true));
 tickCreatures(dim,[{id:"same",dimension:{id:"overworld"},location:{x:pos.x,y:71,z:pos.z+20}}],0);assert.ok(calls.some(c=>Math.hypot(c.x||0,c.z||0)>.01));
 registerCreatureHit(e,4);tickCreatures(dim,[],8);assert.ok(calls.some(c=>Array.isArray(c)&&c[1]===true));
});

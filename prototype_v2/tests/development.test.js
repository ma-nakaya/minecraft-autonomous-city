import test from "node:test";
import assert from "node:assert/strict";
import {newCity,validateCity,reserveInstall,beginCity,commitCity,changes,cityStatus,cellsFor,expectedBuild,cargoKind,ALL_SUPPORT,JOBS,DONE,stageLabel} from "../behavior_pack/scripts/development_rules.js";
const key=c=>[c.x,c.y,c.z].join(",");
function fixture(){const b=new Map([...ALL_SUPPORT,...cellsFor(-1)].map(c=>[key(c),c.type]));return {get:c=>b.get(key(c)),put:c=>b.set(key(c),c.type)}}
test("one finite lot survives all staged handoffs, never duplicates on replay",()=>{
 let s=newCity();const f=fixture(),apply=()=>{for(const c of changes(s.stage,s.pending.stage)){assert.equal(f.get(c),c.old);f.put(c)}assert.equal(cityStatus(s,f.get),"recoverable");s=commitCity(s);assert.ok(validateCity(s))};
 assert.equal(cityStatus(s,f.get),"not_installed");s=reserveInstall(s,1);apply();
 for(const [i,j] of JOBS.entries()){
  assert.equal(cityStatus(s,f.get),"ready");
  assert.equal(beginCity(s,"wrong",j.id,"bad",i+2),null);
  assert.equal(beginCity(s,j.resident,j.id,"install",i+2),null);
  const req=beginCity(s,j.resident,j.id,"job"+i,i+2);assert.ok(req);s=req;apply();
  assert.equal(beginCity(s,j.resident,j.id,"job"+i,i+2),null);
 }
 assert.equal(s.stage,DONE);assert.equal(cityStatus(s,f.get),"complete");assert.equal(stageLabel(s.stage),"休憩所完成");
});
test("unloaded/edited cells and incomplete transactions never report completion",()=>{
 const f=fixture(),s=reserveInstall(newCity(),1),delta=changes(-1,0);f.put(delta[0]);
 assert.equal(cityStatus(s,f.get),"pending");
 f.put({...delta[1],type:"minecraft:diamond_block"});assert.equal(cityStatus(s,f.get),"pending");
 assert.equal(cityStatus(newCity(),f.get),"blocked");
 const good=fixture();for(const c of delta)good.put(c);assert.equal(cityStatus(s,good.get),"recoverable");
 good.put({...ALL_SUPPORT[0],type:null});assert.equal(cityStatus(s,good.get),"pending");
});
test("reject forged history and wrong job when stage changes",()=>{
 const s=commitCity(reserveInstall(newCity(),1));assert.equal(beginCity(s,JOBS[1].resident,JOBS[1].id,"x",2),null);
 assert.equal(validateCity({...s,stage:7}),false);
 assert.equal(validateCity({...s,events:[{...s.events[0],resident:"oru"}]}),false);
});

test("alternative carrier can take a lot, but cannot transfer ownership without delivery",()=>{
 let s=commitCity(reserveInstall(newCity(),1));
 for(const [i,j] of JOBS.slice(0,3).entries())s=commitCity(beginCity(s,j.resident,j.id,"primary"+i,i+2));
 const collect=JOBS[3],deposit=JOBS[4];
 s=commitCity(beginCity(s,"nagi",collect.id,"alt-pickup",9));
 assert.equal(beginCity(s,"oru",deposit.id,"wrong-carrier",10),null);
 assert.ok(beginCity(s,"nagi",deposit.id,"alt-delivery",10));
});

test("cargo is visible only for the recorded carrier and construction prefix must match",()=>{
 let s=newCity();const f=fixture();s=reserveInstall(s,1);for(const c of changes(-1,0))f.put(c);s=commitCity(s);
 for(const [i,j] of JOBS.slice(0,7).entries()){
  s=beginCity(s,j.resident,j.id,"build"+i,i+2);for(const c of changes(s.stage,s.pending.stage))f.put(c);s=commitCity(s);
  const expected=s.stage===1?1:[4,6].includes(s.stage)?2:0;
  assert.equal(cargoKind(s,j.resident),expected);
  assert.equal(cargoKind(s,"yuno"),0);
 }
 const j=JOBS.at(-1);s=beginCity(s,j.resident,j.id,"finish",20);
 assert.equal(cityStatus(s,f.get),"building");
 const delta=changes(s.stage,DONE);
 assert.equal(delta.at(-1).type,"minecraft:air");
 for(const c of delta.slice(0,2))f.put(c);s.pending.progress=2;
 assert.equal(cityStatus(s,f.get),"building");
 assert.ok(expectedBuild(s).every(c=>f.get(c)===c.type));
 f.put({...delta[0],type:"minecraft:diamond_block"});
 assert.equal(cityStatus(s,f.get),"pending");
 f.put(delta[0]);for(const c of delta.slice(2))f.put(c);
 assert.equal(cityStatus(s,f.get),"recoverable");
 assert.equal(cargoKind(commitCity(s),"mitsu"),0);
});

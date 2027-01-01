import test from "node:test";
import assert from "node:assert/strict";
import {SKY_ZONES,SKY_CAP,activeAt,slotTag,inFlight,course,steer,chunkSamples,distance} from "../behavior_pack/scripts/scenic_rules.js";
test("two distinct scenic species and time windows, global cap four",()=>{
 assert.equal(SKY_CAP,4);const [w,e]=SKY_ZONES;assert.equal(activeAt(w,3000),true);assert.equal(activeAt(e,3000),false);assert.equal(activeAt(w,14000),false);assert.equal(activeAt(e,14000),true);assert.equal(activeAt(e,19000),false);
 assert.equal(new Set(SKY_ZONES.flatMap(z=>Array.from({length:z.count},(_,i)=>slotTag(z,i)))).size,4)
});
test("flight targets remain in declared envelope, continuous bounded velocity and distinct flock positions",()=>{
 for(const z of SKY_ZONES)for(let t=0;t<12000;t+=7){const p=Array.from({length:z.count},(_,i)=>course(z,i,t));for(const q of p){assert.ok(inFlight(z,q));const v=steer(z.center,q,z.speed);assert.ok(Math.hypot(v.x,v.y,v.z)<=z.speed+1e-8)}if(p.length>1)assert.ok(distance(p[0],p[1])>1)}
});
test("chunk coverage spans the whole flight envelope; no unbounded steering",()=>{
 for(const z of SKY_ZONES){const samples=chunkSamples(z);for(const x of [z.center.x-z.rx-5,z.center.x+z.rx+5])for(const q of [z.center.z-z.rz-5,z.center.z+z.rz+5])assert.ok(samples.some(p=>Math.floor(p.x/16)===Math.floor(x/16)&&Math.floor(p.z/16)===Math.floor(q/16)))}
 assert.deepEqual(steer({x:0,y:1,z:0},{x:0,y:1,z:0},.2),{x:0,y:0,z:0})
});

import {flightProbe,clearFlight} from '../behavior_pack/scripts/scenic_rules.js';
test('scene sweeps share exactly the same block reads within one slice, never across slices',()=>{
 const z=SKY_ZONES[0],p={...z.center,x:z.center.x+.1,y:z.center.y+.15,z:z.center.z+.1};
 const q={...p,x:p.x+.5},mid={...p,x:(p.x+q.x)/2},points=[p,mid,q];let solid=null;
 const metrics={probeRequests:0,probeReads:0},seen=new Map(),read=c=>{const k=[c.x,c.y,c.z].join(',');seen.set(k,(seen.get(k)??0)+1);return k===solid?'minecraft:stone':'minecraft:air'};
 let probe=flightProbe(read,metrics);
 assert.ok(points.every(v=>clearFlight(v,z,probe)));assert.equal(metrics.probeRequests,81);assert.ok(metrics.probeReads<40);assert.equal(Math.max(...seen.values()),1);
 solid=[Math.floor(p.x),Math.floor(p.y+.0001),Math.floor(p.z)].join(',');probe=flightProbe(read,metrics);assert.equal(clearFlight(p,z,probe),false);
 assert.equal(clearFlight(p,z,flightProbe(()=>null)),false);
});
test('cached and uncached flight decisions match for different solid and unloaded cells',()=>{
 for(const z of SKY_ZONES)for(let n=0;n<50;n++){
  const p=course(z,n%z.count,n*91);
  const read=c=>{const h=Math.abs(c.x*13+c.y*17+c.z*23+n*31);return h%19===0?null:h%11===0?'minecraft:stone':'minecraft:air'};
  const direct=c=>read({x:Math.floor(c.x),y:Math.floor(c.y+.0001),z:Math.floor(c.z)});
  const probe=flightProbe(read);
  assert.equal(clearFlight(p,z,probe),clearFlight(p,z,direct))
 }
});

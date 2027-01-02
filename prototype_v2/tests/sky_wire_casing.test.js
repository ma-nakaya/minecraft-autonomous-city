import test from 'node:test';
import assert from 'node:assert/strict';
import {SKY_WIRE_CASING as P} from '../behavior_pack/scripts/sky_wire_casing_plan.js';
import {BASIN_ANNEX_PLAN as A} from '../behavior_pack/scripts/basin_annex_plan.js';
import {VALLEY_WIND as W} from '../behavior_pack/scripts/valley_wind_plan.js';
const key=q=>q.slice(0,3).join(',');
test('measured casing edits do not replace old device or walking cells',()=>{
 assert.equal(P.edits.length,14);
 const old=new Set([...A.edits,...A.guards,...W.edits,...W.guards,...W.walk].map(key));
 assert.equal(new Set(P.edits.map(key)).size,14);
 assert.ok(P.edits.every(q=>q[3]==='minecraft:air'&&!old.has(key(q))));
 const c=new Set(P.edits.map(key));
 for(const q of [...A.wireA,...A.wireB]){
  assert.ok(c.has(key([q[0],q[1]+1,q[2]])));
  assert.ok(c.has(key([q[0],q[1],q[2]+(q[2]===-21?1:-1)])));
 }
 for(const q of W.sources)for(const d of [[-1,0,0],[0,0,-1],[0,0,1]])assert.ok(c.has(key(q.map((v,i)=>v+d[i]))));
});

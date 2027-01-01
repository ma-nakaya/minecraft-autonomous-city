import test from 'node:test';
import assert from 'node:assert/strict';
import {VILLAGE_ZONE as Z,villageState,actorRecord,villageTask,villageRouteTarget,villageWorkTarget,APPROACH,villageOps as op} from '../behavior_pack/scripts/village_rules.js';
const advance=(s,operation,id,tick)=>op.commit(op.reserve(s,operation,id,operation+'-'+(s.seq+1),tick));
test('distinct local crop has finite grain and the actual cook role',()=>{
 let s=villageState(undefined);s=advance(s,'install','system',1);assert.equal(s.stock.crop,1);
 assert.equal(villageTask('toma',s,2,false),'harvest');s=advance(s,'harvest','toma',2);assert.equal(s.stock.carried,2);assert.equal(s.stock.crop,0);
 assert.equal(villageTask('toma',s,2,true),'deliver');s=advance(s,'deliver','toma',3);assert.equal(s.stock.grain,2);
 assert.equal(op.allowed(s,'cook','toma',4),false);assert.equal(villageTask('runa',s,4,false),'cook');s=advance(s,'cook','runa',4);assert.equal(s.stock.meals,2);assert.equal(s.stock.grain,1);
 assert.equal(villageTask('runa',s,4,true),'rest');assert.equal(op.allowed(s,'regrow','system',5),false);
});
test('separate physical stock, corruption and reserved outcomes',()=>{
 let s=villageState(undefined),before=op.physical(s.stock);assert.equal(op.compare(s,p=>before.find(v=>v.pos===p).type),'ready');
 let q=op.reserve(s,'install','system','i',1),after=op.physical(q.pending.next);
 assert.equal(op.compare(q,p=>after.find(v=>v.pos===p).type),'committable');assert.equal(op.compare(q,p=>null),'unloaded');
 assert.equal(villageState('{broken'),null);assert.equal(actorRecord('{broken'),null);assert.equal(actorRecord(undefined).phase,'ready');
 assert.equal(actorRecord(JSON.stringify({v:1,gen:2,phase:'alive',due:8})),null);
 assert.equal(actorRecord(JSON.stringify({v:1,gen:2,phase:'pending',due:0})).phase,'pending');
});

test('door direction does not oscillate across its threshold; workshop corner bypass',()=>{
 const inside={x:278.5,y:-54,z:-73.5},outside={x:300.5,y:-54,z:-69.5};
 for(const x of [282.9,282.0,281.9,281.5,281.0,280.1,280.0])assert.equal(villageRouteTarget({x,y:-54,z:-75.5},inside),APPROACH.innIn);
 for(const x of [279.9,279.5,279.0,278.5])assert.equal(villageRouteTarget({x,y:-54,z:-75.5},outside),APPROACH.innOut);
 assert.equal(villageRouteTarget({x:279.9,y:-54,z:-75.5},inside),inside);
 assert.equal(villageRouteTarget({x:280.1,y:-54,z:-75.5},outside),outside);
 assert.deepEqual(villageWorkTarget('deliver',{x:301.76,y:-54,z:-62.48},inside),{x:298.5,y:-54,z:-61.5});
 assert.equal(villageWorkTarget('deliver',{x:298.8,y:-54,z:-62.5},inside),inside);
});

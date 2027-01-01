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
 assert.equal(villageRouteTarget({x:280.1,y:-54,z:-75.5},outside),APPROACH.innOut);assert.equal(villageRouteTarget({x:282.2,y:-54,z:-75.5},outside),outside);
 assert.deepEqual(villageWorkTarget('deliver',{x:301.76,y:-54,z:-62.48},inside),{x:298.5,y:-54,z:-61.5});
 assert.equal(villageWorkTarget('deliver',{x:298.8,y:-54,z:-62.5},inside),inside);assert.equal(villageWorkTarget('woodPick',{x:283,y:-54,z:-75.5},Z.woodPick),APPROACH.barnOut);assert.equal(villageWorkTarget('woodPick',{x:300.4,y:-54,z:-69.5},Z.woodPick),APPROACH.barnIn);assert.equal(villageWorkTarget('woodPick',{x:303.2,y:-54,z:-69.5},Z.woodPick),Z.woodPick);
});

test('village exchanges finite wood, real separate pick, process and deliver, never teleport parts to stock',()=>{
 let s=villageState(undefined);s=advance(s,'install','system',1);s.stock={...s.stock,wood:2,meals:1};
 assert.equal(villageTask('toma',s,2,false),'woodPick');assert.equal(op.allowed(s,'woodPick','runa',2),false);
 s=advance(s,'woodPick','toma',2);assert.equal(s.stock.wood,1);assert.equal(s.stock.woodCarry,1);assert.equal(villageTask('toma',s,3,true),'woodProcess');
 s=advance(s,'woodProcess','toma',3);assert.equal(s.stock.woodCarry,0);assert.equal(s.stock.partsCarry,1);assert.equal(s.stock.parts,0);
 assert.equal(villageTask('toma',s,4,true),'partsDeliver');assert.equal(op.allowed(s,'harvest','toma',4),false);assert.equal(op.allowed(s,'partsDeliver','runa',4),false);
 s=advance(s,'partsDeliver','toma',4);assert.equal(s.stock.partsCarry,0);assert.equal(s.stock.parts,1);assert.equal(s.stock.wood+s.stock.parts,2);
 assert.equal(villageState(JSON.stringify(s)).stock.parts,1);assert.equal(villageState(JSON.stringify({...s,stock:{...s.stock,partsCarry:1,woodCarry:1}})),null)
});

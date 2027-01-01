import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMP_PLAN as C} from '../behavior_pack/scripts/camp_plan.js';
import {LIFE_PLAN as L} from '../behavior_pack/scripts/northwood_life_plan.js';
import {GROUND_NORTHWOOD as G} from '../behavior_pack/scripts/ground_northwood_plan.js';
import {advanceDisplay,validFrame} from '../behavior_pack/scripts/battle_display_rules.js';
test('camp and screens protect existing habitat, plants and main paths',()=>{
 const keys=[...C.edits,...C.guards].map(q=>q.slice(0,3).join(','));assert.equal(new Set(keys).size,keys.length);
 const habitat=new Set(Object.values(L.areas).flatMap(a=>a.cells.map(([x,y,z])=>x+','+z))),plants=new Set([...G.flowers,...G.reeds].map(q=>q.join(',')));
 for(const [x,y,z] of C.edits){assert(!habitat.has(x+','+z));assert(!plants.has(x+','+z))}
 const path=G.paths.flat();for(const [x,y,z] of C.area.cells){assert(Math.min(...path.map(q=>Math.hypot(q[0]-x,q[1]-z)))>=7)}
 assert.equal(C.slots.length,2);assert(C.edits.some(q=>q[4]==='minecraft:campfire'&&q[5].extinguished===false));
 assert(C.approach.length>=8);
});
test('camp battle title starts with actual group only and persists with one until retreat',()=>{
 const a={id:'a',hp:14,max:14},b={id:'b',hp:8,max:14};const frame={kind:'camp',key:'camp:northwood_camp_01',enemies:[a,b],warning:''};
 assert(validFrame(frame));let f=advanceDisplay(null,[{...frame,enemies:[a]}]);assert.equal(f.state,null);
 f=advanceDisplay(null,[frame]);assert(f.start);assert.equal(f.title.title,'旧街道のヨルガラ');
 const g=advanceDisplay(f.state,[{...frame,enemies:[a]}]);assert(!g.start&&g.state.kind==='camp');
 assert(advanceDisplay(g.state,[]).clear);
});

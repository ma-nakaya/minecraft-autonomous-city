import test from 'node:test';import assert from 'node:assert/strict';
import {shrineCenter,shrineFront,shrineReentry,SEAL_CELLS,SEAL_TYPE,sealOccupied,reconcileSeal,activeShrineFight} from '../behavior_pack/scripts/shrine_battle_gate.js';
test('central trigger is inside arena, outside front and guardian spawn',()=>{
 assert(shrineCenter({x:15.5,y:57,z:23.5}));assert(!shrineCenter({x:15.5,y:57,z:26.5}));assert(!shrineCenter({x:15.5,y:57,z:16.5}));assert(!shrineCenter({x:15.5,y:71,z:23.5}));
 assert(shrineFront({x:15.5,y:57,z:15.5}));assert(shrineReentry({x:15.5,y:57,z:17.5}));assert(!shrineReentry({x:7.5,y:57,z:17.5}));
 assert(activeShrineFight({arena:'shrine',phase:'active'},{}));assert(!activeShrineFight({arena:'shrine',phase:'pending'},{}));assert(!activeShrineFight({arena:'shrine',phase:'active'},null));
});
const key=p=>[p.x,p.y,p.z].join(',');
function mock(){
 const data=new Map(SEAL_CELLS.map(p=>[key(p),'minecraft:air']));
 const dim={getBlock(p){const k=key(p);if(!data.has(k))return null;return {get typeId(){return data.get(k)},setType:t=>data.set(k,t)}}};
 return {dim,data};
}
test('exact aperture seals 28 blocks and reopens only its own blocks after interrupted seal',()=>{
 assert.equal(SEAL_CELLS.length,28);
 const {dim,data}=mock();assert.equal(reconcileSeal(dim,true,[]),'sealed');assert([...data.values()].every(v=>v===SEAL_TYPE));
 data.set(key(SEAL_CELLS[0]),'lanternmap:stone');
 assert.equal(reconcileSeal(dim,true,[]),'conflict');assert.equal(reconcileSeal(dim,false,[]),'open');
 assert.equal(data.get(key(SEAL_CELLS[0])),'lanternmap:stone');assert([...data.values()].slice(1).every(v=>v==='minecraft:air'));
});
test('occupied and unloaded aperture fail closed with no mutation',()=>{
 const {dim,data}=mock();assert(sealOccupied([{location:{x:15.5,y:57,z:18.5}}]));assert(!sealOccupied([{location:{x:15.5,y:57,z:23.5}}]));
 assert.equal(reconcileSeal(dim,true,[{location:{x:15.5,y:57,z:18.5}}]),'occupied');assert([...data.values()].every(v=>v==='minecraft:air'));
 data.delete(key(SEAL_CELLS[0]));assert.equal(reconcileSeal(dim,true,[]),'unloaded');assert([...data.values()].every(v=>v==='minecraft:air'));
});


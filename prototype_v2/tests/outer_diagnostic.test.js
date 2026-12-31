import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOuterTick,home} from '../behavior_pack/scripts/outer.js';
test('unloaded block read produces a diagnostic, not a spawn',()=>{
 let spawns=0; const messages=[];
 const w={getDynamicProperty:()=>false};
 const d={getEntities:()=>[],getBlock(){throw Error('unloaded')},spawnEntity(){spawns++}};
 makeOuterTick()(w,d,1,m=>messages.push(m));
 assert.equal(spawns,0);assert.match(messages[0],/terrain-not-ready.*unloaded/);
});
test('spawn displacement does not destructively remove the entity',()=>{
 let removed=0, placed=false, entity;
 const w={getDynamicProperty:()=>placed,setDynamicProperty:()=>placed=true,getAllPlayers:()=>[]};
 const d={getEntities:()=>entity?[entity]:[],getBlock(p){return {typeId:p.y===61?'lanternmap:ground':'minecraft:air'}},spawnEntity(){return entity={location:{...home,x:home.x+1},remove(){removed++},teleport(p){this.location=p},setProperty(){}}}};
 const tick=makeOuterTick();
 tick(w,d,1);tick(w,d,5);assert.equal(removed,0);assert.deepEqual(entity.location,home);
});

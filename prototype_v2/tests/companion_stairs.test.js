import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stairSweep,stairMotionSpeed} from '../behavior_pack/scripts/companion_stairs.js';
const floor=new Set(['stone']),air=new Set(['air']);
const a={x:.5,y:2,z:.5},b={x:1.5,y:1,z:.5};
const t=q=>q.y<(q.x===0?2:1)?'stone':'air';
test('actual one-block stair supports both directions',()=>{assert(stairSweep(t,a,b,.32,2,floor,air));assert(stairSweep(t,b,a,.32,2,floor,air))});
test('gap, wall, unloaded cell and diagonal disallow stair',()=>{assert(!stairSweep(q=>q.x===1&&q.y===0?'air':t(q),a,b,.32,2,floor,air));assert(!stairSweep(q=>q.x===1&&q.y===3?'stone':t(q),a,b,.32,2,floor,air));assert(!stairSweep(q=>q.x===1?null:t(q),a,b,.32,2,floor,air));assert(!stairSweep(t,a,{...b,z:1.5},.32,2,floor,air))});

test('stair sweep reads each actual cell once in this pass but never caches across calls',()=>{let reads=new Map();const read=q=>{const k=JSON.stringify(q);reads.set(k,(reads.get(k)??0)+1);return t(q)};assert(stairSweep(read,a,b,.32,2,floor,air));assert([...reads.values()].every(n=>n===1));assert.equal(reads.size,8);assert(!stairSweep(q=>q.x===1&&q.y===0?'air':read(q),a,b,.32,2,floor,air))});
test('verified downward catch-up has a bounded faster pulse, with normal speed unchanged',()=>{assert.equal(stairMotionSpeed(1),.14);assert.equal(stairMotionSpeed(1,true),.20);assert.equal(stairMotionSpeed(.05,true),0);assert.equal(stairMotionSpeed(.1),.035);assert.equal(stairMotionSpeed(.1,true),.045)});

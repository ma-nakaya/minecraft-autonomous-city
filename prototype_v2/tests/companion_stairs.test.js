import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stairSweep} from '../behavior_pack/scripts/companion_stairs.js';
const floor=new Set(['stone']),air=new Set(['air']);
const a={x:.5,y:2,z:.5},b={x:1.5,y:1,z:.5};
const t=q=>q.y<(q.x===0?2:1)?'stone':'air';
test('actual one-block stair supports both directions',()=>{assert(stairSweep(t,a,b,.32,2,floor,air));assert(stairSweep(t,b,a,.32,2,floor,air))});
test('gap, wall, unloaded cell and diagonal disallow stair',()=>{assert(!stairSweep(q=>q.x===1&&q.y===0?'air':t(q),a,b,.32,2,floor,air));assert(!stairSweep(q=>q.x===1&&q.y===3?'stone':t(q),a,b,.32,2,floor,air));assert(!stairSweep(q=>q.x===1?null:t(q),a,b,.32,2,floor,air));assert(!stairSweep(t,a,{...b,z:1.5},.32,2,floor,air))});

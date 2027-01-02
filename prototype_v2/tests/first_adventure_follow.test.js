import test from 'node:test';
import assert from 'node:assert/strict';
import {walkedTrail} from '../behavior_pack/scripts/outpost_navigation.js';
import {towaFollowArea} from '../behavior_pack/scripts/towa_combat_rules.js';
import {companionEgressTarget} from '../behavior_pack/scripts/companion_stairs.js';
import {tutorialSpawnCell,tutorialSummonReach} from '../behavior_pack/scripts/tutorial_rules.js';
test('local breadcrumbs preserve previously walked corner/stair, reject outside and unknown cells',()=>{
 const a={x:.5,y:71,z:13.5},b={x:-5.5,y:70,z:22.5},c={x:-6.5,y:69,z:22.5},companion={x:2.5,y:71,z:13.5};
 const visible=(x,y)=>y===a,clear=q=>q.x!==-99;
 let l=walkedTrail([a,b],c,companion,clear,visible,towaFollowArea,64);
 assert.deepEqual(l.points,[b,c]); assert.deepEqual(l.target,b);
 assert.deepEqual(walkedTrail(l.points,{x:900,y:-55,z:100},companion,clear,visible,towaFollowArea,64),{points:[],target:null});
 l=walkedTrail([b],c,companion,q=>q!==b,()=>false,towaFollowArea,64);assert.equal(l.target,null);
});
test('tutorial chooses a verified clear alternate rather than spawn over a player',()=>{
 const a={x:-22.5,y:66,z:16.5},b={x:-22.5,y:66,z:13.5},c={x:-19.5,y:66,z:14.5};
 assert.equal(tutorialSpawnCell([a,b,c],[a],()=>true,()=>false),b);
 assert.equal(tutorialSpawnCell([a,b,c],[a],q=>q!==b,q=>q===c),null);
});

test('town trail records every actually walked stair and does not skip a ledge at 2m',()=>{
 const a={x:-1.5,y:71,z:22.5},b={x:-2.5,y:71,z:22.5},c={x:-3.5,y:71,z:22.5},d={x:-4.5,y:70,z:22.5};
 const local=(points,owner)=>walkedTrail(points,owner,a,()=>true,()=>true,towaFollowArea,96,.85,.65);
 // Owner has advanced enough that the normal two-block follow stop no longer applies.
 const x=local([a,b,c],d);assert.deepEqual(x.points,[b,c,d]);assert.deepEqual(x.target,b);
});

test('fractional wall corner recovery moves only out of already overlapping cell',()=>{
 const p={x:11.31,y:71,z:6.695},r=.34,h=1,F=new Set(['ground']),A=new Set(['air']);
 const t=q=>q.y===70?'ground':q.x===10&&q.z===7?'wall':'air';
 assert.deepEqual(companionEgressTarget(t,p,r,h,F,A),{x:11.5,y:71,z:6.5});
 assert.equal(companionEgressTarget(q=>q.y===70?undefined:t(q),p,r,h,F,A),null);
 assert.equal(companionEgressTarget(t,{...p,y:71.8},r,h,F,A),null);
});

test('actual visible attack from entry can award summon participation but not through wall or beyond reach',()=>{
 const arena=[-23,-19,13,17],source={x:-17.79,y:66,z:15.49},victim={x:-19.62,y:66,z:14.97};
 assert.equal(tutorialSummonReach(source,victim,arena,()=>true),true);
 assert.equal(tutorialSummonReach(source,victim,arena,()=>false),false);
 assert.equal(tutorialSummonReach({...source,x:-15},victim,arena,()=>true),false);
 assert.equal(tutorialSummonReach(source,{...victim,x:-18},arena,()=>true),false);
});

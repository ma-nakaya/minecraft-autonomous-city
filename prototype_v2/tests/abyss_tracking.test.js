import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseTarget,pursuitYaw,headingAlignment,detourGoals} from '../behavior_pack/scripts/ocean_rules.js';
test('temporarily occluded retained player stays selected in water, dry player never retained',()=>{
 const pos={x:0,y:-35,z:0},a={id:'a',eligible:true,sensed:false,retainable:true,pos:{x:10,y:-35,z:0}},b={id:'b',eligible:true,sensed:true,pos:{x:3,y:-35,z:0}};
 assert.equal(chooseTarget(pos,[a,b],'a').id,'a');assert.equal(chooseTarget(pos,[{...a,eligible:false},b],'a').id,'b');assert.equal(chooseTarget(pos,[{...a,retainable:false},b],'a').id,'b');
});
test('heading agrees with actual direction and detours bounded vertical/lateral',()=>{
 const a={x:0,y:-35,z:0};
 for(const b of [{x:8,y:-35,z:0},{x:-8,y:-35,z:0},{x:0,y:-35,z:8},{x:0,y:-35,z:-8}])assert.ok(headingAlignment(pursuitYaw(a,b),b.x,b.z)>.9999);
 const r=detourGoals(a,{x:10,y:-33,z:10});assert.equal(r.length,6);assert.ok(r.some(v=>v.y>a.y)&&r.some(v=>v.y<a.y));assert.ok(r.every(v=>Math.hypot(v.x,v.y-a.y,v.z)<=2.5));
});


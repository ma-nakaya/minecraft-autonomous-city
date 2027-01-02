import test from 'node:test';
import assert from 'node:assert/strict';
import {windStep,windFinished,windReceipt,shutterClosed} from '../behavior_pack/scripts/valley_wind_rules.js';
const p=z=>({x:40.5,y:51,z});
function walk(seq){let a=null;for(let i=0;i<seq.length;i++)a=windStep(a,p(seq[i]),i*2,[true,true]);return a}
test('continuous passage through two actually open gates is required',()=>{const s=walk(Array.from({length:16},(_,i)=>7.75+i*.46));assert.equal(s.stage,2);assert.ok(windFinished(s,p(14.65)));assert.equal(windStep(null,p(14.8),2,[true,true]),null)});
test('closed gate, teleport or missing samples invalidates the attempt',()=>{let s=walk([7.75,8.4,9.1,9.8,10.3]);assert.equal(windStep(s,p(10.7),10,[false,true]),null);assert.equal(windStep(s,p(14.6),10,[true,true]),null);assert.equal(windStep(s,p(10.7),20,[true,true]),null)});
test('timing is staggered, proof expiration and personal record cannot substitute another user',()=>{assert.notEqual(shutterClosed(0,0),shutterClosed(0,1));let s=walk([7.75,8.45,9.15,9.85,10.55]);assert.equal(s.stage,1);for(let t=10;t<190;t+=2)s=windStep(s,p(11),t,[true,true]);assert.equal(s,null);assert.equal(windReceipt('{"v":1,"who":"a","phase":"done"}','b'),null);assert.equal(windReceipt('{"v":1,"who":"a","phase":"pending","slot":36}','a'),null)});

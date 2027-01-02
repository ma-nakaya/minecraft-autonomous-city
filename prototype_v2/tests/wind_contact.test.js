import test from 'node:test';import assert from 'node:assert/strict';
import {windContact,windResetPad,windGateProof,shutterClosed} from '../behavior_pack/scripts/valley_wind_rules.js';
test('actual hitbox overlap, not nearby standing player',()=>{
 const h=[40,51,10];assert.equal(windContact({x:40.5,y:51,z:10.5},h),true);
 assert.equal(windContact({x:40.5,y:51,z:9.8},h),true);
 assert.equal(windContact({x:40.5,y:51,z:9.5},h),false);
 assert.equal(windContact({x:40.5,y:53,z:10.5},h),false);
});
test('safe pad selection and native-only scheduled proof',()=>{
 const p=windResetPad(()=>true,q=>q.z===7.35);assert.equal(p.z,8.4);
 assert.equal(windResetPad(()=>false,()=>false),null);
 for(let t=0;t<80;t++)for(let i=0;i<2;i++){assert.equal(windGateProof(true,t,i),!shutterClosed(t,i));assert.equal(windGateProof(false,t,i),false)}
});

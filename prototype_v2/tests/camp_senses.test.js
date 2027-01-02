import test from 'node:test';import assert from 'node:assert/strict';
import {campVisualRange,campMovementNoise,campHearNoise} from '../behavior_pack/scripts/camp_senses.js';
const a={id:'A',pos:{x:0,y:-53,z:0},tick:10,grounded:true};
test('crouch reduces new visual range; active companion does not inherit player stealth',()=>{assert.equal(campVisualRange('player',true),7);assert.equal(campVisualRange('player',false),16);assert.equal(campVisualRange('summon',true),16)});
test('actual horizontal motion generates bounded noise; idle, teleport, airborne are silent',()=>{
 assert.equal(campMovementNoise(a,{...a,sprinting:true},14),null);
 assert.equal(campMovementNoise(a,{...a,pos:{...a.pos,x:20}},14),null);
 assert.equal(campMovementNoise(a,{...a,pos:{...a.pos,x:.4},grounded:false},14),null);
 assert.equal(campMovementNoise(a,{...a,pos:{...a.pos,x:.4}},14).radius,4);
 assert.equal(campMovementNoise(a,{...a,pos:{...a.pos,x:.5},sprinting:true},14).radius,9);
 assert.equal(campMovementNoise(a,{...a,pos:{...a.pos,x:.16},sneaking:true},14).radius,1.4);
});
test('heard event is a location to investigate, does not contain target lock and attenuates through cover',()=>{
 const event=campMovementNoise(a,{...a,pos:{...a.pos,x:.5},sprinting:true},14),from={x:7,y:-53,z:0};
 const hear=campHearNoise(from,[event],15);assert.deepEqual(hear,{id:event.id,at:event.at,until:95});
 assert.equal(campHearNoise(from,[event],15,()=>true),null);assert.equal(campHearNoise(from,[event],38),null);assert.equal(hear.target,undefined);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {arrivedHoldWaypoint} from '../behavior_pack/scripts/companion_hold_rules.js';
test('do not skip a corner while the companion is still against the neighboring wall',()=>{
 const corner={x:266.5,y:-54,z:-315.5};
 assert.equal(arrivedHoldWaypoint({x:266.5,y:-54,z:-315.76257},corner),false);
 assert.equal(arrivedHoldWaypoint({x:266.5,y:-54,z:-315.59},corner),true);
 assert.equal(arrivedHoldWaypoint({x:266.5,y:-53,z:-315.5},corner),false);
});

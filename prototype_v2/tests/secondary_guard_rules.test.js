import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUTE_WIRE_CAPS as P} from '../behavior_pack/scripts/route_wire_caps_plan.js';
import {secondaryGuard} from '../behavior_pack/scripts/secondary_guard_rules.js';
const good=JSON.stringify({v:1,digest:P.digest,phase:'complete',cursor:P.edits.length});
test('only exact completed secondary construction permits old archive air guard replacement',()=>{
 const q=[270,-53,-319,'minecraft:air'];
 assert.equal(secondaryGuard(P,undefined,'northwood_archive_plan',q,'minecraft:air'),true);
 assert.equal(secondaryGuard(P,undefined,'northwood_archive_plan',q,'lanternmap:source_case'),false);
 assert.equal(secondaryGuard(P,good,'northwood_archive_plan',q,'lanternmap:source_case'),true);
 assert.equal(secondaryGuard(P,good,'northwood_archive_plan',q,'minecraft:air'),false);
 assert.equal(secondaryGuard(P,good,'northwood_archive_plan',q,'minecraft:stone'),false);
 assert.equal(secondaryGuard(P,'bad','northwood_archive_plan',q,'lanternmap:source_case'),false);
 assert.equal(secondaryGuard(P,good,'other_plan',q,'lanternmap:source_case'),false);
});

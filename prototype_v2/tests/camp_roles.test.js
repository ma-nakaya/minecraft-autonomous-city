import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {campRole,campRoleCode,campRangedEligible,campPebbleBlocked,CAMP_THROW,CAMP_STRIKE,initialStrike,strike} from '../behavior_pack/scripts/northwood_life_rules.js';
import {CAMP_PLAN} from '../behavior_pack/scripts/camp_plan.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('camp roles deterministic by existing slot, different attacks and bounded cadence',()=>{
 const [a,b]=CAMP_PLAN.slots;assert.equal(campRole(a),'club');assert.equal(campRole(b),'thrower');assert.equal(campRoleCode(a),0);assert.equal(campRoleCode(b),1);
 assert(!campRangedEligible('club',5));assert(!campRangedEligible('thrower',1));assert(campRangedEligible('thrower',5));assert(!campRangedEligible('thrower',7));
 assert(CAMP_THROW.tellTicks>CAMP_STRIKE.tellTicks&&CAMP_THROW.cooldownTicks>CAMP_STRIKE.cooldownTicks);
 const t=strike(initialStrike(),20,'target',5,true,true,CAMP_THROW);assert.equal(t.kind,'tell');assert.equal(strike(t.m,35,'other',5,true,true,CAMP_THROW).kind,'miss');assert.equal(strike(t.m,35,'target',5,false,true,CAMP_THROW).kind,'miss');assert.equal(strike(t.m,35,'target',5,true,false,CAMP_THROW).kind,'miss');assert.equal(strike(t.m,35,'target',5,true,true,CAMP_THROW).kind,'hit');
});
test('guard keeps original identity and health, visual equipment and projectile stay bounded',()=>{
 const v=read('behavior_pack/entities/camp_watcher.json')['minecraft:entity'];assert.equal(v.components['minecraft:health'].max,14);assert.equal(v.description.properties['lanternmap:camp_role'].client_sync,true);
 const peb=read('behavior_pack/entities/camp_pebble.json')['minecraft:entity'];assert.equal(peb.components['minecraft:projectile'].on_hit.impact_damage.damage,0);assert.equal(peb.components['minecraft:timer'].time,2);assert(!peb.components['minecraft:projectile'].multiple_targets);assert(peb.component_groups.expire['minecraft:instant_despawn']);
 const art=read('resource_pack/models/entity/camp_watcher.geo.json')['minecraft:geometry'][0].bones.map(x=>x.name);assert(art.includes('club')&&art.includes('seed_pouch'));
});

test('pebble actual voxel path rejects solid or unloaded cells without changing the block',()=>{
 const a={x:.65,y:0,z:.3},v={x:.44,y:0,z:0};
 assert(!campPebbleBlocked(a,v,()=> 'minecraft:air'));
 assert(campPebbleBlocked(a,v,q=>Math.floor(q.x)===1?'lanternmap:stone':'minecraft:air'));
 assert(campPebbleBlocked(a,v,q=>Math.floor(q.x)===1?undefined:'minecraft:air'));
});

import test from 'node:test';import assert from 'node:assert/strict';
import {CAMP_VISION,campWorldTarget,campSightCone,campFieldApproach,campAlarmLock} from '../behavior_pack/scripts/northwood_life_rules.js';
import {selectCombatant} from '../behavior_pack/scripts/combat_targets.js';
const a={x:238.5,y:-53,z:-279.5},road={x:245.5,y:-53,z:-279.5},behind={x:231.5,y:-53,z:-279.5};
test('physical field targets and forward cone do not refer to camp bounds',()=>{
 assert(campWorldTarget(road));assert(!campWorldTarget({...road,y:71}));assert(campSightCone(a,road,-90));assert(!campSightCone(a,behind,-90));assert(!campSightCone(a,road,90));
 assert(campFieldApproach(a,road).length>0);assert(campFieldApproach(a,road).every(q=>Number.isFinite(q.x)&&q.y< -12));
});
test('visible target retained outside home; wall leaves last observed position and expires',()=>{
 const p={id:'A',pos:road};let vision=true;
 const opts={...CAMP_VISION,sight:t=>vision&&campSightCone(a,t.pos,-90)};
 const first=selectCombatant([p],a,null,100,opts);assert.equal(first.target.id,'A');
 const far={...p,pos:{...road,x:258}};const next=selectCombatant([far],a,first.lock,120,opts);assert.equal(next.target.id,'A');
 vision=false;const hidden={...far,pos:{...road,x:259}};const lost=selectCombatant([hidden],a,next.lock,121,opts);assert.equal(lost.target,null);assert.deepEqual(lost.goal,far.pos);
 assert.equal(selectCombatant([hidden],a,next.lock,241,opts).lock,null);
 assert.equal(selectCombatant([p],a,null,100,opts).target,null);
});
test('peer signal only shares actual last observed location, bounded by time, actor, range',()=>{
 const alarm={source:'club',origin:a,id:'A',last:road,until:200},targets=[{id:'A',pos:{...road,x:248}}];
 const v=campAlarmLock({recipient:'thrower',from:a,alarm,now:150,targets});assert.deepEqual(v,{id:'A',last:road,until:200});
 assert.equal(campAlarmLock({recipient:'thrower',from:a,alarm,now:150,targets,seenUntil:200}),null);
 assert.equal(campAlarmLock({recipient:'club',from:a,alarm,now:150,targets}),null);
 assert.equal(campAlarmLock({recipient:'thrower',from:a,alarm,now:200,targets}),null);
 assert.equal(campAlarmLock({recipient:'thrower',from:{...a,x:260},alarm,now:150,targets}),null);
 assert.equal(campAlarmLock({recipient:'thrower',from:a,alarm,now:150,targets:[{id:'B',pos:road}]}),null);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WATERWORKS_TRACK as p} from '../behavior_pack/scripts/waterworks_track_plan.js';
import {allowedBefore,startExact} from '../behavior_pack/scripts/exact_site_rules.js';
import {goalText} from '../behavior_pack/scripts/journey_rules.js';
const key=r=>r.slice(0,3).join(',');
test('weathered exterior track links west entrance to existing meadow road without opening puzzle walls',()=>{
 assert.equal(p.edits.length,63);assert.equal(p.guards.length,141);assert.equal(p.route.length,53);
 const rows=new Map(p.edits.map(r=>[key(r),r]));const guards=new Map(p.guards.map(r=>[key(r),r]));assert.equal(rows.size,p.edits.length);assert.equal(guards.size,p.guards.length);
 assert.ok(p.edits.every(r=>['lanternmap:ground','lanternmap:moss'].includes(r[3])&&r[4]==='lanternmap:path'&&(r[0]===168||r[2]>=-169||r[0]>=198)));assert.ok([...rows.keys()].every(k=>!guards.has(k)));
 assert.deepEqual(p.route[0],[168,-51,-176]);assert.deepEqual(p.route.at(-1),[206,-59,-176]);
 for(let i=0;i<p.route.length;i++){const [x,y,z]=p.route[i],floor=rows.get([x,y-1,z].join(','))?.[4]??guards.get([x,y-1,z].join(','))?.[3];assert.equal(floor,'lanternmap:path');assert.equal(guards.get([x,y,z].join(','))[3],'minecraft:air');assert.equal(guards.get([x,y+1,z].join(','))[3],'minecraft:air');if(i){const q=p.route[i-1];assert.equal(Math.abs(q[0]-x)+Math.abs(q[2]-z),1);assert.ok(Math.abs(q[1]-y)<=1)}}
 assert.ok(!allowedBefore(startExact(p),0,p.edits[0],'lanternmap:cache'));
});
test('northward first hint points out the exterior trail, without coordinates',()=>{const g={id:'earth_north_archive',title:'北の森',detail:'道',target:{x:268,z:-320}};assert.match(goalText(g),/西口.*南側.*東へ.*北の森/);assert.doesNotMatch(goalText(g),/X=/)});
